import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import Modal from "../../components/Modal";
import ConfirmDialog from "../../components/ConfirmDialog";
import FormInput from "../../components/FormInput";

function CategoryModal({ category, onClose, onSaved }) {
  const isEdit = Boolean(category);
  const [form, setForm] = useState({ name: category?.name || "", description: category?.description || "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const nameError = name.length < 2 || name.length > 40 ? "Name must be 2 to 40 characters." : "";
    setErrors({ name: nameError });
    if (nameError) return;

    setSubmitting(true);
    try {
      const payload = { name, description: form.description.trim() };
      if (isEdit) await api.put(`/categories/${category.id}`, payload);
      else await api.post("/categories", payload);
      toast.success(isEdit ? "Category updated." : "Category added.");
      onSaved();
    } catch (err) {
      const message = getErrorMessage(err);
      if (err.response?.status === 409) setErrors({ name: message });
      else toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title={isEdit ? "Edit category" : "Add category"} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormInput
          label="Name"
          id="cat-name"
          autoFocus
          value={form.name}
          onChange={(e) => {
            setForm({ ...form, name: e.target.value });
            setErrors({});
          }}
          error={errors.name}
        />
        <div>
          <label htmlFor="cat-desc" className="mb-1.5 block text-sm font-medium text-slate-700">
            Description (optional)
          </label>
          <textarea
            id="cat-desc"
            rows={3}
            maxLength={200}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-brand-royal px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function ManageCategories() {
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: "" });
  const [refreshKey, setRefreshKey] = useState(0);
  const [modal, setModal] = useState(null); // { category: null } to add, { category } to edit
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/categories")
      .then(({ data }) => {
        if (cancelled) return;
        setCategories(data.categories);
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setStatus({ loading: false, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const refresh = () => setRefreshKey((k) => k + 1);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/categories/${deleteTarget.id}`);
      toast.success("Category deleted.");
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Course categories</h1>
          <p className="mt-1 text-slate-600">Teachers choose one of these when creating a course.</p>
        </div>
        <button
          onClick={() => setModal({ category: null })}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-royal px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} /> Add category
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {status.error && <p className="p-6 text-center text-red-600">{status.error}</p>}

        {status.loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
          </div>
        ) : categories.length === 0 ? (
          <p className="py-16 text-center text-slate-500">No categories yet. Add the first one.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold">Courses</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-semibold text-brand-navy">{c.name}</td>
                    <td className="px-4 py-3 text-slate-600">{c.description || "-"}</td>
                    <td className="px-4 py-3 text-slate-600">{c.courseCount}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setModal({ category: c })}
                          aria-label={`Edit ${c.name}`}
                          title="Edit"
                          className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-brand-royal"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(c)}
                          aria-label={`Delete ${c.name}`}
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
      </div>

      {modal && (
        <CategoryModal
          category={modal.category}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            refresh();
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete category?"
          message={`Delete "${deleteTarget.name}"? Categories that still have courses cannot be deleted.`}
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}