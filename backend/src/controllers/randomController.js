import { z } from "zod";
import { RandomSession } from "../models/RandomSession.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { endRandomSession, requestReveal } from "../services/randomChatService.js";

export const sessionSchema = z.object({
  params: z.object({ sessionId: z.string().min(12) })
});

export const getActiveRandomSession = asyncHandler(async (req, res) => {
  const session = await RandomSession.findOne({
    participants: req.user._id,
    status: "active",
    expiresAt: { $gt: new Date() }
  }).populate("participants", "name photos verification");

  res.json({ session });
});

export const revealIdentity = asyncHandler(async (req, res) => {
  const session = await RandomSession.findOne({
    _id: req.validated.params.sessionId,
    participants: req.user._id,
    status: "active"
  });
  if (!session) throw new HttpError(404, "Random chat session not found.");

  const updated = await requestReveal(session._id, req.user._id);
  req.app.get("io")?.to(`random:${session._id}`).emit("random:reveal-updated", { session: updated });
  res.json({ session: updated });
});

export const skipRandomSession = asyncHandler(async (req, res) => {
  const session = await RandomSession.findOne({
    _id: req.validated.params.sessionId,
    participants: req.user._id,
    status: "active"
  });
  if (!session) throw new HttpError(404, "Random chat session not found.");

  const updated = await endRandomSession(session._id, "skipped");
  req.app.get("io")?.to(`random:${session._id}`).emit("random:ended", { sessionId: session._id, status: "skipped" });
  res.json({ session: updated });
});
