import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, FileText, Video, FileWarning, Plus, FolderOpen, Users, ClipboardCheck} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import StatCard from "../../components/StatCard";
import CourseThumbnail from "../../components/CourseThumbnail";
import api from "../../services/api";
import useAuth from "../../hooks/useAuth";
import getErrorMessage from "../../utils/getErrorMessage";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", data: null });

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/analytics/teacher");
      setState({ loading: false, error: "", data });
    } catch (err) {
      setState({ loading: false, error: getErrorMessage(err), data: null });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const retry = () => {
    setState({ loading: true, error: "", data: null });
    load();
  };

  const { loading, error, data } = state;
  const firstName = user?.name?.split(" ")[0];

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Welcome back, {firstName}</h1>
          <p className="mt-1 text-slate-600">Here is an overview of the courses you teach.</p>
        </div>
        <Link
          to="/teacher/courses/new"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-royal px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} /> Create course
        </Link>
      </div>

      {loading && (
        <div className="flex justify-center py-24">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-700">{error}</p>
          <button onClick={retry} className="mt-3 text-sm font-semibold text-brand-royal hover:underline">
            Try again
          </button>
        </div>
      )}

      {data && data.totals.courses === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-semibold text-brand-navy">You have not created any courses yet.</p>
          <Link to="/teacher/courses/new" className="mt-3 inline-block text-sm font-semibold text-brand-royal hover:underline">
            Create your first course
          </Link>
        </div>
      )}

      {data && data.totals.courses > 0 && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard icon={BookOpen} label="My courses" value={data.totals.courses} />
            <StatCard icon={Users} label="Enrolled students" value={data.totals.students} hint={`${data.totals.enrollments} enrollments`} />
            <StatCard icon={ClipboardCheck} label="Submissions to grade" value={data.totals.toGrade} hint={`${data.totals.assignments} assignments`} />
            <StatCard icon={FileText} label="PDF notes" value={data.totals.pdfs} />
            <StatCard icon={Video} label="Video lectures" value={data.totals.videos} />
            <StatCard
              icon={FileWarning}
              label="Courses without materials"
              value={data.totals.withoutMaterials}
              hint={data.totals.withoutMaterials > 0 ? "Add notes or videos to these" : "All courses have materials"}
            />
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <h2 className="text-lg font-bold text-brand-navy">Materials per course</h2>
              <p className="text-sm text-slate-500">Your most recent courses</p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.materialsPerCourse}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip labelFormatter={(label, items) => items?.[0]?.payload?.fullTitle || label} />
                    <Legend />
                    <Bar dataKey="pdfs" stackId="m" name="PDF notes" fill="#2563eb" />
                    <Bar dataKey="videos" stackId="m" name="Video lectures" fill="#0b1f4b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-brand-navy">Recent courses</h2>
              <ul className="mt-4 divide-y divide-slate-100">
                {data.recentCourses.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-3">
                    <CourseThumbnail src={c.thumbnail} alt="" className="h-12 w-16 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-brand-navy">{c.title}</p>
                      <p className="text-xs text-slate-500">
                        {c.students} students · {c.pdfs} PDF · {c.videos} video
                      </p>
                    </div>
                    <Link
                      to={`/teacher/courses/${c.id}/materials`}
                      aria-label={`Materials for ${c.title}`}
                      title="Manage materials"
                      className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-brand-royal"
                    >
                      <FolderOpen size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
}