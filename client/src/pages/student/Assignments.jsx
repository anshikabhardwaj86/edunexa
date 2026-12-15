import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardCheck, Paperclip } from "lucide-react";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatDateTime, dueLabel } from "../../utils/dateUtils";

function StatusChip({ assignment, pastDue }) {
  const s = assignment.mySubmission;
  let label;
  let style;

  if (!s) {
    label = "Not submitted";
    style = pastDue ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700";
  } else if (s.status === "graded") {
    label = `Graded: ${s.marks}/${assignment.maxMarks}`;
    style = "bg-green-50 text-green-700";
  } else if (s.isLate) {
    label = "Submitted late";
    style = "bg-amber-50 text-amber-700";
  } else {
    label = "Submitted";
    style = "bg-blue-50 text-brand-royal";
  }

  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>{label}</span>;
}

function AssignmentRow({ assignment, pastDue }) {
  return (
    <li>
      <Link
        to={`/student/assignments/${assignment.id}`}
        className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50"
      >
        <span className="shrink-0 rounded-xl bg-blue-50 p-2.5 text-brand-royal">
          <ClipboardCheck size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 truncate font-semibold text-brand-navy">
            {assignment.title}
            {assignment.hasAttachment && <Paperclip size={14} className="shrink-0 text-slate-400" />}
          </p>
          <p className="truncate text-sm text-slate-500">{assignment.course?.title}</p>
        </div>
        <div className="shrink-0 space-y-1 text-right">
          <p className="text-sm text-slate-700">{formatDateTime(assignment.deadline)}</p>
          <p className="text-xs text-slate-500">{dueLabel(assignment.deadline)}</p>
          <StatusChip assignment={assignment} pastDue={pastDue} />
        </div>
      </Link>
    </li>
  );
}

export default function StudentAssignments() {
  const [state, setState] = useState({ loading: true, error: "", assignments: [] });

  useEffect(() => {
    let cancelled = false;
    api
      .get("/assignments", { params: { limit: 100 } })
      .then(({ data }) => {
        if (!cancelled) setState({ loading: false, error: "", assignments: data.assignments });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), assignments: [] });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { loading, error, assignments } = state;
  const now = new Date();
  const upcoming = assignments.filter((a) => new Date(a.deadline) >= now); // soonest first
  const past = assignments.filter((a) => new Date(a.deadline) < now).reverse(); // most recent first

  const listClass = "divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm";

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Assignments</h1>
      <p className="mb-6 mt-1 text-slate-600">Assignments from the courses you are enrolled in.</p>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {!loading && !error && assignments.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-semibold text-brand-navy">No assignments yet.</p>
          <p className="mt-1 text-sm text-slate-500">
            Assignments from your enrolled courses will appear here.{" "}
            <Link to="/student/explore" className="font-semibold text-brand-royal hover:underline">Explore courses</Link>
          </p>
        </div>
      )}

      {upcoming.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-bold text-brand-navy">Upcoming ({upcoming.length})</h2>
          <ul className={listClass}>
            {upcoming.map((a) => (
              <AssignmentRow key={a.id} assignment={a} pastDue={false} />
            ))}
          </ul>
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-brand-navy">Past deadline ({past.length})</h2>
          <ul className={listClass}>
            {past.map((a) => (
              <AssignmentRow key={a.id} assignment={a} pastDue />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}