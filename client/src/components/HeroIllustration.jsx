import { Award, TrendingUp } from "lucide-react";

export default function HeroIllustration() {
  const bars = [40, 65, 50, 80, 60, 92, 75];

  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-linear-to-br from-brand-royal/20 to-brand-sky/10 blur-2xl" />

      <div className="relative rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl shadow-blue-900/10">
        <div className="mb-4 flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
        </div>

        <div className="mb-4 rounded-2xl bg-brand-navy p-5 text-white">
          <p className="text-xs text-blue-200">Continue learning</p>
          <p className="mt-1 text-lg font-semibold">Full-Stack Web Development</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20">
            <div className="h-full w-2/3 rounded-full bg-brand-sky" />
          </div>
          <p className="mt-2 text-xs text-blue-200">68% complete</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Weekly activity</p>
            <div className="mt-3 flex h-20 items-end gap-1.5">
              {bars.map((h, i) => (
                <div key={i} className="flex-1 rounded-t bg-brand-royal/80" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Upcoming</p>
            <ul className="mt-3 space-y-2 text-xs text-slate-700">
              <li className="rounded-lg bg-white px-3 py-2 shadow-sm">Quiz: React Hooks</li>
              <li className="rounded-lg bg-white px-3 py-2 shadow-sm">Assignment due Friday</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="absolute -left-4 top-24 animate-float rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl sm:-left-10">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-blue-50 p-1.5 text-brand-royal"><TrendingUp size={16} /></span>
          <div>
            <p className="text-xs text-slate-500">Quiz score</p>
            <p className="text-sm font-bold text-brand-navy">92%</p>
          </div>
        </div>
      </div>

      <div className="absolute -right-3 bottom-10 animate-float rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl [animation-delay:1.5s] sm:-right-8">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-blue-50 p-1.5 text-brand-royal"><Award size={16} /></span>
          <div>
            <p className="text-xs text-slate-500">Courses completed</p>
            <p className="text-sm font-bold text-brand-navy">4</p>
          </div>
        </div>
      </div>
    </div>
  );
}