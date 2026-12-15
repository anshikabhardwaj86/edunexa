import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import Logo from "./Logo";

const linkClass = "text-sm text-blue-100/80 transition hover:text-white";

export default function Footer() {
  return (
    <footer className="bg-brand-navy text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <Logo theme="light" size={40} />
          <p className="mt-4 max-w-sm text-sm text-blue-100/80">
            Learn Smarter. Grow Further. EduNexa is a learning management system for admins, teachers and students.
          </p>
          <p className="mt-4 flex items-center gap-2 text-sm text-blue-100/80">
            <Mail size={16} /> support@edunexa.example
          </p>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-blue-200">Explore</h3>
          <ul className="space-y-2">
            <li><Link className={linkClass} to="/about">About Us</Link></li>
            <li><Link className={linkClass} to="/courses">Courses</Link></li>
            <li><Link className={linkClass} to="/features">Features</Link></li>
            <li><Link className={linkClass} to="/contact">Contact Us</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-blue-200">Account</h3>
          <ul className="space-y-2">
            <li><Link className={linkClass} to="/login">Login</Link></li>
            <li><Link className={linkClass} to="/register">Register</Link></li>
            <li><Link className={linkClass} to="/forgot-password">Forgot Password</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-sm text-blue-100/70">
        © {new Date().getFullYear()} EduNexa. All rights reserved.
      </div>
    </footer>
  );
}