import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import formatDate from "../../utils/formatDate";
import ProgressBar from "../../components/ProgressBar";

export default function CourseStudents() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, error: "", course: null, students: [] });

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/enrollments/course/${id}`)
      .then(({ data }) => {
        if (!cancelled) setState({ loading: false, error: "", course: data.course, students: data.students });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), course: null, students: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const { loading, error, course, students } = state;
  const average = students.length
    ? Math.round(students.reduce((sum, s) => sum + s.percentage, 0) / students.length)
    : 0;

  return (
    <div>
      <Link to="/teacher/courses" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-royal hover:underline">
        <ArrowLeft size={16} /> Back to my courses
      </Link>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {course && (
        <>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Enrolled students</h1>
          <p className="mt-1 text-slate-600">{course.title}</p>

          <div className="my-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">Students enrolled</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{students.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">Average progress</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-navy">{average}%</p>
            </div>
          </div>

          {students.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-slate-500">
              No students have enrolled in this course yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Enrolled</th>
                    <th className="px-4 py-3 font-semibold">Materials done</th>
                    <th className="w-48 px-4 py-3 font-semibold">Progress</th>
                    <th className="px-4 py-3 font-semibold">Last activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((s) => (
                    <tr key={s.enrollmentId} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-brand-navy">{s.name}</p>
                        <p className="text-xs text-slate-500">{s.email}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(s.enrolledAt)}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {s.completed} of {s.total}
                      </td>
                      <td className="px-4 py-3">
                        <ProgressBar value={s.percentage} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(s.lastActivity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}