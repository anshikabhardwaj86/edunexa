import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Users, UserCheck, UserPlus, BookOpen, ClipboardList} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import StatCard from "../../components/StatCard";
import api from "../../services/api";
import useAuth from "../../hooks/useAuth";
import getErrorMessage from "../../utils/getErrorMessage";
import formatDate from "../../utils/formatDate";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", data: null });

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/analytics/admin");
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
          <p className="mt-1 text-slate-600">Here is what is happening on EduNexa.</p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/admin/students"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-slate-50"
          >
            Manage students
          </Link>
          <Link
            to="/admin/teachers"
            className="rounded-lg bg-brand-royal px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Manage teachers
          </Link>
        </div>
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

      {data && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard icon={GraduationCap} label="Total students" value={data.totals.students} />
            <StatCard icon={Users} label="Total teachers" value={data.totals.teachers} />
            <StatCard icon={BookOpen} label="Total courses" value={data.totals.courses} />
            <StatCard icon={ClipboardList} label="Total enrollments" value={data.totals.enrollments} />
            <StatCard
              icon={UserCheck}
              label="Active accounts"
              value={data.totals.activeUsers}
              hint={`${data.totals.inactiveUsers} deactivated`}
            />
            <StatCard
              icon={UserPlus}
              label="New this month"
              value={data.totals.newThisMonth}
              hint="Students and teachers"
            />
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <h2 className="text-lg font-bold text-brand-navy">New registrations (last 6 months)</h2>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.registrationsByMonth}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="students" name="Students" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="teachers" name="Teachers" fill="#0b1f4b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-brand-navy">Recent sign-ups</h2>
              {data.recentUsers.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">No users yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100">
                  {data.recentUsers.map((u) => (
                    <li key={u.id} className="flex items-center gap-3 py-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-brand-royal">
                        {u.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-brand-navy">{u.name}</p>
                        <p className="truncate text-xs text-slate-500">{u.email}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium capitalize text-slate-600">{u.role}</p>
                        <p className="text-xs text-slate-400">{formatDate(u.createdAt)}</p>
                      </div>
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