import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import useAuth from "../../hooks/useAuth";
import getErrorMessage from "../../utils/getErrorMessage";
import FormInput from "../../components/FormInput";
import CourseThumbnail from "../../components/CourseThumbnail";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const fieldClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20";

function validate(form) {
  const errors = {};
  const title = form.title.trim();
  const description = form.description.trim();
  const lines = form.objectives.split("\n").map((l) => l.trim()).filter(Boolean);

  if (title.length < 3 || title.length > 100) errors.title = "Title must be 3 to 100 characters.";
  if (!form.category) errors.category = "Choose a category.";
  if (description.length < 20 || description.length > 2000) {
    errors.description = "Description must be 20 to 2000 characters.";
  }
  if (form.duration.trim().length > 40) errors.duration = "Duration must be at most 40 characters.";
  if (lines.length > 10) errors.objectives = "Use at most 10 objectives (one per line).";
  else if (lines.some((l) => l.length > 150)) errors.objectives = "Each objective must be at most 150 characters.";
  return errors;
}

function CourseFormFields({ course, categories }) {
  const navigate = useNavigate();
  const isEdit = Boolean(course);

  const [form, setForm] = useState({
    title: course?.title || "",
    category: course?.category?.id || "",
    difficulty: course?.difficulty || "beginner",
    duration: course?.duration || "",
    description: course?.description || "",
    objectives: (course?.learningObjectives || []).join("\n"),
  });
  const [errors, setErrors] = useState({});
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // A temporary preview of the chosen image
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: "" });
  };

  const handleFile = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!IMAGE_TYPES.includes(picked.type)) {
      setFileError("Choose a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }
    if (picked.size > MAX_IMAGE_SIZE) {
      setFileError("The image must be 2 MB or smaller.");
      e.target.value = "";
      return;
    }
    setFileError("");
    setFile(picked);
    setRemoveImage(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validate(form);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const body = new FormData();
    body.append("title", form.title.trim());
    body.append("category", form.category);
    body.append("difficulty", form.difficulty);
    body.append("duration", form.duration.trim());
    body.append("description", form.description.trim());
    body.append("learningObjectives", form.objectives);
    if (file) body.append("thumbnail", file);
    if (isEdit && removeImage && !file) body.append("removeThumbnail", "true");

    setSubmitting(true);
    try {
      if (isEdit) await api.put(`/courses/${course.id}`, body);
      else await api.post("/courses", body);
      toast.success(isEdit ? "Course updated." : "Course created.");
      navigate("/teacher/courses");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const currentImage = !removeImage && !file ? course?.thumbnail : "";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <FormInput
        label="Course title"
        id="title"
        name="title"
        placeholder="e.g. Full-Stack Web Development with MERN"
        value={form.title}
        onChange={handleChange}
        error={errors.title}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="mb-1.5 block text-sm font-medium text-slate-700">Category</label>
          <select
            id="category"
            name="category"
            value={form.category}
            onChange={handleChange}
            className={`${fieldClass} ${errors.category ? "border-red-400" : ""}`}
          >
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category}</p>}
        </div>

        <div>
          <label htmlFor="difficulty" className="mb-1.5 block text-sm font-medium text-slate-700">Difficulty</label>
          <select id="difficulty" name="difficulty" value={form.difficulty} onChange={handleChange} className={fieldClass}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      <FormInput
        label="Duration (optional)"
        id="duration"
        name="duration"
        placeholder="e.g. 8 weeks"
        value={form.duration}
        onChange={handleChange}
        error={errors.duration}
      />

      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
        <textarea
          id="description"
          name="description"
          rows={5}
          maxLength={2000}
          value={form.description}
          onChange={handleChange}
          placeholder="What will students learn in this course?"
          className={`${fieldClass} ${errors.description ? "border-red-400" : ""}`}
        />
        {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
      </div>

      <div>
        <label htmlFor="objectives" className="mb-1.5 block text-sm font-medium text-slate-700">
          Learning objectives (optional, one per line)
        </label>
        <textarea
          id="objectives"
          name="objectives"
          rows={4}
          value={form.objectives}
          onChange={handleChange}
          placeholder={"Build a REST API with Express\nDesign a MongoDB schema"}
          className={`${fieldClass} ${errors.objectives ? "border-red-400" : ""}`}
        />
        {errors.objectives && <p className="mt-1 text-sm text-red-600">{errors.objectives}</p>}
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700">Thumbnail image (optional)</p>
        <div className="flex flex-wrap items-center gap-4">
          <CourseThumbnail
            src={previewUrl || currentImage}
            alt="Thumbnail preview"
            className="h-24 w-40 rounded-xl"
          />
          <div className="space-y-2">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFile}
              className="block text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-brand-royal hover:file:bg-blue-100"
            />
            <p className="text-xs text-slate-500">JPG, PNG or WEBP, up to 2 MB.</p>
            {isEdit && course.thumbnail && !file && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />
                Remove current image
              </label>
            )}
          </div>
        </div>
        {fileError && <p className="mt-1 text-sm text-red-600">{fileError}</p>}
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
        <Link
          to="/teacher/courses"
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting || categories.length === 0}
          className="rounded-lg bg-brand-royal px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting ? "Saving..." : isEdit ? "Save changes" : "Create course"}
        </button>
      </div>
    </form>
  );
}

export default function CourseForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", categories: [], course: null });

  useEffect(() => {
    let cancelled = false;
    const requests = [api.get("/categories")];
    if (id) requests.push(api.get(`/courses/${id}`));

    Promise.all(requests)
      .then(([cat, crs]) => {
        if (cancelled) return;
        setState({ loading: false, error: "", categories: cat.data.categories, course: crs?.data.course || null });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), categories: [], course: null });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const { loading, error, categories, course } = state;
  const notOwner = course && course.teacher?.id !== user?.id;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/teacher/courses" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to my courses
      </Link>
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">{id ? "Edit course" : "Create a course"}</h1>
      <p className="mb-6 mt-1 text-slate-600">
        {id ? "Update the details of your course." : "Fill in the details. You can add materials after creating it."}
      </p>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {!loading && !error && notOwner && (
        <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">You can only edit your own courses.</p>
      )}

      {!loading && !error && !notOwner && (
        <>
          {categories.length === 0 && (
            <p className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              No categories exist yet. An administrator needs to add at least one category before courses can be created.
            </p>
          )}
          <CourseFormFields course={course} categories={categories} />
        </>
      )}
    </div>
  );
}