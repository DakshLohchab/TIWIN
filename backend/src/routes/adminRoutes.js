import { Router } from "express";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  dashboard,
  listReports,
  listUsers,
  reportActionSchema,
  resolveReport,
  updateUserStatus,
  userActionSchema
} from "../controllers/adminController.js";

export const adminRoutes = Router();

adminRoutes.use(authenticate, requireRole("admin"));
adminRoutes.get("/dashboard", dashboard);
adminRoutes.get("/users", listUsers);
adminRoutes.patch("/users/:userId/status", validate(userActionSchema), updateUserStatus);
adminRoutes.get("/reports", listReports);
adminRoutes.patch("/reports/:reportId", validate(reportActionSchema), resolveReport);
