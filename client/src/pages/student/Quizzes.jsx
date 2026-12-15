import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Timer, ListChecks } from "lucide-react";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";

function StatusChip({ result }) {
  let label = "Not attempted";
  let style = "bg-amber-50 text-amber-700";

  if (result?.status === "in_progress") {
    label = "In progress";
    style = "bg-blue-50 text-brand-royal";
  } else if (result?.status === "completed") {
    label = `Score: ${result.score}/${result.totalMarks}`;
    style = "bg-green-50 text-green-700";
  } else if (result?.status === "expired") {
    label = "Time ran out";
    style = "bg-red-50 text-red-700";
  }

  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>{label}</span>;
}

export default function StudentQuizzes() {
  const [state, setState] = useState({ loading: true, error: "", quizzes: [] });

  useEffect(() => {
    let cancelled = false;
    api
      .get("/quizzes", { params: { limit: 100 } })
      .then(({ data }) => {
        if (!cancelled) setState({ loading: false, error: "", quizzes: data.quizzes });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), quizzes: [] });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { loading, error, quizzes } = state;

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Quizzes</h1>
      <p className="mb-6 mt-1 text-slate-600">Timed quizzes from the courses you are enrolled in.</p>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {!loading && !error && quizzes.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-semibold text-brand-navy">No quizzes yet.</p>
          <p className="mt-1 text-sm text-slate-500">
            Quizzes from your enrolled courses will appear here.{" "}
            <Link to="/student/explore" className="font-semibold text-brand-royal hover:underline">Explore courses</Link>
          </p>
        </div>
      )}

      {quizzes.length > 0 && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {quizzes.map((q) => (
            <li key={q.id}>
              <Link to={`/student/quizzes/${q.id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50">
                <span className="shrink-0 rounded-xl bg-blue-50 p-2.5 text-brand-royal">
                  <ListChecks size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-brand-navy">{q.title}</p>
                  <p className="truncate text-sm text-slate-500">{q.course?.title}</p>
                </div>
                <div className="shrink-0 space-y-1 text-right">
                  <p className="flex items-center justify-end gap-1 text-sm text-slate-600">
                    <Timer size={14} /> {q.duration} min · {q.questionCount} questions
                  </p>
                  <StatusChip result={q.myResult} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}