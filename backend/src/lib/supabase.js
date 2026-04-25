import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

const serverAuthOptions = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false
  }
};

export const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, serverAuthOptions);
export const supabaseAuth = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, serverAuthOptions);

export function buildPairKey(firstId, secondId) {
  return [firstId, secondId].sort().join(":");
}

export function unwrap(result, message = "Supabase request failed.") {
  if (result.error) {
    const error = new Error(result.error.message || message);
    error.statusCode = 500;
    error.details = result.error;
    throw error;
  }

  return result.data;
}
