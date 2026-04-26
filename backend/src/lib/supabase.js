// Helper to retry Supabase calls on network errors
export async function withSupabaseRetry(fn, retries = 2, delayMs = 1000) {
  let lastError;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (
        (error?.name === "TypeError" ||
          error?.cause?.code === "UND_ERR_CONNECT_TIMEOUT" ||
          error?.message === "fetch failed") &&
        i < retries
      ) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        lastError = error;
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

// Custom fetch with timeout support
const customFetch = (url, options = {}) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

  return fetch(url, { ...options, signal: controller.signal })
    .then(response => {
      clearTimeout(timeoutId);
      return response;
    })
    .catch(error => {
      clearTimeout(timeoutId);
      throw error;
    });
};

const serverAuthOptions = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false
  },
  global: {
    fetch: customFetch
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
