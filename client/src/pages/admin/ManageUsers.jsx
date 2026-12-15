import { useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import useDebounce from "../../hooks/useDebounce";
import getErrorMessage from "../../utils/getErrorMessage";
import formatDate from "../../utils/formatDate";
import UserFormModal from "../../components/UserFormModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 10;
const LABELS = { student: "Student", teacher: "Teacher" };

export default function ManageUsers({ role }) {
  const label = LABELS[role];

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim());
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [data, setData] = useState({ users: [], total: 0, pages: 1 });
  const [status, setStatus] = useState({ loading: true, error: "" });

  const [formModal, setFormModal] = useState(null); // { user: null } to add, { user } to edit
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/users", { params: { role, search: debouncedSearch, page, limit: PAGE_SIZE } })
      .then(({ data: res }) => {
        if (cancelled) return;
        setData({ users: res.users, total: res.total, pages: res.pages });
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setStatus({ loading: false, error: getErrorMessage(err) });
      });

    return () => {
      cancelled = true;
    };
  }, [role, debouncedSearch, page, refreshKey]);

  const handleSaved = (mode) => {
    setFormModal(null);
    if (mode === "create") setPage(1); // newest users are listed first
    setRefreshKey((k) => k + 1);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/users/${deleteTarget.id}`);
      toast.success(`${label} deleted.`);
      setDeleteTarget(null);
      if (data.users.length === 1 && page > 1) setPage(page - 1);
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
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Manage {label.toLowerCase()}s</h1>
          <p className="mt-1 text-slate-600">Add, edit, deactivate or remove {label.toLowerCase()} accounts.</p>
        </div>
        <button
          onClick={() => setFormModal({ user: null })}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-royal px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} /> Add {label.toLowerCase()}
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <div className="relative max-w-sm">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={`Search ${label.toLowerCase()}s by name or email`}
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
            />
          </div>
        </div>

        {status.error && <p className="p-6 text-center text-red-600">{status.error}</p>}

        {status.loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
          </div>
        ) : data.users.length === 0 ? (
          <p className="py-16 text-center text-slate-500">
            {debouncedSearch ? `No ${label.toLowerCase()}s match your search.` : `No ${label.toLowerCase()}s yet.`}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-brand-royal">
                          {u.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="font-semibold text-brand-navy">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          u.isActive ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {u.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setFormModal({ user: u })}
                          aria-label={`Edit ${u.name}`}
                          title="Edit"
                          className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-brand-royal"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(u)}
                          aria-label={`Delete ${u.name}`}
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

      {formModal && (
        <UserFormModal
          role={role}
          user={formModal.user}
          onClose={() => setFormModal(null)}
          onSaved={handleSaved}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete ${label.toLowerCase()}?`}
          message={`This permanently deletes ${deleteTarget.name} (${deleteTarget.email}). This cannot be undone.`}
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}