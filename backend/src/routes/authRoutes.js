import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { contentFilter } from "../middleware/contentFilter.js";
import { validate } from "../middleware/validate.js";
import {
  googleLogin,
  googleSchema,
  login,
  loginSchema,
  me,
  phoneStartSchema,
  phoneVerifySchema,
  signup,
  signupSchema,
  startPhoneLogin,
  verifyPhoneLogin
} from "../controllers/authController.js";

export const authRoutes = Router();

authRoutes.post("/signup", validate(signupSchema), contentFilter, signup);
authRoutes.post("/login", validate(loginSchema), login);
authRoutes.post("/google", validate(googleSchema), googleLogin);
authRoutes.post("/phone/start", validate(phoneStartSchema), startPhoneLogin);
authRoutes.post("/phone/verify", validate(phoneVerifySchema), verifyPhoneLogin);
authRoutes.get("/me", authenticate, me);
