import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import api from "../../services/api";
import useDebounce from "../../hooks/useDebounce";
import getErrorMessage from "../../utils/getErrorMessage";
import SectionHeading from "../../components/SectionHeading";
import PublicCourseCard from "../../components/PublicCourseCard";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 9;

export default function Courses() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim());
  const [category, setCategory] = useState("");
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
        /* the category buttons just stay hidden */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/public/courses", {
        params: { search: debouncedSearch, category: category || undefined, page, limit: PAGE_SIZE },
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
  }, [debouncedSearch, category, page]);

  const pillClass = (active) =>
    `rounded-full px-4 py-1.5 text-sm font-medium transition ${
      active ? "bg-brand-royal text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
    }`;

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Courses"
        title="Explore our courses"
        subtitle="Search by title or filter by category."
      />

      <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search courses..."
            className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setCategory("");
              setPage(1);
            }}
            className={pillClass(category === "")}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setCategory(c.id);
                setPage(1);
              }}
              className={pillClass(category === c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {status.error && <p className="mb-6 text-center text-red-600">{status.error}</p>}

      {status.loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      ) : data.courses.length === 0 ? (
        <p className="py-16 text-center text-slate-500">
          {debouncedSearch || category ? "No courses match your search." : "No courses have been published yet."}
        </p>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.courses.map((course) => (
              <PublicCourseCard key={course.id} course={course} />
            ))}
          </div>
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white">
            <Pagination page={page} pages={data.pages} total={data.total} onChange={setPage} />
          </div>
        </>
      )}
    </section>
  );
}