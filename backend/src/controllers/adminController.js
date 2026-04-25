import { z } from "zod";
import { Report } from "../models/Report.js";
import { User } from "../models/User.js";
import { Match } from "../models/Match.js";
import { Message } from "../models/Message.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";

export const userActionSchema = z.object({
  params: z.object({ userId: z.string().min(12) }),
  body: z.object({
    status: z.enum(["active", "suspended", "banned"])
  })
});

export const reportActionSchema = z.object({
  params: z.object({ reportId: z.string().min(12) }),
  body: z.object({
    status: z.enum(["reviewing", "resolved", "dismissed"]),
    action: z.enum(["none", "warning", "suspension", "ban"]).default("none")
  })
});

export const dashboard = asyncHandler(async (_req, res) => {
  const [users, activeUsers, openReports, matches, messages] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ status: "active" }),
    Report.countDocuments({ status: "open" }),
    Match.countDocuments({ status: "matched" }),
    Message.countDocuments()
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

export const listUsers = asyncHandler(async (req, res) => {
  const status = req.query.status;
  const users = await User.find(status ? { status } : {})
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ users: users.map((user) => user.safeProfile()) });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.validated.params.userId,
    { status: req.validated.body.status },
    { new: true }
  );
  if (!user) throw new HttpError(404, "User not found.");
  res.json({ user: user.safeProfile() });
});

export const listReports = asyncHandler(async (_req, res) => {
  const reports = await Report.find()
    .populate("reporter", "name email")
    .populate("targetUser", "name email status")
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ reports });
});

export const resolveReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.validated.params.reportId);
  if (!report) throw new HttpError(404, "Report not found.");

  report.status = req.validated.body.status;
  report.action = req.validated.body.action;
  report.reviewedBy = req.user._id;
  report.resolvedAt = req.validated.body.status === "resolved" ? new Date() : undefined;
  await report.save();

  if (report.action === "suspension") {
    await User.findByIdAndUpdate(report.targetUser, { status: "suspended" });
  }
  if (report.action === "ban") {
    await User.findByIdAndUpdate(report.targetUser, { status: "banned" });
  }

  res.json({ report });
});
