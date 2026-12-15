import { Link } from "react-router-dom";
import { Clock, FileText, Users, ArrowRight } from "lucide-react";
import CourseThumbnail from "./CourseThumbnail";
import useAuth from "../hooks/useAuth";
import { difficultyStyles } from "../utils/courseStyles";

export default function PublicCourseCard({ course }) {
  const { user } = useAuth();

  // Visitors are invited to sign up. Students go to the course page. Teachers and admins see no button.
  let action = null;
  if (!user) action = { to: "/register", label: "Sign up to enroll" };
  else if (user.role === "student") action = { to: `/student/courses/${course.id}`, label: "View course" };

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <CourseThumbnail src={course.thumbnail} alt={course.title} className="h-40 w-full" />

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-blue-50 px-3 py-1 text-brand-royal">
            {course.category?.name || "Uncategorised"}
          </span>
          <span className={`rounded-full px-3 py-1 capitalize ${difficultyStyles[course.difficulty]}`}>
            {course.difficulty}
          </span>
        </div>

        <h3 className="line-clamp-2 text-lg font-bold text-brand-navy">{course.title}</h3>
        <p className="mt-1 text-sm text-slate-500">By {course.teacher?.name || "Unknown"}</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
          {course.duration && (
            <span className="flex items-center gap-1">
              <Clock size={15} /> {course.duration}
            </span>
          )}
          <span className="flex items-center gap-1">
            <FileText size={15} /> {course.materialCount} materials
          </span>
          <span className="flex items-center gap-1">
            <Users size={15} /> {course.enrollmentCount} students
          </span>
        </div>

        {action && (
          <Link
            to={action.to}
            className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-brand-royal hover:gap-2"
          >
            {action.label} <ArrowRight size={16} />
          </Link>
        )}
      </div>
    </article>
  );
}