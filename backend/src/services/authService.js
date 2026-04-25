import { env } from "../config/env.js";
import { supabaseAdmin, supabaseAuth } from "../lib/supabase.js";
import { ensureProfileForAuthUser, getUserById } from "./supabaseDataService.js";
import { HttpError } from "../utils/httpError.js";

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

function sessionResponse(session, user) {
  if (!session?.access_token) {
    throw new HttpError(401, "Supabase did not return a session token.");
  }

  return {
    token: session.access_token,
    refreshToken: session.refresh_token,
    user: user.safeProfile()
  };
}

function isSupabaseNetworkError(error) {
  return (
    error?.name === "TypeError" ||
    error?.cause?.code === "UND_ERR_CONNECT_TIMEOUT" ||
    error?.message === "fetch failed"
  );
}

async function retryOnce(operation) {
  try {
    return await operation();
  } catch (error) {
    if (!isSupabaseNetworkError(error)) throw error;
    return operation();
  }
}

export async function signupWithEmail(payload) {
  assertMinimumAge(payload.birthDate);

  const { data, error } = await retryOnce(() =>
    supabaseAdmin.auth.admin.createUser({
    email: payload.email.toLowerCase(),
    password: payload.password,
    email_confirm: true,
    user_metadata: {
      name: payload.name
    }
    })
  );

  if (error) {
    if (error.message?.toLowerCase().includes("already")) {
      throw new HttpError(409, "Email is already registered.");
    }
    throw new HttpError(400, error.message);
  }

  const authUser = data.user;
  await ensureProfileForAuthUser(authUser, {
    name: payload.name,
    birthDate: new Date(payload.birthDate).toISOString(),
    interests: payload.interests || [],
    matchPreferences: {
      minAge: env.MINIMUM_AGE,
      maxAge: 45,
      radiusKm: 50,
      interestedIn: ["everyone"]
    }
  });

  try {
    return await loginWithEmail({ email: payload.email, password: payload.password });
  } catch (error) {
    if (error instanceof HttpError && error.statusCode === 503) {
      throw new HttpError(503, "Account created, but automatic sign-in could not complete. Please log in once more.");
    }
    throw error;
  }
}

export async function loginWithEmail({ email, password }) {
  let result;
  try {
    result = await retryOnce(() =>
      supabaseAuth.auth.signInWithPassword({
        email: email.toLowerCase(),
        password
      })
    );
  } catch (error) {
    if (isSupabaseNetworkError(error)) {
      throw new HttpError(503, "Supabase authentication is temporarily unreachable. Please retry.");
    }
    throw error;
  }

  const { data, error } = result;

  if (error || !data.user || !data.session) {
    throw new HttpError(401, "Invalid email or password.");
  }

  const user = (await getUserById(data.user.id)) || (await ensureProfileForAuthUser(data.user));
  if (user.status === "banned") throw new HttpError(403, "Account has been banned.");
  if (user.status === "suspended") throw new HttpError(403, "Account is suspended.");

  user.lastActiveAt = new Date().toISOString();
  await user.save();
  return sessionResponse(data.session, user);
}

export async function loginWithGoogle(idToken) {
  let result;
  try {
    result = await retryOnce(() =>
      supabaseAuth.auth.signInWithIdToken({
        provider: "google",
        token: idToken
      })
    );
  } catch (error) {
    if (isSupabaseNetworkError(error)) {
      throw new HttpError(503, "Supabase authentication is temporarily unreachable. Please retry.");
    }
    throw error;
  }

  const { data, error } = result;

  if (error || !data.user || !data.session) {
    throw new HttpError(401, error?.message || "Google sign-in failed.");
  }

  const user = (await getUserById(data.user.id)) || (await ensureProfileForAuthUser(data.user));
  user.lastActiveAt = new Date().toISOString();
  await user.save();
  return sessionResponse(data.session, user);
}

export async function startPhoneLogin(phone) {
  let result;
  try {
    result = await retryOnce(() =>
      supabaseAuth.auth.signInWithOtp({
        phone,
        options: {
          shouldCreateUser: true
        }
      })
    );
  } catch (error) {
    if (isSupabaseNetworkError(error)) {
      throw new HttpError(503, "Supabase authentication is temporarily unreachable. Please retry.");
    }
    throw error;
  }

  const { data, error } = result;

  if (error) throw new HttpError(400, error.message);
  return {
    phone,
    message: "OTP sent by Supabase.",
    verificationId: data.session?.access_token || null
  };
}

export async function loginWithPhone({ phone, otp }) {
  let result;
  try {
    result = await retryOnce(() =>
      supabaseAuth.auth.verifyOtp({
        phone,
        token: otp,
        type: "sms"
      })
    );
  } catch (error) {
    if (isSupabaseNetworkError(error)) {
      throw new HttpError(503, "Supabase authentication is temporarily unreachable. Please retry.");
    }
    throw error;
  }

  const { data, error } = result;

  if (error || !data.user || !data.session) {
    throw new HttpError(401, "Invalid phone verification code.");
  }

  const user =
    (await getUserById(data.user.id)) ||
    (await ensureProfileForAuthUser(data.user, {
      phone,
      name: `Member ${phone.slice(-4)}`
    }));

  user.lastActiveAt = new Date().toISOString();
  await user.save();
  return sessionResponse(data.session, user);
}
