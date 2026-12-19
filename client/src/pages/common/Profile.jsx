import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { Lock, Camera } from "lucide-react";
import FormInput from "../../components/FormInput";
import Avatar from "../../components/Avatar";
import useAuth from "../../hooks/useAuth";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import formatDate from "../../utils/formatDate";
import { validateName, validateNewPassword, validateConfirmPassword } from "../../utils/validators";

const textareaClass =
  "w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

export default function Profile() {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const [photoBusy, setPhotoBusy] = useState(false);

  const [profile, setProfile] = useState({ name: user?.name || "", bio: user?.bio || "" });
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPw, setSavingPw] = useState(false);

  const handlePhoto = async (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;

    if (!IMAGE_TYPES.includes(picked.type)) {
      toast.error("Choose a JPG, PNG or WEBP image.");
    } else if (picked.size > MAX_IMAGE_SIZE) {
      toast.error("The image must be 2 MB or smaller.");
    } else {
      const body = new FormData();
      body.append("avatar", picked);

      setPhotoBusy(true);
      try {
        const { data } = await api.put("/auth/avatar", body);
        updateUser(data.user);
        toast.success("Profile photo updated.");
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setPhotoBusy(false);
      }
    }

    if (fileInputRef.current) fileInputRef.current.value = ""; // so the same file can be chosen again
  };

  const removePhoto = async () => {
    setPhotoBusy(true);
    try {
      const { data } = await api.delete("/auth/avatar");
      updateUser(data.user);
      toast.success("Profile photo removed.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPhotoBusy(false);
    }
  };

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

      <div className="mt-6 flex flex-wrap items-center gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <Avatar name={user?.name || ""} src={user?.profileImage} size={80} />

        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-brand-navy">{user?.name}</p>
          <p className="text-sm text-slate-600">{user?.email}</p>
          <p className="mt-1 text-xs text-slate-500">
            <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold capitalize text-brand-royal">
              {user?.role}
            </span>{" "}
            Member since {formatDate(user?.createdAt)}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhoto}
            className="hidden"
            aria-label="Choose a profile photo"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={photoBusy}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-slate-50 disabled:opacity-60"
          >
            <Camera size={16} /> {photoBusy ? "Working..." : "Change photo"}
          </button>
          {user?.profileImage && (
            <button
              onClick={removePhoto}
              disabled={photoBusy}
              className="text-sm font-semibold text-slate-500 hover:text-red-600 disabled:opacity-60"
            >
              Remove photo
            </button>
          )}
          <p className="text-xs text-slate-400">JPG, PNG or WEBP, up to 2 MB</p>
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