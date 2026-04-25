import { Router } from "express";
import { authenticate, requireAgeVerified } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  getActiveRandomSession,
  revealIdentity,
  sessionSchema,
  skipRandomSession
} from "../controllers/randomController.js";

export const randomRoutes = Router();

randomRoutes.use(authenticate, requireAgeVerified);
randomRoutes.get("/active", getActiveRandomSession);
randomRoutes.post("/:sessionId/reveal", validate(sessionSchema), revealIdentity);
randomRoutes.post("/:sessionId/skip", validate(sessionSchema), skipRandomSession);
