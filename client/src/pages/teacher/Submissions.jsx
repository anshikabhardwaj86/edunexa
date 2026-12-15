import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, FileDown } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatDateTime } from "../../utils/dateUtils";
import openFile from "../../utils/openFile";
import Modal from "../../components/Modal";

const statusStyles = {
  submitted: "bg-blue-50 text-brand-royal",
  late: "bg-amber-50 text-amber-700",
  graded: "bg-green-50 text-green-700",
};
const statusLabels = { submitted: "Submitted", late: "Late", graded: "Graded" };

function GradeModal({ submission, maxMarks, onClose, onSaved }) {
  const [marks, setMarks] = useState(submission.marks ?? "");
  const [feedback, setFeedback] = useState(submission.feedback || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleOpenFile = async () => {
    try {
      await openFile(`/submissions/${submission.id}/file`, submission.fileName || "submission.pdf");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const value = Number(marks);
    if (marks === "" || Number.isNaN(value) || value < 0 || value > maxMarks) {
      setError(`Enter marks between 0 and ${maxMarks}.`);
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put(`/submissions/${submission.id}/grade`, {
        marks: value,
        feedback: feedback.trim(),
      });
      toast.success("Grade saved.");
      onSaved(data.submission);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Review: ${submission.student.name}`} onClose={onClose}>
      <p className="text-sm text-slate-500">
        Submitted {formatDateTime(submission.submittedAt)}
        {submission.isLate && <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">Late</span>}
      </p>

      <div className="mt-4">
        <p className="mb-1 text-sm font-medium text-slate-700">Written answer</p>
        {submission.submissionText ? (
          <p className="max-h-48 overflow-y-auto whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
            {submission.submissionText}
          </p>
        ) : (
          <p className="text-sm text-slate-400">No written answer.</p>
        )}
      </div>

      {submission.hasFile && (
        <button
          type="button"
          onClick={handleOpenFile}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-brand-navy hover:bg-slate-50"
        >
          <FileDown size={16} /> {submission.fileName || "Open file"}
        </button>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4 border-t border-slate-100 pt-5">
        <div>
          <label htmlFor="marks" className="mb-1.5 block text-sm font-medium text-slate-700">
            Marks (out of {maxMarks})
          </label>
          <input
            id="marks"
            type="number"
            min={0}
            max={maxMarks}
            step="0.5"
            value={marks}
            onChange={(e) => {
              setMarks(e.target.value);
              setError("");
            }}
            className={`w-full rounded-xl border px-4 py-2.5 outline-none focus:ring-2 ${
              error ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:border-brand-royal focus:ring-brand-royal/20"
            }`}
          />
          {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
        </div>

        <div>
          <label htmlFor="feedback" className="mb-1.5 block text-sm font-medium text-slate-700">Feedback (optional)</label>
          <textarea
            id="feedback"
            rows={3}
            maxLength={1000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
          />
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-royal px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? "Saving..." : submission.status === "graded" ? "Update grade" : "Save grade"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Submissions() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, error: "", data: null });
  const [reviewing, setReviewing] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/submissions/${id}`)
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

  const handleSaved = (updated) => {
    setState((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        submissions: prev.data.submissions.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)),
      },
    }));
    setReviewing(null);
  };

  const submissions = data?.submissions || [];
  const gradedCount = submissions.filter((s) => s.status === "graded").length;

  const statCard = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

  return (
    <div>
      <Link to="/teacher/assignments" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to assignments
      </Link>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {data && (
        <>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">{data.assignment.title}</h1>
          <p className="mt-1 text-slate-600">
            {data.assignment.course.title} · Due {formatDateTime(data.assignment.deadline)} · Max marks {data.assignment.maxMarks}
          </p>

          <div className="my-6 grid gap-4 sm:grid-cols-3">
            <div className={statCard}>
              <p className="text-sm font-medium text-slate-500">Submitted</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">
                {submissions.length} <span className="text-base font-semibold text-slate-400">of {data.enrolled}</span>
              </p>
            </div>
            <div className={statCard}>
              <p className="text-sm font-medium text-slate-500">Graded</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{gradedCount}</p>
            </div>
            <div className={statCard}>
              <p className="text-sm font-medium text-slate-500">Waiting to be graded</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{submissions.length - gradedCount}</p>
            </div>
          </div>

          {submissions.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-slate-500">
              No submissions yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Submitted</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Marks</th>
                    <th className="px-4 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {submissions.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-brand-navy">{s.student.name}</p>
                        <p className="text-xs text-slate-500">{s.student.email}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatDateTime(s.submittedAt)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[s.status]}`}>
                          {statusLabels[s.status]}
                        </span>
                        {s.isLate && s.status === "graded" && (
                          <span className="ml-1 rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">Late</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {s.marks === null ? "-" : `${s.marks} / ${data.assignment.maxMarks}`}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setReviewing(s)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-brand-navy hover:bg-slate-50"
                        >
                          {s.status === "graded" ? "Review" : "Grade"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data.notSubmitted.length > 0 && (
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-brand-navy">Not submitted yet ({data.notSubmitted.length})</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {data.notSubmitted.map((s) => (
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

      {reviewing && (
        <GradeModal
          key={reviewing.id}
          submission={reviewing}
          maxMarks={data.assignment.maxMarks}
          onClose={() => setReviewing(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}