import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import {
  countMatches,
  countMessages,
  countReports,
  countUsers,
  getReportById,
  listReports,
  listUsers,
  updateReport,
  updateUserStatus
} from "../services/supabaseDataService.js";

export const userActionSchema = z.object({
  params: z.object({ userId: z.string().uuid() }),
  body: z.object({
    status: z.enum(["active", "suspended", "banned"])
  })
});

export const reportActionSchema = z.object({
  params: z.object({ reportId: z.string().uuid() }),
  body: z.object({
    status: z.enum(["reviewing", "resolved", "dismissed"]),
    action: z.enum(["none", "warning", "suspension", "ban"]).default("none")
  })
});

export const dashboard = asyncHandler(async (_req, res) => {
  const [users, activeUsers, openReports, matches, messages] = await Promise.all([
    countUsers(),
    countUsers({ status: "active" }),
    countReports({ status: "open" }),
    countMatches({ status: "matched" }),
    countMessages()
  ]);

  res.json({
    metrics: {
      users,
      activeUsers,
      openReports,
      matches,
      messages
    }
  });
});

export const listUsersController = asyncHandler(async (req, res) => {
  const status = req.query.status;
  const users = await listUsers({ status, limit: 100 });
  res.json({ users: users.map((user) => user.safeProfile()) });
});

export const updateUserStatusController = asyncHandler(async (req, res) => {
  const user = await updateUserStatus(req.validated.params.userId, req.validated.body.status);
  if (!user) throw new HttpError(404, "User not found.");
  res.json({ user: user.safeProfile() });
});

export const listReportsController = asyncHandler(async (_req, res) => {
  res.json({ reports: await listReports(100) });
});

export const resolveReportController = asyncHandler(async (req, res) => {
  const current = await getReportById(req.validated.params.reportId);
  if (!current) throw new HttpError(404, "Report not found.");

  const report = await updateReport(req.validated.params.reportId, {
    status: req.validated.body.status,
    action: req.validated.body.action,
    reviewed_by: req.user._id,
    resolved_at: req.validated.body.status === "resolved" ? new Date().toISOString() : null
  });

  if (report.action === "suspension") {
    await updateUserStatus(current.targetUser._id || current.targetUser, "suspended");
  }
  if (report.action === "ban") {
    await updateUserStatus(current.targetUser._id || current.targetUser, "banned");
  }

  res.json({ report });
});

export {
  listUsersController as listUsers,
  updateUserStatusController as updateUserStatus,
  listReportsController as listReports,
  resolveReportController as resolveReport
};
