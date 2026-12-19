import { notifyCourseStudents } from "../services/notificationService.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Quiz from "../models/Quiz.js";
import QuizResult from "../models/QuizResult.js";
import ApiError from "../utils/ApiError.js";
import { removeQuizzes } from "../utils/cascade.js";

// Answers arriving up to 30 seconds after the deadline are still accepted (network delay)
const GRACE_MS = 30 * 1000;

const POPULATE = [
  { path: "course", select: "title" },
  { path: "teacher", select: "name" },
];

const isObjectId = (v) => typeof v === "string" && /^[a-f\d]{24}$/i.test(v);

const canManage = (quiz, user) =>
  user.role === "admin" || String(quiz.teacher?._id || quiz.teacher) === String(user._id);

// Admins and the quiz's teacher, or students enrolled in the quiz's course
const canAccess = async (quiz, user) => {
  if (canManage(quiz, user)) return true;
  if (user.role !== "student") return false;
  return Boolean(
    await Enrollment.exists({ student: user._id, course: quiz.course?._id || quiz.course })
  );
};

// Summary only: never includes questions or answers
const formatQuiz = (q) => ({
  id: q._id,
  title: q.title,
  description: q.description,
  course: q.course ? { id: q.course._id, title: q.course.title } : null,
  teacher: q.teacher ? { id: q.teacher._id, name: q.teacher.name } : null,
  questionCount: q.questions.length,
  totalMarks: q.totalMarks,
  duration: q.duration,
  createdAt: q.createdAt,
});

// For teachers and admins: includes the correct answers
const formatFullQuiz = (q) => ({
  ...formatQuiz(q),
  questions: q.questions.map((x) => ({
    id: x._id,
    text: x.text,
    options: x.options,
    correctIndex: x.correctIndex,
    marks: x.marks,
    explanation: x.explanation,
  })),
});

const formatMyResult = (r) =>
  r ? { status: r.status, score: r.score, totalMarks: r.totalMarks, attemptedAt: r.attemptedAt } : null;

const normalizeQuestions = (questions) =>
  questions.map((q) => ({
    text: q.text,
    options: q.options,
    correctIndex: q.correctIndex,
    marks: q.marks || 1,
    explanation: q.explanation || "",
  }));

const percentOf = (score, total) => (total ? Math.round((score / total) * 100) : 0);

// Closes an attempt whose time ran out, with a score of 0
const expireAttempt = async (result) => {
  result.status = "expired";
  result.score = 0;
  result.answers = [];
  result.attemptedAt = new Date();
  await result.save();
};

const secondsLeft = (result) => Math.max(0, Math.ceil((result.expiresAt - Date.now()) / 1000));

// GET /api/quizzes?course=&page=&limit=
export const listQuizzes = async (req, res) => {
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

  const [quizzes, total] = await Promise.all([
    Quiz.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate(POPULATE),
    Quiz.countDocuments(filter),
  ]);

  const ids = quizzes.map((q) => q._id);
  let attemptCounts = new Map();
  let mine = new Map();

  if (req.user.role === "student") {
    const results = await QuizResult.find({ student: req.user._id, quiz: { $in: ids } });
    mine = new Map(results.map((r) => [String(r.quiz), r]));
  } else {
    const rows = await QuizResult.aggregate([
      { $match: { quiz: { $in: ids }, status: { $ne: "in_progress" } } },
      { $group: { _id: "$quiz", count: { $sum: 1 } } },
    ]);
    attemptCounts = new Map(rows.map((r) => [String(r._id), r.count]));
  }

  res.json({
    success: true,
    quizzes: quizzes.map((q) => ({
      ...formatQuiz(q),
      ...(req.user.role === "student"
        ? { myResult: formatMyResult(mine.get(String(q._id))) }
        : { attemptCount: attemptCounts.get(String(q._id)) || 0 }),
    })),
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
  });
};

// GET /api/quizzes/:id
// Teachers/admins get the full quiz. Students get a summary and never the questions.
export const getQuiz = async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate(POPULATE);
  if (!quiz) throw new ApiError(404, "Quiz not found.");
  if (!(await canAccess(quiz, req.user))) throw new ApiError(403, "You do not have access to this quiz.");

  if (req.user.role === "student") {
    const result = await QuizResult.findOne({ quiz: quiz._id, student: req.user._id });
    return res.json({ success: true, quiz: { ...formatQuiz(quiz), myResult: formatMyResult(result) } });
  }

  const attemptCount = await QuizResult.countDocuments({ quiz: quiz._id, status: { $ne: "in_progress" } });
  res.json({ success: true, quiz: { ...formatFullQuiz(quiz), attemptCount } });
};

// POST /api/quizzes  (teacher)
export const createQuiz = async (req, res) => {
  const { title, description, course: courseId, duration, questions } = req.body;

  const course = await Course.findById(courseId).select("teacher");
  if (!course) throw new ApiError(404, "Course not found.");
  if (String(course.teacher) !== String(req.user._id)) {
    throw new ApiError(403, "You can only add quizzes to your own courses.");
  }

  const quiz = await Quiz.create({
    title,
    description,
    duration,
    course: course._id,
    teacher: req.user._id,
    questions: normalizeQuestions(questions),
  });

  await quiz.populate(POPULATE);
    await notifyCourseStudents(course._id, {
    type: "quiz",
    title: `New quiz: ${quiz.title}`,
    message: `${quiz.course.title}. ${quiz.duration} minutes, ${quiz.totalMarks} marks.`,
    link: `/student/quizzes/${quiz._id}`,
  });

  res.status(201).json({ success: true, quiz: formatFullQuiz(quiz) });
};

// PUT /api/quizzes/:id  (its teacher, or an admin)
export const updateQuiz = async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw new ApiError(404, "Quiz not found.");
  if (!canManage(quiz, req.user)) throw new ApiError(403, "You can only manage your own quizzes.");

  const { title, description, duration, questions } = req.body;

  // Once students have attempted the quiz, questions and time limit are locked
  if (questions !== undefined || duration !== undefined) {
    if (await QuizResult.exists({ quiz: quiz._id })) {
      throw new ApiError(409, "Students have already attempted this quiz, so its questions and duration can no longer be changed.");
    }
  }

  if (title !== undefined) quiz.title = title;
  if (description !== undefined) quiz.description = description;
  if (duration !== undefined) quiz.duration = duration;
  if (questions !== undefined) quiz.questions = normalizeQuestions(questions);

  await quiz.save();
  await quiz.populate(POPULATE);
  res.json({ success: true, quiz: formatFullQuiz(quiz) });
};

// DELETE /api/quizzes/:id  (its teacher, or an admin)
export const deleteQuiz = async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw new ApiError(404, "Quiz not found.");
  if (!canManage(quiz, req.user)) throw new ApiError(403, "You can only manage your own quizzes.");

  await removeQuizzes({ _id: quiz._id });
  res.json({ success: true, message: "Quiz deleted." });
};

// POST /api/quizzes/:id/start  (student)
// Starts the timer, or resumes an attempt still in progress. Returns the questions WITHOUT answers.
export const startQuiz = async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw new ApiError(404, "Quiz not found.");
  if (!(await canAccess(quiz, req.user))) throw new ApiError(403, "You must be enrolled in this course to take the quiz.");

  let result = await QuizResult.findOne({ quiz: quiz._id, student: req.user._id });

  if (result) {
    if (result.status !== "in_progress") {
      throw new ApiError(409, "You have already taken this quiz.");
    }
    if (Date.now() > result.expiresAt.getTime() + GRACE_MS) {
      await expireAttempt(result);
      throw new ApiError(409, "Your time ran out before you submitted, so this attempt was closed.");
    }
  } else {
    if (quiz.questions.length === 0) throw new ApiError(400, "This quiz has no questions yet.");
    const now = new Date();
        try {
      result = await QuizResult.create({
        quiz: quiz._id,
        student: req.user._id,
        totalMarks: quiz.totalMarks,
        startedAt: now,
        expiresAt: new Date(now.getTime() + quiz.duration * 60 * 1000),
      });
    } catch (err) {
      // Two requests started at the same moment: use the attempt the other one created
      if (err.code !== 11000) throw err;
      result = await QuizResult.findOne({ quiz: quiz._id, student: req.user._id });
    }
  }

  res.json({
    success: true,
    attempt: { startedAt: result.startedAt, expiresAt: result.expiresAt, remainingSeconds: secondsLeft(result) },
    quiz: { id: quiz._id, title: quiz.title, duration: quiz.duration, totalMarks: quiz.totalMarks },
    questions: quiz.questions.map((q) => ({ id: q._id, text: q.text, options: q.options, marks: q.marks })),
  });
};

// POST /api/quizzes/:id/submit  (student)  Body: { answers: [{ questionId, selectedIndex }] }
export const submitQuiz = async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw new ApiError(404, "Quiz not found.");
  if (!(await canAccess(quiz, req.user))) throw new ApiError(403, "You must be enrolled in this course to take the quiz.");

  const result = await QuizResult.findOne({ quiz: quiz._id, student: req.user._id });
  if (!result) throw new ApiError(404, "Start the quiz before submitting your answers.");
  if (result.status !== "in_progress") throw new ApiError(409, "You have already submitted this quiz.");

  if (Date.now() > result.expiresAt.getTime() + GRACE_MS) {
    await expireAttempt(result);
    throw new ApiError(409, "Time is up. Your attempt was closed with a score of 0.");
  }

  const given = new Map(req.body.answers.map((a) => [String(a.questionId), a.selectedIndex]));

  let score = 0;
  result.answers = quiz.questions.map((q) => {
    const choice = given.get(String(q._id));
    const selectedIndex = Number.isInteger(choice) && choice >= 0 && choice < q.options.length ? choice : null;
    const correct = selectedIndex === q.correctIndex;
    const marksAwarded = correct ? q.marks : 0;
    score += marksAwarded;
    return { questionId: q._id, selectedIndex, correct, marksAwarded };
  });

  result.score = score;
  result.totalMarks = quiz.totalMarks;
  result.status = "completed";
  result.attemptedAt = new Date();
  await result.save();

  res.json({
    success: true,
    result: { score, totalMarks: quiz.totalMarks, percentage: percentOf(score, quiz.totalMarks) },
  });
};

// GET /api/quizzes/:id/my-result  (student: only after finishing)
export const getMyResult = async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate(POPULATE);
  if (!quiz) throw new ApiError(404, "Quiz not found.");

  const result = await QuizResult.findOne({ quiz: quiz._id, student: req.user._id });
  if (!result || result.status === "in_progress") {
    throw new ApiError(404, "You have not finished this quiz yet.");
  }

  const answerFor = new Map(result.answers.map((a) => [String(a.questionId), a]));

  res.json({
    success: true,
    result: {
      status: result.status,
      score: result.score,
      totalMarks: result.totalMarks,
      percentage: percentOf(result.score, result.totalMarks),
      attemptedAt: result.attemptedAt,
    },
    quiz: formatQuiz(quiz),
    // The answers are safe to show now: the quiz can only be taken once
    review: quiz.questions.map((q) => {
      const a = answerFor.get(String(q._id));
      return {
        id: q._id,
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
        selectedIndex: a ? a.selectedIndex : null,
        correct: a ? a.correct : false,
        marks: q.marks,
        marksAwarded: a ? a.marksAwarded : 0,
        explanation: q.explanation,
      };
    }),
  });
};

// GET /api/quizzes/:id/results  (its teacher, or an admin)
export const getQuizResults = async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate(POPULATE);
  if (!quiz) throw new ApiError(404, "Quiz not found.");
  if (!canManage(quiz, req.user)) throw new ApiError(403, "You can only view results of your own quizzes.");

  const [results, enrollments] = await Promise.all([
    QuizResult.find({ quiz: quiz._id }).sort({ updatedAt: -1 }).populate("student", "name email"),
    Enrollment.find({ course: quiz.course._id }).populate("student", "name email"),
  ]);

  const valid = results.filter((r) => r.student);
  const attemptedIds = new Set(valid.map((r) => String(r.student._id)));

  const completed = valid.filter((r) => r.status === "completed");
  const percentages = completed.map((r) => percentOf(r.score, r.totalMarks));

  res.json({
    success: true,
    quiz: { ...formatQuiz(quiz) },
    enrolled: enrollments.filter((e) => e.student).length,
    stats: {
      attempted: completed.length,
      average: percentages.length ? Math.round(percentages.reduce((a, b) => a + b, 0) / percentages.length) : null,
      highest: percentages.length ? Math.max(...percentages) : null,
      lowest: percentages.length ? Math.min(...percentages) : null,
    },
    results: valid.map((r) => ({
      id: r._id,
      student: { id: r.student._id, name: r.student.name, email: r.student.email },
      status: r.status,
      score: r.score,
      totalMarks: r.totalMarks,
      percentage: percentOf(r.score, r.totalMarks),
      attemptedAt: r.attemptedAt,
    })),
    notAttempted: enrollments
      .filter((e) => e.student && !attemptedIds.has(String(e.student._id)))
      .map((e) => ({ id: e.student._id, name: e.student.name, email: e.student.email })),
  });
};