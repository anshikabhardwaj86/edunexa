<div align="center">

# EduNexa

**AI-Powered Learning Management System**
*Learn Smarter. Grow Further.*
## 🚀 Live Demo

**EduNexa – AI-Powered Learning Management System**

🌐 **Live Website:** [Visit EduNexa] https://edunexa-frontend-zc7l.onrender.com



![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)

</div>

---

## Overview

EduNexa is a full-stack learning management system (LMS) built with the MERN stack. It has three separate experiences:

- **Admins** manage users, courses, enrollments and categories, and watch platform-wide analytics.
- **Teachers** build courses with PDF notes and video lectures, set assignments, create timed quizzes, grade work and track how their students are doing.
- **Students** browse and enroll in courses, learn from the materials, submit assignments, take timed quizzes and see their progress, with personalised course suggestions.

Every number on every dashboard comes from the database, and access is enforced by role on the server, not just in the interface.

## Live demo

> Frontend: _add the link after deployment_
> API: _add the link after deployment_

## Screenshots

> Add your own screenshots to `docs/screenshots/` using these file names.

| | |
|---|---|
| ![Landing page](docs/screenshots/landing.png) | ![Admin dashboard](docs/screenshots/admin-dashboard.png) |
| **Landing page** | **Admin dashboard** |
| ![Admin analytics](docs/screenshots/admin-analytics.png) | ![Teacher dashboard](docs/screenshots/teacher-dashboard.png) |
| **Platform analytics** | **Teacher dashboard** |
| ![Quiz builder](docs/screenshots/quiz-builder.png) | ![Taking a quiz](docs/screenshots/quiz-taking.png) |
| **Quiz builder** | **Timed quiz** |
| ![Student dashboard](docs/screenshots/student-dashboard.png) | ![Student insights](docs/screenshots/student-insights.png) |
| **Student dashboard** | **Insights and recommendations** |

## Features

### Admin
- Dashboard with live statistics and registration charts
- Add, edit, deactivate, search and delete students and teachers
- View and delete all courses; view and remove enrollments; manage course categories
- Platform analytics: growth over time, top courses, popular categories, assignment and quiz activity

### Teacher
- Create, edit and delete courses with a thumbnail image
- Upload PDF notes and add video lecture links
- See enrolled students with their progress
- Assignments with deadlines, maximum marks and optional attachments; review submissions and grade them with feedback
- Timed multiple-choice quizzes with automatic grading; results page with average, highest and lowest scores
- Student performance page that flags students who may need help, with the reasons

### Student
- Register, browse, search and filter courses, enroll and unenroll
- Open protected PDF notes and video links; mark materials complete to track progress
- Submit assignments (text and/or a file), resubmit until graded, and read teacher feedback
- Take timed quizzes, get an instant score and review the correct answers afterwards
- Insights page: performance analysis, areas needing improvement, next steps and recommended courses

### Everyone
- JWT login with role-based dashboards, profile editing and profile photo
- In-app notifications (new assignments and quizzes, grades, new submissions, new enrollments)
- Responsive layout with a collapsible sidebar

## Recommendations and analytics

Course recommendations are **rule-based and transparent**. Each course gets points from simple rules (matching interests, level fit, categories you already study, categories where your scores are low, popularity), and every suggestion shows the reasons behind it. **No machine-learning model is used.** The recommender lives in its own module (`server/services/recommendationService.js`) so a trained model can replace it later.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS v4, React Router, Axios, Context API, Recharts, Lucide React, React Hot Toast |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB (Atlas) |
| Security | JWT, bcryptjs, Helmet, CORS, express-validator, express-rate-limit |
| Files | Multer with file-signature checks |
| Testing | Node's built-in test runner (unit tests and an access-control suite) |
| Hosting (planned) | Vercel (frontend), Render (backend), MongoDB Atlas |

## Architecture

```mermaid
flowchart LR
  subgraph Client["Client: React + Vite"]
    UI["Pages and layouts"]
    CTX["Auth context and route guards"]
    AX["Axios service (adds the JWT)"]
    UI --> CTX --> AX
  end
  subgraph Server["Server: Node.js + Express"]
    R["Routes"] --> M["Middleware: auth, roles, validation, uploads, rate limits"]
    M --> C["Controllers"]
    C --> S["Services: recommendations, performance, notifications"]
    C --> MD["Mongoose models"]
    S --> MD
  end
  AX -- "REST over HTTPS" --> R
  MD --> DB[("MongoDB Atlas")]
  C --> F[("Uploads: public images, private documents")]
```

### Project structure

```
edunexa/
├── client/                 React app
│   └── src/
│       ├── assets/logo/    Logo files
│       ├── components/     Reusable UI (Logo, Avatar, Modal, charts cards...)
│       ├── context/        Authentication context
│       ├── hooks/          useAuth, useDebounce
│       ├── layouts/        Public, auth and dashboard layouts
│       ├── pages/          public, auth, admin, teacher, student, common
│       ├── routes/         Route table and role guards
│       ├── services/       Axios instance
│       └── utils/          Helpers and validators
├── server/                 Express API
│   ├── config/             Database and path settings
│   ├── controllers/        Request handlers
│   ├── middleware/         Auth, roles, validation, uploads, errors, rate limits
│   ├── models/             Mongoose schemas
│   ├── routes/             API routes
│   ├── services/           Recommendations, performance analysis, notifications
│   ├── tests/              Automated tests
│   ├── uploads/            Files uploaded while the app runs (not committed)
│   ├── utils/              Helpers and seed scripts
│   ├── validators/         Input validation rules
│   └── server.js
└── docs/                   API reference and screenshots
```

## Database design

```mermaid
erDiagram
  USER ||--o{ COURSE : teaches
  CATEGORY ||--o{ COURSE : groups
  USER ||--o{ ENROLLMENT : enrolls
  COURSE ||--o{ ENROLLMENT : has
  COURSE ||--o{ ASSIGNMENT : has
  ASSIGNMENT ||--o{ SUBMISSION : receives
  USER ||--o{ SUBMISSION : submits
  COURSE ||--o{ QUIZ : has
  QUIZ ||--o{ QUIZ_RESULT : produces
  USER ||--o{ QUIZ_RESULT : attempts
  USER ||--o{ NOTIFICATION : receives

  USER {
    ObjectId _id
    string name
    string email
    string role
    boolean isActive
  }
  CATEGORY {
    ObjectId _id
    string name
  }
  COURSE {
    ObjectId _id
    string title
    string difficulty
    array materials
  }
  ENROLLMENT {
    ObjectId _id
    number completionPercentage
    array completedLessons
  }
  ASSIGNMENT {
    ObjectId _id
    string title
    date deadline
    number maxMarks
  }
  SUBMISSION {
    ObjectId _id
    number marks
    string feedback
    string status
  }
  QUIZ {
    ObjectId _id
    string title
    number duration
    array questions
  }
  QUIZ_RESULT {
    ObjectId _id
    number score
    string status
    array answers
  }
  NOTIFICATION {
    ObjectId _id
    string type
    string message
    boolean isRead
  }
```

Course materials and quiz questions are stored inside their parent documents.

## Security

- Passwords are hashed with bcrypt; login uses signed JWTs with an expiry
- Role-based access is enforced on the server for every protected route, and teachers can only manage their own courses, assignments and quizzes
- All input is validated on the server; search text is escaped; mass-assignment is prevented by picking allowed fields
- Uploads are checked by their real file contents (not just the extension), stored under random names, size-limited, and private documents are served only to authorised users
- Quiz timing is enforced on the server and correct answers are never sent before a student finishes
- Helmet security headers, CORS allow-list, and rate limiting on login and public endpoints
- Secrets live in environment variables and are never committed

## Getting started

### Prerequisites
- Node.js 20 or newer
- Git
- A MongoDB database: a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster, or a local MongoDB

### Installation

```bash
# 1. Get the code
git clone https://github.com/anshikabhardwaj86/edunexa.git
cd edunexa

# 2. Backend
cd server
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
# edit .env and fill in the values (see the table below)
npm run seed:admin          # creates the first admin account
npm run seed:categories     # adds starter course categories
npm run dev                 # starts the API on http://localhost:5000

# 3. Frontend (open a second terminal)
cd client
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
npm run dev                 # starts the app on http://localhost:5173
```

Open http://localhost:5173 and log in with the admin email and password you put in `server/.env`. Create teachers from the admin panel; students can register themselves.

### Environment variables

**`server/.env`**

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development` or `production` |
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `CLIENT_URL` | Address(es) of the React app, comma-separated (CORS allow-list) |
| `JWT_SECRET` | Random secret of 32+ characters used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used once by `npm run seed:admin` |

**`client/.env`**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Address of the API, for example `http://localhost:5000/api` |

### Scripts

| Where | Command | What it does |
|---|---|---|
| `server` | `npm run dev` | Start the API with auto-restart |
| `server` | `npm start` | Start the API (production) |
| `server` | `npm run seed:admin` | Create the first admin |
| `server` | `npm run seed:categories` | Add starter categories |
| `server` | `npm test` | Run the unit tests |
| `server` | `npm run test:access` | Run the role-permission test against a running server |
| `client` | `npm run dev` | Start the React app |
| `client` | `npm run build` | Build the app for production |

## API

The full list of endpoints, with who can call each one, is in [docs/API.md](docs/API.md).

## Testing

- **Unit tests** (`npm test`) cover progress calculation and the recommendation rules.
- **Access-control test** (`npm run test:access`) logs in as an admin, creates a temporary teacher and student, checks about 50 requests against the expected allow/deny result for each role, then deletes the temporary users. It needs the API running.

## Known limitations and future improvements

- Password reset is admin-assisted (an admin can set a new password); email-based reset is not enabled
- Admins can view and delete courses but only teachers create and edit them
- Quizzes allow one attempt and answers are not saved if the page is refreshed mid-quiz
- Login tokens are kept in `localStorage`; httpOnly cookies would be a stronger choice for production
- Notifications are fetched every 30 seconds; WebSockets would make them instant
- Ideas under consideration: AI-assisted quiz drafting, a course Q&A assistant, completion certificates, deadline reminders, report export

## License

MIT. See [LICENSE](LICENSE).
