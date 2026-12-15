import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first.");
  process.exit(1);
}

await connectDB();

const email = ADMIN_EMAIL.trim().toLowerCase();
const existing = await User.findOne({ email });

if (existing) {
  console.log(`A user with ${email} already exists (role: ${existing.role}). Nothing was changed.`);
} else {
  await User.create({
    name: ADMIN_NAME || "EduNexa Admin",
    email,
    password: ADMIN_PASSWORD,
    role: "admin",
  });
  console.log(`Admin account created: ${email}`);
}

await mongoose.disconnect();