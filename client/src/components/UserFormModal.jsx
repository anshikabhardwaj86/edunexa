import { useState } from "react";
import toast from "react-hot-toast";
import { Mail, Lock, User } from "lucide-react";
import Modal from "./Modal";
import FormInput from "./FormInput";
import api from "../services/api";
import getErrorMessage from "../utils/getErrorMessage";
import { validateName, validateEmail, validateNewPassword } from "../utils/validators";

export default function UserFormModal({ role, user, onClose, onSaved }) {
  const isEdit = Boolean(user);
  const label = role === "teacher" ? "Teacher" : "Student";

  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    password: "",
    isActive: user ? user.isActive : true,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      // When editing, a blank password means "keep the current one"
      password: isEdit && !form.password ? "" : validateNewPassword(form.password),
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      if (isEdit) {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          isActive: form.isActive,
        };
        if (form.password) payload.password = form.password;
        await api.put(`/users/${user.id}`, payload);
        toast.success("Changes saved.");
      } else {
        await api.post("/users", {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role,
        });
        toast.success(`${label} added.`);
      }
      onSaved(isEdit ? "edit" : "create");
    } catch (err) {
      const message = getErrorMessage(err);
      if (err.response?.status === 409) {
        setErrors((prev) => ({ ...prev, email: message }));
      } else {
        toast.error(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title={`${isEdit ? "Edit" : "Add"} ${label.toLowerCase()}`} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormInput
          label="Full name"
          id="name"
          name="name"
          icon={User}
          autoComplete="off"
          autoFocus
          value={form.name}
          onChange={handleChange}
          error={errors.name}
        />
        <FormInput
          label="Email"
          id="email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="off"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <FormInput
          label={isEdit ? "New password (optional)" : "Password"}
          id="password"
          name="password"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder={isEdit ? "Leave blank to keep the current one" : "At least 8 characters"}
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />

        {isEdit && (
          <div>
            <label htmlFor="isActive" className="mb-1.5 block text-sm font-medium text-slate-700">
              Account status
            </label>
            <select
              id="isActive"
              value={String(form.isActive)}
              onChange={(e) => setForm({ ...form, isActive: e.target.value === "true" })}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
            >
              <option value="true">Active</option>
              <option value="false">Deactivated (cannot log in)</option>
            </select>
          </div>
        )}

        {!isEdit && (
          <p className="text-xs text-slate-500">
            Share the email and password with the {label.toLowerCase()} so they can log in.
          </p>
        )}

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
            {submitting ? "Saving..." : isEdit ? "Save changes" : `Add ${label.toLowerCase()}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}