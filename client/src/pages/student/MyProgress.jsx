import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import formatDate from "../../utils/formatDate";
import ProgressBar from "../../components/ProgressBar";

const statusFor = (percentage) => {
  if (percentage === 100) return { label: "Completed", style: "bg-green-50 text-green-700" };
  if (percentage === 0) return { label: "Not started", style: "bg-slate-100 text-slate-600" };
  return { label: "In progress", style: "bg-blue-50 text-brand-royal" };
};

export default function MyProgress() {
  const [state, setState] = useState({ loading: true, error: "", enrollments: [] });

  useEffect(() => {
    let cancelled = false;
    api
      .get("/enrollments/my-courses")
      .then(({ data }) => {
        if (cancelled) return;
        // Most recent activity first
        const sorted = [...data.enrollments].sort((a, b) => new Date(b.lastActivity) - new Date(a.lastActivity));
        setState({ loading: false, error: "", enrollments: sorted });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), enrollments: [] });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { loading, error, enrollments } = state;

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">My progress</h1>
      <p className="mb-6 mt-1 text-slate-600">Your learning history across all your courses.</p>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {!loading && !error && enrollments.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-semibold text-brand-navy">Nothing to show yet.</p>
          <Link to="/student/explore" className="mt-3 inline-block text-sm font-semibold text-brand-royal hover:underline">
            Enroll in your first course
          </Link>
        </div>
      )}

      {enrollments.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Course</th>
                <th className="px-4 py-3 font-semibold">Enrolled</th>
                <th className="px-4 py-3 font-semibold">Materials</th>
                <th className="w-48 px-4 py-3 font-semibold">Progress</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Last activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enrollments.map((e) => {
                const status = statusFor(e.completionPercentage);
                return (
                  <tr key={e.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <Link to={`/student/courses/${e.course.id}`} className="font-semibold text-brand-navy hover:text-brand-royal">
                        {e.course.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(e.enrolledAt)}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {e.completedCount} of {e.course.materialCount}
                    </td>
                    <td className="px-4 py-3">
                      <ProgressBar value={e.completionPercentage} />
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.style}`}>{status.label}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(e.lastActivity)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}