import "dotenv/config";
import { supabaseAdmin } from "../lib/supabase.js";
import { ensureProfileForAuthUser, getUserByEmail } from "../services/supabaseDataService.js";

const email = process.env.ADMIN_EMAIL || "admin@sparklink.local";
const password = process.env.ADMIN_PASSWORD || "AdminPass123!";

const existingProfile = await getUserByEmail(email);
if (existingProfile) {
  existingProfile.role = "admin";
  existingProfile.status = "active";
  existingProfile.verification = { selfieUrl: null, status: "verified", score: 1 };
  await existingProfile.save();
  console.log(`Admin already existed and was promoted: ${email}`);
  process.exit(0);
}

const { data, error } = await supabaseAdmin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { name: "SparkLink Admin" }
});

if (error || !data.user) {
  console.error("Failed to create admin user", error?.message || error);
  process.exit(1);
}

const admin = await ensureProfileForAuthUser(data.user, {
  name: "SparkLink Admin",
  role: "admin",
  status: "active",
  birthDate: new Date("1990-01-01").toISOString(),
  verification: { selfieUrl: null, status: "verified", score: 1 },
  interests: ["safety", "moderation"]
});

console.log(`Admin created: ${email}`);
console.log(`Temporary password: ${password}`);
console.log(`Admin profile id: ${admin._id}`);
process.exit(0);
