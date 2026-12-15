import { useCallback, useEffect, useState } from "react";
import {
  GraduationCap,
  Users,
  BookOpen,
  ClipboardList,
  TrendingUp,
  Timer,
  ClipboardCheck,
  FileWarning,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import { difficultyStyles } from "../../utils/courseStyles";
import StatCard from "../../components/StatCard";

const show = (value) => (value === null ? "-" : `${value}%`);

function Panel({ title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-brand-navy">{title}</h2>
      {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Facts({ rows }) {
  return (
    <dl className="divide-y divide-slate-100 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between py-2">
          <dt className="text-slate-600">{label}</dt>
          <dd className="font-semibold text-brand-navy">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Analytics() {
  const [state, setState] = useState({ loading: true, error: "", data: null });

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/analytics/admin/platform");
      setState({ loading: false, error: "", data });
    } catch (err) {
      setState({ loading: false, error: getErrorMessage(err), data: null });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { loading, error, data } = state;

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Platform analytics</h1>
      <p className="mb-8 mt-1 text-slate-600">How EduNexa is being used, based on live data.</p>

      {loading && (
        <div className="flex justify-center py-24">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-700">{error}</p>
          <button
            onClick={() => {
              setState({ loading: true, error: "", data: null });
              load();
            }}
            className="mt-3 text-sm font-semibold text-brand-royal hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={GraduationCap} label="Students" value={data.totals.students} />
            <StatCard icon={Users} label="Teachers" value={data.totals.teachers} />
            <StatCard icon={BookOpen} label="Courses" value={data.totals.courses} />
            <StatCard icon={ClipboardList} label="Enrollments" value={data.totals.enrollments} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={TrendingUp}
              label="Student engagement"
              value={show(data.engagement.rate)}
              hint={`${data.engagement.enrolledStudents} of ${data.totals.students} students are enrolled in a course`}
            />
            <StatCard icon={Timer} label="Average quiz score" value={show(data.quizzes.averageScore)} />
            <StatCard icon={ClipboardCheck} label="Average assignment score" value={show(data.assignments.averageScore)} />
            <StatCard icon={FileWarning} label="Waiting to be graded" value={data.assignments.waiting} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="New users per month" subtitle="Last 6 months">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.growth}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="students" name="Students" stroke="#2563eb" strokeWidth={2} />
                    <Line type="monotone" dataKey="teachers" name="Teachers" stroke="#0b1f4b" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="Enrollments and new courses" subtitle="Last 6 months">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.growth}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="enrollments" name="Enrollments" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="courses" name="New courses" fill="#0b1f4b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Top courses" subtitle="By number of enrollments">
              {data.topCourses.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No enrollments yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left text-sm">
                    <thead className="text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-2 pr-3 font-semibold">#</th>
                        <th className="py-2 pr-3 font-semibold">Course</th>
                        <th className="py-2 pr-3 font-semibold">Level</th>
                        <th className="py-2 text-right font-semibold">Enrolled</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.topCourses.map((c, i) => (
                        <tr key={c.id}>
                          <td className="py-2.5 pr-3 text-slate-500">{i + 1}</td>
                          <td className="py-2.5 pr-3">
                            <p className="font-semibold text-brand-navy">{c.title}</p>
                            <p className="text-xs text-slate-500">
                              {c.teacher} · {c.category}
                            </p>
                          </td>
                          <td className="py-2.5 pr-3">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${difficultyStyles[c.difficulty]}`}>
                              {c.difficulty}
                            </span>
                          </td>
                          <td className="py-2.5 text-right font-semibold text-brand-navy">{c.enrollments}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <Panel title="Popular categories" subtitle="Courses and enrollments per category">
              {data.categories.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No courses yet.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.categories}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} />
                      <YAxis allowDecimals={false} />
                      <Tooltip labelFormatter={(label, items) => items?.[0]?.payload?.name || label} />
                      <Legend />
                      <Bar dataKey="courses" name="Courses" fill="#0b1f4b" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="enrollments" name="Enrollments" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Assignments">
              <Facts
                rows={[
                  ["Assignments created", data.assignments.total],
                  ["Submissions received", data.assignments.submissions],
                  ["Graded", data.assignments.graded],
                  ["Waiting to be graded", data.assignments.waiting],
                  ["Late submissions", data.assignments.late],
                  ["Average score", show(data.assignments.averageScore)],
                ]}
              />
            </Panel>

            <Panel title="Quizzes">
              <Facts
                rows={[
                  ["Quizzes created", data.quizzes.total],
                  ["Completed attempts", data.quizzes.completed],
                  ["Timed out", data.quizzes.timedOut],
                  ["Average score", show(data.quizzes.averageScore)],
                ]}
              />
            </Panel>

            <Panel title="Course levels">
              <div className="flex flex-wrap gap-3">
                {["beginner", "intermediate", "advanced"].map((level) => (
                  <div key={level} className={`rounded-xl px-4 py-3 text-center ${difficultyStyles[level]}`}>
                    <p className="text-2xl font-extrabold">{data.levels[level]}</p>
                    <p className="text-xs font-semibold capitalize">{level}</p>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}