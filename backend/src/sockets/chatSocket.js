import { z } from "zod";
import { env } from "../config/env.js";
import { decryptForClient, encryptForStorage } from "../services/chatCryptoService.js";
import { sendPushNotification } from "../services/firebaseService.js";
import { calculateAge } from "../services/authService.js";
import { scanText } from "../services/moderationService.js";
import { endRandomSession, joinRandomQueue, leaveRandomQueue, requestReveal } from "../services/randomChatService.js";
import { supabaseAuth } from "../lib/supabase.js";
import {
  createMessage,
  ensureProfileForAuthUser,
  getMatchForParticipant,
  getMessageById,
  getRandomSessionForParticipant,
  getUserById,
  markMessageSeen,
  upsertMatch
} from "../services/supabaseDataService.js";

const sendMessageSchema = z.object({
  conversationType: z.enum(["match", "random"]),
  matchId: z.string().optional(),
  randomSessionId: z.string().optional(),
  receiverId: z.string().optional(),
  body: z.string().min(1).max(4000),
  type: z.enum(["text", "image"]).default("text"),
  mediaUrl: z.string().url().optional()
});

async function findSocketUser(token, retries = 2) {
  try {
    const { withSupabaseRetry } = await import("../lib/supabase.js");
    const { data, error } = await withSupabaseRetry(() => supabaseAuth.auth.getUser(token));
    if (error || !data.user) throw new Error("Unauthorized");

    const user = (await getUserById(data.user.id)) || (await ensureProfileForAuthUser(data.user));
    if (!user || user.status !== "active") throw new Error("Unauthorized");
    if (!user.birthDate || calculateAge(user.birthDate) < env.MINIMUM_AGE) {
      throw new Error("Complete age verification before using chat.");
    }
    return user;
  } catch (error) {
    throw error;
  }
}

function publicMessage(message, body) {
  return {
    ...message,
    body,
    encryptedPayload: undefined,
    encryption: undefined
  };
}

export function attachChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) throw new Error("Token required");
      socket.user = await findSocketUser(token);
      next();
    } catch (error) {
      next(error);
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.user._id}`);
    socket.user.lastActiveAt = new Date().toISOString();
    socket.user.save().catch(() => {});

    socket.on("message:send", async (payload, ack) => {
      try {
        const data = sendMessageSchema.parse(payload);
        const safety = scanText(data.body);
        if (!safety.allowed) throw new Error(`Message blocked: ${safety.flags.join(", ")}`);

        let receiver = data.receiverId;
        let match = null;
        let session = null;

        if (data.conversationType === "match") {
          match = await getMatchForParticipant(data.matchId, socket.user._id);
          if (!match) throw new Error("Match not found");
          receiver = [match.participant_a, match.participant_b].find((participant) => String(participant) !== String(socket.user._id));
        } else {
          session = await getRandomSessionForParticipant(data.randomSessionId, socket.user._id);
          if (!session || new Date(session.expires_at) <= new Date()) throw new Error("Random session not found");
          receiver = [session.participant_a, session.participant_b].find((participant) => String(participant) !== String(socket.user._id));
        }

        const encrypted = encryptForStorage(data.body);
        const message = await createMessage({
          conversationType: data.conversationType,
          match: match?.id,
          randomSession: session?.id,
          sender: socket.user._id,
          receiver,
          type: data.type,
          mediaUrl: data.mediaUrl,
          moderationFlags: safety.flags,
          ...encrypted
        });

        if (match) {
          await upsertMatch({
            ...match,
            pair_key: [match.participant_a, match.participant_b].sort().join(":"),
            liked_by: match.liked_by || [],
            passed_by: match.passed_by || [],
            last_message_at: new Date().toISOString()
          });
        }

        const event = publicMessage(message, data.body);
        io.to(`user:${receiver}`).emit("message:new", event);
        if (session) io.to(`random:${session.id}`).emit("random:message", event);
        ack?.({ ok: true, message: event });

        const receiverUser = await getUserById(receiver);
        await sendPushNotification(receiverUser?.firebaseDeviceTokens, {
          notification: { title: "New message", body: data.type === "image" ? "Image shared" : data.body.slice(0, 80) },
          data: { messageId: String(message._id), conversationType: data.conversationType }
        });
      } catch (error) {
        ack?.({ ok: false, error: error.message });
      }
    });

    socket.on("message:seen", async ({ messageId }, ack) => {
      const message = await markMessageSeen(messageId, socket.user._id);
      if (message) io.to(`user:${message.sender}`).emit("message:seen", { messageId });
      ack?.({ ok: Boolean(message) });
    });

    socket.on("random:join", async (_payload, ack) => {
      const result = await joinRandomQueue(socket.user, socket);
      if (result.queued) {
        ack?.({ ok: true, queued: true });
        return;
      }

      const room = `random:${result.session._id}`;
      socket.join(room);
      io.sockets.sockets.get(result.partnerSocketId)?.join(room);
      io.to(room).emit("random:matched", { session: result.session });
      ack?.({ ok: true, queued: false, session: result.session });
    });

    socket.on("random:reveal", async ({ sessionId }, ack) => {
      const session = await requestReveal(sessionId, socket.user._id);
      io.to(`random:${sessionId}`).emit("random:reveal-updated", { session });
      ack?.({ ok: true, session });
    });

    socket.on("random:skip", async ({ sessionId }, ack) => {
      const session = await endRandomSession(sessionId, "skipped");
      io.to(`random:${sessionId}`).emit("random:ended", { sessionId, status: session?.status });
      ack?.({ ok: true });
    });

    socket.on("messages:decrypt-preview", async ({ messageId }, ack) => {
      const message = await getMessageById(messageId);
      if (!message) return ack?.({ ok: false });
      ack?.({ ok: true, body: decryptForClient(message) });
    });

    socket.on("disconnect", () => {
      leaveRandomQueue(socket.id);
    });
  });
}
