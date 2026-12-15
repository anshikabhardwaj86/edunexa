import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Pencil, Trash2, Clock, FileText, FolderOpen, Users} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import useDebounce from "../../hooks/useDebounce";
import getErrorMessage from "../../utils/getErrorMessage";
import CourseThumbnail from "../../components/CourseThumbnail";
import ConfirmDialog from "../../components/ConfirmDialog";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 9;

const difficultyStyles = {
  beginner: "bg-green-50 text-green-700",
  intermediate: "bg-amber-50 text-amber-700",
  advanced: "bg-red-50 text-red-700",
};

export default function MyCourses() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim());
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [data, setData] = useState({ courses: [], total: 0, pages: 1 });
  const [status, setStatus] = useState({ loading: true, error: "" });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/courses", { params: { search: debouncedSearch, page, limit: PAGE_SIZE } })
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
  }, [debouncedSearch, page, refreshKey]);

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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">My courses</h1>
          <p className="mt-1 text-slate-600">Create and manage the courses you teach.</p>
        </div>
        <Link
          to="/teacher/courses/new"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-royal px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} /> Create course
        </Link>
      </div>

      <div className="relative mb-6 max-w-sm">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search your courses"
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
        />
      </div>

      {status.error && <p className="mb-4 text-center text-red-600">{status.error}</p>}

      {status.loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      ) : data.courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-semibold text-brand-navy">
            {debouncedSearch ? "No courses match your search." : "You have not created any courses yet."}
          </p>
          {!debouncedSearch && (
            <Link to="/teacher/courses/new" className="mt-3 inline-block text-sm font-semibold text-brand-royal hover:underline">
              Create your first course
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {data.courses.map((c) => (
              <article key={c.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <CourseThumbnail src={c.thumbnail} alt={c.title} className="h-40 w-full" />
                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-brand-royal">{c.category?.name || "Uncategorised"}</span>
                    <span className={`rounded-full px-3 py-1 capitalize ${difficultyStyles[c.difficulty]}`}>{c.difficulty}</span>
                  </div>
                  <h3 className="line-clamp-2 text-lg font-bold text-brand-navy">{c.title}</h3>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                    {c.duration && (
                      <span className="flex items-center gap-1"><Clock size={15} /> {c.duration}</span>
                    )}
                    <span className="flex items-center gap-1"><FileText size={15} /> {c.materialCount} materials</span>
                    <Link to={`/teacher/courses/${c.id}/students`} className="flex items-center gap-1 hover:text-brand-royal hover:underline">
                      <Users size={15} /> {c.enrollmentCount} students
                    </Link>
                  </div>
                                   <div className="mt-auto flex gap-2 pt-5">
                    <Link
                      to={`/teacher/courses/${c.id}/materials`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-royal px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      <FolderOpen size={15} /> Materials
                    </Link>
                    <Link
                      to={`/teacher/courses/${c.id}/edit`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-brand-navy hover:bg-slate-50"
                    >
                      <Pencil size={15} /> Edit
                    </Link>
                    <button
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`Delete ${c.title}`}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white">
            <Pagination page={page} pages={data.pages} total={data.total} onChange={setPage} />
          </div>
        </>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete course?"
          message={`This permanently deletes "${deleteTarget.title}" and its uploaded files. This cannot be undone.`}
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}