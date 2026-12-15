import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatDateTime } from "../../utils/dateUtils";

const statusStyles = {
  completed: "bg-green-50 text-green-700",
  in_progress: "bg-blue-50 text-brand-royal",
  expired: "bg-red-50 text-red-700",
};
const statusLabels = { completed: "Completed", in_progress: "In progress", expired: "Time ran out" };

const show = (value) => (value === null ? "-" : `${value}%`);

export default function QuizResults() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, error: "", data: null });

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/quizzes/${id}/results`)
      .then(({ data }) => {
        if (!cancelled) setState({ loading: false, error: "", data });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), data: null });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const { loading, error, data } = state;
  const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

  return (
    <div>
      <Link to="/teacher/quizzes" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to quizzes
      </Link>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {data && (
        <>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">{data.quiz.title}</h1>
          <p className="mt-1 text-slate-600">
            {data.quiz.course?.title} · {data.quiz.questionCount} questions · {data.quiz.totalMarks} marks · {data.quiz.duration} min
          </p>

          <div className="my-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className={card}>
              <p className="text-sm font-medium text-slate-500">Completed</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">
                {data.stats.attempted} <span className="text-base font-semibold text-slate-400">of {data.enrolled}</span>
              </p>
            </div>
            <div className={card}>
              <p className="text-sm font-medium text-slate-500">Average score</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{show(data.stats.average)}</p>
            </div>
            <div className={card}>
              <p className="text-sm font-medium text-slate-500">Highest score</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{show(data.stats.highest)}</p>
            </div>
            <div className={card}>
              <p className="text-sm font-medium text-slate-500">Lowest score</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{show(data.stats.lowest)}</p>
            </div>
          </div>

          {data.results.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-slate-500">
              No students have attempted this quiz yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Score</th>
                    <th className="px-4 py-3 font-semibold">Percentage</th>
                    <th className="px-4 py-3 font-semibold">Finished</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.results.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-brand-navy">{r.student.name}</p>
                        <p className="text-xs text-slate-500">{r.student.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[r.status]}`}>
                          {statusLabels[r.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {r.status === "in_progress" ? "-" : `${r.score} / ${r.totalMarks}`}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{r.status === "in_progress" ? "-" : `${r.percentage}%`}</td>
                      <td className="px-4 py-3 text-slate-600">{r.attemptedAt ? formatDateTime(r.attemptedAt) : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data.notAttempted.length > 0 && (
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-brand-navy">Not attempted yet ({data.notAttempted.length})</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {data.notAttempted.map((s) => (
                  <li key={s.id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    <span className="font-semibold text-brand-navy">{s.name}</span>
                    <span className="ml-2 text-slate-500">{s.email}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}