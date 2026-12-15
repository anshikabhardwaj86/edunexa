import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import api from "../../services/api";
import useDebounce from "../../hooks/useDebounce";
import getErrorMessage from "../../utils/getErrorMessage";
import StudentCourseCard from "../../components/StudentCourseCard";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 9;

const selectClass =
  "rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20";

export default function ExploreCourses() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim());
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ courses: [], total: 0, pages: 1 });
  const [status, setStatus] = useState({ loading: true, error: "" });

  useEffect(() => {
    let cancelled = false;
    api
      .get("/categories")
      .then(({ data: res }) => {
        if (!cancelled) setCategories(res.categories);
      })
      .catch(() => {
        /* the filter just stays empty */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/courses", {
        params: {
          search: debouncedSearch,
          category: category || undefined,
          difficulty: difficulty || undefined,
          page,
          limit: PAGE_SIZE,
        },
      })
      .then(({ data: res }) => {
        if (cancelled) return;
        setData({ courses: res.courses, total: res.total, pages: res.pages });
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setStatus({ loading: false, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, category, difficulty, page]);

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Explore courses</h1>
      <p className="mb-6 mt-1 text-slate-600">Find a course, check the details and enroll.</p>

      <div className="mb-6 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1 md:max-w-sm">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search courses"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
          />
        </div>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
          className={selectClass}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={difficulty}
          onChange={(e) => {
            setDifficulty(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by difficulty"
          className={selectClass}
        >
          <option value="">All levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {status.error && <p className="mb-4 text-center text-red-600">{status.error}</p>}

      {status.loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      ) : data.courses.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-slate-500">
          No courses match your search.
        </p>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {data.courses.map((c) => (
              <StudentCourseCard
                key={c.id}
                course={c}
                enrolled={c.isEnrolled}
                actionLabel={c.isEnrolled ? "Continue learning" : "View course"}
              />
            ))}
          </div>
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white">
            <Pagination page={page} pages={data.pages} total={data.total} onChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}