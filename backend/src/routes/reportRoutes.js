import { Router } from "express";
import { authenticate, requireAgeVerified } from "../middleware/auth.js";
import { contentFilter } from "../middleware/contentFilter.js";
import { validate } from "../middleware/validate.js";
import { createReport, createReportSchema } from "../controllers/reportController.js";

export const reportRoutes = Router();

reportRoutes.use(authenticate, requireAgeVerified);
reportRoutes.post("/", validate(createReportSchema), contentFilter, createReport);
