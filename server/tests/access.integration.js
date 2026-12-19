import "dotenv/config";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";

// Needs the server running. It uses the admin account from server/.env.
const BASE = process.env.TEST_API_URL || `http://localhost:${process.env.PORT || 5000}`;
const API = `${BASE}/api`;
const FAKE_ID = "000000000000000000000000";
const STAMP = Date.now();
const PASSWORD = "AutoTest123";

const people = { admin: {}, teacher: {}, student: {} };

async function call(path, { method = "GET", token, body, raw = false } = {}) {
  const res = await fetch(raw ? `${BASE}${path}` : `${API}${path}`, {
    method,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* the response was not JSON */
  }
  return { status: res.status, json };
}

const as = (role) => people[role].token;

before(async () => {
  assert.ok(
    process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD,
    "ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env"
  );

  const login = await call("/auth/login", {
    method: "POST",
    body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
  });
  assert.equal(login.status, 200, "Admin login failed. Is the server running, and is the admin account seeded?");
  people.admin.token = login.json.token;

  for (const role of ["teacher", "student"]) {
    const email = `autotest.${role}.${STAMP}@example.com`;
    const created = await call("/users", {
      method: "POST",
      token: as("admin"),
      body: { name: `Auto ${role}`, email, password: PASSWORD, role },
    });
    assert.equal(created.status, 201, `Could not create the temporary ${role}`);

    const session = await call("/auth/login", { method: "POST", body: { email, password: PASSWORD } });
    assert.equal(session.status, 200);
    people[role] = { email, id: created.json.user.id, token: session.json.token };
  }
});

// Remove the temporary users, even if some tests failed
after(async () => {
  for (const role of ["teacher", "student"]) {
    if (people[role].id) {
      await call(`/users/${people[role].id}`, { method: "DELETE", token: as("admin") });
    }
  }
});

// [description, request, expected status]
const matrix = [
  // Login and registration
  ["no token: GET /auth/me is rejected", () => call("/auth/me"), 401],
  ["admin: GET /auth/me works", () => call("/auth/me", { token: as("admin") }), 200],
  ["wrong password is rejected", () => call("/auth/login", { method: "POST", body: { email: people.student.email, password: "WrongPass1" } }), 401],
  ["registering with invalid data is rejected", () => call("/auth/register", { method: "POST", body: { name: "A", email: "bad", password: "1" } }), 400],
  ["registering with an existing email is rejected", () => call("/auth/register", { method: "POST", body: { name: "Duplicate", email: people.student.email, password: PASSWORD } }), 409],
  // Users: admin only
  ["no token: GET /users", () => call("/users"), 401],
  ["student: GET /users is forbidden", () => call("/users", { token: as("student") }), 403],
  ["teacher: GET /users is forbidden", () => call("/users", { token: as("teacher") }), 403],
  ["admin: GET /users works", () => call("/users", { token: as("admin") }), 200],
  ["student: POST /users is forbidden", () => call("/users", { method: "POST", token: as("student"), body: {} }), 403],
  ["teacher: DELETE /users/:id is forbidden", () => call(`/users/${FAKE_ID}`, { method: "DELETE", token: as("teacher") }), 403],

  // Categories
  ["public: GET /categories works", () => call("/categories"), 200],
  ["teacher: POST /categories is forbidden", () => call("/categories", { method: "POST", token: as("teacher"), body: {} }), 403],
  ["student: DELETE /categories/:id is forbidden", () => call(`/categories/${FAKE_ID}`, { method: "DELETE", token: as("student") }), 403],

  // Courses
  ["no token: GET /courses", () => call("/courses"), 401],
  ["student: GET /courses works", () => call("/courses", { token: as("student") }), 200],
  ["student: POST /courses is forbidden", () => call("/courses", { method: "POST", token: as("student") }), 403],
  ["admin: POST /courses is forbidden (teachers create courses)", () => call("/courses", { method: "POST", token: as("admin") }), 403],
  ["student: DELETE /courses/:id is forbidden", () => call(`/courses/${FAKE_ID}`, { method: "DELETE", token: as("student") }), 403],
  ["student: adding course materials is forbidden", () => call(`/courses/${FAKE_ID}/materials`, { method: "POST", token: as("student") }), 403],

  // Enrollments
  ["teacher: POST /enrollments is forbidden", () => call("/enrollments", { method: "POST", token: as("teacher"), body: {} }), 403],
  ["student: GET /enrollments (admin list) is forbidden", () => call("/enrollments", { token: as("student") }), 403],
  ["teacher: GET /enrollments (admin list) is forbidden", () => call("/enrollments", { token: as("teacher") }), 403],
  ["admin: GET /enrollments works", () => call("/enrollments", { token: as("admin") }), 200],
  ["student: GET /enrollments/my-courses works", () => call("/enrollments/my-courses", { token: as("student") }), 200],
  ["admin: GET /enrollments/my-courses is forbidden", () => call("/enrollments/my-courses", { token: as("admin") }), 403],

  // Assignments and submissions
  ["no token: GET /assignments", () => call("/assignments"), 401],
  ["teacher: GET /assignments works", () => call("/assignments", { token: as("teacher") }), 200],
  ["student: POST /assignments is forbidden", () => call("/assignments", { method: "POST", token: as("student") }), 403],
  ["teacher: POST /submissions is forbidden", () => call("/submissions", { method: "POST", token: as("teacher") }), 403],
  ["student: viewing all submissions of an assignment is forbidden", () => call(`/submissions/${FAKE_ID}`, { token: as("student") }), 403],
  ["student: grading is forbidden", () => call(`/submissions/${FAKE_ID}/grade`, { method: "PUT", token: as("student"), body: { marks: 10 } }), 403],

  // Quizzes
  ["student: POST /quizzes is forbidden", () => call("/quizzes", { method: "POST", token: as("student"), body: {} }), 403],
  ["teacher: starting a quiz is forbidden", () => call(`/quizzes/${FAKE_ID}/start`, { method: "POST", token: as("teacher") }), 403],
  ["teacher: submitting a quiz is forbidden", () => call(`/quizzes/${FAKE_ID}/submit`, { method: "POST", token: as("teacher"), body: { answers: [] } }), 403],
  ["student: viewing quiz results of a class is forbidden", () => call(`/quizzes/${FAKE_ID}/results`, { token: as("student") }), 403],
  ["teacher: GET /quizzes works", () => call("/quizzes", { token: as("teacher") }), 200],
  ["student: GET /quizzes works", () => call("/quizzes", { token: as("student") }), 200],

  // Analytics
  ["student: admin analytics is forbidden", () => call("/analytics/admin", { token: as("student") }), 403],
  ["teacher: platform analytics is forbidden", () => call("/analytics/admin/platform", { token: as("teacher") }), 403],
  ["admin: platform analytics works", () => call("/analytics/admin/platform", { token: as("admin") }), 200],
  ["teacher: teacher analytics works", () => call("/analytics/teacher", { token: as("teacher") }), 200],
  ["teacher: student performance works", () => call("/analytics/teacher/performance", { token: as("teacher") }), 200],
  ["student: student analytics works", () => call("/analytics/student", { token: as("student") }), 200],
  ["student: performance report works", () => call("/analytics/student/performance", { token: as("student") }), 200],
  ["admin: student analytics is forbidden", () => call("/analytics/student", { token: as("admin") }), 403],

  // Recommendations
  ["teacher: recommendations are forbidden", () => call("/recommendations", { token: as("teacher") }), 403],
  ["student: recommendations work", () => call("/recommendations", { token: as("student") }), 200],

  // Public endpoints
  ["public: GET /health works", () => call("/health"), 200],
  ["public: GET /public/stats works", () => call("/public/stats"), 200],
  ["public: GET /public/courses works", () => call("/public/courses"), 200],

  // Private files must not be reachable by URL
  ["uploaded PDF notes are not public", () => call("/uploads/materials/x.pdf", { raw: true }), 404],
  ["assignment files are not public", () => call("/uploads/assignments/x.pdf", { raw: true }), 404],
  ["submission files are not public", () => call("/uploads/submissions/x.pdf", { raw: true }), 404],
];

for (const [name, run, expected] of matrix) {
  test(name, async () => {
    const { status } = await run();
    assert.equal(status, expected);
  });
}

test("recommendations state that they are rule-based, not machine learning", async () => {
  const { json } = await call("/recommendations", { token: as("student") });
  assert.equal(json.method, "rule-based");
});

test("a new student's profile never exposes the password", async () => {
  const { json } = await call("/auth/me", { token: as("student") });
  assert.equal(json.user.password, undefined);
});

test("the public course list does not leak materials or emails", async () => {
  const { json } = await call("/public/courses");
  const text = JSON.stringify(json);
  assert.ok(!text.includes('"materials"'));
  assert.ok(!text.includes('"email"'));
  assert.ok(!text.includes('"videoUrl"'));
});