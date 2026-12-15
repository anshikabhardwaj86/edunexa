import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, BarChart3} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import ConfirmDialog from "../../components/ConfirmDialog";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 10;

export default function Quizzes() {
  const [courseFilter, setCourseFilter] = useState("");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [courses, setCourses] = useState([]);
  const [data, setData] = useState({ quizzes: [], total: 0, pages: 1 });
  const [status, setStatus] = useState({ loading: true, error: "" });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/courses", { params: { limit: 50 } })
      .then(({ data: res }) => {
        if (!cancelled) setCourses(res.courses);
      })
      .catch(() => {
        /* the filter just stays empty */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/quizzes", { params: { course: courseFilter || undefined, page, limit: PAGE_SIZE } })
      .then(({ data: res }) => {
        if (cancelled) return;
        setData({ quizzes: res.quizzes, total: res.total, pages: res.pages });
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setStatus({ loading: false, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [courseFilter, page, refreshKey]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/quizzes/${deleteTarget.id}`);
      toast.success("Quiz deleted.");
      setDeleteTarget(null);
      if (data.quizzes.length === 1 && page > 1) setPage(page - 1);
      else setRefreshKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Quizzes</h1>
          <p className="mt-1 text-slate-600">Timed multiple-choice quizzes, graded automatically.</p>
        </div>
        <Link
          to="/teacher/quizzes/new"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-royal px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} /> New quiz
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by course"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20 md:max-w-xs"
          >
            <option value="">All my courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        {status.error && <p className="p-6 text-center text-red-600">{status.error}</p>}

        {status.loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
          </div>
        ) : data.quizzes.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-slate-500">No quizzes yet.</p>
            <Link to="/teacher/quizzes/new" className="mt-2 inline-block text-sm font-semibold text-brand-royal hover:underline">
              Create your first quiz
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Quiz</th>
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Questions</th>
                  <th className="px-4 py-3 font-semibold">Time</th>
                  <th className="px-4 py-3 font-semibold">Total marks</th>
                  <th className="px-4 py-3 font-semibold">Attempts</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.quizzes.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-semibold text-brand-navy">{q.title}</td>
                    <td className="max-w-[200px] truncate px-4 py-3 text-slate-600">{q.course?.title || "-"}</td>
                    <td className="px-4 py-3 text-slate-600">{q.questionCount}</td>
                    <td className="px-4 py-3 text-slate-600">{q.duration} min</td>
                    <td className="px-4 py-3 text-slate-600">{q.totalMarks}</td>
                    <td className="px-4 py-3 text-slate-600">{q.attemptCount}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link
                        to={`/teacher/quizzes/${q.id}/results`}
                        aria-label={`Results for ${q.title}`}
                        title="Results"
                        className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-brand-royal"
                        >
                          <BarChart3 size={17} />
                        </Link>
                        <Link
                          to={`/teacher/quizzes/${q.id}/edit`}
                          aria-label={`Edit ${q.title}`}
                          title="Edit"
                          className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-brand-royal"
                        >
                          <Pencil size={17} />
                        </Link>
                        <button
                          onClick={() => setDeleteTarget(q)}
                          aria-label={`Delete ${q.title}`}
                          title="Delete"
                          className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination page={page} pages={data.pages} total={data.total} onChange={setPage} />
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete quiz?"
          message={`This permanently deletes "${deleteTarget.title}" and all ${deleteTarget.attemptCount} student result(s). This cannot be undone.`}
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}