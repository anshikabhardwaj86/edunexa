import test from "node:test";
import assert from "node:assert/strict";
import { calculateProgress } from "../utils/progress.js";

const materials = (count) => Array.from({ length: count }, (_, i) => ({ _id: `m${i + 1}` }));

test("a course with no materials has 0% progress", () => {
  assert.deepEqual(calculateProgress([], []), { completed: 0, total: 0, percentage: 0 });
});

test("progress is a rounded percentage", () => {
  assert.equal(calculateProgress(["m1"], materials(3)).percentage, 33);
  assert.equal(calculateProgress(["m1", "m2"], materials(3)).percentage, 67);
});

test("completing every material gives 100%", () => {
  const result = calculateProgress(["m1", "m2"], materials(2));
  assert.equal(result.percentage, 100);
  assert.equal(result.completed, 2);
});

test("ids of materials a teacher later deleted are ignored", () => {
  const result = calculateProgress(["m1", "deleted-material"], materials(2));
  assert.equal(result.completed, 1);
  assert.equal(result.total, 2);
  assert.equal(result.percentage, 50);
});

test("adding a new material lowers a finished student's percentage", () => {
  assert.equal(calculateProgress(["m1", "m2"], materials(2)).percentage, 100);
  assert.equal(calculateProgress(["m1", "m2"], materials(3)).percentage, 67);
});