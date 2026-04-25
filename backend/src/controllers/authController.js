import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { startPhoneOtp } from "../services/firebaseService.js";
import { loginWithEmail, loginWithGoogle, loginWithPhone, signupWithEmail } from "../services/authService.js";

export const signupSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8).max(128),
    name: z.string().min(2).max(80),
    birthDate: z.coerce.date(),
    interests: z.array(z.string().min(1).max(40)).max(12).default([])
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8).max(128)
  })
});

export const googleSchema = z.object({
  body: z.object({ idToken: z.string().min(6) })
});

export const phoneStartSchema = z.object({
  body: z.object({ phone: z.string().min(7).max(20) })
});

export const phoneVerifySchema = z.object({
  body: z.object({
    phone: z.string().min(7).max(20),
    otp: z.string().length(6)
  })
});

export const signup = asyncHandler(async (req, res) => {
  res.status(201).json(await signupWithEmail(req.validated.body));
});

export const login = asyncHandler(async (req, res) => {
  res.json(await loginWithEmail(req.validated.body));
});

export const googleLogin = asyncHandler(async (req, res) => {
  res.json(await loginWithGoogle(req.validated.body.idToken));
});

export const startPhoneLogin = asyncHandler(async (req, res) => {
  res.json(await startPhoneOtp(req.validated.body.phone));
});

export const verifyPhoneLogin = asyncHandler(async (req, res) => {
  res.json(await loginWithPhone(req.validated.body));
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.safeProfile() });
});
