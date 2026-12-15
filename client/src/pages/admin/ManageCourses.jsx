import { useEffect, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import useDebounce from "../../hooks/useDebounce";
import getErrorMessage from "../../utils/getErrorMessage";
import formatDate from "../../utils/formatDate";
import { difficultyStyles } from "../../utils/courseStyles";
import CourseThumbnail from "../../components/CourseThumbnail";
import ConfirmDialog from "../../components/ConfirmDialog";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 10;

export default function ManageCourses() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim());
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ courses: [], total: 0, pages: 1 });
  const [status, setStatus] = useState({ loading: true, error: "" });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/categories")
      .then(({ data: res }) => {
        if (!cancelled) setCategories(res.categories);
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
      .get("/courses", {
        params: { search: debouncedSearch, category: category || undefined, page, limit: PAGE_SIZE },
      })
      .then(({ data: res }) => {
        if (cancelled) return;
        setData({ courses: res.courses, total: res.total, pages: res.pages });
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setStatus({ loading: false, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, category, page, refreshKey]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/courses/${deleteTarget.id}`);
      toast.success("Course deleted.");
      setDeleteTarget(null);
      if (data.courses.length === 1 && page > 1) setPage(page - 1);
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
        <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Manage courses</h1>
        <p className="mt-1 text-slate-600">All courses on the platform. Teachers create and edit them.</p>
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
              placeholder="Search by course title"
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
            />
          </div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {status.error && <p className="p-6 text-center text-red-600">{status.error}</p>}

        {status.loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
          </div>
        ) : data.courses.length === 0 ? (
          <p className="py-16 text-center text-slate-500">No courses found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Teacher</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Level</th>
                  <th className="px-4 py-3 font-semibold">Students</th>
                  <th className="px-4 py-3 font-semibold">Materials</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.courses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <CourseThumbnail src={c.thumbnail} alt="" className="h-10 w-14 shrink-0 rounded-lg" />
                        <span className="max-w-[220px] truncate font-semibold text-brand-navy">{c.title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{c.teacher?.name || "-"}</td>
                    <td className="px-4 py-3 text-slate-600">{c.category?.name || "-"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${difficultyStyles[c.difficulty]}`}>
                        {c.difficulty}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{c.enrollmentCount}</td>
                    <td className="px-4 py-3 text-slate-600">{c.materialCount}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(c.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <button
                          onClick={() => setDeleteTarget(c)}
                          aria-label={`Delete ${c.title}`}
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
          title="Delete course?"
          message={`This permanently deletes "${deleteTarget.title}", its uploaded files and its ${deleteTarget.enrollmentCount} enrollment(s). This cannot be undone.`}
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}