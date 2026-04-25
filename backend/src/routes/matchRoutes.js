import { Router } from "express";
import { authenticate, requireAgeVerified } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { listMatches, swipeProfile, swipeSchema } from "../controllers/matchController.js";

export const matchRoutes = Router();

matchRoutes.use(authenticate, requireAgeVerified);
matchRoutes.get("/", listMatches);
matchRoutes.post("/swipe", validate(swipeSchema), swipeProfile);
