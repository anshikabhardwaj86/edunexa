import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, FileText, Video, ExternalLink, Trash2, Upload } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import useAuth from "../../hooks/useAuth";
import getErrorMessage from "../../utils/getErrorMessage";
import formatDate from "../../utils/formatDate";
import openPdf from "../../utils/openPdf";
import FormInput from "../../components/FormInput";
import ConfirmDialog from "../../components/ConfirmDialog";

const MAX_PDF_SIZE = 10 * 1024 * 1024;

const isHttpUrl = (value) => {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

export default function CourseMaterials() {
  const { id } = useParams();
  const { user } = useAuth();

  const [state, setState] = useState({ loading: true, error: "", course: null });

  const [type, setType] = useState("pdf");
  const [title, setTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0); // changing this resets the file input
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/courses/${id}`)
      .then(({ data }) => {
        if (!cancelled) setState({ loading: false, error: "", course: data.course });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), course: null });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const { loading, error, course } = state;
  const notOwner = course && course.teacher?.id !== user?.id;

  const setMaterials = (updater) =>
    setState((prev) => ({ ...prev, course: { ...prev.course, materials: updater(prev.course.materials || []) } }));

  const handleFile = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (picked.type !== "application/pdf") {
      setErrors((prev) => ({ ...prev, file: "Choose a PDF file." }));
      e.target.value = "";
      return;
    }
    if (picked.size > MAX_PDF_SIZE) {
      setErrors((prev) => ({ ...prev, file: "The PDF must be 10 MB or smaller." }));
      e.target.value = "";
      return;
    }
    setErrors((prev) => ({ ...prev, file: "" }));
    setFile(picked);
  };

  const handleAdd = async (e) => {
    e.preventDefault();

    const newErrors = {};
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2 || cleanTitle.length > 100) newErrors.title = "Title must be 2 to 100 characters.";
    if (type === "pdf" && !file) newErrors.file = "Choose a PDF file.";
    if (type === "video") {
      if (!isHttpUrl(videoUrl)) newErrors.videoUrl = "Enter a valid link starting with http:// or https://";
      else if (videoUrl.trim().length > 500) newErrors.videoUrl = "The link is too long.";
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const body = new FormData();
    body.append("title", cleanTitle);
    body.append("type", type);
    if (type === "pdf") body.append("file", file);
    else body.append("videoUrl", videoUrl.trim());

    setSubmitting(true);
    try {
      const { data } = await api.post(`/courses/${course.id}/materials`, body);
      setMaterials((list) => [...list, data.material]);
      toast.success(type === "pdf" ? "PDF uploaded." : "Video link added.");
      setTitle("");
      setVideoUrl("");
      setFile(null);
      setFileKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenPdf = async (material) => {
    try {
      await openPdf(course.id, material.id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/courses/${course.id}/materials/${deleteTarget.id}`);
      setMaterials((list) => list.filter((m) => m.id !== deleteTarget.id));
      toast.success("Material deleted.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const tabClass = (active) =>
    `flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
      active ? "bg-brand-royal text-white shadow" : "text-slate-600 hover:bg-slate-100"
    }`;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/teacher/courses" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to my courses
      </Link>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {!loading && !error && notOwner && (
        <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">You can only manage materials of your own courses.</p>
      )}

      {!loading && !error && !notOwner && course && (
        <>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Course materials</h1>
          <p className="mb-6 mt-1 text-slate-600">{course.title}</p>

          <form onSubmit={handleAdd} noValidate className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-brand-navy">Add material</h2>

            <div className="flex gap-2 rounded-xl bg-slate-50 p-1">
              <button type="button" onClick={() => setType("pdf")} className={tabClass(type === "pdf")}>
                PDF notes
              </button>
              <button type="button" onClick={() => setType("video")} className={tabClass(type === "video")}>
                Video link
              </button>
            </div>

            <FormInput
              label="Title"
              id="material-title"
              placeholder={type === "pdf" ? "e.g. Week 1 lecture notes" : "e.g. Introduction to React (video)"}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrors((prev) => ({ ...prev, title: "" }));
              }}
              error={errors.title}
            />

            {type === "pdf" ? (
              <div>
                <label htmlFor="material-file" className="mb-1.5 block text-sm font-medium text-slate-700">PDF file</label>
                <input
                  key={fileKey}
                  id="material-file"
                  type="file"
                  accept="application/pdf"
                  onChange={handleFile}
                  className="block text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-brand-royal hover:file:bg-blue-100"
                />
                <p className="mt-1 text-xs text-slate-500">PDF only, up to 10 MB.</p>
                {errors.file && <p className="mt-1 text-sm text-red-600">{errors.file}</p>}
              </div>
            ) : (
              <FormInput
                label="Video link"
                id="material-url"
                type="url"
                placeholder="https://www.youtube.com/watch?v=..."
                value={videoUrl}
                onChange={(e) => {
                  setVideoUrl(e.target.value);
                  setErrors((prev) => ({ ...prev, videoUrl: "" }));
                }}
                error={errors.videoUrl}
              />
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-royal px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Upload size={16} /> {submitting ? "Saving..." : type === "pdf" ? "Upload PDF" : "Add video link"}
            </button>
          </form>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <h2 className="border-b border-slate-200 px-6 py-4 text-lg font-bold text-brand-navy">
              Materials ({course.materials?.length || 0})
            </h2>

            {!course.materials || course.materials.length === 0 ? (
              <p className="px-6 py-12 text-center text-slate-500">No materials yet. Add your first PDF or video above.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {course.materials.map((m) => (
                  <li key={m.id} className="flex items-center gap-4 px-6 py-4">
                    <span className="shrink-0 rounded-xl bg-blue-50 p-2.5 text-brand-royal">
                      {m.type === "pdf" ? <FileText size={20} /> : <Video size={20} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-brand-navy">{m.title}</p>
                      <p className="text-xs text-slate-500">
                        {m.type === "pdf" ? "PDF note" : "Video link"} · Added {formatDate(m.createdAt)}
                      </p>
                    </div>

                    {m.type === "pdf" ? (
                      <button
                        onClick={() => handleOpenPdf(m)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-brand-navy hover:bg-slate-50"
                      >
                        <ExternalLink size={14} /> Open
                      </button>
                    ) : (
                      <a
                        href={m.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-brand-navy hover:bg-slate-50"
                      >
                        <ExternalLink size={14} /> Watch
                      </a>
                    )}

                    <button
                      onClick={() => setDeleteTarget(m)}
                      aria-label={`Delete ${m.title}`}
                      title="Delete"
                      className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={17} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete material?"
          message={`Delete "${deleteTarget.title}"? ${deleteTarget.type === "pdf" ? "The uploaded file will be removed permanently." : "Only the link is removed."}`}
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}