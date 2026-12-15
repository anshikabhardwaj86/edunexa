import useAuth from "../hooks/useAuth";

export default function DashboardPlaceholder({ role, phase }) {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Welcome, {user?.name}</h1>
      <p className="mt-1 text-slate-600">
        You are logged in as a <span className="font-semibold">{role}</span>.
      </p>
      <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="font-semibold text-brand-navy">Your {role} dashboard is built in Phase {phase}.</p>
        <p className="mt-1 text-sm text-slate-500">Until then, you can update your details from the Profile page.</p>
      </div>
    </div>
  );
}