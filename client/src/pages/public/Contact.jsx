import { useState } from "react";
import toast from "react-hot-toast";
import { Mail, MapPin, Phone } from "lucide-react";
import SectionHeading from "../../components/SectionHeading";

const inputClass =
  "w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-brand-royal focus:ring-2 focus:ring-brand-royal/20";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please fill in all fields.");
      return;
    }
    // Demo only: the backend endpoint for contact messages is added later.
    toast.success("Message received (demo mode, backend delivery comes later).");
    setForm({ name: "", email: "", message: "" });
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Contact us"
        title="We'd love to hear from you"
        subtitle="Questions about EduNexa? Send us a message."
      />
      <div className="grid gap-10 md:grid-cols-5">
        <div className="space-y-6 md:col-span-2">
          <div className="flex items-start gap-3">
            <Mail className="mt-1 text-brand-royal" size={22} />
            <div>
              <p className="font-semibold text-brand-navy">Email</p>
              <p className="text-slate-600">bhardwajanshika889@gmail.com</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="mt-1 text-brand-royal" size={22} />
            <div>
              <p className="font-semibold text-brand-navy">Phone</p>
              <p className="text-slate-600">+91 9410608824</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="mt-1 text-brand-royal" size={22} />
            <div>
              <p className="font-semibold text-brand-navy">Location</p>
              <p className="text-slate-600">India</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-3">
          <div>
            <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">Name</label>
            <input id="name" name="name" value={form.name} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">Email</label>
            <input id="email" name="email" type="email" value={form.email} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label htmlFor="message" className="mb-1 block text-sm font-medium text-slate-700">Message</label>
            <textarea id="message" name="message" rows={5} value={form.message} onChange={handleChange} className={inputClass} />
          </div>
          <button type="submit" className="w-full rounded-xl bg-brand-royal px-6 py-3 font-semibold text-white transition hover:bg-blue-700">
            Send message
          </button>
        </form>
      </div>
    </section>
  );
}