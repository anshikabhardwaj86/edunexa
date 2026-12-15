import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, FileDown, Award, User, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatDateTime, dueLabel } from "../../utils/dateUtils";
import openFile from "../../utils/openFile";

const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function SubmissionPanel({ assignment, submission, onSaved }) {
  const [text, setText] = useState(submission?.submissionText || "");
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0); // changing this resets the file input
  const [removeFile, setRemoveFile] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const graded = submission?.status === "graded";
  const pastDue = new Date(assignment.deadline) < new Date();

  const handleOpenOwnFile = async () => {
    try {
      await openFile(`/submissions/${submission.id}/file`, submission.fileName || "submission.pdf");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleFile = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!ALLOWED_TYPES.includes(picked.type)) {
      setError("Choose a PDF or DOCX file.");
      e.target.value = "";
      return;
    }
    if (picked.size > MAX_FILE_SIZE) {
      setError("The file must be 10 MB or smaller.");
      e.target.value = "";
      return;
    }
    setError("");
    setFile(picked);
    setRemoveFile(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const keepsOldFile = submission?.hasFile && !removeFile;
    if (!text.trim() && !file && !keepsOldFile) {
      setError("Write an answer or attach a file.");
      return;
    }

    const body = new FormData();
    body.append("assignmentId", assignment.id);
    body.append("submissionText", text.trim());
    if (file) body.append("file", file);
    if (removeFile && !file) body.append("removeFile", "true");

    setSubmitting(true);
    try {
      const { data } = await api.post("/submissions", body);
      toast.success(submission ? "Submission updated." : "Submitted successfully.");
      setFile(null);
      setFileKey((k) => k + 1);
      setRemoveFile(false);
      onSaved(data.submission);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Graded: show the result and the student's own work (read-only)
  if (graded) {
    const percent = Math.round((submission.marks / assignment.maxMarks) * 100);
    return (
      <section className="space-y-4 rounded-2xl border border-green-200 bg-green-50/40 p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <CheckCircle2 className="text-green-600" size={24} />
          <h2 className="text-lg font-bold text-brand-navy">Graded</h2>
          <span className="ml-auto text-2xl font-extrabold text-brand-navy">
            {submission.marks} <span className="text-base font-semibold text-slate-500">/ {assignment.maxMarks}</span>
            <span className="ml-2 text-base font-semibold text-green-700">({percent}%)</span>
          </span>
        </div>

        {submission.feedback && (
          <div>
            <p className="text-sm font-medium text-slate-700">Teacher feedback</p>
            <p className="mt-1 whitespace-pre-line rounded-xl bg-white p-3 text-sm text-slate-700">{submission.feedback}</p>
          </div>
        )}

        <div className="border-t border-green-100 pt-4">
          <p className="text-sm font-medium text-slate-700">Your submission ({formatDateTime(submission.submittedAt)})</p>
          {submission.submissionText && (
            <p className="mt-1 whitespace-pre-line rounded-xl bg-white p-3 text-sm text-slate-700">{submission.submissionText}</p>
          )}
          {submission.hasFile && (
            <button
              onClick={handleOpenOwnFile}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-brand-navy hover:bg-slate-50"
            >
              <FileDown size={16} /> {submission.fileName || "Open file"}
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-brand-navy">{submission ? "Your submission" : "Submit your work"}</h2>
        {submission && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              submission.isLate ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-brand-royal"
            }`}
          >
            {submission.isLate ? "Submitted late" : "Submitted"} · {formatDateTime(submission.submittedAt)}
          </span>
        )}
      </div>

      {pastDue && (
        <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          The deadline has passed. You can still submit, but it will be marked as late.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor="answer" className="mb-1.5 block text-sm font-medium text-slate-700">Your answer</label>
          <textarea
            id="answer"
            rows={6}
            maxLength={5000}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
            placeholder="Write your answer here (optional if you attach a file)"
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
          />
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">File (optional)</p>

          {submission?.hasFile && !file && (
            <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
              <span className={removeFile ? "text-slate-400 line-through" : "text-slate-700"}>
                {submission.fileName || "Current file"}
              </span>
              <button type="button" onClick={handleOpenOwnFile} className="font-semibold text-brand-royal hover:underline">
                View
              </button>
              <label className="ml-auto flex items-center gap-2 text-slate-700">
                <input type="checkbox" checked={removeFile} onChange={(e) => setRemoveFile(e.target.checked)} />
                Remove
              </label>
            </div>
          )}

          <input
            key={fileKey}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFile}
            className="block text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-brand-royal hover:file:bg-blue-100"
          />
          <p className="mt-1 text-xs text-slate-500">PDF or DOCX, up to 10 MB. A new file replaces the current one.</p>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-brand-royal px-6 py-3 font-semibold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting ? "Saving..." : submission ? "Resubmit" : "Submit"}
        </button>
        {submission && <p className="text-xs text-slate-500">You can change your submission until your teacher grades it.</p>}
      </form>
    </section>
  );
}

export default function AssignmentDetails() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, error: "", assignment: null, submission: null });

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [asg, sub] = await Promise.all([
          api.get(`/assignments/${id}`),
          api.get(`/submissions/mine/${id}`),
        ]);
        if (!cancelled) {
          setState({ loading: false, error: "", assignment: asg.data.assignment, submission: sub.data.submission });
        }
      } catch (err) {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), assignment: null, submission: null });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const { loading, error, assignment, submission } = state;

  const handleOpenAttachment = async () => {
    try {
      await openFile(`/assignments/${assignment.id}/attachment`, assignment.attachmentName || "attachment.pdf");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const pastDue = assignment && new Date(assignment.deadline) < new Date();

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/student/assignments" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to assignments
      </Link>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {assignment && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <p className="text-sm font-semibold text-brand-royal">{assignment.course?.title}</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-brand-navy">{assignment.title}</h1>

            <div className="mt-5 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
              <p className="flex items-center gap-2">
                <CalendarClock size={18} className="text-brand-royal" />
                <span>
                  {formatDateTime(assignment.deadline)}
                  <span
                    className={`ml-2 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      pastDue ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
                    }`}
                  >
                    {dueLabel(assignment.deadline)}
                  </span>
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Award size={18} className="text-brand-royal" /> Maximum marks: {assignment.maxMarks}
              </p>
              <p className="flex items-center gap-2">
                <User size={18} className="text-brand-royal" /> {assignment.teacher?.name}
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-lg font-bold text-brand-navy">Instructions</h2>
            <p className="mt-3 whitespace-pre-line text-slate-700">{assignment.description}</p>

            {assignment.hasAttachment && (
              <button
                onClick={handleOpenAttachment}
                className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-brand-navy hover:bg-slate-50"
              >
                <FileDown size={18} /> {assignment.attachmentName || "Download attachment"}
              </button>
            )}
          </section>

          <SubmissionPanel
            key={submission?.id || "new"}
            assignment={assignment}
            submission={submission}
            onSaved={(saved) => setState((prev) => ({ ...prev, submission: saved }))}
          />
        </div>
      )}
    </div>
  );
}