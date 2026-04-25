import jwt from "jsonwebtoken";
import { isProduction } from "../config/env.js";
const { JsonWebTokenError, TokenExpiredError } = jwt;

export function notFound(req, _res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

export function errorHandler(error, _req, res, _next) {
  const tokenError = error instanceof JsonWebTokenError || error instanceof TokenExpiredError;
  const statusCode = tokenError ? 401 : error.statusCode || 500;

  res.status(statusCode).json({
    error: {
      message: tokenError ? "Invalid or expired authentication token." : error.message,
      details: error.details,
      stack: isProduction ? undefined : error.stack
    }
  });
}
