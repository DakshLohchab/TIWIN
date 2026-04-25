import bcrypt from "bcryptjs";
import { connectDatabase } from "../config/db.js";
import { User } from "../models/User.js";

const email = process.env.ADMIN_EMAIL || "admin@sparklink.local";
const password = process.env.ADMIN_PASSWORD || "AdminPass123!";

await connectDatabase();

const existing = await User.findOne({ email });
if (existing) {
  existing.role = "admin";
  existing.status = "active";
  await existing.save();
  console.log(`Admin already existed and was promoted: ${email}`);
  process.exit(0);
}

await User.create({
  email,
  passwordHash: await bcrypt.hash(password, 12),
  name: "SparkLink Admin",
  role: "admin",
  birthDate: new Date("1990-01-01"),
  verification: { status: "verified", score: 1 },
  interests: ["safety", "moderation"]
});

console.log(`Admin created: ${email}`);
console.log(`Temporary password: ${password}`);
process.exit(0);
