import Assignment from "../models/Assignment.js";
import Enrollment from "../models/Enrollment.js";
import Quiz from "../models/Quiz.js";
import QuizResult from "../models/QuizResult.js";
import Submission from "../models/Submission.js";
import { calculateProgress } from "../utils/progress.js";

// The rules used to decide what counts as "needs improvement"
export const THRESHOLDS = {
  weakScore: 60, // a quiz or assignment below this percentage
  lowProgress: 30, // course completion below this percentage...
  newEnrollmentDays: 7, // ...once the student has been enrolled this many days
  completedProgress: 80, // a course counts as completed at this percentage
};

const DAY_MS = 24 * 60 * 60 * 1000;

const percent = (score, total) => (total > 0 ? Math.round((score / total) * 100) : null);

export const average = (numbers) =>
  numbers.length ? Math.round(numbers.reduce((a, b) => a + b, 0) / numbers.length) : null;

const short = (text, max = 18) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

const groupBy = (items, keyFn) => {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
};

// Collects a student's quiz results, assignment marks and course progress into one report.
// Returns { report, signals }: report goes to the student, signals feed the recommender.
export async function buildStudentPerformance(studentId) {
  const enrollments = (
    await Enrollment.find({ student: studentId }).populate({
      path: "course",
      select: "title thumbnail difficulty category materials",
      populate: { path: "category", select: "name" },
    })
  ).filter((e) => e.course);

  const courseIds = enrollments.map((e) => e.course._id);
  const now = new Date();

  const [quizzes, assignments] = await Promise.all([
    Quiz.find({ course: { $in: courseIds } }).select("title course"),
    Assignment.find({ course: { $in: courseIds } }).select("title course maxMarks deadline"),
  ]);

  const [quizResults, submissions] = await Promise.all([
    QuizResult.find({ student: studentId, quiz: { $in: quizzes.map((q) => q._id) }, status: "completed" }),
    Submission.find({ student: studentId, assignment: { $in: assignments.map((a) => a._id) } }),
  ]);

  const quizById = new Map(quizzes.map((q) => [String(q._id), q]));
  const submissionByAssignment = new Map(submissions.map((s) => [String(s.assignment), s]));
  const assignmentsByCourse = groupBy(assignments, (a) => String(a.course));

  const quizItemsByCourse = new Map();
  for (const r of quizResults) {
    const quiz = quizById.get(String(r.quiz));
    if (!quiz) continue;
    const key = String(quiz.course);
    if (!quizItemsByCourse.has(key)) quizItemsByCourse.set(key, []);
    quizItemsByCourse.get(key).push({
      id: quiz._id,
      title: quiz.title,
      percentage: percent(r.score, r.totalMarks) ?? 0,
      date: r.attemptedAt || r.updatedAt,
    });
  }

  const courses = [];
  const weakAreas = [];
  const nextUp = [];
  const revisit = [];
  const allQuizItems = [];
  const allAssignmentPercentages = [];
  const categoryStats = new Map();
  const completedDifficulties = [];
  let overdueCount = 0;
  let progressSum = 0;
  let completedCourses = 0;

  for (const e of enrollments) {
    const c = e.course;
    const courseId = String(c._id);
    const progress = calculateProgress(e.completedLessons, c.materials);

    const doneIds = new Set(e.completedLessons.map(String));
    const incomplete = c.materials.filter((m) => !doneIds.has(String(m._id)));

    const quizItems = quizItemsByCourse.get(courseId) || [];
    const gradedItems = [];
    const overdueItems = [];
    for (const a of assignmentsByCourse.get(courseId) || []) {
      const s = submissionByAssignment.get(String(a._id));
      if (s && s.status === "graded" && s.marks !== null) {
        gradedItems.push({ id: a._id, title: a.title, percentage: percent(s.marks, a.maxMarks) ?? 0 });
      } else if (!s && a.deadline < now) {
        overdueItems.push({ id: a._id, title: a.title });
      }
    }

    const quizAverage = average(quizItems.map((i) => i.percentage));
    const assignmentAverage = average(gradedItems.map((i) => i.percentage));
    overdueCount += overdueItems.length;
    progressSum += progress.percentage;
    allQuizItems.push(...quizItems);
    allAssignmentPercentages.push(...gradedItems.map((i) => i.percentage));

    // Areas needing improvement for this course
    const weak = [];
    for (const i of quizItems.filter((x) => x.percentage < THRESHOLDS.weakScore)) {
      weak.push({
        type: "quiz",
        title: i.title,
        percentage: i.percentage,
        message: `You scored ${i.percentage}% on the quiz "${i.title}". Review the materials, then study the answer review.`,
        link: `/student/quizzes/${i.id}/result`,
      });
    }
    for (const i of gradedItems.filter((x) => x.percentage < THRESHOLDS.weakScore)) {
      weak.push({
        type: "assignment",
        title: i.title,
        percentage: i.percentage,
        message: `You scored ${i.percentage}% on the assignment "${i.title}". Read your teacher's feedback and revisit the topic.`,
        link: `/student/assignments/${i.id}`,
      });
    }
    for (const i of overdueItems) {
      weak.push({
        type: "overdue",
        title: i.title,
        message: `The assignment "${i.title}" is overdue and has not been submitted.`,
        link: `/student/assignments/${i.id}`,
      });
    }
    const daysEnrolled = (now - new Date(e.enrollmentDate)) / DAY_MS;
    if (
      progress.total > 0 &&
      progress.percentage < THRESHOLDS.lowProgress &&
      daysEnrolled >= THRESHOLDS.newEnrollmentDays
    ) {
      weak.push({
        type: "progress",
        title: c.title,
        message: `You have completed only ${progress.percentage}% of "${c.title}". Pick up where you left off.`,
        link: `/student/courses/${courseId}`,
      });
    }

    weakAreas.push(...weak.map((w) => ({ ...w, courseId, courseTitle: c.title })));

    // Smart suggestions: materials to revisit when scores are low, and what to do next
    const hasWeakScores = weak.some((w) => w.type === "quiz" || w.type === "assignment");
    if (hasWeakScores && incomplete.length > 0) {
      revisit.push({
        courseId,
        courseTitle: c.title,
        materials: incomplete.slice(0, 3).map((m) => ({ id: m._id, title: m.title, type: m.type })),
      });
    }
    if (progress.total > 0 && progress.percentage < 100 && incomplete.length > 0) {
      nextUp.push({
        courseId,
        courseTitle: c.title,
        materialTitle: incomplete[0].title,
        type: incomplete[0].type,
      });
    }

    // Per-category figures for the recommender
    const isCompleted = progress.total > 0 && progress.percentage >= THRESHOLDS.completedProgress;
    if (isCompleted) {
      completedCourses += 1;
      completedDifficulties.push(c.difficulty);
    }
    if (c.category) {
      const key = String(c.category._id);
      if (!categoryStats.has(key)) categoryStats.set(key, { name: c.category.name, enrolled: 0, completed: 0, scores: [] });
      const stats = categoryStats.get(key);
      stats.enrolled += 1;
      if (isCompleted) stats.completed += 1;
      stats.scores.push(...quizItems.map((i) => i.percentage), ...gradedItems.map((i) => i.percentage));
    }

    courses.push({
      id: courseId,
      title: c.title,
      thumbnail: c.thumbnail,
      category: c.category ? { id: c.category._id, name: c.category.name } : null,
      difficulty: c.difficulty,
      progress: progress.percentage,
      quizAverage,
      assignmentAverage,
      quizzesTaken: quizItems.length,
      assignmentsGraded: gradedItems.length,
      overdue: overdueItems.length,
      needsAttention: weak.length > 0,
    });
  }

  const quizAverage = average(allQuizItems.map((i) => i.percentage));

  const report = {
    overview: {
      enrolled: enrollments.length,
      completedCourses,
      averageProgress: enrollments.length ? Math.round(progressSum / enrollments.length) : 0,
      quizAverage,
      quizzesTaken: allQuizItems.length,
      assignmentAverage: average(allAssignmentPercentages),
      assignmentsGraded: allAssignmentPercentages.length,
      overdueCount,
      needsAttention: courses.filter((c) => c.needsAttention).length,
    },
    courses,
    quizScores: [...allQuizItems]
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-8)
      .map((i) => ({ label: short(i.title), fullTitle: i.title, percentage: i.percentage })),
    weakAreas,
    nextUp: nextUp.slice(0, 5),
    revisit,
  };

  const signals = {
    enrolledCourseIds: courseIds,
    categoryStats,
    completedDifficulties,
    quizAverage,
  };

  return { report, signals };
}