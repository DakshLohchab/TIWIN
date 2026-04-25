import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getMatchesForUser, swipe } from "../services/matchingService.js";

export const swipeSchema = z.object({
  body: z.object({
    targetUserId: z.string().min(12),
    direction: z.enum(["left", "right"])
  })
});

export const swipeProfile = asyncHandler(async (req, res) => {
  const match = await swipe({
    actorId: req.user._id,
    targetId: req.validated.body.targetUserId,
    direction: req.validated.body.direction
  });

  res.json({ match, isMatch: match.status === "matched" });
});

export const listMatches = asyncHandler(async (req, res) => {
  res.json({ matches: await getMatchesForUser(req.user._id) });
});
