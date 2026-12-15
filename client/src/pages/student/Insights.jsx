import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { TrendingUp, Timer, ClipboardCheck, FileWarning, ArrowRight, FileText, Video, CheckCircle2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import { difficultyStyles } from "../../utils/courseStyles";
import StatCard from "../../components/StatCard";
import ProgressBar from "../../components/ProgressBar";
import CourseThumbnail from "../../components/CourseThumbnail";
import PreferencesForm from "../../components/PreferencesForm";

const show = (value) => (value === null ? "-" : `${value}%`);

const typeStyles = {
  quiz: "bg-blue-50 text-brand-royal",
  assignment: "bg-amber-50 text-amber-700",
  overdue: "bg-red-50 text-red-700",
  progress: "bg-slate-100 text-slate-700",
};
const typeLabels = { quiz: "Quiz", assignment: "Assignment", overdue: "Overdue", progress: "Progress" };

export default function Insights() {
  const [state, setState] = useState({ loading: true, error: "", perf: null, rec: null, categories: [] });

  const load = useCallback(async () => {
    try {
      const [perf, rec, cats] = await Promise.all([
        api.get("/analytics/student/performance"),
        api.get("/recommendations"),
        api.get("/categories"),
      ]);
      setState({ loading: false, error: "", perf: perf.data, rec: rec.data, categories: cats.data.categories });
    } catch (err) {
      setState({ loading: false, error: getErrorMessage(err), perf: null, rec: null, categories: [] });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // After saving preferences, only the recommendations need refreshing
  const reloadRecommendations = async () => {
    try {
      const { data } = await api.get("/recommendations");
      setState((prev) => ({ ...prev, rec: data }));
    } catch {
      /* keep showing the previous suggestions */
    }
  };

  const { loading, error, perf, rec, categories } = state;

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-700">{error}</p>
        <button
          onClick={() => {
            setState((prev) => ({ ...prev, loading: true, error: "" }));
            load();
          }}
          className="mt-3 text-sm font-semibold text-brand-royal hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const o = perf.overview;
  const noData = o.quizzesTaken === 0 && o.assignmentsGraded === 0;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Insights</h1>
        <p className="mt-1 text-slate-600">Your performance across courses, and what to learn next.</p>
      </div>

      {/* PERFORMANCE */}
      <section className="space-y-6">
        <h2 className="text-xl font-bold text-brand-navy">Your performance</h2>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={TrendingUp} label="Course completion" value={`${o.averageProgress}%`} hint={`${o.completedCourses} of ${o.enrolled} courses completed`} />
          <StatCard icon={Timer} label="Quiz average" value={show(o.quizAverage)} hint={`${o.quizzesTaken} quiz(zes) taken`} />
          <StatCard icon={ClipboardCheck} label="Assignment average" value={show(o.assignmentAverage)} hint={`${o.assignmentsGraded} graded`} />
          <StatCard icon={FileWarning} label="Overdue assignments" value={o.overdueCount} hint={o.overdueCount > 0 ? "Not submitted yet" : "Nothing overdue"} />
        </div>

        {o.enrolled === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
            Enroll in a course to start seeing your performance here.{" "}
            <Link to="/student/explore" className="font-semibold text-brand-royal hover:underline">Explore courses</Link>
          </p>
        )}

        {o.enrolled > 0 && noData && (
          <p className="rounded-xl bg-blue-50 p-4 text-sm text-brand-royal">
            Not much data yet. Take a quiz or get an assignment graded, and your strengths and weak spots will appear here.
          </p>
        )}

        {perf.quizScores.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-bold text-brand-navy">Recent quiz scores</h3>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perf.quizScores}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} unit="%" />
                  <Tooltip
                    formatter={(value) => [`${value}%`, "Score"]}
                    labelFormatter={(label, items) => items?.[0]?.payload?.fullTitle || label}
                  />
                  <Bar dataKey="percentage" name="Score" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {perf.courses.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="w-44 px-4 py-3 font-semibold">Progress</th>
                  <th className="px-4 py-3 font-semibold">Quiz avg</th>
                  <th className="px-4 py-3 font-semibold">Assignment avg</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {perf.courses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <Link to={`/student/courses/${c.id}`} className="font-semibold text-brand-navy hover:text-brand-royal">
                        {c.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3"><ProgressBar value={c.progress} /></td>
                    <td className="px-4 py-3 text-slate-700">{show(c.quizAverage)}</td>
                    <td className="px-4 py-3 text-slate-700">{show(c.assignmentAverage)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c.needsAttention ? "bg-amber-50 text-amber-700" : "bg-green-50 text-green-700"}`}>
                        {c.needsAttention ? "Needs attention" : "On track"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* IMPROVEMENT */}
      {o.enrolled > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-brand-navy">Areas needing improvement</h2>

          {perf.weakAreas.length === 0 ? (
            <p className="flex items-center gap-2 rounded-2xl border border-green-200 bg-green-50 p-5 text-green-800">
              <CheckCircle2 size={20} /> Nothing to worry about right now. Scores below {perf.thresholds.weakScore}% and overdue work will show up here.
            </p>
          ) : (
            <ul className="space-y-3">
              {perf.weakAreas.map((w, i) => (
                <li key={`${w.type}-${i}`} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${typeStyles[w.type]}`}>{typeLabels[w.type]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-700">{w.message}</p>
                    <p className="text-xs text-slate-500">{w.courseTitle}</p>
                  </div>
                  <Link to={w.link} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
                    Open <ArrowRight size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {perf.revisit.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-bold text-brand-navy">Materials to revisit</h3>
              <p className="text-sm text-slate-500">Unfinished materials in courses where your scores are low.</p>
              <div className="mt-4 space-y-4">
                {perf.revisit.map((r) => (
                  <div key={r.courseId}>
                    <Link to={`/student/courses/${r.courseId}`} className="text-sm font-semibold text-brand-royal hover:underline">
                      {r.courseTitle}
                    </Link>
                    <ul className="mt-1 space-y-1">
                      {r.materials.map((m) => (
                        <li key={m.id} className="flex items-center gap-2 text-sm text-slate-700">
                          {m.type === "pdf" ? <FileText size={15} className="text-slate-400" /> : <Video size={15} className="text-slate-400" />}
                          {m.title}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* NEXT UP */}
      {perf.nextUp.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-brand-navy">Next up</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {perf.nextUp.map((n) => (
              <li key={n.courseId}>
                <Link
                  to={`/student/courses/${n.courseId}`}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-royal/40"
                >
                  <span className="rounded-xl bg-blue-50 p-2.5 text-brand-royal">
                    {n.type === "pdf" ? <FileText size={18} /> : <Video size={18} />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-brand-navy">{n.materialTitle}</p>
                    <p className="truncate text-xs text-slate-500">{n.courseTitle}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* RECOMMENDATIONS */}
      <section className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-brand-navy">Recommended courses</h2>
          <p className="mt-1 text-sm text-slate-600">
            Suggested for the <span className="font-semibold capitalize">{rec.targetLevel.level}</span> level, based on {rec.targetLevel.source}.
          </p>
        </div>

        {rec.recommendations.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
            No other courses to suggest right now. You are enrolled in everything available.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {rec.recommendations.map((c) => (
              <article key={c.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <CourseThumbnail src={c.thumbnail} alt={c.title} className="h-36 w-full" />
                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-brand-royal">{c.category?.name || "Uncategorised"}</span>
                    <span className={`rounded-full px-3 py-1 capitalize ${difficultyStyles[c.difficulty]}`}>{c.difficulty}</span>
                  </div>
                  <h3 className="line-clamp-2 font-bold text-brand-navy">{c.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">By {c.teacher?.name || "Unknown"}</p>

                  <ul className="mt-3 space-y-1">
                    {c.reasons.map((r) => (
                      <li key={r} className="flex items-start gap-1.5 text-xs text-slate-600">
                        <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-green-600" /> {r}
                      </li>
                    ))}
                  </ul>

                  <Link
                    to={`/student/courses/${c.id}`}
                    className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-brand-royal hover:gap-2"
                  >
                    View course <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        <PreferencesForm
          key={`${rec.preferences.preferredLevel}-${rec.preferences.interests.join(",")}`}
          categories={categories}
          preferences={rec.preferences}
          onSaved={reloadRecommendations}
        />

        <details className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700 shadow-sm">
          <summary className="cursor-pointer font-semibold text-brand-navy">How are these chosen?</summary>
          <p className="mt-3">
            This is a <span className="font-semibold">rule-based system</span>. It does not use machine learning. Each course you
            have not joined gets points from simple rules, and the highest scores are shown with the reasons.
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            <li>+{rec.rules.interest}: the course is in a category you chose as an interest</li>
            <li>+{rec.rules.sameCategory}: same category as a course you are taking (+{rec.rules.completedInCategory} more if you finished one)</li>
            <li>+{rec.rules.levelFit}: the course matches your target level; {rec.rules.tooHard} if it is harder than that level</li>
            <li>+{rec.rules.weakArea}: a category where your scores are below {rec.thresholds.weakScore}% (and the course is not above your level)</li>
            <li>Up to +{rec.rules.popularityMax}: more students enrolled (1 point per 2 students)</li>
          </ul>
        </details>
      </section>
    </div>
  );
}