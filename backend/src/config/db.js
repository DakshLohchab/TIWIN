import { supabaseAdmin } from "../lib/supabase.js";

export async function connectDatabase() {
  const { error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1 });
  if (error) throw error;
  console.log("Supabase connection ready.");
}
