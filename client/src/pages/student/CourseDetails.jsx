import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Lock,
  Tag,
  User,
  Video,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import openPdf from "../../utils/openPdf";
import { difficultyStyles } from "../../utils/courseStyles";
import CourseThumbnail from "../../components/CourseThumbnail";
import ConfirmDialog from "../../components/ConfirmDialog";
import ProgressBar from "../../components/ProgressBar";

export default function CourseDetails() {
  const { id } = useParams();
  const [refreshKey, setRefreshKey] = useState(0);
  const [state, setState] = useState({ loading: true, error: "", course: null, progress: null });
  const [busy, setBusy] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [confirmUnenroll, setConfirmUnenroll] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get(`/courses/${id}`);
        let progress = null;
        if (data.course.isEnrolled) {
          const res = await api.get(`/enrollments/course/${id}/progress`);
          progress = res.data.progress;
        }
        if (!cancelled) setState({ loading: false, error: "", course: data.course, progress });
      } catch (err) {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), course: null, progress: null });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, refreshKey]);

  const { loading, error, course, progress } = state;

  const handleEnroll = async () => {
    setBusy(true);
    try {
      await api.post("/enrollments", { courseId: course.id });
      toast.success("You are enrolled. Happy learning!");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUnenroll = async () => {
    setBusy(true);
    try {
      await api.delete(`/enrollments/course/${course.id}`);
      toast.success("You have been unenrolled.");
      setConfirmUnenroll(false);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleOpenPdf = async (material) => {
    try {
      await openPdf(course.id, material.id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleComplete = async (material) => {
    const done = progress.completedMaterialIds.includes(material.id);
    setSavingId(material.id);
    try {
      const { data } = await api.put(`/enrollments/course/${course.id}/progress`, {
        materialId: material.id,
        completed: !done,
      });
      setState((prev) => ({ ...prev, progress: data.progress }));
      if (!done && data.progress.percentage === 100) toast.success("Course completed. Well done!");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  const infoRow = "flex items-center gap-3 text-sm text-slate-700";

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/student/explore" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to courses
      </Link>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {course && (
        <>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <CourseThumbnail src={course.thumbnail} alt={course.title} className="h-56 w-full" />
            <div className="p-6 sm:p-8">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-brand-royal">
                  {course.category?.name || "Uncategorised"}
                </span>
                <span className={`rounded-full px-3 py-1 capitalize ${difficultyStyles[course.difficulty]}`}>
                  {course.difficulty}
                </span>
                {course.isEnrolled && <span className="rounded-full bg-green-50 px-3 py-1 text-green-700">Enrolled</span>}
                {progress && progress.total > 0 && progress.percentage === 100 && (
                  <span className="rounded-full bg-green-600 px-3 py-1 text-white">Completed</span>
                )}
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-brand-navy">{course.title}</h1>
              <p className="mt-1 text-slate-600">By {course.teacher?.name || "Unknown"}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-brand-navy">About this course</h2>
                <p className="mt-3 whitespace-pre-line text-slate-700">{course.description}</p>
              </section>

              {course.learningObjectives.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-bold text-brand-navy">What you will learn</h2>
                  <ul className="mt-3 space-y-2">
                    {course.learningObjectives.map((item, i) => (
                      <li key={i} className="flex gap-2 text-slate-700">
                        <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-brand-royal" /> {item}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <h2 className="border-b border-slate-200 px-6 py-4 text-lg font-bold text-brand-navy">
                  Learning materials ({course.materialCount})
                </h2>

                {!course.isEnrolled ? (
                  <div className="flex flex-col items-center px-6 py-12 text-center">
                    <Lock size={28} className="text-slate-400" />
                    <p className="mt-3 font-semibold text-brand-navy">Enroll to unlock the materials</p>
                    <p className="text-sm text-slate-500">
                      This course has {course.materialCount} PDF notes and video lectures.
                    </p>
                  </div>
                ) : !course.materials || course.materials.length === 0 ? (
                  <p className="px-6 py-12 text-center text-slate-500">
                    Your teacher has not added any materials yet. Check back soon.
                  </p>
                ) : (
                  <>
                    {progress && (
                      <div className="border-b border-slate-100 px-6 py-4">
                        <p className="mb-2 text-sm font-medium text-slate-700">
                          {progress.completed} of {progress.total} materials completed
                        </p>
                        <ProgressBar value={progress.percentage} />
                      </div>
                    )}

                    <ul className="divide-y divide-slate-100">
                      {course.materials.map((m) => {
                        const done = progress?.completedMaterialIds.includes(m.id);
                        return (
                          <li key={m.id} className="flex items-center gap-4 px-6 py-4">
                            <button
                              onClick={() => toggleComplete(m)}
                              disabled={savingId === m.id}
                              aria-pressed={done}
                              aria-label={done ? `Mark ${m.title} as not complete` : `Mark ${m.title} as complete`}
                              title={done ? "Completed (click to undo)" : "Mark as complete"}
                              className="shrink-0 rounded-full disabled:opacity-50"
                            >
                              {done ? (
                                <CheckCircle2 size={26} className="text-green-600" />
                              ) : (
                                <Circle size={26} className="text-slate-300 hover:text-brand-royal" />
                              )}
                            </button>

                            <span className="shrink-0 rounded-xl bg-blue-50 p-2.5 text-brand-royal">
                              {m.type === "pdf" ? <FileText size={20} /> : <Video size={20} />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className={`truncate font-semibold ${done ? "text-slate-500" : "text-brand-navy"}`}>{m.title}</p>
                              <p className="text-xs text-slate-500">{m.type === "pdf" ? "PDF note" : "Video lecture"}</p>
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
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </section>
            </div>

            <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="space-y-3">
                <p className={infoRow}><User size={18} className="text-brand-royal" /> {course.teacher?.name || "Unknown"}</p>
                <p className={infoRow}><Tag size={18} className="text-brand-royal" /> {course.category?.name || "Uncategorised"}</p>
                <p className={`${infoRow} capitalize`}><BarChart3 size={18} className="text-brand-royal" /> {course.difficulty}</p>
                {course.duration && (
                  <p className={infoRow}><Clock size={18} className="text-brand-royal" /> {course.duration}</p>
                )}
                <p className={infoRow}><FileText size={18} className="text-brand-royal" /> {course.materialCount} materials</p>
              </div>

              {course.isEnrolled ? (
                <button
                  onClick={() => setConfirmUnenroll(true)}
                  className="mt-6 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >
                  Unenroll
                </button>
              ) : (
                <button
                  onClick={handleEnroll}
                  disabled={busy}
                  className="mt-6 w-full rounded-xl bg-brand-royal px-4 py-3 font-semibold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60"
                >
                  {busy ? "Enrolling..." : "Enroll in this course"}
                </button>
              )}
            </aside>
          </div>
        </>
      )}

      {confirmUnenroll && (
        <ConfirmDialog
          title="Unenroll from this course?"
          message="You will lose access to the materials and your progress in this course."
          confirmLabel="Unenroll"
          busy={busy}
          onConfirm={handleUnenroll}
          onCancel={() => setConfirmUnenroll(false)}
        />
      )}
    </div>
  );
}