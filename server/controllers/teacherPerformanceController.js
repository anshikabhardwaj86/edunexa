import Assignment from "../models/Assignment.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Quiz from "../models/Quiz.js";
import QuizResult from "../models/QuizResult.js";
import Submission from "../models/Submission.js";
import { average, THRESHOLDS } from "../services/performanceService.js";
import { calculateProgress } from "../utils/progress.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const percent = (score, total) => (total > 0 ? Math.round((score / total) * 100) : null);
const isObjectId = (v) => typeof v === "string" && /^[a-f\d]{24}$/i.test(v);

const groupBy = (items, keyFn) => {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
};

// GET /api/analytics/teacher/performance?course=<id>
// How each enrolled student is doing in one of the teacher's courses.
export const getTeacherStudentPerformance = async (req, res) => {
  const courses = await Course.find({ teacher: req.user._id }).select("title materials._id").sort({ createdAt: -1 });

  if (courses.length === 0) return res.json({ success: true, courses: [], selected: null });

  // Only this teacher's own courses can ever be selected
  const selected =
    (isObjectId(req.query.course) && courses.find((c) => String(c._id) === req.query.course)) || courses[0];

  const now = new Date();

  const [enrollments, quizzes, assignments] = await Promise.all([
    Enrollment.find({ course: selected._id }).populate("student", "name email"),
    Quiz.find({ course: selected._id }).select("title totalMarks"),
    Assignment.find({ course: selected._id }).select("title maxMarks deadline"),
  ]);

  const studentIds = enrollments.filter((e) => e.student).map((e) => e.student._id);

  const [quizResults, submissions] = await Promise.all([
    QuizResult.find({ quiz: { $in: quizzes.map((q) => q._id) }, student: { $in: studentIds }, status: "completed" }),
    Submission.find({ assignment: { $in: assignments.map((a) => a._id) }, student: { $in: studentIds } }),
  ]);

  const maxMarksById = new Map(assignments.map((a) => [String(a._id), a.maxMarks]));
  const resultsByStudent = groupBy(quizResults, (r) => String(r.student));
  const submissionsByStudent = groupBy(submissions, (s) => String(s.student));

  const gradedPercentage = (s) =>
    s.status === "graded" && s.marks !== null ? percent(s.marks, maxMarksById.get(String(s.assignment)) || 0) : null;

  const students = enrollments
    .filter((e) => e.student)
    .map((e) => {
      const id = String(e.student._id);
      const progress = calculateProgress(e.completedLessons, selected.materials);
      const myResults = resultsByStudent.get(id) || [];
      const mySubmissions = submissionsByStudent.get(id) || [];
      const submittedIds = new Set(mySubmissions.map((s) => String(s.assignment)));

      const quizAverage = average(myResults.map((r) => percent(r.score, r.totalMarks) ?? 0));
      const assignmentAverage = average(mySubmissions.map(gradedPercentage).filter((p) => p !== null));
      const overdue = assignments.filter((a) => a.deadline < now && !submittedIds.has(String(a._id))).length;
      const daysEnrolled = (now - new Date(e.enrollmentDate)) / DAY_MS;

      // Why a student might need help (same thresholds the students see on their Insights page)
      const reasons = [];
      if (quizAverage !== null && quizAverage < THRESHOLDS.weakScore) {
        reasons.push(`Quiz average is ${quizAverage}%`);
      }
      if (assignmentAverage !== null && assignmentAverage < THRESHOLDS.weakScore) {
        reasons.push(`Assignment average is ${assignmentAverage}%`);
      }
      if (overdue > 0) reasons.push(`${overdue} overdue assignment(s)`);
      if (
        progress.total > 0 &&
        progress.percentage < THRESHOLDS.lowProgress &&
        daysEnrolled >= THRESHOLDS.newEnrollmentDays
      ) {
        reasons.push(`Only ${progress.percentage}% of the course completed`);
      }

      return {
        id: e.student._id,
        name: e.student.name,
        email: e.student.email,
        progress: progress.percentage,
        quizAverage,
        quizzesTaken: myResults.length,
        assignmentAverage,
        assignmentsSubmitted: mySubmissions.length,
        overdue,
        atRisk: reasons.length > 0,
        reasons,
      };
    })
    .sort((a, b) => Number(b.atRisk) - Number(a.atRisk) || a.name.localeCompare(b.name));

  // How the whole class did on each quiz and assignment
  const resultsByQuiz = groupBy(quizResults, (r) => String(r.quiz));
  const submissionsByAssignment = groupBy(submissions, (s) => String(s.assignment));

  res.json({
    success: true,
    courses: courses.map((c) => ({ id: c._id, title: c.title })),
    selected: { id: selected._id, title: selected.title },
    thresholds: THRESHOLDS,
    summary: {
      students: students.length,
      averageProgress: average(students.map((s) => s.progress)),
      quizAverage: average(quizResults.map((r) => percent(r.score, r.totalMarks) ?? 0)),
      assignmentAverage: average(submissions.map(gradedPercentage).filter((p) => p !== null)),
      atRisk: students.filter((s) => s.atRisk).length,
    },
    students,
    quizzes: quizzes.map((q) => {
      const rs = resultsByQuiz.get(String(q._id)) || [];
      return {
        id: q._id,
        title: q.title,
        attempts: rs.length,
        average: average(rs.map((r) => percent(r.score, r.totalMarks) ?? 0)),
      };
    }),
    assignments: assignments.map((a) => {
      const ss = submissionsByAssignment.get(String(a._id)) || [];
      return {
        id: a._id,
        title: a.title,
        submitted: ss.length,
        graded: ss.filter((s) => s.status === "graded").length,
        average: average(ss.map(gradedPercentage).filter((p) => p !== null)),
      };
    }),
  });
};