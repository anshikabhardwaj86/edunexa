export default function ProgressBar({ value = 0 }) {
  const percent = Math.min(Math.max(Math.round(value), 0), 100);

  return (
    <div>
      <div
        className="h-2 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-brand-royal transition-all" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 text-xs text-slate-500">{percent}% complete</p>
    </div>
  );
}