import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Timer } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import Modal from "../../components/Modal";

const formatTime = (total) => {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

export default function QuizTake() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [state, setState] = useState({ phase: "loading", error: "", status: 0, quiz: null, questions: [] });
  const [answers, setAnswers] = useState({}); // { questionId: selectedIndex }
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const startedRef = useRef(false);
  const endAtRef = useRef(0);
  const answersRef = useRef({});
  const submittingRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Start the attempt, or resume one that is still running
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    api
      .post(`/quizzes/${id}/start`)
      .then(({ data }) => {
        endAtRef.current = Date.now() + data.attempt.remainingSeconds * 1000;
        setSecondsLeft(data.attempt.remainingSeconds);
        setState({ phase: "ready", error: "", status: 200, quiz: data.quiz, questions: data.questions });
      })
      .catch((err) => {
        setState({
          phase: "error",
          error: getErrorMessage(err),
          status: err.response?.status || 0,
          quiz: null,
          questions: [],
        });
      });
  }, [id]);

  const submit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setConfirmOpen(false);

    const payload = Object.entries(answersRef.current).map(([questionId, selectedIndex]) => ({
      questionId,
      selectedIndex,
    }));

    try {
      await api.post(`/quizzes/${id}/submit`, { answers: payload });
      navigate(`/student/quizzes/${id}/result`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (err.response?.status === 409) {
        // The attempt is already closed (time is up, or it was submitted): show the result page
        navigate(`/student/quizzes/${id}/result`, { replace: true });
      } else {
        submittingRef.current = false;
        setSubmitting(false);
      }
    }
  }, [id, navigate]);

  // Countdown. Time is calculated from a fixed end time, so it stays correct even if the tab is throttled.
  useEffect(() => {
    if (state.phase !== "ready") return;

    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        clearInterval(timer);
        submit(); // time is up: send whatever has been answered
      }
    }, 500);

    return () => clearInterval(timer);
  }, [state.phase, submit]);

  // Warn before the page is refreshed or closed
  useEffect(() => {
    if (state.phase !== "ready") return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state.phase]);

  const { phase, error, status, quiz, questions } = state;

  if (phase === "loading") {
    return (
      <div className="flex justify-center py-24">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="font-semibold text-brand-navy">{error}</p>
        <div className="mt-4 flex justify-center gap-4 text-sm font-semibold text-brand-royal">
          {status === 409 && (
            <Link to={`/student/quizzes/${id}/result`} className="hover:underline">View result</Link>
          )}
          <Link to="/student/quizzes" className="hover:underline">Back to quizzes</Link>
        </div>
      </div>
    );
  }

  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;
  const unanswered = questions.length - answeredCount;
  const lowTime = secondsLeft !== null && secondsLeft <= 60;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="sticky top-16 z-10 -mx-4 mb-6 flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:bg-white sm:px-5">
        <div className="min-w-0">
          <p className="truncate font-bold text-brand-navy">{quiz.title}</p>
          <p className="text-xs text-slate-500">
            Answered {answeredCount} of {questions.length}
          </p>
        </div>
        <div
          className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 font-mono text-lg font-bold ${
            lowTime ? "bg-red-50 text-red-600" : "bg-blue-50 text-brand-royal"
          }`}
          role="timer"
          aria-label="Time remaining"
        >
          <Timer size={18} /> {formatTime(secondsLeft ?? 0)}
        </div>
      </div>

      <ol className="space-y-5">
        {questions.map((q, qi) => (
          <li key={q.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <p className="font-semibold text-brand-navy">
                {qi + 1}. {q.text}
              </p>
              <span className="shrink-0 text-xs text-slate-500">{q.marks} mark(s)</span>
            </div>

            <div className="mt-4 space-y-2" role="radiogroup" aria-label={`Question ${qi + 1}`}>
              {q.options.map((option, oi) => {
                const selected = answers[q.id] === oi;
                return (
                  <label
                    key={oi}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                      selected ? "border-brand-royal bg-blue-50 text-brand-navy" : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={selected}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                      className="h-4 w-4 accent-brand-royal"
                    />
                    {option}
                  </label>
                );
              })}
            </div>

            {answers[q.id] !== undefined && (
              <button
                onClick={() =>
                  setAnswers((prev) => {
                    const next = { ...prev };
                    delete next[q.id];
                    return next;
                  })
                }
                className="mt-3 text-xs font-semibold text-slate-500 hover:text-red-600"
              >
                Clear answer
              </button>
            )}
          </li>
        ))}
      </ol>

      <button
        onClick={() => setConfirmOpen(true)}
        disabled={submitting}
        className="mt-6 w-full rounded-xl bg-brand-royal px-6 py-3 font-semibold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60"
      >
        {submitting ? "Submitting..." : "Submit quiz"}
      </button>

      {confirmOpen && (
        <Modal title="Submit your answers?" onClose={() => setConfirmOpen(false)}>
          <p className="text-slate-600">
            {unanswered > 0
              ? `You have ${unanswered} unanswered question(s). They will score 0.`
              : "You have answered every question."}{" "}
            You cannot change your answers after submitting.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setConfirmOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Keep working
            </button>
            <button
              onClick={submit}
              className="rounded-lg bg-brand-royal px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Submit quiz
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}