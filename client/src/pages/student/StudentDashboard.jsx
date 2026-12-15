import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Library, CheckCircle2, TrendingUp, ListChecks, Compass, ClipboardCheck, Award} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import StatCard from "../../components/StatCard";
import ProgressBar from "../../components/ProgressBar";
import CourseThumbnail from "../../components/CourseThumbnail";
import api from "../../services/api";
import useAuth from "../../hooks/useAuth";
import getErrorMessage from "../../utils/getErrorMessage";

export default function StudentDashboard() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", data: null });

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/analytics/student");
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
          <p className="mt-1 text-slate-600">Here is how your learning is going.</p>
        </div>
        <Link
          to="/student/explore"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-royal px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Compass size={18} /> Explore courses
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

      {data && data.totals.enrolled === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-semibold text-brand-navy">You have not enrolled in any course yet.</p>
          <p className="mt-1 text-sm text-slate-500">
            {data.totals.availableToExplore} course(s) are available to explore.
          </p>
          <Link to="/student/explore" className="mt-3 inline-block text-sm font-semibold text-brand-royal hover:underline">
            Find a course
          </Link>
        </div>
      )}

      {data && data.totals.enrolled > 0 && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              icon={Library}
              label="Enrolled courses"
              value={data.totals.enrolled}
              hint={`${data.totals.inProgress} in progress · ${data.totals.notStarted} not started`}
            />
            <StatCard icon={CheckCircle2} label="Completed courses" value={data.totals.completedCourses} />
            <StatCard icon={TrendingUp} label="Average progress" value={`${data.totals.averageProgress}%`} />
            <StatCard icon={ListChecks} label="Materials completed" value={data.totals.materialsCompleted} />
            <StatCard icon={ClipboardCheck} label="Assignments due" value={data.assignments.due} hint={data.assignments.overdue > 0 ? `${data.assignments.overdue} overdue` : "Nothing overdue"} />
            <StatCard icon={Award} label="Average assignment score" value={data.assignments.averageScore === null ? "-" : `${data.assignments.averageScore}%`} hint={`${data.assignments.graded} graded`} />
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <h2 className="text-lg font-bold text-brand-navy">Progress per course</h2>
              <p className="text-sm text-slate-500">Your most recently active courses</p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.progressPerCourse}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} unit="%" />
                    <Tooltip
                      formatter={(value) => [`${value}%`, "Progress"]}
                      labelFormatter={(label, items) => items?.[0]?.payload?.fullTitle || label}
                    />
                    <Bar dataKey="percentage" name="Progress" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-brand-navy">Continue learning</h2>
              {data.continueLearning.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  You have completed all your courses. Explore more courses to keep going.
                </p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {data.continueLearning.map((c) => (
                    <li key={c.id}>
                      <Link
                        to={`/student/courses/${c.id}`}
                        className="flex gap-3 rounded-xl p-2 transition hover:bg-slate-50"
                      >
                        <CourseThumbnail src={c.thumbnail} alt="" className="h-14 w-20 shrink-0 rounded-lg" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-brand-navy">{c.title}</p>
                          <div className="mt-1">
                            <ProgressBar value={c.percentage} />
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}