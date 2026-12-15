import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Paperclip } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import useAuth from "../../hooks/useAuth";
import getErrorMessage from "../../utils/getErrorMessage";
import { toLocalInputValue } from "../../utils/dateUtils";
import openFile from "../../utils/openFile";
import FormInput from "../../components/FormInput";

const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const fieldClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20";

function AssignmentFormFields({ assignment, courses }) {
  const navigate = useNavigate();
  const isEdit = Boolean(assignment);

  const [form, setForm] = useState({
    course: assignment?.course?.id || "",
    title: assignment?.title || "",
    description: assignment?.description || "",
    deadline: assignment ? toLocalInputValue(assignment.deadline) : "",
    maxMarks: assignment?.maxMarks ?? 100,
  });
  const [errors, setErrors] = useState({});
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [removeFile, setRemoveFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: "" });
  };

  const handleFile = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!ALLOWED_TYPES.includes(picked.type)) {
      setFileError("Choose a PDF or DOCX file.");
      e.target.value = "";
      return;
    }
    if (picked.size > MAX_FILE_SIZE) {
      setFileError("The file must be 10 MB or smaller.");
      e.target.value = "";
      return;
    }
    setFileError("");
    setFile(picked);
    setRemoveFile(false);
  };

  const validate = () => {
    const found = {};
    if (!isEdit && !form.course) found.course = "Choose a course.";
    const title = form.title.trim();
    if (title.length < 3 || title.length > 120) found.title = "Title must be 3 to 120 characters.";
    const description = form.description.trim();
    if (description.length < 10 || description.length > 3000) {
      found.description = "Description must be 10 to 3000 characters.";
    }
    if (!form.deadline) found.deadline = "Choose a deadline.";
    else if (!isEdit && new Date(form.deadline) <= new Date()) found.deadline = "The deadline must be in the future.";
    const marks = Number(form.maxMarks);
    if (!Number.isInteger(marks) || marks < 1 || marks > 1000) {
      found.maxMarks = "Enter a whole number from 1 to 1000.";
    }
    return found;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body = new FormData();
    if (!isEdit) body.append("course", form.course);
    body.append("title", form.title.trim());
    body.append("description", form.description.trim());
    body.append("deadline", new Date(form.deadline).toISOString());
    body.append("maxMarks", String(form.maxMarks));
    if (file) body.append("attachment", file);
    if (isEdit && removeFile && !file) body.append("removeAttachment", "true");

    setSubmitting(true);
    try {
      if (isEdit) await api.put(`/assignments/${assignment.id}`, body);
      else await api.post("/assignments", body);
      toast.success(isEdit ? "Assignment updated." : "Assignment created.");
      navigate("/teacher/assignments");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenCurrent = async () => {
    try {
      await openFile(`/assignments/${assignment.id}/attachment`, assignment.attachmentName || "attachment.pdf");
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div>
        <label htmlFor="course" className="mb-1.5 block text-sm font-medium text-slate-700">Course</label>
        <select
          id="course"
          name="course"
          value={form.course}
          onChange={handleChange}
          disabled={isEdit}
          className={`${fieldClass} ${errors.course ? "border-red-400" : ""} disabled:bg-slate-50 disabled:text-slate-500`}
        >
          <option value="">Select a course</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
        {errors.course && <p className="mt-1 text-sm text-red-600">{errors.course}</p>}
        {isEdit && <p className="mt-1 text-xs text-slate-500">The course cannot be changed after creating the assignment.</p>}
      </div>

      <FormInput
        label="Title"
        id="title"
        name="title"
        placeholder="e.g. Build a REST API"
        value={form.title}
        onChange={handleChange}
        error={errors.title}
      />

      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-slate-700">Instructions</label>
        <textarea
          id="description"
          name="description"
          rows={6}
          maxLength={3000}
          value={form.description}
          onChange={handleChange}
          placeholder="Explain what students need to do and how it will be graded."
          className={`${fieldClass} ${errors.description ? "border-red-400" : ""}`}
        />
        {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="deadline" className="mb-1.5 block text-sm font-medium text-slate-700">Deadline</label>
          <input
            id="deadline"
            name="deadline"
            type="datetime-local"
            value={form.deadline}
            onChange={handleChange}
            className={`${fieldClass} ${errors.deadline ? "border-red-400" : ""}`}
          />
          {errors.deadline && <p className="mt-1 text-sm text-red-600">{errors.deadline}</p>}
        </div>

        <FormInput
          label="Maximum marks"
          id="maxMarks"
          name="maxMarks"
          type="number"
          min={1}
          max={1000}
          value={form.maxMarks}
          onChange={handleChange}
          error={errors.maxMarks}
        />
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700">Attachment (optional)</p>

        {isEdit && assignment.hasAttachment && !file && (
          <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <Paperclip size={16} className="text-slate-500" />
            <span className={removeFile ? "text-slate-400 line-through" : "text-slate-700"}>
              {assignment.attachmentName || "Current file"}
            </span>
            <button type="button" onClick={handleOpenCurrent} className="font-semibold text-brand-royal hover:underline">
              View
            </button>
            <label className="ml-auto flex items-center gap-2 text-slate-700">
              <input type="checkbox" checked={removeFile} onChange={(e) => setRemoveFile(e.target.checked)} />
              Remove
            </label>
          </div>
        )}

        <input
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleFile}
          className="block text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-brand-royal hover:file:bg-blue-100"
        />
        <p className="mt-1 text-xs text-slate-500">PDF or DOCX, up to 10 MB. Choosing a new file replaces the current one.</p>
        {fileError && <p className="mt-1 text-sm text-red-600">{fileError}</p>}
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
        <Link
          to="/teacher/assignments"
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting || courses.length === 0}
          className="rounded-lg bg-brand-royal px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting ? "Saving..." : isEdit ? "Save changes" : "Create assignment"}
        </button>
      </div>
    </form>
  );
}

export default function AssignmentForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", courses: [], assignment: null });

  useEffect(() => {
    let cancelled = false;
    const requests = [api.get("/courses", { params: { limit: 50 } })];
    if (id) requests.push(api.get(`/assignments/${id}`));

    Promise.all(requests)
      .then(([crs, asg]) => {
        if (cancelled) return;
        setState({ loading: false, error: "", courses: crs.data.courses, assignment: asg?.data.assignment || null });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), courses: [], assignment: null });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const { loading, error, courses, assignment } = state;
  const notOwner = assignment && assignment.teacher?.id !== user?.id;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/teacher/assignments" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to assignments
      </Link>
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">{id ? "Edit assignment" : "New assignment"}</h1>
      <p className="mb-6 mt-1 text-slate-600">
        {id ? "Update the details of this assignment." : "Choose a course, write the instructions and set a deadline."}
      </p>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {!loading && !error && notOwner && (
        <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">You can only edit your own assignments.</p>
      )}

      {!loading && !error && !notOwner && (
        <>
          {courses.length === 0 && (
            <p className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              You need a course before you can create an assignment.{" "}
              <Link to="/teacher/courses/new" className="font-semibold underline">Create a course</Link>
            </p>
          )}
          <AssignmentFormFields assignment={assignment} courses={courses} />
        </>
      )}
    </div>
  );
}