import { notifyUsers } from "../services/notificationService.js";
import path from "path";
import Assignment from "../models/Assignment.js";
import Enrollment from "../models/Enrollment.js";
import Submission from "../models/Submission.js";
import ApiError from "../utils/ApiError.js";
import deleteUpload from "../utils/deleteUpload.js";
import { UPLOADS_DIR } from "../config/paths.js";

// Original file name, for display only (never used to store the file)
const cleanName = (name) => path.basename(String(name)).slice(0, 100);

const formatSubmission = (s) => ({
  id: s._id,
  submissionText: s.submissionText,
  hasFile: Boolean(s.submittedFile),
  fileName: s.submittedFileName,
  submittedAt: s.submittedAt,
  isLate: s.isLate,
  status: s.status,
  marks: s.marks,
  feedback: s.feedback,
  gradedAt: s.gradedAt,
});

// POST /api/submissions  (student: first submission, or a resubmission before grading)
export const submitAssignment = async (req, res) => {
  const { assignmentId, submissionText = "" } = req.body;

  const assignment = await Assignment.findById(assignmentId).select("deadline course title teacher");
  if (!assignment) throw new ApiError(404, "Assignment not found.");

  const enrolled = await Enrollment.exists({ student: req.user._id, course: assignment.course });
  if (!enrolled) throw new ApiError(403, "You must be enrolled in this course to submit.");

  const existing = await Submission.findOne({ assignment: assignment._id, student: req.user._id });
  if (existing?.status === "graded") {
    throw new ApiError(409, "This submission has already been graded and can no longer be changed.");
  }

  const submission = existing || new Submission({ assignment: assignment._id, student: req.user._id });
  const oldFile = submission.submittedFile;

  submission.submissionText = submissionText.trim();
  if (req.file) {
    submission.submittedFile = `/uploads/submissions/${req.file.filename}`;
    submission.submittedFileName = cleanName(req.file.originalname);
  } else if (req.body.removeFile === "true") {
    submission.submittedFile = "";
    submission.submittedFileName = "";
  }

  if (!submission.submissionText && !submission.submittedFile) {
    throw new ApiError(400, "Write an answer or attach a file.");
  }

  const isLate = new Date() > assignment.deadline;
  submission.submittedAt = new Date();
  submission.isLate = isLate;
  submission.status = isLate ? "late" : "submitted";
  await submission.save();

  // Remove the replaced file only after the new data is safely saved
  if (submission.submittedFile !== oldFile) await deleteUpload(oldFile);

    await notifyUsers([assignment.teacher], {
    type: "submission",
    title: existing ? "Submission updated" : "New submission",
    message: `${req.user.name} ${existing ? "updated their submission for" : "submitted"} "${assignment.title}".`,
    link: `/teacher/assignments/${assignment._id}/submissions`,
  });

  res.status(existing ? 200 : 201).json({ success: true, submission: formatSubmission(submission) });
};

// GET /api/submissions/mine/:assignmentId  (student: their own submission, or null)
export const getMySubmission = async (req, res) => {
  const submission = await Submission.findOne({
    assignment: req.params.assignmentId,
    student: req.user._id,
  });

  res.json({ success: true, submission: submission ? formatSubmission(submission) : null });
};

// GET /api/submissions/:assignmentId  (the assignment's teacher, or an admin)
export const getAssignmentSubmissions = async (req, res) => {
  const submission = await Submission.findById(req.params.id).populate("assignment", "teacher maxMarks title");
  if (!assignment) throw new ApiError(404, "Assignment not found.");

  if (req.user.role !== "admin" && String(assignment.teacher) !== String(req.user._id)) {
    throw new ApiError(403, "You can only view submissions for your own assignments.");
  }

  const [submissions, enrollments] = await Promise.all([
    Submission.find({ assignment: assignment._id }).sort({ submittedAt: -1 }).populate("student", "name email"),
    Enrollment.find({ course: assignment.course._id }).populate("student", "name email"),
  ]);

  const valid = submissions.filter((s) => s.student);
  const submittedIds = new Set(valid.map((s) => String(s.student._id)));

  const notSubmitted = enrollments
    .filter((e) => e.student && !submittedIds.has(String(e.student._id)))
    .map((e) => ({ id: e.student._id, name: e.student.name, email: e.student.email }));

  res.json({
    success: true,
    assignment: {
      id: assignment._id,
      title: assignment.title,
      maxMarks: assignment.maxMarks,
      deadline: assignment.deadline,
      course: { id: assignment.course._id, title: assignment.course.title },
    },
    enrolled: enrollments.filter((e) => e.student).length,
    submissions: valid.map((s) => ({
      ...formatSubmission(s),
      student: { id: s.student._id, name: s.student.name, email: s.student.email },
    })),
    notSubmitted,
  });
};

// GET /api/submissions/:id/file  (the student who submitted, the assignment's teacher, or an admin)
export const downloadSubmissionFile = async (req, res, next) => {
  const submission = await Submission.findById(req.params.id).populate("assignment", "teacher title");
  if (!submission) throw new ApiError(404, "Submission not found.");

  const isOwner = String(submission.student) === String(req.user._id);
  const isTeacher = String(submission.assignment?.teacher) === String(req.user._id);
  if (req.user.role !== "admin" && !isOwner && !isTeacher) {
    throw new ApiError(403, "You do not have access to this file.");
  }
  if (!submission.submittedFile) throw new ApiError(404, "This submission has no file.");

  const fullPath = path.join(UPLOADS_DIR, submission.submittedFile.replace("/uploads/", ""));
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) throw new ApiError(404, "File not found.");

  const safeName = (submission.assignment?.title || "submission").replace(/[^\w\- ]+/g, "").trim().slice(0, 60) || "submission";
  res.setHeader("Content-Disposition", `inline; filename="${safeName}${path.extname(fullPath)}"`);
  res.sendFile(fullPath, (err) => {
    if (err && !res.headersSent) next(new ApiError(404, "File not found."));
  });
};

// PUT /api/submissions/:id/grade  (the assignment's teacher, or an admin)
export const gradeSubmission = async (req, res) => {
  const submission = await Submission.findById(req.params.id).populate("assignment", "teacher maxMarks");
  if (!submission) throw new ApiError(404, "Submission not found.");

  if (req.user.role !== "admin" && String(submission.assignment.teacher) !== String(req.user._id)) {
    throw new ApiError(403, "You can only grade submissions for your own assignments.");
  }

  const { marks, feedback } = req.body;
  if (marks > submission.assignment.maxMarks) {
    throw new ApiError(400, `Marks cannot be more than ${submission.assignment.maxMarks}.`);
  }

  submission.marks = Math.round(marks * 100) / 100;
  submission.feedback = feedback || "";
  submission.status = "graded";
  submission.gradedAt = new Date();
  await submission.save();

    await notifyUsers([submission.student], {
    type: "grade",
    title: `Graded: ${submission.assignment.title}`,
    message: `You scored ${submission.marks} out of ${submission.assignment.maxMarks}.`,
    link: `/student/assignments/${submission.assignment._id}`,
  });

  res.json({ success: true, submission: formatSubmission(submission) });
};