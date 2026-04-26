import "dotenv/config";
import { z } from "zod";
import fs from "fs";
import path from "path";

// Informative check for .env file to help developers
if (!fs.existsSync(path.resolve(process.cwd(), ".env"))) {
  console.warn("\x1b[33m%s\x1b[0m", "⚠️  WARNING: .env file not found in backend directory.");
  console.warn("\x1b[33m%s\x1b[0m", "Please copy .env.example to .env and fill in your Supabase credentials.");
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  MINIMUM_AGE: z.coerce.number().int().min(16).max(21).default(18),
  CHAT_ENCRYPTION_KEY: z.string().min(16).default("dev-only-chat-encryption-key"),
  SUPABASE_URL: z.string().url({ message: "SUPABASE_URL must be a valid URL" }),
  SUPABASE_ANON_KEY: z.string().min(20, { message: "SUPABASE_ANON_KEY is missing or too short" }),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20, { message: "SUPABASE_SERVICE_ROLE_KEY is missing or too short" }),
  SUPABASE_STORAGE_BUCKET: z.string().default("sparklink-media")
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("\x1b[31m%s\x1b[0m", "❌ Invalid environment configuration:");
  const errors = parsed.error.flatten().fieldErrors;
  Object.entries(errors).forEach(([field, messages]) => {
    console.error(`   - ${field}: ${messages.join(", ")}`);
  });
  console.error("\x1b[36m%s\x1b[0m", "Refer to docs/supabase-setup.md for configuration instructions.");
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
