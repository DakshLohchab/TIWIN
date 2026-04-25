import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { createReport as createReportRecord, getUserById } from "../services/supabaseDataService.js";

export const createReportSchema = z.object({
  body: z.object({
    targetUserId: z.string().min(12),
    targetMessageId: z.string().min(12).optional(),
    reason: z.enum(["harassment", "underage", "spam", "impersonation", "explicit_content", "other"]),
    details: z.string().max(1000).optional()
  })
});

export const createReport = asyncHandler(async (req, res) => {
  const target = await getUserById(req.validated.body.targetUserId);
  if (!target) throw new HttpError(404, "Reported user not found.");

  const report = await createReportRecord({
    reporter: req.user._id,
    targetUser: target._id,
    targetMessage: req.validated.body.targetMessageId,
    reason: req.validated.body.reason,
    details: req.validated.body.details
  });

  res.status(201).json({ report });
});
