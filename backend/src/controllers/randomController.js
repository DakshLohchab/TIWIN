import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { endRandomSession, requestReveal } from "../services/randomChatService.js";
import { getActiveRandomSessionForUser, getRandomSessionForParticipant } from "../services/supabaseDataService.js";

export const sessionSchema = z.object({
  params: z.object({ sessionId: z.string().min(12) })
});

export const getActiveRandomSession = asyncHandler(async (req, res) => {
  const session = await getActiveRandomSessionForUser(req.user._id);

  res.json({ session });
});

export const revealIdentity = asyncHandler(async (req, res) => {
  const session = await getRandomSessionForParticipant(req.validated.params.sessionId, req.user._id);
  if (!session) throw new HttpError(404, "Random chat session not found.");

  const updated = await requestReveal(session.id, req.user._id);
  req.app.get("io")?.to(`random:${session.id}`).emit("random:reveal-updated", { session: updated });
  res.json({ session: updated });
});

export const skipRandomSession = asyncHandler(async (req, res) => {
  const session = await getRandomSessionForParticipant(req.validated.params.sessionId, req.user._id);
  if (!session) throw new HttpError(404, "Random chat session not found.");

  const updated = await endRandomSession(session.id, "skipped");
  req.app.get("io")?.to(`random:${session.id}`).emit("random:ended", { sessionId: session.id, status: "skipped" });
  res.json({ session: updated });
});
