import { Link } from "react-router-dom";
import { Clock, FileText, ArrowRight } from "lucide-react";
import CourseThumbnail from "./CourseThumbnail";
import ProgressBar from "./ProgressBar";
import { difficultyStyles } from "../utils/courseStyles";

// progress: a number (0-100) to show a progress bar, or undefined to hide it
export default function StudentCourseCard({ course, progress, enrolled = false, actionLabel = "View course" }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <CourseThumbnail src={course.thumbnail} alt={course.title} className="h-40 w-full" />

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-blue-50 px-3 py-1 text-brand-royal">
            {course.category?.name || "Uncategorised"}
          </span>
          <span className={`rounded-full px-3 py-1 capitalize ${difficultyStyles[course.difficulty]}`}>
            {course.difficulty}
          </span>
          {enrolled && <span className="rounded-full bg-green-50 px-3 py-1 text-green-700">Enrolled</span>}
        </div>

        <h3 className="line-clamp-2 text-lg font-bold text-brand-navy">{course.title}</h3>
        <p className="mt-1 text-sm text-slate-500">By {course.teacher?.name || "Unknown"}</p>

        <div className="mt-3 flex items-center gap-4 text-sm text-slate-600">
          {course.duration && (
            <span className="flex items-center gap-1">
              <Clock size={15} /> {course.duration}
            </span>
          )}
          <span className="flex items-center gap-1">
            <FileText size={15} /> {course.materialCount} materials
          </span>
        </div>

        {progress !== undefined && (
          <div className="mt-4">
            <ProgressBar value={progress} />
          </div>
        )}

        <Link
          to={`/student/courses/${course.id}`}
          className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-brand-royal hover:gap-2"
        >
          {actionLabel} <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  );
}