import { useState } from "react";
import toast from "react-hot-toast";
import api from "../services/api";
import getErrorMessage from "../utils/getErrorMessage";

export default function PreferencesForm({ categories, preferences, onSaved }) {
  const [interests, setInterests] = useState(preferences.interests);
  const [level, setLevel] = useState(preferences.preferredLevel);
  const [saving, setSaving] = useState(false);

  const toggle = (id) =>
    setInterests((list) => (list.includes(id) ? list.filter((x) => x !== id) : list.length < 10 ? [...list, id] : list));

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put("/recommendations/preferences", { interests, preferredLevel: level });
      toast.success("Preferences saved.");
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h3 className="font-bold text-brand-navy">Personalise your suggestions</h3>
        <p className="text-sm text-slate-500">Pick the topics you care about and the level you want.</p>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">Interests</p>
        {categories.length === 0 ? (
          <p className="text-sm text-slate-500">No categories available yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => {
              const on = interests.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggle(c.id)}
                  aria-pressed={on}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    on ? "bg-brand-royal text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <label htmlFor="level" className="mb-1.5 block text-sm font-medium text-slate-700">Preferred level</label>
        <select
          id="level"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20 sm:max-w-xs"
        >
          <option value="">Decide for me (based on my progress)</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="rounded-lg bg-brand-royal px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save preferences"}
      </button>
    </div>
  );
}