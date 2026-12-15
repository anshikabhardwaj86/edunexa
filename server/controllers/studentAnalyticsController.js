import Assignment from "../models/Assignment.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Submission from "../models/Submission.js";
import { calculateProgress } from "../utils/progress.js";

// GET /api/analytics/student
export const getStudentAnalytics = async (req, res) => {
  const [enrollments, totalCourses] = await Promise.all([
    Enrollment.find({ student: req.user._id })
      .sort({ updatedAt: -1 })
      .populate({
        path: "course",
        select: "title thumbnail difficulty category materials._id",
        populate: { path: "category", select: "name" },
      }),
    Course.countDocuments(),
  ]);

  const items = enrollments
    .filter((e) => e.course)
    .map((e) => {
      const p = calculateProgress(e.completedLessons, e.course.materials);
      return {
        id: e.course._id,
        title: e.course.title,
        thumbnail: e.course.thumbnail,
        category: e.course.category?.name || "",
        difficulty: e.course.difficulty,
        percentage: p.percentage,
        completed: p.completed,
        total: p.total,
        lastActivity: e.updatedAt,
      };
    });

  const finished = items.filter((i) => i.total > 0 && i.percentage === 100).length;
  const notStarted = items.filter((i) => i.percentage === 0).length;
  const inProgress = items.length - finished - notStarted;
  const averageProgress = items.length
    ? Math.round(items.reduce((sum, i) => sum + i.percentage, 0) / items.length)
    : 0;

  // Assignments in the courses the student is enrolled in
  const courseIds = items.map((i) => i.id);
  const assignments = await Assignment.find({ course: { $in: courseIds } }).select("deadline maxMarks");
  const submissions = await Submission.find({
    student: req.user._id,
    assignment: { $in: assignments.map((a) => a._id) },
  }).select("assignment status marks");
  const submissionMap = new Map(submissions.map((s) => [String(s.assignment), s]));

  const now = new Date();
  let due = 0;
  let overdue = 0;
  let graded = 0;
  let percentSum = 0;

  for (const a of assignments) {
    const s = submissionMap.get(String(a._id));
    if (!s) {
      if (a.deadline >= now) due += 1;
      else overdue += 1;
    } else if (s.status === "graded" && s.marks !== null) {
      graded += 1;
      percentSum += (s.marks / a.maxMarks) * 100;
    }
  }

  res.json({
    success: true,
    totals: {
      enrolled: items.length,
      completedCourses: finished,
      inProgress,
      notStarted,
      averageProgress,
      materialsCompleted: items.reduce((sum, i) => sum + i.completed, 0),
      availableToExplore: Math.max(totalCourses - items.length, 0),
    },
    assignments: {
      total: assignments.length,
      submitted: submissions.length,
      graded,
      due,
      overdue,
      averageScore: graded > 0 ? Math.round(percentSum / graded) : null,
    },
    progressPerCourse: items.slice(0, 6).map((i) => ({
      label: i.title.length > 18 ? `${i.title.slice(0, 17)}…` : i.title,
      fullTitle: i.title,
      percentage: i.percentage,
    })),
    continueLearning: items.filter((i) => i.percentage < 100).slice(0, 3),
  });
};