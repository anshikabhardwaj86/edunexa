import { Link } from "react-router-dom";
import { Clock, BookOpen, ArrowRight } from "lucide-react";

export default function CourseCard({ course }) {
  const Icon = course.icon;
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="flex h-36 items-center justify-center bg-linear-to-br from-brand-navy via-blue-800 to-brand-royal">
        <Icon size={48} className="text-white/90 transition group-hover:scale-110" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold">
          <span className="rounded-full bg-blue-50 px-3 py-1 text-brand-royal">{course.category}</span>
          <span className="text-slate-500">{course.level}</span>
        </div>
        <h3 className="text-lg font-bold text-brand-navy">{course.title}</h3>
        <p className="mt-1 text-sm text-slate-500">By {course.instructor}</p>
        <div className="mt-4 flex items-center gap-4 text-sm text-slate-600">
          <span className="flex items-center gap-1"><Clock size={15} /> {course.duration}</span>
          <span className="flex items-center gap-1"><BookOpen size={15} /> {course.lessons} lessons</span>
        </div>
        <Link
          to="/register"
          className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:gap-2"
        >
          Start learning <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  );
}