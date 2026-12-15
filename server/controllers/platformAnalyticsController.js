import Assignment from "../models/Assignment.js";
import Category from "../models/Category.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Quiz from "../models/Quiz.js";
import QuizResult from "../models/QuizResult.js";
import Submission from "../models/Submission.js";
import User from "../models/User.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const roundOrNull = (value) => (value === undefined || value === null ? null : Math.round(value));

// GET /api/analytics/admin/platform
export const getPlatformAnalytics = async (req, res) => {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

  // Counts per calendar month for any collection
  const perMonth = (match) => [
    { $match: match },
    { $group: { _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } }, count: { $sum: 1 } } },
  ];

  const [
    students,
    teachers,
    courses,
    enrollments,
    enrolledStudentIds,
    userRows,
    enrollmentRows,
    courseRows,
    topRows,
    courseByCategory,
    enrollByCategory,
    categories,
    levelRows,
    assignmentCount,
    submissionCount,
    gradedCount,
    lateCount,
    assignmentAverage,
    quizCount,
    completedAttempts,
    timedOutAttempts,
    quizAverage,
  ] = await Promise.all([
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "teacher" }),
    Course.countDocuments(),
    Enrollment.countDocuments(),
    Enrollment.distinct("student"),

    User.aggregate([
      { $match: { createdAt: { $gte: start }, role: { $in: ["student", "teacher"] } } },
      {
        $group: {
          _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" }, role: "$role" },
          count: { $sum: 1 },
        },
      },
    ]),
    Enrollment.aggregate(perMonth({ createdAt: { $gte: start } })),
    Course.aggregate(perMonth({ createdAt: { $gte: start } })),

    Enrollment.aggregate([
      { $group: { _id: "$course", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    Course.aggregate([{ $group: { _id: "$category", courses: { $sum: 1 } } }]),
    Enrollment.aggregate([
      { $lookup: { from: "courses", localField: "course", foreignField: "_id", as: "c" } },
      { $unwind: "$c" },
      { $group: { _id: "$c.category", enrollments: { $sum: 1 } } },
    ]),
    Category.find().select("name"),
    Course.aggregate([{ $group: { _id: "$difficulty", count: { $sum: 1 } } }]),

    Assignment.countDocuments(),
    Submission.countDocuments(),
    Submission.countDocuments({ status: "graded" }),
    Submission.countDocuments({ isLate: true }),
    Submission.aggregate([
      { $match: { status: "graded", marks: { $ne: null } } },
      { $lookup: { from: "assignments", localField: "assignment", foreignField: "_id", as: "a" } },
      { $unwind: "$a" },
      { $group: { _id: null, avg: { $avg: { $multiply: [{ $divide: ["$marks", "$a.maxMarks"] }, 100] } } } },
    ]),

    Quiz.countDocuments(),
    QuizResult.countDocuments({ status: "completed" }),
    QuizResult.countDocuments({ status: "expired" }),
    QuizResult.aggregate([
      { $match: { status: "completed", totalMarks: { $gt: 0 } } },
      { $group: { _id: null, avg: { $avg: { $multiply: [{ $divide: ["$score", "$totalMarks"] }, 100] } } } },
    ]),
  ]);

  // Last 6 months, with zeros where nothing happened
  const userMap = new Map(userRows.map((r) => [`${r._id.y}-${r._id.m}-${r._id.role}`, r.count]));
  const enrollmentMap = new Map(enrollmentRows.map((r) => [`${r._id.y}-${r._id.m}`, r.count]));
  const courseMap = new Map(courseRows.map((r) => [`${r._id.y}-${r._id.m}`, r.count]));

  const growth = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    growth.push({
      label: MONTHS[m - 1],
      students: userMap.get(`${y}-${m}-student`) || 0,
      teachers: userMap.get(`${y}-${m}-teacher`) || 0,
      enrollments: enrollmentMap.get(`${y}-${m}`) || 0,
      courses: courseMap.get(`${y}-${m}`) || 0,
    });
  }

  // Top 5 courses by enrollments
  const topCourses = await Course.find({ _id: { $in: topRows.map((r) => r._id) } })
    .select("title teacher difficulty category")
    .populate("teacher", "name")
    .populate("category", "name");
  const topById = new Map(topCourses.map((c) => [String(c._id), c]));

  // Category popularity: courses and enrollments per category
  const courseCountByCategory = new Map(courseByCategory.map((r) => [String(r._id), r.courses]));
  const enrollCountByCategory = new Map(enrollByCategory.map((r) => [String(r._id), r.enrollments]));

  const categoryMix = categories
    .map((c) => ({
      name: c.name,
      label: c.name.length > 12 ? `${c.name.slice(0, 11)}…` : c.name,
      courses: courseCountByCategory.get(String(c._id)) || 0,
      enrollments: enrollCountByCategory.get(String(c._id)) || 0,
    }))
    .filter((c) => c.courses > 0 || c.enrollments > 0)
    .sort((a, b) => b.enrollments - a.enrollments || b.courses - a.courses)
    .slice(0, 8);

  const levelCounts = Object.fromEntries(levelRows.map((r) => [r._id, r.count]));

  res.json({
    success: true,
    totals: { students, teachers, courses, enrollments },
    engagement: {
      enrolledStudents: enrolledStudentIds.length,
      rate: students > 0 ? Math.round((enrolledStudentIds.length / students) * 100) : null,
    },
    growth,
    topCourses: topRows
      .filter((r) => topById.has(String(r._id)))
      .map((r) => {
        const c = topById.get(String(r._id));
        return {
          id: c._id,
          title: c.title,
          teacher: c.teacher?.name || "-",
          category: c.category?.name || "-",
          difficulty: c.difficulty,
          enrollments: r.count,
        };
      }),
    categories: categoryMix,
    levels: {
      beginner: levelCounts.beginner || 0,
      intermediate: levelCounts.intermediate || 0,
      advanced: levelCounts.advanced || 0,
    },
    assignments: {
      total: assignmentCount,
      submissions: submissionCount,
      graded: gradedCount,
      waiting: submissionCount - gradedCount,
      late: lateCount,
      averageScore: roundOrNull(assignmentAverage[0]?.avg),
    },
    quizzes: {
      total: quizCount,
      completed: completedAttempts,
      timedOut: timedOutAttempts,
      averageScore: roundOrNull(quizAverage[0]?.avg),
    },
  });
};