import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import StudentCourseCard from "../../components/StudentCourseCard";

export default function StudentMyCourses() {
  const [state, setState] = useState({ loading: true, error: "", enrollments: [] });

  useEffect(() => {
    let cancelled = false;
    api
      .get("/enrollments/my-courses")
      .then(({ data }) => {
        if (!cancelled) setState({ loading: false, error: "", enrollments: data.enrollments });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: getErrorMessage(err), enrollments: [] });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { loading, error, enrollments } = state;

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">My courses</h1>
      <p className="mb-6 mt-1 text-slate-600">The courses you are enrolled in.</p>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{error}</p>}

      {!loading && !error && enrollments.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-semibold text-brand-navy">You have not enrolled in any course yet.</p>
          <Link to="/student/explore" className="mt-3 inline-block text-sm font-semibold text-brand-royal hover:underline">
            Explore courses
          </Link>
        </div>
      )}

      {enrollments.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {enrollments.map((e) => (
            <StudentCourseCard
              key={e.id}
              course={e.course}
              progress={e.completionPercentage}
              enrolled
              actionLabel="Continue learning"
            />
          ))}
        </div>
      )}
    </div>
  );
}