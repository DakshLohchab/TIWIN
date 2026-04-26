import { env } from "../config/env.js";
import { supabaseAuth } from "../lib/supabase.js";
import { calculateAge } from "../services/authService.js";
import { ensureProfileForAuthUser, getUserById } from "../services/supabaseDataService.js";
import { HttpError } from "../utils/httpError.js";

const validatedSessionCache = new Map();
const SESSION_CACHE_WINDOW_MS = 5 * 60 * 1000;

function decodeJwtPayload(token) {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function getCachedSession(token) {
  const cached = validatedSessionCache.get(token);
  if (!cached) return null;

  if (cached.expiresAt <= Date.now()) {
    validatedSessionCache.delete(token);
    return null;
  }

  return cached;
}

function cacheValidatedSession(token, userId, jwtPayload) {
  const jwtExpiry = typeof jwtPayload?.exp === "number" ? jwtPayload.exp * 1000 : Date.now() + SESSION_CACHE_WINDOW_MS;
  const expiresAt = Math.min(jwtExpiry, Date.now() + SESSION_CACHE_WINDOW_MS);
  validatedSessionCache.set(token, { userId, expiresAt });
}

function isAuthNetworkFailure(error) {
  return (
    error?.name === "TypeError" ||
    error?.cause?.code === "UND_ERR_CONNECT_TIMEOUT" ||
    error?.message === "fetch failed"
  );
}

export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw new HttpError(401, "Authentication token required.");

    const jwtPayload = decodeJwtPayload(token);
    let authUser = null;

    try {
      const { data, error } = await (await import("../lib/supabase.js")).withSupabaseRetry(() => supabaseAuth.auth.getUser(token));
      if (error || !data.user) throw new HttpError(401, "Invalid authentication token.");
      authUser = data.user;
      cacheValidatedSession(token, data.user.id, jwtPayload);
    } catch (error) {
      if (!isAuthNetworkFailure(error)) throw error;

      const cached = getCachedSession(token);
      if (!cached) {
        throw new HttpError(503, "Authentication provider is temporarily unreachable. Please retry.");
      }

      const cachedUser = await getUserById(cached.userId);
      if (!cachedUser) {
        validatedSessionCache.delete(token);
        throw new HttpError(401, "Invalid authentication token.");
      }

      if (cachedUser.status !== "active") throw new HttpError(403, `Account is ${cachedUser.status}.`);

      req.user = cachedUser;
      req.authToken = token;
      return next();
    }

    const user = (await getUserById(authUser.id)) || (await ensureProfileForAuthUser(authUser));
    if (!user) throw new HttpError(401, "Invalid authentication token.");
    if (user.status !== "active") throw new HttpError(403, `Account is ${user.status}.`);

    req.user = user;
    req.authToken = token;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.user?.role)) {
      return next(new HttpError(403, "You do not have permission to perform this action."));
    }
    next();
  };
}

export function requireAgeVerified(req, _res, next) {
  if (!req.user?.birthDate) {
    return next(new HttpError(428, "Complete age verification before using matching or chat."));
  }
  if (calculateAge(req.user.birthDate) < env.MINIMUM_AGE) {
    return next(new HttpError(403, `Users must be ${env.MINIMUM_AGE}+ to use this app.`));
  }
  next();
}
