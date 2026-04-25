import { Router } from "express";
import { authenticate, requireAgeVerified } from "../middleware/auth.js";
import { contentFilter } from "../middleware/contentFilter.js";
import { validate } from "../middleware/validate.js";
import {
  blockSchema,
  blockUser,
  discover,
  discoverSchema,
  getMyProfile,
  privacySchema,
  selfieSchema,
  updateMyProfile,
  updatePrivacy,
  updateProfileSchema,
  verifySelfie
} from "../controllers/profileController.js";

export const profileRoutes = Router();

profileRoutes.use(authenticate);
profileRoutes.get("/me", getMyProfile);
profileRoutes.put("/me", validate(updateProfileSchema), contentFilter, updateMyProfile);
profileRoutes.patch("/privacy", validate(privacySchema), updatePrivacy);
profileRoutes.post("/verify/selfie", validate(selfieSchema), verifySelfie);
profileRoutes.post("/block/:userId", validate(blockSchema), blockUser);
profileRoutes.get("/discover", requireAgeVerified, validate(discoverSchema), discover);
