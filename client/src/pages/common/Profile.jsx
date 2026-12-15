import { useState } from "react";
import toast from "react-hot-toast";
import { Lock } from "lucide-react";
import FormInput from "../../components/FormInput";
import useAuth from "../../hooks/useAuth";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import formatDate from "../../utils/formatDate";
import { validateName, validateNewPassword, validateConfirmPassword } from "../../utils/validators";

const textareaClass =
  "w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20";

export default function Profile() {
  const { user, updateUser } = useAuth();

  const [profile, setProfile] = useState({ name: user?.name || "", bio: user?.bio || "" });
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    const message = validateName(profile.name);
    setProfileError(message);
    if (message) return;

    setSavingProfile(true);
    try {
      const { data } = await api.put("/auth/profile", { name: profile.name.trim(), bio: profile.bio.trim() });
      updateUser(data.user);
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePwChange = (e) => {
    const { name, value } = e.target;
    setPw({ ...pw, [name]: value });
    setPwErrors({ ...pwErrors, [name]: "" });
  };

  const savePassword = async (e) => {
    e.preventDefault();
    const errors = {
      currentPassword: pw.currentPassword ? "" : "Current password is required.",
      newPassword: validateNewPassword(pw.newPassword),
      confirmPassword: validateConfirmPassword(pw.newPassword, pw.confirmPassword),
    };
    setPwErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setSavingPw(true);
    try {
      await api.put("/auth/password", {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      toast.success("Password updated.");
      setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">My profile</h1>

      <div className="mt-6 flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-royal text-2xl font-bold text-white">
          {user?.name?.charAt(0).toUpperCase()}
        </span>
        <div>
          <p className="text-lg font-bold text-brand-navy">{user?.name}</p>
          <p className="text-sm text-slate-600">{user?.email}</p>
          <p className="mt-1 text-xs text-slate-500">
            <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold capitalize text-brand-royal">
              {user?.role}
            </span>{" "}
            Member since {formatDate(user?.createdAt)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} noValidate className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-brand-navy">Personal details</h2>
          <FormInput
            label="Full name"
            id="profile-name"
            value={profile.name}
            onChange={(e) => {
              setProfile({ ...profile, name: e.target.value });
              setProfileError("");
            }}
            error={profileError}
          />
          <div>
            <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
            <input
              id="profile-email"
              value={user?.email || ""}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-500"
            />
          </div>
          <div>
            <label htmlFor="profile-bio" className="mb-1.5 block text-sm font-medium text-slate-700">Bio</label>
            <textarea
              id="profile-bio"
              rows={4}
              maxLength={300}
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              placeholder="A few words about you"
              className={textareaClass}
            />
            <p className="mt-1 text-right text-xs text-slate-400">{profile.bio.length}/300</p>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-brand-royal px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {savingProfile ? "Saving..." : "Save changes"}
          </button>
        </form>

        <form onSubmit={savePassword} noValidate className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-brand-navy">Change password</h2>
          <FormInput
            label="Current password"
            id="currentPassword"
            name="currentPassword"
            type="password"
            icon={Lock}
            autoComplete="current-password"
            value={pw.currentPassword}
            onChange={handlePwChange}
            error={pwErrors.currentPassword}
          />
          <FormInput
            label="New password"
            id="newPassword"
            name="newPassword"
            type="password"
            icon={Lock}
            autoComplete="new-password"
            value={pw.newPassword}
            onChange={handlePwChange}
            error={pwErrors.newPassword}
          />
          <FormInput
            label="Confirm new password"
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            icon={Lock}
            autoComplete="new-password"
            value={pw.confirmPassword}
            onChange={handlePwChange}
            error={pwErrors.confirmPassword}
          />
          <button
            type="submit"
            disabled={savingPw}
            className="rounded-lg bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-950 disabled:opacity-60"
          >
            {savingPw ? "Updating..." : "Update password"}
          </button>
        </form>
      </div>
    </div>
  );
}