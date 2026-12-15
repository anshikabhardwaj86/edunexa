import { CheckCircle2 } from "lucide-react";
import SectionHeading from "../../components/SectionHeading";
import { features, roleFeatures } from "../../utils/siteData";

export default function Features() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Features"
          title="A complete toolkit for modern learning"
          subtitle="From video lectures to automatic quiz grading, EduNexa covers the full learning cycle."
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="inline-flex rounded-xl bg-blue-50 p-3 text-brand-royal"><Icon size={24} /></span>
              <h3 className="mt-4 text-lg font-bold text-brand-navy">{title}</h3>
              <p className="mt-1 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Roles" title="A dashboard for everyone" />
          <div className="grid gap-6 md:grid-cols-3">
            {roleFeatures.map((r) => (
              <div key={r.role} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                <h3 className="text-xl font-bold text-brand-royal">{r.role}</h3>
                <ul className="mt-4 space-y-3">
                  {r.items.map((item) => (
                    <li key={item} className="flex gap-2 text-slate-700">
                      <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-brand-royal" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}