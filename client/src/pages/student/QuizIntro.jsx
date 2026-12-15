import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Timer, ListChecks, Award } from "lucide-react";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import Modal from "../../components/Modal";

export default function QuizIntro() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: "", quiz: null });
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/quizzes/${id}`)
      .then(({ data }) => {
        if (!cancelled) setState({ loading: false, error: "", quiz: data.quiz });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), quiz: null });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const { loading, error, quiz } = state;
  const status = quiz?.myResult?.status;

  const rules = quiz
    ? [
        `You have ${quiz.duration} minute(s). The timer starts when you press Start and cannot be paused, even if you close the page.`,
        "You can attempt this quiz only once.",
        "Your answers are submitted automatically when the time runs out.",
        "Your selections are saved only when you submit, so do not refresh the page.",
      ]
    : [];

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/student/quizzes" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to quizzes
      </Link>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {quiz && (
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div>
            <p className="text-sm font-semibold text-brand-royal">{quiz.course?.title}</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-brand-navy">{quiz.title}</h1>
            {quiz.description && <p className="mt-2 text-slate-600">{quiz.description}</p>}
          </div>

          <div className="grid gap-3 text-sm text-slate-700 sm:grid-cols-3">
            <p className="flex items-center gap-2"><Timer size={18} className="text-brand-royal" /> {quiz.duration} minutes</p>
            <p className="flex items-center gap-2"><ListChecks size={18} className="text-brand-royal" /> {quiz.questionCount} questions</p>
            <p className="flex items-center gap-2"><Award size={18} className="text-brand-royal" /> {quiz.totalMarks} marks</p>
          </div>

          {!status && (
            <>
              <ul className="list-disc space-y-1.5 rounded-xl bg-slate-50 py-4 pl-8 pr-4 text-sm text-slate-700">
                {rules.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <button
                onClick={() => setConfirmOpen(true)}
                className="w-full rounded-xl bg-brand-royal px-6 py-3 font-semibold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700"
              >
                Start quiz
              </button>
            </>
          )}

          {status === "in_progress" && (
            <>
              <p className="rounded-xl bg-blue-50 p-4 text-sm text-brand-royal">
                You have already started this quiz. The timer is still running.
              </p>
              <button
                onClick={() => navigate(`/student/quizzes/${id}/take`)}
                className="w-full rounded-xl bg-brand-royal px-6 py-3 font-semibold text-white hover:bg-blue-700"
              >
                Resume quiz
              </button>
            </>
          )}

          {(status === "completed" || status === "expired") && (
            <>
              <p className="rounded-xl bg-green-50 p-4 text-sm text-green-800">
                {status === "completed"
                  ? `You completed this quiz and scored ${quiz.myResult.score} out of ${quiz.myResult.totalMarks}.`
                  : "Time ran out before you submitted, so this attempt scored 0."}
              </p>
              <Link
                to={`/student/quizzes/${id}/result`}
                className="block w-full rounded-xl bg-brand-royal px-6 py-3 text-center font-semibold text-white hover:bg-blue-700"
              >
                View result and review
              </Link>
            </>
          )}
        </div>
      )}

      {confirmOpen && (
        <Modal title="Start the quiz now?" onClose={() => setConfirmOpen(false)}>
          <p className="text-slate-600">
            The {quiz.duration}-minute timer starts immediately and cannot be paused. You can attempt this quiz only once.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setConfirmOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Not yet
            </button>
            <button
              onClick={() => navigate(`/student/quizzes/${id}/take`)}
              className="rounded-lg bg-brand-royal px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Start now
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}