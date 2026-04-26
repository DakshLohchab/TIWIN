import { supabaseAdmin } from "../lib/supabase.js";

export async function connectDatabase() {
  try {
    const { error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1 });
    
    if (error) {
      if (error.message.includes("fetch failed")) {
        throw new Error("Could not reach Supabase. Check your internet connection and SUPABASE_URL.");
      }
      if (error.status === 401 || error.status === 403) {
        throw new Error("Supabase authentication failed. Check your SUPABASE_SERVICE_ROLE_KEY.");
      }
      throw error;
    }
    
    console.log("\x1b[32m%s\x1b[0m", "✅ Supabase connection ready.");
  } catch (error) {
    console.error("\x1b[31m%s\x1b[0m", "❌ Supabase connection failed:");
    console.error(`   ${error.message}`);
    throw error;
  }
}
