import { useEffect, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import useDebounce from "../../hooks/useDebounce";
import getErrorMessage from "../../utils/getErrorMessage";
import formatDate from "../../utils/formatDate";
import ProgressBar from "../../components/ProgressBar";
import ConfirmDialog from "../../components/ConfirmDialog";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 10;

export default function ManageEnrollments() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim());
  const [courseFilter, setCourseFilter] = useState("");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [courses, setCourses] = useState([]);
  const [data, setData] = useState({ enrollments: [], total: 0, pages: 1 });
  const [status, setStatus] = useState({ loading: true, error: "" });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Courses for the filter dropdown (first 50)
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
      .get("/enrollments", {
        params: { search: debouncedSearch, course: courseFilter || undefined, page, limit: PAGE_SIZE },
      })
      .then(({ data: res }) => {
        if (cancelled) return;
        setData({ enrollments: res.enrollments, total: res.total, pages: res.pages });
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setStatus({ loading: false, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, courseFilter, page, refreshKey]);

  const handleRemove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/enrollments/${deleteTarget.id}`);
      toast.success("Enrollment removed.");
      setDeleteTarget(null);
      if (data.enrollments.length === 1 && page > 1) setPage(page - 1);
      else setRefreshKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Enrollments</h1>
        <p className="mt-1 text-slate-600">Every student enrollment, with progress.</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row">
          <div className="relative flex-1 md:max-w-sm">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by student name or email"
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
            />
          </div>
          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by course"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20 md:max-w-xs"
          >
            <option value="">All courses</option>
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
        ) : data.enrollments.length === 0 ? (
          <p className="py-16 text-center text-slate-500">No enrollments found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Enrolled</th>
                  <th className="w-44 px-4 py-3 font-semibold">Progress</th>
                  <th className="px-4 py-3 font-semibold">Last activity</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.enrollments.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-brand-navy">{e.student.name}</p>
                      <p className="text-xs text-slate-500">{e.student.email}</p>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-slate-700">{e.course.title}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(e.enrolledAt)}</td>
                    <td className="px-4 py-3">
                      <ProgressBar value={e.percentage} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(e.lastActivity)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <button
                          onClick={() => setDeleteTarget(e)}
                          aria-label={`Remove ${e.student.name} from ${e.course.title}`}
                          title="Remove enrollment"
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
          title="Remove enrollment?"
          message={`${deleteTarget.student.name} will lose access to "${deleteTarget.course.title}" and their progress there.`}
          confirmLabel="Remove"
          busy={deleting}
          onConfirm={handleRemove}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}