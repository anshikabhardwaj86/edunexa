import { Target, Eye, Heart } from "lucide-react";
import SectionHeading from "../../components/SectionHeading";

const values = [
  { icon: Target, title: "Our mission", text: "Make organised, trackable learning accessible to every student and teacher." },
  { icon: Eye, title: "Our vision", text: "A learning platform where progress is visible and support is personal." },
  { icon: Heart, title: "Our values", text: "Clarity, honesty and a focus on what actually helps people learn." },
];

export default function About() {
  return (
    <>
      <section className="bg-linear-to-br from-blue-50 to-white py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h1 className="text-4xl font-extrabold tracking-tight text-brand-navy sm:text-5xl">About EduNexa</h1>
          <p className="mt-5 text-lg text-slate-600">
            EduNexa is a learning management system that connects admins, teachers and students.
            Teachers publish courses, materials, assignments and quizzes. Students learn, submit work
            and see their progress. Admins keep the whole platform running smoothly.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="What drives us" title="Built around learners" />
        <div className="grid gap-6 md:grid-cols-3">
          {values.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <span className="inline-flex rounded-xl bg-blue-50 p-3 text-brand-royal"><Icon size={26} /></span>
              <h3 className="mt-4 text-xl font-bold text-brand-navy">{title}</h3>
              <p className="mt-2 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}