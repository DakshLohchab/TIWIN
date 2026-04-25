import { z } from "zod";
import { Match } from "../models/Match.js";
import { Message } from "../models/Message.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { decryptForClient, encryptForStorage } from "../services/chatCryptoService.js";
import { scanText } from "../services/moderationService.js";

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
  const match = await Match.findOne({
    _id: req.validated.params.matchId,
    participants: req.user._id,
    status: "matched"
  });
  if (!match) throw new HttpError(404, "Match not found.");

  const messages = await Message.find({ match: match._id })
    .sort({ createdAt: -1 })
    .limit(req.validated.query.limit)
    .lean();

  res.json({
    messages: messages.reverse().map((message) => ({
      ...message,
      body: decryptForClient(message),
      encryptedPayload: undefined,
      encryption: undefined
    }))
  });
});

export const sendMatchMessage = asyncHandler(async (req, res) => {
  const match = await Match.findOne({
    _id: req.validated.params.matchId,
    participants: req.user._id,
    status: "matched"
  });
  if (!match) throw new HttpError(404, "Match not found.");

  const safety = scanText(req.validated.body.body);
  if (!safety.allowed) throw new HttpError(422, "Message failed safety checks.", { flags: safety.flags });

  const receiver = match.participants.find((participant) => String(participant) !== String(req.user._id));
  const encrypted = encryptForStorage(req.validated.body.body);
  const message = await Message.create({
    conversationType: "match",
    match: match._id,
    sender: req.user._id,
    receiver,
    type: req.validated.body.type,
    mediaUrl: req.validated.body.mediaUrl,
    moderationFlags: safety.flags,
    ...encrypted
  });

  match.lastMessageAt = new Date();
  await match.save();

  req.app.get("io")?.to(`user:${receiver}`).emit("message:new", {
    matchId: match._id,
    message: { ...message.toObject(), body: req.validated.body.body, encryptedPayload: undefined, encryption: undefined }
  });

  res.status(201).json({
    message: { ...message.toObject(), body: req.validated.body.body, encryptedPayload: undefined, encryption: undefined }
  });
});
