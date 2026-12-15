import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import Logo from "../components/Logo";

const points = [
  "Courses, notes, assignments and quizzes in one place",
  "Automatic quiz grading with instant scores",
  "Track your progress across every course",
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-linear-to-br from-brand-navy via-blue-900 to-brand-royal p-12 text-white lg:flex">
        <Link to="/" aria-label="EduNexa home">
          <Logo theme="light" size={40} />
        </Link>

        <div>
          <h2 className="text-4xl font-extrabold leading-tight">
            Learn Smarter.
            <br />
            Grow Further.
          </h2>
          <ul className="mt-8 space-y-4">
            {points.map((p) => (
              <li key={p} className="flex gap-3 text-blue-100">
                <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-brand-sky" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-blue-200">© {new Date().getFullYear()} EduNexa</p>
      </aside>

      <main className="flex items-center justify-center bg-slate-50 px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" aria-label="EduNexa home" className="mb-8 inline-block lg:hidden">
            <Logo size={36} />
          </Link>

          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">{title}</h1>
          <p className="mt-2 text-slate-600">{subtitle}</p>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            {children}
          </div>

          {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
        </div>
      </main>
    </div>
  );
}