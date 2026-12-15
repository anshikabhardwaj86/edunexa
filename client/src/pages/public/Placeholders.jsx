import { Link } from "react-router-dom";

export function AuthPlaceholder({ title }) {
  return (
    <section className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-3xl font-bold text-brand-navy">{title}</h1>
      <p className="mt-3 text-slate-600">This page is built in Phase 3.</p>
      <Link to="/" className="mt-6 inline-block font-semibold text-brand-royal">Back to home</Link>
    </section>
  );
}

export function NotFound() {
  return (
    <section className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-5xl font-extrabold text-brand-navy">404</h1>
      <p className="mt-3 text-slate-600">We couldn't find that page.</p>
      <Link to="/" className="mt-6 inline-block font-semibold text-brand-royal">Back to home</Link>
    </section>
  );
}