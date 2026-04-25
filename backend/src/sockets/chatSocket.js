import { z } from "zod";
import { env } from "../config/env.js";
import { Match } from "../models/Match.js";
import { Message } from "../models/Message.js";
import { RandomSession } from "../models/RandomSession.js";
import { User } from "../models/User.js";
import { decryptForClient, encryptForStorage } from "../services/chatCryptoService.js";
import { sendPushNotification } from "../services/firebaseService.js";
import { calculateAge } from "../services/authService.js";
import { scanText } from "../services/moderationService.js";
import { endRandomSession, joinRandomQueue, leaveRandomQueue, requestReveal } from "../services/randomChatService.js";
import { verifyAccessToken } from "../services/tokenService.js";

const sendMessageSchema = z.object({
  conversationType: z.enum(["match", "random"]),
  matchId: z.string().optional(),
  randomSessionId: z.string().optional(),
  receiverId: z.string().optional(),
  body: z.string().min(1).max(4000),
  type: z.enum(["text", "image"]).default("text"),
  mediaUrl: z.string().url().optional()
});

async function findSocketUser(token) {
  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub);
  if (!user || user.status !== "active") throw new Error("Unauthorized");
  if (!user.birthDate || calculateAge(user.birthDate) < env.MINIMUM_AGE) {
    throw new Error("Complete age verification before using chat.");
  }
  return user;
}

function publicMessage(message, body) {
  return {
    ...message.toObject(),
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
    socket.user.lastActiveAt = new Date();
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
          match = await Match.findOne({
            _id: data.matchId,
            participants: socket.user._id,
            status: "matched"
          });
          if (!match) throw new Error("Match not found");
          receiver = match.participants.find((participant) => String(participant) !== String(socket.user._id));
        } else {
          session = await RandomSession.findOne({
            _id: data.randomSessionId,
            participants: socket.user._id,
            status: "active",
            expiresAt: { $gt: new Date() }
          });
          if (!session) throw new Error("Random session not found");
          receiver = session.participants.find((participant) => String(participant) !== String(socket.user._id));
        }

        const encrypted = encryptForStorage(data.body);
        const message = await Message.create({
          conversationType: data.conversationType,
          match: match?._id,
          randomSession: session?._id,
          sender: socket.user._id,
          receiver,
          type: data.type,
          mediaUrl: data.mediaUrl,
          moderationFlags: safety.flags,
          ...encrypted
        });

        if (match) {
          match.lastMessageAt = new Date();
          await match.save();
        }

        const event = publicMessage(message, data.body);
        io.to(`user:${receiver}`).emit("message:new", event);
        if (session) io.to(`random:${session._id}`).emit("random:message", event);
        ack?.({ ok: true, message: event });

        const receiverUser = await User.findById(receiver).select("firebaseDeviceTokens");
        await sendPushNotification(receiverUser?.firebaseDeviceTokens, {
          notification: { title: "New message", body: data.type === "image" ? "Image shared" : data.body.slice(0, 80) },
          data: { messageId: String(message._id), conversationType: data.conversationType }
        });
      } catch (error) {
        ack?.({ ok: false, error: error.message });
      }
    });

    socket.on("message:seen", async ({ messageId }, ack) => {
      const message = await Message.findOneAndUpdate(
        { _id: messageId, receiver: socket.user._id },
        { status: "seen", seenAt: new Date() },
        { new: true }
      );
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
      const message = await Message.findById(messageId);
      if (!message) return ack?.({ ok: false });
      ack?.({ ok: true, body: decryptForClient(message) });
    });

    socket.on("disconnect", () => {
      leaveRandomQueue(socket.id);
    });
  });
}
