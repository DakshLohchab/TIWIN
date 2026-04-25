import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { HttpError } from "../utils/httpError.js";
import { signAccessToken } from "./tokenService.js";
import { verifyGoogleIdToken, verifyPhoneOtp } from "./firebaseService.js";

export function calculateAge(birthDate) {
  const date = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  const monthDelta = today.getMonth() - date.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < date.getDate())) age -= 1;
  return age;
}

export function assertMinimumAge(birthDate) {
  if (calculateAge(birthDate) < env.MINIMUM_AGE) {
    throw new HttpError(403, `Users must be ${env.MINIMUM_AGE}+ to join.`);
  }
}

function authResponse(user) {
  return {
    token: signAccessToken(user),
    user: user.safeProfile()
  };
}

export async function signupWithEmail(payload) {
  assertMinimumAge(payload.birthDate);
  const existing = await User.findOne({ email: payload.email.toLowerCase() });
  if (existing) throw new HttpError(409, "Email is already registered.");

  const passwordHash = await bcrypt.hash(payload.password, 12);
  const user = await User.create({
    email: payload.email,
    passwordHash,
    name: payload.name,
    birthDate: payload.birthDate,
    interests: payload.interests,
    matchPreferences: {
      minAge: env.MINIMUM_AGE,
      maxAge: 45,
      radiusKm: 50,
      interestedIn: ["everyone"]
    }
  });

  return authResponse(user);
}

export async function loginWithEmail({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user || !user.passwordHash) throw new HttpError(401, "Invalid email or password.");
  if (user.status === "banned") throw new HttpError(403, "Account has been banned.");
  if (user.status === "suspended") throw new HttpError(403, "Account is suspended.");

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new HttpError(401, "Invalid email or password.");

  user.lastActiveAt = new Date();
  await user.save();
  return authResponse(user);
}

export async function loginWithGoogle(idToken) {
  const profile = await verifyGoogleIdToken(idToken);
  const user = await User.findOneAndUpdate(
    { googleId: profile.googleId },
    { $setOnInsert: { email: profile.email, name: profile.name, googleId: profile.googleId } },
    { new: true, upsert: true }
  );
  return authResponse(user);
}

export async function loginWithPhone({ phone, otp }) {
  const verification = await verifyPhoneOtp(phone, otp);
  if (!verification.verified) throw new HttpError(401, "Invalid phone verification code.");

  const user = await User.findOneAndUpdate(
    { phone },
    { $setOnInsert: { phone, name: `Member ${phone.slice(-4)}` } },
    { new: true, upsert: true }
  );
  return authResponse(user);
}
