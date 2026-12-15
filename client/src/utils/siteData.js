import { Video, FileText, ClipboardCheck, BarChart3, Users, Sparkles } from "lucide-react";

export const navLinks = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Courses", to: "/courses" },
  { label: "Features", to: "/features" },
  { label: "Contact", to: "/contact" },
];

export const whyChoose = [
  { title: "Structured learning paths", text: "Courses are organised into clear materials, assignments and quizzes so you always know what to do next." },
  { title: "Instant quiz feedback", text: "Multiple-choice quizzes are graded automatically, so you see your score the moment you finish." },
  { title: "Progress you can see", text: "Track completion percentage, assignment marks and quiz results for every course in one place." },
  { title: "Built for three roles", text: "Admins, teachers and students each get a focused dashboard with only the tools they need." },
];

export const features = [
  { icon: Video, title: "Video lectures", text: "Watch lectures through links added by your teachers." },
  { icon: FileText, title: "PDF notes and materials", text: "Download study notes and resources for every course." },
  { icon: ClipboardCheck, title: "Assignments", text: "Submit work before the deadline and receive marks and feedback." },
  { icon: Sparkles, title: "Quizzes", text: "Attempt timed multiple-choice quizzes with automatic evaluation." },
  { icon: BarChart3, title: "Analytics", text: "Dashboards with charts built from your real learning data." },
  { icon: Users, title: "Role-based access", text: "Separate admin, teacher and student experiences." },
];

export const roleFeatures = [
  { role: "Admin", items: ["Manage students, teachers and courses", "Manage categories and enrollments", "Platform-wide analytics and reports", "Manage all user accounts"] },
  { role: "Teacher", items: ["Create and manage your own courses", "Upload PDF notes and add video links", "Create assignments and quizzes", "Grade submissions and track performance"] },
  { role: "Student", items: ["Browse, search and enroll in courses", "Access materials and video lectures", "Submit assignments and attempt quizzes", "Track progress and get course suggestions"] },
];

// PLACEHOLDER feedback for the demo. Replace with real feedback before sharing the site publicly.
export const testimonials = [
  { name: "Priya Singh", role: "B.Tech Student", text: "Having notes, assignments and quizzes for each course in one place made it much easier to stay organised." },
  { name: "Aditya Nair", role: "Self-paced Learner", text: "The progress tracking showed me exactly which topics I needed to revisit before my exams." },
  { name: "Meera Joshi", role: "Teacher", text: "Creating a quiz and seeing student results afterwards takes minutes instead of hours." },
];