import { notifyUsers } from "../services/notificationService.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import ApiError from "../utils/ApiError.js";
import { calculateProgress } from "../utils/progress.js";
import User from "../models/User.js";
import escapeRegex from "../utils/escapeRegex.js";

const formatEnrollment = (e) => {
  const progress = calculateProgress(e.completedLessons, e.course.materials);

  return {
    id: e._id,
    enrolledAt: e.enrollmentDate,
    lastActivity: e.updatedAt,
    completionPercentage: progress.percentage,
    completedCount: progress.completed,
    course: {
      id: e.course._id,
      title: e.course.title,
      thumbnail: e.course.thumbnail,
      category: e.course.category ? { id: e.course.category._id, name: e.course.category.name } : null,
      teacher: e.course.teacher ? { id: e.course.teacher._id, name: e.course.teacher.name } : null,
      difficulty: e.course.difficulty,
      duration: e.course.duration,
      materialCount: e.course.materials.length,
    },
  };
};

// Progress details for one enrollment, based on the course's current materials
const buildProgress = (enrollment, course) => {
  const currentIds = new Set(course.materials.map((m) => String(m._id)));
  const { completed, total, percentage } = calculateProgress(enrollment.completedLessons, course.materials);

  return {
    completedMaterialIds: enrollment.completedLessons.map(String).filter((id) => currentIds.has(id)),
    completed,
    total,
    percentage,
  };
};

// POST /api/enrollments  (student)
export const enroll = async (req, res) => {
  const course = await Course.findById(req.body.courseId).select("title teacher");
  if (!course) throw new ApiError(404, "Course not found.");

  const existing = await Enrollment.exists({ student: req.user._id, course: course._id });
  if (existing) throw new ApiError(409, "You are already enrolled in this course.");

  await Enrollment.create({ student: req.user._id, course: course._id });
    await notifyUsers([course.teacher], {
    type: "enrollment",
    title: "New student enrolled",
    message: `${req.user.name} enrolled in ${course.title}.`,
    link: `/teacher/courses/${course._id}/students`,
  });

  res.status(201).json({ success: true, message: "Enrolled successfully." });
};

// GET /api/enrollments/my-courses  (student)
export const getMyCourses = async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate({
      path: "course",
      select: "title thumbnail category teacher difficulty duration materials._id",
      populate: [
        { path: "category", select: "name" },
        { path: "teacher", select: "name" },
      ],
    });

  res.json({
    success: true,
    enrollments: enrollments.filter((e) => e.course).map(formatEnrollment),
  });
};

// DELETE /api/enrollments/course/:courseId  (student unenrolls)
export const unenroll = async (req, res) => {
  const result = await Enrollment.deleteOne({ student: req.user._id, course: req.params.courseId });
  if (result.deletedCount === 0) throw new ApiError(404, "You are not enrolled in this course.");

  res.json({ success: true, message: "You have been unenrolled." });
};

// GET /api/enrollments/course/:courseId/progress  (student)
export const getProgress = async (req, res) => {
  const enrollment = await Enrollment.findOne({ student: req.user._id, course: req.params.courseId });
  if (!enrollment) throw new ApiError(404, "You are not enrolled in this course.");

  const course = await Course.findById(req.params.courseId).select("materials._id");
  if (!course) throw new ApiError(404, "Course not found.");

  res.json({ success: true, progress: buildProgress(enrollment, course) });
};

// PUT /api/enrollments/course/:courseId/progress  (mark a material complete or not)
export const updateProgress = async (req, res) => {
  const { materialId, completed } = req.body;

  const enrollment = await Enrollment.findOne({ student: req.user._id, course: req.params.courseId });
  if (!enrollment) throw new ApiError(404, "You are not enrolled in this course.");

  const course = await Course.findById(req.params.courseId).select("materials._id");
  if (!course) throw new ApiError(404, "Course not found.");
  if (!course.materials.id(materialId)) throw new ApiError(404, "Material not found in this course.");

  const currentIds = new Set(course.materials.map((m) => String(m._id)));

  // Drop ids of deleted materials, then add or remove the chosen one
  let ids = enrollment.completedLessons.map(String).filter((id) => currentIds.has(id));
  if (completed && !ids.includes(String(materialId))) ids.push(String(materialId));
  if (!completed) ids = ids.filter((id) => id !== String(materialId));

  enrollment.completedLessons = ids;
  enrollment.completionPercentage = calculateProgress(ids, course.materials).percentage;
  await enrollment.save();

  res.json({ success: true, progress: buildProgress(enrollment, course) });
};
const isObjectId = (v) => typeof v === "string" && /^[a-f\d]{24}$/i.test(v);

// GET /api/enrollments/course/:courseId  (the course's teacher, or an admin)
export const getCourseEnrollments = async (req, res) => {
  const course = await Course.findById(req.params.courseId).select("title teacher materials._id");
  if (!course) throw new ApiError(404, "Course not found.");

  if (req.user.role !== "admin" && String(course.teacher) !== String(req.user._id)) {
    throw new ApiError(403, "You can only view students of your own courses.");
  }

  const enrollments = await Enrollment.find({ course: course._id })
    .sort({ createdAt: -1 })
    .limit(500)
    .populate("student", "name email");

  res.json({
    success: true,
    course: { id: course._id, title: course.title, materialCount: course.materials.length },
    students: enrollments
      .filter((e) => e.student)
      .map((e) => {
        const p = calculateProgress(e.completedLessons, course.materials);
        return {
          enrollmentId: e._id,
          id: e.student._id,
          name: e.student.name,
          email: e.student.email,
          enrolledAt: e.enrollmentDate,
          lastActivity: e.updatedAt,
          completed: p.completed,
          total: p.total,
          percentage: p.percentage,
        };
      }),
  });
};

// GET /api/enrollments?search=&course=&page=&limit=  (admin)
export const listEnrollments = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

  const filter = {};
  if (isObjectId(req.query.course)) filter.course = req.query.course;

  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const pattern = new RegExp(escapeRegex(req.query.search.trim()), "i");
    const students = await User.find({ role: "student", $or: [{ name: pattern }, { email: pattern }] })
      .select("_id")
      .limit(200);
    filter.student = { $in: students.map((s) => s._id) };
  }

  const [rows, total] = await Promise.all([
    Enrollment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("student", "name email")
      .populate({ path: "course", select: "title materials._id" }),
    Enrollment.countDocuments(filter),
  ]);

  res.json({
    success: true,
    enrollments: rows
      .filter((e) => e.student && e.course)
      .map((e) => {
        const p = calculateProgress(e.completedLessons, e.course.materials);
        return {
          id: e._id,
          student: { id: e.student._id, name: e.student.name, email: e.student.email },
          course: { id: e.course._id, title: e.course.title },
          enrolledAt: e.enrollmentDate,
          lastActivity: e.updatedAt,
          completed: p.completed,
          total: p.total,
          percentage: p.percentage,
        };
      }),
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
  });
};

// DELETE /api/enrollments/:id  (admin removes a student's enrollment)
export const removeEnrollment = async (req, res) => {
  const result = await Enrollment.deleteOne({ _id: req.params.id });
  if (result.deletedCount === 0) throw new ApiError(404, "Enrollment not found.");

  res.json({ success: true, message: "Enrollment removed." });
};