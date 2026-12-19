import { notifyCourseStudents } from "../services/notificationService.js";
import Submission from "../models/Submission.js";
import path from "path";
import Assignment from "../models/Assignment.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import ApiError from "../utils/ApiError.js";
import deleteUpload from "../utils/deleteUpload.js";
import { removeAssignments } from "../utils/cascade.js";
import { UPLOADS_DIR } from "../config/paths.js";

const POPULATE = [
  { path: "course", select: "title" },
  { path: "teacher", select: "name" },
];

const isObjectId = (v) => typeof v === "string" && /^[a-f\d]{24}$/i.test(v);

// Original file name, for display only (never used to store the file)
const cleanName = (name) => path.basename(String(name)).slice(0, 100);

const formatAssignment = (a) => ({
  id: a._id,
  title: a.title,
  description: a.description,
  course: a.course ? { id: a.course._id, title: a.course.title } : null,
  teacher: a.teacher ? { id: a.teacher._id, name: a.teacher.name } : null,
  deadline: a.deadline,
  maxMarks: a.maxMarks,
  hasAttachment: Boolean(a.attachment),
  attachmentName: a.attachmentName,
  createdAt: a.createdAt,
});

// Admins: any assignment. Teachers: their own. Students: courses they are enrolled in.
const canAccessAssignment = async (assignment, user) => {
  if (user.role === "admin") return true;
  if (user.role === "teacher") return String(assignment.teacher?._id || assignment.teacher) === String(user._id);
  return Boolean(
    await Enrollment.exists({ student: user._id, course: assignment.course?._id || assignment.course })
  );
};

// Admins and the assignment's own teacher can change or delete it
const canManage = (assignment, user) =>
  user.role === "admin" || String(assignment.teacher) === String(user._id);

// GET /api/assignments?course=&page=&limit=
export const listAssignments = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  const filter = {};
  if (req.user.role === "teacher") {
    filter.teacher = req.user._id;
  } else if (req.user.role === "student") {
    filter.course = { $in: await Enrollment.distinct("course", { student: req.user._id }) };
  }

  if (isObjectId(req.query.course)) {
    if (filter.course) filter.$and = [{ course: req.query.course }, { course: filter.course }];
    else filter.course = req.query.course;
  }

  // Students: soonest deadline first. Everyone else: newest deadline first.
  const sort = { deadline: req.user.role === "student" ? 1 : -1 };

  const [assignments, total] = await Promise.all([
    Assignment.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate(POPULATE),
    Assignment.countDocuments(filter),
  ]);

  
    // For students: their own submission status next to each assignment
  let mine = new Map();
  if (req.user.role === "student") {
    const own = await Submission.find({
      student: req.user._id,
      assignment: { $in: assignments.map((a) => a._id) },
    }).select("assignment status marks isLate");
    mine = new Map(own.map((s) => [String(s.assignment), s]));
  }

  res.json({
    success: true,
    assignments: assignments.map((a) => {
      const s = mine.get(String(a._id));
      return {
        ...formatAssignment(a),
        mySubmission: s ? { status: s.status, marks: s.marks, isLate: s.isLate } : null,
      };
    }),
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
  });
};

// GET /api/assignments/:id
export const getAssignment = async (req, res) => {
  const assignment = await Assignment.findById(req.params.id).populate(POPULATE);
  if (!assignment) throw new ApiError(404, "Assignment not found.");

  if (!(await canAccessAssignment(assignment, req.user))) {
    throw new ApiError(403, "You do not have access to this assignment.");
  }

  res.json({ success: true, assignment: formatAssignment(assignment) });
};

// POST /api/assignments  (teacher)
export const createAssignment = async (req, res) => {
  const { title, description, course: courseId, deadline, maxMarks } = req.body;

  const course = await Course.findById(courseId).select("teacher");
  if (!course) throw new ApiError(404, "Course not found.");
  if (String(course.teacher) !== String(req.user._id)) {
    throw new ApiError(403, "You can only add assignments to your own courses.");
  }
  if (deadline <= new Date()) throw new ApiError(400, "The deadline must be in the future.");

  const assignment = await Assignment.create({
    title,
    description,
    course: course._id,
    teacher: req.user._id,
    deadline,
    maxMarks,
    attachment: req.file ? `/uploads/assignments/${req.file.filename}` : "",
    attachmentName: req.file ? cleanName(req.file.originalname) : "",
  });

  await assignment.populate(POPULATE);
    await notifyCourseStudents(course._id, {
    type: "assignment",
    title: `New assignment: ${assignment.title}`,
    message: `${assignment.course.title}. Due ${assignment.deadline.toDateString()}.`,
    link: `/student/assignments/${assignment._id}`,
  });

  res.status(201).json({ success: true, assignment: formatAssignment(assignment) });
};

// PUT /api/assignments/:id  (its teacher, or an admin)
export const updateAssignment = async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new ApiError(404, "Assignment not found.");
  if (!canManage(assignment, req.user)) {
    throw new ApiError(403, "You can only manage your own assignments.");
  }

  const { title, description, deadline, maxMarks } = req.body;
  if (title !== undefined) assignment.title = title;
  if (description !== undefined) assignment.description = description;
  if (deadline !== undefined) assignment.deadline = deadline;
    if (maxMarks !== undefined) {
    // Don't allow a maximum lower than marks that were already given
    if (maxMarks < assignment.maxMarks) {
      const tooHigh = await Submission.exists({ assignment: assignment._id, marks: { $gt: maxMarks } });
      if (tooHigh) {
        throw new ApiError(409, "Some students already have more marks than this maximum. Keep a higher maximum.");
      }
    }
    assignment.maxMarks = maxMarks;
  }
  const oldAttachment = assignment.attachment;
  if (req.file) {
    assignment.attachment = `/uploads/assignments/${req.file.filename}`;
    assignment.attachmentName = cleanName(req.file.originalname);
  } else if (req.body.removeAttachment === "true") {
    assignment.attachment = "";
    assignment.attachmentName = "";
  }

  await assignment.save();

  // Remove the old file only after the new data is safely saved
  if (assignment.attachment !== oldAttachment) await deleteUpload(oldAttachment);

  await assignment.populate(POPULATE);
  res.json({ success: true, assignment: formatAssignment(assignment) });
};

// DELETE /api/assignments/:id  (its teacher, or an admin)
export const deleteAssignment = async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new ApiError(404, "Assignment not found.");
  if (!canManage(assignment, req.user)) {
    throw new ApiError(403, "You can only manage your own assignments.");
  }

  await removeAssignments({ _id: assignment._id });
  res.json({ success: true, message: "Assignment deleted." });
};

// GET /api/assignments/:id/attachment  (protected download)
export const downloadAttachment = async (req, res, next) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new ApiError(404, "Assignment not found.");

  if (!(await canAccessAssignment(assignment, req.user))) {
    throw new ApiError(403, "You do not have access to this file.");
  }
  if (!assignment.attachment) throw new ApiError(404, "This assignment has no attachment.");

  const fullPath = path.join(UPLOADS_DIR, assignment.attachment.replace("/uploads/", ""));
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) throw new ApiError(404, "File not found.");

  const safeName = assignment.title.replace(/[^\w\- ]+/g, "").trim().slice(0, 60) || "assignment";
  res.setHeader("Content-Disposition", `inline; filename="${safeName}${path.extname(fullPath)}"`);
  res.sendFile(fullPath, (err) => {
    if (err && !res.headersSent) next(new ApiError(404, "File not found."));
  });
};