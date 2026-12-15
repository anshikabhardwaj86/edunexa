import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import ProgressBar from "../../components/ProgressBar";

const show = (value) => (value === null ? "-" : `${value}%`);
const shorten = (text, max = 16) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export default function StudentPerformance() {
  const [courseId, setCourseId] = useState("");
  const [state, setState] = useState({ loading: true, error: "", data: null });

  useEffect(() => {
    let cancelled = false;
    api
      .get("/analytics/teacher/performance", { params: { course: courseId || undefined } })
      .then(({ data }) => {
        if (!cancelled) setState({ loading: false, error: "", data });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), data: null });
      });
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  const { loading, error, data } = state;

  const handleCourseChange = (e) => {
    setState((prev) => ({ ...prev, loading: true }));
    setCourseId(e.target.value);
  };

  // One chart showing how the class did on every quiz and assignment
  const chartData = data?.selected
    ? [
        ...data.quizzes.filter((q) => q.average !== null).map((q) => ({ label: shorten(q.title), fullTitle: q.title, average: q.average, kind: "Quiz" })),
        ...data.assignments.filter((a) => a.average !== null).map((a) => ({ label: shorten(a.title), fullTitle: a.title, average: a.average, kind: "Assignment" })),
      ]
    : [];

  const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Student performance</h1>
      <p className="mb-6 mt-1 text-slate-600">See how each student is doing in your courses and who may need help.</p>

      {data && data.courses.length > 0 && (
        <div className="mb-6">
          <label htmlFor="course" className="mb-1.5 block text-sm font-medium text-slate-700">Course</label>
          <select
            id="course"
            value={courseId || data.selected.id}
            onChange={handleCourseChange}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20 md:max-w-md"
          >
            {data.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {!loading && data && data.courses.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-semibold text-brand-navy">You have no courses yet.</p>
          <Link to="/teacher/courses/new" className="mt-2 inline-block text-sm font-semibold text-brand-royal hover:underline">
            Create a course
          </Link>
        </div>
      )}

      {!loading && data && data.selected && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className={card}>
              <p className="text-sm font-medium text-slate-500">Students</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{data.summary.students}</p>
            </div>
            <div className={card}>
              <p className="text-sm font-medium text-slate-500">Average progress</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{show(data.summary.averageProgress)}</p>
            </div>
            <div className={card}>
              <p className="text-sm font-medium text-slate-500">Quiz average</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{show(data.summary.quizAverage)}</p>
            </div>
            <div className={card}>
              <p className="text-sm font-medium text-slate-500">Assignment average</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{show(data.summary.assignmentAverage)}</p>
            </div>
            <div className={card}>
              <p className="text-sm font-medium text-slate-500">Students at risk</p>
              <p className={`mt-1 text-3xl font-extrabold ${data.summary.atRisk > 0 ? "text-red-600" : "text-brand-navy"}`}>
                {data.summary.atRisk}
              </p>
            </div>
          </div>

          {chartData.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-brand-navy">Class average per quiz and assignment</h2>
              <p className="text-sm text-slate-500">
                <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-brand-royal" /> Quiz
                <span className="ml-4 mr-1 inline-block h-2.5 w-2.5 rounded-full bg-brand-navy" /> Assignment
              </p>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} />
                    <YAxis domain={[0, 100]} unit="%" />
                    <Tooltip
                      formatter={(value, name, item) => [`${value}%`, item.payload.kind]}
                      labelFormatter={(label, items) => items?.[0]?.payload?.fullTitle || label}
                    />
                    <Bar dataKey="average" radius={[4, 4, 0, 0]}>
                      {chartData.map((item) => (
                        <Cell key={`${item.kind}-${item.fullTitle}`} fill={item.kind === "Quiz" ? "#2563eb" : "#0b1f4b"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {data.students.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-slate-500">
              No students have enrolled in this course yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="w-44 px-4 py-3 font-semibold">Progress</th>
                    <th className="px-4 py-3 font-semibold">Quizzes</th>
                    <th className="px-4 py-3 font-semibold">Assignments</th>
                    <th className="px-4 py-3 font-semibold">Overdue</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.students.map((s) => (
                    <tr key={s.id} className="align-top hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-brand-navy">{s.name}</p>
                        <p className="text-xs text-slate-500">{s.email}</p>
                      </td>
                      <td className="px-4 py-3"><ProgressBar value={s.progress} /></td>
                      <td className="px-4 py-3 text-slate-700">
                        {show(s.quizAverage)}
                        <span className="block text-xs text-slate-500">{s.quizzesTaken} taken</span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {show(s.assignmentAverage)}
                        <span className="block text-xs text-slate-500">{s.assignmentsSubmitted} submitted</span>
                      </td>
                      <td className={`px-4 py-3 ${s.overdue > 0 ? "font-semibold text-red-600" : "text-slate-700"}`}>{s.overdue}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.atRisk ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
                          {s.atRisk ? "At risk" : "On track"}
                        </span>
                        {s.reasons.length > 0 && (
                          <ul className="mt-1 space-y-0.5 text-xs text-slate-500">
                            {s.reasons.map((r) => (
                              <li key={r}>• {r}</li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="text-xs text-slate-500">
            A student is marked <span className="font-semibold">at risk</span> if their quiz or assignment average is below{" "}
            {data.thresholds.weakScore}%, they have an overdue assignment, or they have completed under {data.thresholds.lowProgress}% of
            the course {data.thresholds.newEnrollmentDays} or more days after enrolling.
          </p>
        </div>
      )}
    </div>
  );
}