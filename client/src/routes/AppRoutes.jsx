import { Routes, Route } from "react-router-dom";
import PublicLayout from "../layouts/PublicLayout";
import DashboardLayout from "../layouts/DashboardLayout";
import Home from "../pages/public/Home";
import About from "../pages/public/About";
import Features from "../pages/public/Features";
import Courses from "../pages/public/Courses";
import Contact from "../pages/public/Contact";
import { NotFound } from "../pages/public/Placeholders";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import ForgotPassword from "../pages/auth/ForgotPassword";
import AdminDashboard from "../pages/admin/AdminDashboard";
import ManageUsers from "../pages/admin/ManageUsers";
import ManageCourses from "../pages/admin/ManageCourses";
import ManageEnrollments from "../pages/admin/ManageEnrollments";
import ManageCategories from "../pages/admin/ManageCategories";
import Analytics from "../pages/admin/Analytics";
import TeacherDashboard from "../pages/teacher/TeacherDashboard";
import MyCourses from "../pages/teacher/MyCourses";
import CourseForm from "../pages/teacher/CourseForm";
import CourseMaterials from "../pages/teacher/CourseMaterials";
import CourseStudents from "../pages/teacher/CourseStudents";
import TeacherAssignments from "../pages/teacher/Assignments";
import AssignmentForm from "../pages/teacher/AssignmentForm";
import Submissions from "../pages/teacher/Submissions";
import Quizzes from "../pages/teacher/Quizzes";
import QuizForm from "../pages/teacher/QuizForm";
import QuizResults from "../pages/teacher/QuizResults";
import StudentPerformance from "../pages/teacher/StudentPerformance";
import StudentDashboard from "../pages/student/StudentDashboard";
import ExploreCourses from "../pages/student/ExploreCourses";
import CourseDetails from "../pages/student/CourseDetails";
import StudentMyCourses from "../pages/student/MyCourses";
import StudentAssignments from "../pages/student/Assignments";
import AssignmentDetails from "../pages/student/AssignmentDetails";
import StudentQuizzes from "../pages/student/Quizzes";
import QuizIntro from "../pages/student/QuizIntro";
import QuizTake from "../pages/student/QuizTake";
import QuizResult from "../pages/student/QuizResult";
import MyProgress from "../pages/student/MyProgress";
import Insights from "../pages/student/Insights";
import Profile from "../pages/common/Profile";
import Notifications from "../pages/common/Notifications";
import ProtectedRoute from "./ProtectedRoute";
import PublicOnlyRoute from "./PublicOnlyRoute";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public pages with navbar and footer */}
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="features" element={<Features />} />
        <Route path="courses" element={<Courses />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Auth pages: hidden from logged-in users */}
      <Route element={<PublicOnlyRoute />}>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* Admin */}
      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route path="admin" element={<DashboardLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="students" element={<ManageUsers key="student" role="student" />} />
          <Route path="teachers" element={<ManageUsers key="teacher" role="teacher" />} />
          <Route path="courses" element={<ManageCourses />} />
          <Route path="enrollments" element={<ManageEnrollments />} />
          <Route path="categories" element={<ManageCategories />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>

      {/* Teacher */}
      <Route element={<ProtectedRoute allowedRoles={["teacher"]} />}>
        <Route path="teacher" element={<DashboardLayout />}>
          <Route index element={<TeacherDashboard />} />
          <Route path="courses" element={<MyCourses />} />
          <Route path="courses/new" element={<CourseForm key="new" />} />
          <Route path="courses/:id/edit" element={<CourseForm key="edit" />} />
          <Route path="courses/:id/materials" element={<CourseMaterials />} />
          <Route path="courses/:id/students" element={<CourseStudents />} />
          <Route path="assignments" element={<TeacherAssignments />} />
          <Route path="assignments/new" element={<AssignmentForm key="new" />} />
          <Route path="assignments/:id/edit" element={<AssignmentForm key="edit" />} />
          <Route path="assignments/:id/submissions" element={<Submissions />} />
          <Route path="quizzes" element={<Quizzes />} />
          <Route path="quizzes/new" element={<QuizForm key="new" />} />
          <Route path="quizzes/:id/edit" element={<QuizForm key="edit" />} />
          <Route path="quizzes/:id/results" element={<QuizResults />} />
          <Route path="performance" element={<StudentPerformance />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>

      {/* Student */}
      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route path="student" element={<DashboardLayout />}>
          <Route index element={<StudentDashboard />} />
          <Route path="explore" element={<ExploreCourses />} />
          <Route path="courses" element={<StudentMyCourses />} />
          <Route path="courses/:id" element={<CourseDetails />} />
          <Route path="assignments" element={<StudentAssignments />} />
          <Route path="assignments/:id" element={<AssignmentDetails />} />
          <Route path="quizzes" element={<StudentQuizzes />} />
          <Route path="quizzes/:id" element={<QuizIntro />} />
          <Route path="quizzes/:id/take" element={<QuizTake />} />
          <Route path="quizzes/:id/result" element={<QuizResult />} />
          <Route path="progress" element={<MyProgress />} />
          <Route path="insights" element={<Insights />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>
    </Routes>
  );
}