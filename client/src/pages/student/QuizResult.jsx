import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatDateTime } from "../../utils/dateUtils";

export default function QuizResult() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, error: "", data: null });

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/quizzes/${id}/my-result`)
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
  const expired = data?.result.status === "expired";

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/student/quizzes" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to quizzes
      </Link>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-center text-red-700">
          <p>{error}</p>
          <Link to={`/student/quizzes/${id}`} className="mt-2 inline-block text-sm font-semibold text-brand-royal hover:underline">
            Go to the quiz
          </Link>
        </div>
      )}

      {data && (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
            <p className="text-sm font-semibold text-brand-royal">{data.quiz.course?.title}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-brand-navy">{data.quiz.title}</h1>

            <p className="mt-6 text-5xl font-extrabold text-brand-navy">
              {data.result.score}
              <span className="text-2xl font-semibold text-slate-400"> / {data.result.totalMarks}</span>
            </p>
            <p
              className={`mt-2 text-lg font-semibold ${
                data.result.percentage >= 50 ? "text-green-600" : "text-red-600"
              }`}
            >
              {data.result.percentage}%
            </p>
            <p className="mt-3 text-sm text-slate-500">Finished {formatDateTime(data.result.attemptedAt)}</p>

            {expired && (
              <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                Time ran out before your answers were submitted, so this attempt scored 0.
              </p>
            )}
          </div>

          <h2 className="mb-3 mt-8 text-lg font-bold text-brand-navy">Review your answers</h2>
          <ol className="space-y-5">
            {data.review.map((q, qi) => (
              <li key={q.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <p className="font-semibold text-brand-navy">
                    {qi + 1}. {q.text}
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      q.correct ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                    }`}
                  >
                    {q.marksAwarded}/{q.marks}
                  </span>
                </div>

                <ul className="mt-4 space-y-2">
                  {q.options.map((option, oi) => {
                    const isCorrect = oi === q.correctIndex;
                    const isChosen = oi === q.selectedIndex;
                    let style = "border-slate-200 text-slate-700";
                    if (isCorrect) style = "border-green-300 bg-green-50 text-green-800";
                    else if (isChosen) style = "border-red-300 bg-red-50 text-red-800";

                    return (
                      <li key={oi} className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${style}`}>
                        {isCorrect ? (
                          <CheckCircle2 size={18} className="shrink-0 text-green-600" />
                        ) : isChosen ? (
                          <XCircle size={18} className="shrink-0 text-red-600" />
                        ) : (
                          <span className="h-[18px] w-[18px] shrink-0" />
                        )}
                        <span className="flex-1">{option}</span>
                        {isChosen && <span className="text-xs font-semibold">Your answer</span>}
                        {isCorrect && !isChosen && <span className="text-xs font-semibold">Correct answer</span>}
                      </li>
                    );
                  })}
                </ul>

                {q.selectedIndex === null && <p className="mt-3 text-sm text-slate-500">You did not answer this question.</p>}

                {q.explanation && (
                  <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                    <span className="font-semibold">Explanation: </span>
                    {q.explanation}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}