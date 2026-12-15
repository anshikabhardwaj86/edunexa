import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Lock } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import useAuth from "../../hooks/useAuth";
import getErrorMessage from "../../utils/getErrorMessage";
import FormInput from "../../components/FormInput";

const fieldClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20";

const uid = () => crypto.randomUUID();
const newOption = () => ({ key: uid(), text: "" });
const newQuestion = () => ({
  key: uid(),
  text: "",
  options: [newOption(), newOption()],
  correctIndex: 0,
  marks: 1,
  explanation: "",
});
const fromApi = (q) => ({
  key: uid(),
  text: q.text,
  options: q.options.map((text) => ({ key: uid(), text })),
  correctIndex: q.correctIndex,
  marks: q.marks,
  explanation: q.explanation || "",
});

function validate(form, questions, { isEdit, locked }) {
  const fields = {};
  const problems = [];

  const title = form.title.trim();
  if (title.length < 3 || title.length > 120) fields.title = "Title must be 3 to 120 characters.";
  if (!isEdit && !form.course) fields.course = "Choose a course.";
  const minutes = Number(form.duration);
  if (!locked && (!Number.isInteger(minutes) || minutes < 1 || minutes > 180)) {
    fields.duration = "Enter whole minutes from 1 to 180.";
  }

  if (!locked) {
    if (questions.length < 1) problems.push("Add at least one question.");
    questions.forEach((q, i) => {
      const n = i + 1;
      if (q.text.trim().length < 3) problems.push(`Question ${n}: write the question (at least 3 characters).`);
      if (q.options.some((o) => !o.text.trim())) problems.push(`Question ${n}: fill in every option or remove the empty ones.`);
      const texts = q.options.map((o) => o.text.trim().toLowerCase());
      if (new Set(texts).size !== texts.length) problems.push(`Question ${n}: the options must be different from each other.`);
      const marks = Number(q.marks);
      if (!Number.isInteger(marks) || marks < 1 || marks > 10) problems.push(`Question ${n}: marks must be a whole number from 1 to 10.`);
    });
  }

  return { fields, problems };
}

function QuizFormFields({ quiz, courses }) {
  const navigate = useNavigate();
  const isEdit = Boolean(quiz);
  const locked = isEdit && quiz.attemptCount > 0; // students have already attempted it

  const [form, setForm] = useState({
    course: quiz?.course?.id || "",
    title: quiz?.title || "",
    description: quiz?.description || "",
    duration: quiz?.duration ?? 10,
  });
  const [questions, setQuestions] = useState(() => (quiz ? quiz.questions.map(fromApi) : [newQuestion()]));
  const [errors, setErrors] = useState({});
  const [problems, setProblems] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: "" });
  };

  const updateQuestion = (qi, patch) =>
    setQuestions((list) => list.map((q, i) => (i === qi ? { ...q, ...patch } : q)));

  const updateOption = (qi, oi, text) =>
    setQuestions((list) =>
      list.map((q, i) =>
        i === qi ? { ...q, options: q.options.map((o, j) => (j === oi ? { ...o, text } : o)) } : q
      )
    );

  const addOption = (qi) =>
    setQuestions((list) =>
      list.map((q, i) => (i === qi && q.options.length < 6 ? { ...q, options: [...q.options, newOption()] } : q))
    );

  const removeOption = (qi, oi) =>
    setQuestions((list) =>
      list.map((q, i) => {
        if (i !== qi || q.options.length <= 2) return q;
        let correctIndex = q.correctIndex;
        if (oi < correctIndex) correctIndex -= 1;
        else if (oi === correctIndex) correctIndex = 0;
        return { ...q, options: q.options.filter((_, j) => j !== oi), correctIndex };
      })
    );

  const addQuestion = () => setQuestions((list) => (list.length < 50 ? [...list, newQuestion()] : list));
  const removeQuestion = (qi) => setQuestions((list) => (list.length > 1 ? list.filter((_, i) => i !== qi) : list));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form, questions, { isEdit, locked });
    setErrors(found.fields);
    setProblems(found.problems);
    if (Object.keys(found.fields).length > 0 || found.problems.length > 0) return;

    const payload = { title: form.title.trim(), description: form.description.trim() };
    if (!isEdit) payload.course = form.course;
    if (!locked) {
      payload.duration = Number(form.duration);
      payload.questions = questions.map((q) => ({
        text: q.text.trim(),
        options: q.options.map((o) => o.text.trim()),
        correctIndex: q.correctIndex,
        marks: Number(q.marks),
        explanation: q.explanation.trim(),
      }));
    }

    setSubmitting(true);
    try {
      if (isEdit) await api.put(`/quizzes/${quiz.id}`, payload);
      else await api.post("/quizzes", payload);
      toast.success(isEdit ? "Quiz updated." : "Quiz created.");
      navigate("/teacher/quizzes");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {locked && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          <Lock size={18} className="mt-0.5 shrink-0" />
          {quiz.attemptCount} student(s) have already attempted this quiz, so its questions and time limit are locked.
          You can still change the title and description.
        </p>
      )}

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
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
        </div>

        <FormInput label="Quiz title" id="title" name="title" placeholder="e.g. Week 1 quiz: React basics" value={form.title} onChange={handleChange} error={errors.title} />

        <div>
          <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-slate-700">Description (optional)</label>
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={500}
            value={form.description}
            onChange={handleChange}
            placeholder="What does this quiz cover?"
            className={fieldClass}
          />
        </div>

        <FormInput
          label="Time limit (minutes)"
          id="duration"
          name="duration"
          type="number"
          min={1}
          max={180}
          disabled={locked}
          value={form.duration}
          onChange={handleChange}
          error={errors.duration}
        />
      </section>

      {locked ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-bold text-brand-navy">Questions ({questions.length})</h2>
          <ol className="mt-4 space-y-4">
            {questions.map((q, qi) => (
              <li key={q.key} className="rounded-xl bg-slate-50 p-4">
                <p className="font-semibold text-brand-navy">{qi + 1}. {q.text}</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {q.options.map((o, oi) => (
                    <li key={o.key} className={oi === q.correctIndex ? "font-semibold text-green-700" : "text-slate-600"}>
                      {oi === q.correctIndex ? "✓ " : "• "}{o.text}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <>
          {questions.map((q, qi) => (
            <section key={q.key} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-brand-navy">Question {qi + 1}</h2>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    Marks
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={q.marks}
                      onChange={(e) => updateQuestion(qi, { marks: e.target.value })}
                      className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center outline-none focus:border-brand-royal"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removeQuestion(qi)}
                    disabled={questions.length === 1}
                    aria-label={`Delete question ${qi + 1}`}
                    title="Delete question"
                    className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                maxLength={500}
                value={q.text}
                onChange={(e) => updateQuestion(qi, { text: e.target.value })}
                placeholder="Write the question"
                aria-label={`Question ${qi + 1} text`}
                className={fieldClass}
              />

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">Options (select the correct one)</p>
                {q.options.map((o, oi) => (
                  <div key={o.key} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${q.key}`}
                      checked={q.correctIndex === oi}
                      onChange={() => updateQuestion(qi, { correctIndex: oi })}
                      aria-label={`Mark option ${oi + 1} as correct`}
                      className="h-4 w-4 accent-green-600"
                    />
                    <input
                      type="text"
                      maxLength={200}
                      value={o.text}
                      onChange={(e) => updateOption(qi, oi, e.target.value)}
                      placeholder={`Option ${oi + 1}`}
                      aria-label={`Question ${qi + 1} option ${oi + 1}`}
                      className={fieldClass}
                    />
                    <button
                      type="button"
                      onClick={() => removeOption(qi, oi)}
                      disabled={q.options.length <= 2}
                      aria-label={`Remove option ${oi + 1}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                {q.options.length < 6 && (
                  <button type="button" onClick={() => addOption(qi)} className="text-sm font-semibold text-brand-royal hover:underline">
                    + Add option
                  </button>
                )}
              </div>

              <input
                type="text"
                maxLength={300}
                value={q.explanation}
                onChange={(e) => updateQuestion(qi, { explanation: e.target.value })}
                placeholder="Explanation shown after the quiz (optional)"
                aria-label={`Question ${qi + 1} explanation`}
                className={fieldClass}
              />
            </section>
          ))}

          <button
            type="button"
            onClick={addQuestion}
            disabled={questions.length >= 50}
            className="inline-flex items-center gap-2 rounded-xl border border-dashed border-brand-royal px-5 py-3 text-sm font-semibold text-brand-royal hover:bg-blue-50 disabled:opacity-50"
          >
            <Plus size={18} /> Add question
          </button>
        </>
      )}

      {problems.length > 0 && (
        <ul className="list-disc space-y-1 rounded-xl bg-red-50 p-4 pl-8 text-sm text-red-700">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm text-slate-600">
          {questions.length} question(s) · Total marks: <span className="font-semibold text-brand-navy">{locked ? quiz.totalMarks : totalMarks}</span>
        </p>
        <div className="flex gap-3">
          <Link
            to="/teacher/quizzes"
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting || courses.length === 0}
            className="rounded-lg bg-brand-royal px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? "Saving..." : isEdit ? "Save changes" : "Create quiz"}
          </button>
        </div>
      </div>
    </form>
  );
}

export default function QuizForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", courses: [], quiz: null });

  useEffect(() => {
    let cancelled = false;
    const requests = [api.get("/courses", { params: { limit: 50 } })];
    if (id) requests.push(api.get(`/quizzes/${id}`));

    Promise.all(requests)
      .then(([crs, qz]) => {
        if (cancelled) return;
        setState({ loading: false, error: "", courses: crs.data.courses, quiz: qz?.data.quiz || null });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), courses: [], quiz: null });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const { loading, error, courses, quiz } = state;
  const notOwner = quiz && quiz.teacher?.id !== user?.id;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/teacher/quizzes" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to quizzes
      </Link>
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">{id ? "Edit quiz" : "New quiz"}</h1>
      <p className="mb-6 mt-1 text-slate-600">
        {id ? "Update this quiz." : "Pick a course, set a time limit and add multiple-choice questions."}
      </p>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {!loading && !error && notOwner && (
        <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">You can only edit your own quizzes.</p>
      )}

      {!loading && !error && !notOwner && (
        <>
          {courses.length === 0 && (
            <p className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              You need a course before you can create a quiz.{" "}
              <Link to="/teacher/courses/new" className="font-semibold underline">Create a course</Link>
            </p>
          )}
          <QuizFormFields quiz={quiz} courses={courses} />
        </>
      )}
    </div>
  );
}