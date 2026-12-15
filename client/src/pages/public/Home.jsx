import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import HeroIllustration from "../../components/HeroIllustration";
import SectionHeading from "../../components/SectionHeading";
import PublicCourseCard from "../../components/PublicCourseCard";
import api from "../../services/api";
import { whyChoose, features, testimonials } from "../../utils/siteData";

export default function Home() {
  const [loaded, setLoaded] = useState(false);
  const [stats, setStats] = useState(null);
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      api.get("/public/stats"),
      api.get("/public/courses", { params: { limit: 3 } }),
    ]).then(([statsResult, coursesResult]) => {
      if (cancelled) return;
      setStats(statsResult.status === "fulfilled" ? statsResult.value.data.stats : null);
      setCourses(coursesResult.status === "fulfilled" ? coursesResult.value.data.courses : []);
      setLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const statItems = stats
    ? [
        { value: stats.students, label: "Registered students" },
        { value: stats.teachers, label: "Teachers" },
        { value: stats.courses, label: "Courses" },
        { value: stats.enrollments, label: "Enrollments" },
      ]
    : [];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-linear-to-br from-blue-50 via-white to-blue-100/60">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-block rounded-full bg-blue-100 px-4 py-1.5 text-sm font-semibold text-brand-royal">
              AI-Powered Learning Management System
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-brand-navy sm:text-5xl lg:text-6xl">
              Transform the Way You <span className="text-brand-royal">Learn.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              EduNexa brings courses, study materials, assignments and quizzes into one platform,
              with progress tracking and personalised course suggestions to keep you moving forward.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/courses" className="inline-flex items-center gap-2 rounded-xl bg-brand-royal px-6 py-3 font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700">
                Explore Courses <ArrowRight size={18} />
              </Link>
              <Link to="/register" className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-brand-navy transition hover:border-brand-royal hover:text-brand-royal">
                Join EduNexa
              </Link>
            </div>
          </div>
          <HeroIllustration />
        </div>
      </section>

      {/* STATS: real numbers from the database */}
      {(!loaded || stats) && (
        <section className="bg-brand-navy">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-4 lg:px-8">
            {(loaded ? statItems : [1, 2, 3, 4].map((n) => ({ value: null, label: "", key: n }))).map((s, i) => (
              <div key={s.label || s.key || i} className="text-center">
                <p className="text-4xl font-extrabold text-white">
                  {s.value === null ? "..." : s.value.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-sm text-blue-200">{s.label || "\u00A0"}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FEATURED COURSES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Featured courses"
          title="Start with our newest courses"
          subtitle="Fresh courses from our teachers across development, data and design."
        />

        {loaded && courses.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 py-12 text-center text-slate-500">
            Courses will appear here as soon as teachers publish them.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <PublicCourseCard key={course.id} course={course} />
            ))}
          </div>
        )}

        <div className="mt-10 text-center">
          <Link to="/courses" className="inline-flex items-center gap-2 font-semibold text-brand-royal hover:gap-3">
            View all courses <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* WHY CHOOSE */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Why choose EduNexa" title="Everything you need to learn in one place" />
          <div className="grid gap-6 md:grid-cols-2">
            {whyChoose.map((item) => (
              <div key={item.title} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <CheckCircle2 className="mt-1 shrink-0 text-brand-royal" size={24} />
                <div>
                  <h3 className="text-lg font-bold text-brand-navy">{item.title}</h3>
                  <p className="mt-1 text-slate-600">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="Features" title="Tools that support every step of learning" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-brand-royal/40 hover:shadow-lg">
              <span className="inline-flex rounded-xl bg-blue-50 p-3 text-brand-royal">
                <Icon size={24} />
              </span>
              <h3 className="mt-4 text-lg font-bold text-brand-navy">{title}</h3>
              <p className="mt-1 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS (placeholder feedback) */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Testimonials" title="What learners say" />
          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.name} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <blockquote className="text-slate-700">“{t.text}”</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-royal font-bold text-white">
                    {t.name.charAt(0)}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-brand-navy">{t.name}</span>
                    <span className="block text-xs text-slate-500">{t.role}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-slate-400">Sample feedback shown for demonstration.</p>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-linear-to-br from-brand-navy via-blue-900 to-brand-royal px-8 py-14 text-center shadow-xl">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">Ready to learn smarter?</h2>
          <p className="mx-auto mt-3 max-w-xl text-blue-100">
            Create your free EduNexa account and start your first course today.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/register" className="rounded-xl bg-white px-6 py-3 font-semibold text-brand-navy transition hover:bg-blue-50">
              Get Started
            </Link>
            <Link to="/courses" className="rounded-xl border border-white/40 px-6 py-3 font-semibold text-white transition hover:bg-white/10">
              Browse Courses
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}