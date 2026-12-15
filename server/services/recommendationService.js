import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import { buildStudentPerformance, average, THRESHOLDS } from "./performanceService.js";

// ---------------------------------------------------------------------------
// A transparent, rule-based recommender. It does NOT use machine learning.
// Every rule adds (or removes) points and explains itself in plain words, so each
// suggestion can show why it was made. To use a real model later, replace
// getRecommendations() and keep returning the same shape.
// ---------------------------------------------------------------------------

export const LEVELS = ["beginner", "intermediate", "advanced"];

export const POINTS = {
  interest: 30,
  sameCategory: 15,
  completedInCategory: 10,
  levelFit: 20,
  tooHard: -15,
  weakArea: 20,
  popularityMax: 8,
};

// The level a student is ready for next
export function inferTargetLevel({ preferredLevel, completedDifficulties, quizAverage }) {
  if (LEVELS.includes(preferredLevel)) return { level: preferredLevel, source: "your preference" };

  if (completedDifficulties.length === 0) return { level: "beginner", source: "the default for new learners" };

  const highest = Math.max(...completedDifficulties.map((d) => LEVELS.indexOf(d)));
  const moveUp = quizAverage === null || quizAverage >= 70;
  const index = Math.min(highest + (moveUp ? 1 : 0), LEVELS.length - 1);
  return { level: LEVELS[index], source: "your progress" };
}

// Scores one course. Pure function: the same inputs always give the same result.
export function scoreCourse(course, { interestIds, categoryStats, weakCategoryIds, targetLevel, enrollmentCount }) {
  const reasons = [];
  let score = 0;

  const categoryId = String(course.category?._id || "");
  const categoryName = course.category?.name || "this topic";

  if (interestIds.has(categoryId)) {
    score += POINTS.interest;
    reasons.push(`Matches your interest in ${categoryName}`);
  }

  const stats = categoryStats.get(categoryId);
  if (stats) {
    score += POINTS.sameCategory;
    reasons.push(`You are already learning ${categoryName}`);
    if (stats.completed > 0) {
      score += POINTS.completedInCategory;
      reasons.push(`You completed a ${categoryName} course`);
    }
  }

  const difficulty = LEVELS.indexOf(course.difficulty);
  const target = LEVELS.indexOf(targetLevel);
  if (difficulty === target) {
    score += POINTS.levelFit;
    reasons.push(`Fits your level (${targetLevel})`);
  } else if (difficulty > target) {
    score += POINTS.tooHard;
  }

  if (weakCategoryIds.has(categoryId) && difficulty <= target) {
    score += POINTS.weakArea;
    reasons.push(`Can strengthen ${categoryName}, where your scores are lower`);
  }

  const popularity = Math.min(POINTS.popularityMax, Math.floor(enrollmentCount / 2));
  if (popularity > 0) {
    score += popularity;
    reasons.push(`${enrollmentCount} students are enrolled`);
  }

  return { score, reasons };
}

// Finds the best courses the student has not enrolled in yet.
export async function getRecommendations(user, limit = 6) {
  const { signals } = await buildStudentPerformance(user._id);

  const target = inferTargetLevel({
    preferredLevel: user.preferredLevel,
    completedDifficulties: signals.completedDifficulties,
    quizAverage: signals.quizAverage,
  });

  const candidates = await Course.find({ _id: { $nin: signals.enrolledCourseIds } })
    .select("title thumbnail category teacher difficulty duration materials._id createdAt")
    .populate("category", "name")
    .populate("teacher", "name");

  const counts = await Enrollment.aggregate([
    { $match: { course: { $in: candidates.map((c) => c._id) } } },
    { $group: { _id: "$course", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((r) => [String(r._id), r.count]));

  const interestIds = new Set((user.interests || []).map(String));

  // Categories where the student's scores are below the "weak" threshold
  const weakCategoryIds = new Set();
  for (const [id, stats] of signals.categoryStats) {
    const avg = average(stats.scores);
    if (avg !== null && avg < THRESHOLDS.weakScore) weakCategoryIds.add(id);
  }

  const scored = candidates.map((course) => {
    const enrollmentCount = countMap.get(String(course._id)) || 0;
    const { score, reasons } = scoreCourse(course, {
      interestIds,
      categoryStats: signals.categoryStats,
      weakCategoryIds,
      targetLevel: target.level,
      enrollmentCount,
    });
    return { course, enrollmentCount, score, reasons };
  });

  let ranked = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || b.course.createdAt - a.course.createdAt);

  // Nothing scored above zero: just show the newest courses
  if (ranked.length === 0) {
    ranked = [...scored]
      .sort((a, b) => b.course.createdAt - a.course.createdAt)
      .map((s) => ({ ...s, reasons: ["Recently added to EduNexa"] }));
  }

  return {
    targetLevel: target,
    recommendations: ranked.slice(0, limit).map(({ course, enrollmentCount, score, reasons }) => ({
      id: course._id,
      title: course.title,
      thumbnail: course.thumbnail,
      category: course.category ? { id: course.category._id, name: course.category.name } : null,
      teacher: course.teacher ? { name: course.teacher.name } : null,
      difficulty: course.difficulty,
      duration: course.duration,
      materialCount: course.materials.length,
      enrollmentCount,
      score,
      reasons,
    })),
  };
}