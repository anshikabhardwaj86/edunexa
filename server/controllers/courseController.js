import { removeAssignments, removeQuizzes } from "../utils/cascade.js";
import Category from "../models/Category.js";
import Course, { DIFFICULTIES } from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import ApiError from "../utils/ApiError.js";
import escapeRegex from "../utils/escapeRegex.js";
import deleteUpload from "../utils/deleteUpload.js";
import { canAccessMaterials } from "../utils/materialAccess.js";

const POPULATE = [
  { path: "category", select: "name" },
  { path: "teacher", select: "name" },
];

const isObjectId = (v) => typeof v === "string" && /^[a-f\d]{24}$/i.test(v);

// One objective per line, max 10 lines, max 150 characters each
const parseObjectives = (text) =>
  String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 10)
    .map((line) => line.slice(0, 150));

// Admins can manage any course. Teachers only their own.
const canManage = (course, user) =>
  user.role === "admin" || String(course.teacher) === String(user._id);

// For students: which of these courses are they enrolled in?
const enrolledCourseIds = async (user, courseIds) => {
  if (user.role !== "student") return new Set();
  const rows = await Enrollment.find({ student: user._id, course: { $in: courseIds } }).select("course");
  return new Set(rows.map((r) => String(r.course)));
};
// How many students are enrolled in each of these courses
const enrollmentCounts = async (courseIds) => {
  const rows = await Enrollment.aggregate([
    { $match: { course: { $in: courseIds } } },
    { $group: { _id: "$course", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.count]));
};
const formatCourse = (c, { withMaterials = false } = {}) => ({
  id: c._id,
  title: c.title,
  description: c.description,
  thumbnail: c.thumbnail,
  category: c.category ? { id: c.category._id, name: c.category.name } : null,
  teacher: c.teacher ? { id: c.teacher._id, name: c.teacher.name } : null,
  difficulty: c.difficulty,
  duration: c.duration,
  learningObjectives: c.learningObjectives,
  materialCount: c.materials.length,
  ...(withMaterials && {
    materials: c.materials.map((m) => ({
      id: m._id,
      title: m.title,
      type: m.type,
      videoUrl: m.videoUrl,
      createdAt: m.createdAt,
    })),
  }),
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
});

// GET /api/courses?search=&category=&difficulty=&page=&limit=
export const listCourses = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 9, 1), 50);

  const filter = {};
  if (req.user.role === "teacher") {
    filter.teacher = req.user._id; // teachers only ever see their own courses
  } else if (isObjectId(req.query.teacher)) {
    filter.teacher = req.query.teacher;
  }
  if (isObjectId(req.query.category)) filter.category = req.query.category;
  if (DIFFICULTIES.includes(req.query.difficulty)) filter.difficulty = req.query.difficulty;
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    filter.title = new RegExp(escapeRegex(req.query.search.trim()), "i");
  }

  const [courses, total] = await Promise.all([
    Course.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate(POPULATE),
    Course.countDocuments(filter),
  ]);

   const courseIds = courses.map((c) => c._id);
  const [enrolled, counts] = await Promise.all([
    enrolledCourseIds(req.user, courseIds),
    enrollmentCounts(courseIds),
  ]);

  res.json({
    success: true,
    courses: courses.map((c) => ({
      ...formatCourse(c),
      isEnrolled: enrolled.has(String(c._id)),
      enrollmentCount: counts.get(String(c._id)) || 0,
    })),
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
  });
};

// GET /api/courses/:id
export const getCourse = async (req, res) => {
  const course = await Course.findById(req.params.id).populate(POPULATE);
  if (!course) throw new ApiError(404, "Course not found.");

  // Materials: the course's teacher, admins, and enrolled students
  const withMaterials = await canAccessMaterials(course, req.user);

  res.json({
    success: true,
    course: {
      ...formatCourse(course, { withMaterials }),
      isEnrolled: req.user.role === "student" && withMaterials,
    },
  });
};

// POST /api/courses  (teacher)
export const createCourse = async (req, res) => {
  const { title, description, category, difficulty, duration, learningObjectives } = req.body;

  if (!(await Category.exists({ _id: category }))) {
    throw new ApiError(400, "Selected category does not exist.");
  }

  const course = await Course.create({
    title,
    description,
    category,
    difficulty,
    duration: duration || "",
    learningObjectives: parseObjectives(learningObjectives),
    teacher: req.user._id,
    thumbnail: req.file ? `/uploads/thumbnails/${req.file.filename}` : "",
  });

  await course.populate(POPULATE);
  res.status(201).json({ success: true, course: formatCourse(course, { withMaterials: true }) });
};

// PUT /api/courses/:id  (owner teacher or admin)
export const updateCourse = async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, "Course not found.");
  if (!canManage(course, req.user)) {
    throw new ApiError(403, "You can only manage your own courses.");
  }

  const { title, description, category, difficulty, duration, learningObjectives } = req.body;

  if (title !== undefined) course.title = title;
  if (description !== undefined) course.description = description;
  if (difficulty !== undefined) course.difficulty = difficulty;
  if (duration !== undefined) course.duration = duration;
  if (learningObjectives !== undefined) course.learningObjectives = parseObjectives(learningObjectives);

  if (category !== undefined) {
    if (!(await Category.exists({ _id: category }))) {
      throw new ApiError(400, "Selected category does not exist.");
    }
    course.category = category;
  }

  const oldThumbnail = course.thumbnail;
  if (req.file) course.thumbnail = `/uploads/thumbnails/${req.file.filename}`;
  else if (req.body.removeThumbnail === "true") course.thumbnail = "";

  await course.save();

  // Remove the old image only after the new data is safely saved
  if (course.thumbnail !== oldThumbnail) await deleteUpload(oldThumbnail);

  await course.populate(POPULATE);
  res.json({ success: true, course: formatCourse(course, { withMaterials: true }) });
};

// DELETE /api/courses/:id  (owner teacher or admin)
export const deleteCourse = async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, "Course not found.");
  if (!canManage(course, req.user)) {
    throw new ApiError(403, "You can only manage your own courses.");
  }

  const files = [course.thumbnail, ...course.materials.map((m) => m.fileUrl)];
  await course.deleteOne();
  await Enrollment.deleteMany({ course: course._id }); // remove its enrollments too
  await removeAssignments({ course: course._id }); // and its assignments
  await removeQuizzes({ course: course._id }); // and its quizzes
  await Promise.all(files.map(deleteUpload));

  res.json({ success: true, message: "Course deleted." });
};