import test from "node:test";
import assert from "node:assert/strict";
import { inferTargetLevel, scoreCourse, POINTS } from "../services/recommendationService.js";

const course = (difficulty, categoryId = "c1", name = "Web") => ({
  difficulty,
  category: { _id: categoryId, name },
});

const context = (overrides = {}) => ({
  interestIds: new Set(),
  categoryStats: new Map(),
  weakCategoryIds: new Set(),
  targetLevel: "beginner",
  enrollmentCount: 0,
  ...overrides,
});

// ---- inferTargetLevel ----

test("a chosen level always wins", () => {
  const result = inferTargetLevel({ preferredLevel: "advanced", completedDifficulties: [], quizAverage: null });
  assert.equal(result.level, "advanced");
  assert.equal(result.source, "your preference");
});

test("new learners start at beginner", () => {
  const result = inferTargetLevel({ preferredLevel: "", completedDifficulties: [], quizAverage: null });
  assert.equal(result.level, "beginner");
});

test("a good quiz average moves the student up one level", () => {
  const result = inferTargetLevel({ preferredLevel: "", completedDifficulties: ["beginner"], quizAverage: 80 });
  assert.equal(result.level, "intermediate");
});

test("a weak quiz average keeps the student at the same level", () => {
  const result = inferTargetLevel({ preferredLevel: "", completedDifficulties: ["beginner"], quizAverage: 50 });
  assert.equal(result.level, "beginner");
});

test("the level never goes above advanced", () => {
  const result = inferTargetLevel({ preferredLevel: "", completedDifficulties: ["advanced"], quizAverage: null });
  assert.equal(result.level, "advanced");
});

test("the hardest completed course decides the level", () => {
  const result = inferTargetLevel({
    preferredLevel: "",
    completedDifficulties: ["beginner", "intermediate"],
    quizAverage: null,
  });
  assert.equal(result.level, "advanced");
});

// ---- scoreCourse ----

test("an interest match and a level fit add their points and explain why", () => {
  const { score, reasons } = scoreCourse(course("beginner"), context({ interestIds: new Set(["c1"]) }));
  assert.equal(score, POINTS.interest + POINTS.levelFit);
  assert.ok(reasons.includes("Matches your interest in Web"));
  assert.ok(reasons.includes("Fits your level (beginner)"));
});

test("a course harder than the student's level is penalised", () => {
  const { score, reasons } = scoreCourse(course("advanced"), context());
  assert.equal(score, POINTS.tooHard);
  assert.equal(reasons.length, 0);
});

test("popularity points are capped", () => {
  const { score } = scoreCourse(course("beginner"), context({ enrollmentCount: 100 }));
  assert.equal(score, POINTS.levelFit + POINTS.popularityMax);
});

test("a single enrollment gives no popularity points", () => {
  const { score, reasons } = scoreCourse(course("beginner"), context({ enrollmentCount: 1 }));
  assert.equal(score, POINTS.levelFit);
  assert.ok(!reasons.some((r) => r.includes("enrolled")));
});

test("courses in a category the student already studies get a boost", () => {
  const categoryStats = new Map([["c1", { enrolled: 1, completed: 0, scores: [] }]]);
  const { score, reasons } = scoreCourse(course("beginner"), context({ categoryStats }));
  assert.equal(score, POINTS.sameCategory + POINTS.levelFit);
  assert.ok(reasons.includes("You are already learning Web"));
});

test("finishing a course in a category adds a further boost", () => {
  const categoryStats = new Map([["c1", { enrolled: 1, completed: 1, scores: [] }]]);
  const { score } = scoreCourse(course("beginner"), context({ categoryStats }));
  assert.equal(score, POINTS.sameCategory + POINTS.completedInCategory + POINTS.levelFit);
});

test("weak scores boost easier courses in that category", () => {
  const categoryStats = new Map([["c1", { enrolled: 1, completed: 0, scores: [40] }]]);
  const { score, reasons } = scoreCourse(
    course("beginner"),
    context({ categoryStats, weakCategoryIds: new Set(["c1"]), targetLevel: "intermediate" })
  );
  assert.equal(score, POINTS.sameCategory + POINTS.weakArea);
  assert.ok(reasons.includes("Can strengthen Web, where your scores are lower"));
});

test("the weak-area boost is not given to courses above the student's level", () => {
  const { score } = scoreCourse(
    course("advanced"),
    context({ weakCategoryIds: new Set(["c1"]), targetLevel: "intermediate" })
  );
  assert.equal(score, POINTS.tooHard);
});