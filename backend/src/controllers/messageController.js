import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { decryptForClient, encryptForStorage } from "../services/chatCryptoService.js";
import { scanText } from "../services/moderationService.js";
import { createMessage, getMatchForParticipant, listMessagesForMatch, upsertMatch } from "../services/supabaseDataService.js";

export const matchMessagesSchema = z.object({
  params: z.object({ matchId: z.string().min(12) }),
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50)
  })
});

export const sendMessageSchema = z.object({
  params: z.object({ matchId: z.string().min(12) }),
  body: z.object({
    body: z.string().min(1).max(4000),
    type: z.enum(["text", "image"]).default("text"),
    mediaUrl: z.string().url().optional()
  })
});

export const getMatchMessages = asyncHandler(async (req, res) => {
  const match = await getMatchForParticipant(req.validated.params.matchId, req.user._id);
  if (!match) throw new HttpError(404, "Match not found.");

  const messages = await listMessagesForMatch(match.id, req.validated.query.limit);

  res.json({
    messages: messages.map((message) => ({
      ...message,
      body: decryptForClient(message),
      encryptedPayload: undefined,
      encryption: undefined
    }))
  });
});

export const sendMatchMessage = asyncHandler(async (req, res) => {
  const match = await getMatchForParticipant(req.validated.params.matchId, req.user._id);
  if (!match) throw new HttpError(404, "Match not found.");

  const safety = scanText(req.validated.body.body);
  if (!safety.allowed) throw new HttpError(422, "Message failed safety checks.", { flags: safety.flags });

  const receiver = [match.participant_a, match.participant_b].find((participant) => String(participant) !== String(req.user._id));
  const encrypted = encryptForStorage(req.validated.body.body);
  const message = await createMessage({
    conversationType: "match",
    match: match.id,
    sender: req.user._id,
    receiver,
    type: req.validated.body.type,
    mediaUrl: req.validated.body.mediaUrl,
    moderationFlags: safety.flags,
    ...encrypted
  });

  await upsertMatch({
    ...match,
    pair_key: [match.participant_a, match.participant_b].sort().join(":"),
    liked_by: match.liked_by || [],
    passed_by: match.passed_by || [],
    last_message_at: new Date().toISOString()
  });

  req.app.get("io")?.to(`user:${receiver}`).emit("message:new", {
    matchId: match.id,
    message: { ...message, body: req.validated.body.body, encryptedPayload: undefined, encryption: undefined }
  });

  res.status(201).json({
    message: { ...message, body: req.validated.body.body, encryptedPayload: undefined, encryption: undefined }
  });
});
