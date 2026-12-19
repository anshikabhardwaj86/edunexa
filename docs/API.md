# EduNexa API reference

Base URL (local): `http://localhost:5000/api`

**Authentication:** log in to get a token, then send it with every protected request:
`Authorization: Bearer <token>`

**Responses** are JSON. Successful responses contain `"success": true`. Errors look like
`{ "success": false, "message": "..." }`, and validation errors also include an `errors` list of `{ field, message }`.

**Access** column: *Public* needs no login, *Any* means any logged-in user, otherwise the roles allowed. "Owner" means the teacher who owns the course, assignment or quiz.

## Auth

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a student account |
| POST | `/auth/login` | Public | Log in and receive a token |
| GET | `/auth/me` | Any | Current user |
| PUT | `/auth/profile` | Any | Update name and bio |
| PUT | `/auth/password` | Any | Change password |
| PUT | `/auth/avatar` | Any | Upload a profile photo (multipart, field `avatar`) |
| DELETE | `/auth/avatar` | Any | Remove the profile photo |

## Users (admin)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/users` | Admin | List users (`role`, `search`, `page`, `limit`) |
| POST | `/users` | Admin | Create a student or teacher |
| GET | `/users/:id` | Admin | One user |
| PUT | `/users/:id` | Admin | Edit a user, change status or password |
| DELETE | `/users/:id` | Admin | Delete a user and their related data |

## Categories

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/categories` | Public | List categories with course counts |
| POST | `/categories` | Admin | Create |
| PUT | `/categories/:id` | Admin | Update |
| DELETE | `/categories/:id` | Admin | Delete (blocked if it has courses) |

## Courses

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/courses` | Any | List courses (`search`, `category`, `difficulty`, `page`, `limit`). Teachers see only their own |
| GET | `/courses/:id` | Any | One course. Materials are included for the owner, admins and enrolled students |
| POST | `/courses` | Teacher | Create a course (multipart, optional `thumbnail`) |
| PUT | `/courses/:id` | Owner, Admin | Update a course |
| DELETE | `/courses/:id` | Owner, Admin | Delete a course and everything attached to it |
| POST | `/courses/:id/materials` | Owner, Admin | Add a PDF (multipart `file`) or a video link |
| DELETE | `/courses/:id/materials/:materialId` | Owner, Admin | Remove a material |
| GET | `/courses/:id/materials/:materialId/file` | Owner, Admin, enrolled Student | Download a PDF |

## Enrollments

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/enrollments` | Student | Enroll in a course (`courseId`) |
| GET | `/enrollments/my-courses` | Student | The student's enrolled courses with progress |
| DELETE | `/enrollments/course/:courseId` | Student | Unenroll |
| GET | `/enrollments/course/:courseId/progress` | Student | Progress in a course |
| PUT | `/enrollments/course/:courseId/progress` | Student | Mark a material complete or not |
| GET | `/enrollments/course/:courseId` | Owner, Admin | Students enrolled in a course, with progress |
| GET | `/enrollments` | Admin | All enrollments (`search`, `course`, `page`) |
| DELETE | `/enrollments/:id` | Admin | Remove an enrollment |

## Assignments and submissions

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/assignments` | Any | List (students: their courses; teachers: their own) |
| GET | `/assignments/:id` | Owner, Admin, enrolled Student | One assignment |
| POST | `/assignments` | Teacher | Create (multipart, optional `attachment`) |
| PUT | `/assignments/:id` | Owner, Admin | Update |
| DELETE | `/assignments/:id` | Owner, Admin | Delete with its submissions |
| GET | `/assignments/:id/attachment` | Owner, Admin, enrolled Student | Download the attachment |
| POST | `/submissions` | Student | Submit or resubmit (multipart; text and/or `file`) |
| GET | `/submissions/mine/:assignmentId` | Student | The student's own submission |
| GET | `/submissions/:assignmentId` | Owner, Admin | All submissions for an assignment |
| GET | `/submissions/:id/file` | Student who submitted, Owner, Admin | Download a submission file |
| PUT | `/submissions/:id/grade` | Owner, Admin | Give marks and feedback |

## Quizzes

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/quizzes` | Any | List (students see their own attempt status) |
| POST | `/quizzes` | Teacher | Create a quiz with questions |
| GET | `/quizzes/:id` | Owner, Admin, enrolled Student | Full quiz for teachers, summary for students |
| PUT | `/quizzes/:id` | Owner, Admin | Update (questions lock after the first attempt) |
| DELETE | `/quizzes/:id` | Owner, Admin | Delete with its results |
| POST | `/quizzes/:id/start` | Student | Start the timer and receive the questions without answers |
| POST | `/quizzes/:id/submit` | Student | Submit answers; graded automatically |
| GET | `/quizzes/:id/my-result` | Student | Score and answer review (after finishing) |
| GET | `/quizzes/:id/results` | Owner, Admin | Class results and statistics |

## Analytics and recommendations

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/analytics/admin` | Admin | Dashboard statistics |
| GET | `/analytics/admin/platform` | Admin | Platform analytics page data |
| GET | `/analytics/teacher` | Teacher | Teacher dashboard statistics |
| GET | `/analytics/teacher/performance` | Teacher | Student performance for one course (`course`) |
| GET | `/analytics/student` | Student | Student dashboard statistics |
| GET | `/analytics/student/performance` | Student | Performance report with areas to improve |
| GET | `/recommendations` | Student | Recommended courses with reasons (rule-based) |
| PUT | `/recommendations/preferences` | Student | Save interests and preferred level |

## Notifications

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/notifications` | Any | The user's notifications (`page`, `limit`) |
| GET | `/notifications/unread-count` | Any | Number of unread notifications |
| PUT | `/notifications/read-all` | Any | Mark all as read |
| PUT | `/notifications/:id/read` | Any | Mark one as read |
| DELETE | `/notifications/:id` | Any | Delete one |

## Public

| Method | Path | Description |
|---|---|---|
| GET | `/health` | API and database status |
| GET | `/public/stats` | Counts for the landing page |
| GET | `/public/courses` | Public course list (no materials, no emails) |
| GET | `/uploads/thumbnails/*`, `/uploads/avatars/*` | Course images and profile photos |
