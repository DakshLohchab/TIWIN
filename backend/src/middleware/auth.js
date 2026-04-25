import { User } from "../models/User.js";
import { HttpError } from "../utils/httpError.js";
import { env } from "../config/env.js";
import { calculateAge } from "../services/authService.js";
import { verifyAccessToken } from "../services/tokenService.js";

export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw new HttpError(401, "Authentication token required.");

    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (!user) throw new HttpError(401, "Invalid authentication token.");
    if (user.status !== "active") throw new HttpError(403, `Account is ${user.status}.`);

    req.user = user;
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
