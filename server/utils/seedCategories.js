import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Category from "../models/Category.js";

const DEFAULTS = [
  ["Web Development", "Frontend, backend and full-stack web technologies."],
  ["AI & ML", "Artificial intelligence and machine learning."],
  ["Data Science", "Data analysis, statistics and visualization."],
  ["Databases", "SQL, NoSQL and data modelling."],
  ["UI/UX Design", "Interface design and user experience."],
  ["Cyber Security", "Securing applications, networks and data."],
  ["Mobile Development", "Building apps for phones and tablets."],
  ["Programming Fundamentals", "Core programming concepts and problem solving."],
];

await connectDB();

let added = 0;
for (const [name, description] of DEFAULTS) {
  if (!(await Category.exists({ name }))) {
    await Category.create({ name, description });
    added += 1;
  }
}

console.log(`Categories added: ${added} (${DEFAULTS.length - added} already existed)`);
await mongoose.disconnect();