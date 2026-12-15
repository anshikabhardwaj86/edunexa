import User from "../models/User.js";
import Course, { DIFFICULTIES } from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import escapeRegex from "../utils/escapeRegex.js";

const isObjectId = (v) => typeof v === "string" && /^[a-f\d]{24}$/i.test(v);

// GET /api/public/stats  (no login needed)
export const getPublicStats = async (req, res) => {
  const [students, teachers, courses, enrollments] = await Promise.all([
    User.countDocuments({ role: "student", isActive: true }),
    User.countDocuments({ role: "teacher", isActive: true }),
    Course.countDocuments(),
    Enrollment.countDocuments(),
  ]);

  res.json({ success: true, stats: { students, teachers, courses, enrollments } });
};

// GET /api/public/courses?search=&category=&difficulty=&page=&limit=  (no login needed)
// Only safe, public details: no materials, no emails, no ids of people.
export const listPublicCourses = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 9, 1), 24);

  const filter = {};
  if (isObjectId(req.query.category)) filter.category = req.query.category;
  if (DIFFICULTIES.includes(req.query.difficulty)) filter.difficulty = req.query.difficulty;
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    filter.title = new RegExp(escapeRegex(req.query.search.trim()), "i");
  }

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("title thumbnail category teacher difficulty duration materials._id")
      .populate("category", "name")
      .populate("teacher", "name"),
    Course.countDocuments(filter),
  ]);

  const counts = await Enrollment.aggregate([
    { $match: { course: { $in: courses.map((c) => c._id) } } },
    { $group: { _id: "$course", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((r) => [String(r._id), r.count]));

  res.json({
    success: true,
    courses: courses.map((c) => ({
      id: c._id,
      title: c.title,
      thumbnail: c.thumbnail,
      category: c.category ? { id: c.category._id, name: c.category.name } : null,
      teacher: c.teacher ? { name: c.teacher.name } : null,
      difficulty: c.difficulty,
      duration: c.duration,
      materialCount: c.materials.length,
      enrollmentCount: countMap.get(String(c._id)) || 0,
    })),
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
  });
};