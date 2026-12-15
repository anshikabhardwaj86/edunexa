import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";
import useAuth from "../hooks/useAuth";
import { navLinks } from "../utils/siteData";
import { dashboardPath } from "../utils/roles";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? "text-brand-royal" : "text-slate-600 hover:text-brand-royal"
    }`;

  const authButtons = (mobile = false) => {
    if (loading) return null;
    const base = mobile ? "flex-1 text-center" : "";
    if (user) {
      return (
        <>
          <Link
            to={dashboardPath(user.role)}
            onClick={() => setOpen(false)}
            className={`${base} rounded-lg bg-brand-royal px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700`}
          >
            Dashboard
          </Link>
          <button
            onClick={handleLogout}
            className={`${base} rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-slate-100`}
          >
            Logout
          </button>
        </>
      );
    }
    return (
      <>
        <Link
          to="/login"
          onClick={() => setOpen(false)}
          className={`${base} rounded-lg px-4 py-2 text-sm font-semibold text-brand-navy ${
            mobile ? "border border-slate-300" : "hover:bg-slate-100"
          }`}
        >
          Login
        </Link>
        <Link
          to="/register"
          onClick={() => setOpen(false)}
          className={`${base} rounded-lg bg-brand-royal px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700`}
        >
          Get Started
        </Link>
      </>
    );
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="EduNexa home">
          <Logo size={36} />
        </Link>

        <ul className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} end={link.to === "/"} className={linkClass}>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 md:flex">{authButtons(false)}</div>

        <button
          className="rounded-lg p-2 text-brand-navy hover:bg-slate-100 md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 pb-4 md:hidden">
          <ul className="flex flex-col gap-1 py-3">
            {navLinks.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.to === "/"}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-lg px-3 py-2 text-base font-medium ${
                      isActive ? "bg-blue-50 text-brand-royal" : "text-slate-700 hover:bg-slate-50"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="flex gap-3">{authButtons(true)}</div>
        </div>
      )}
    </header>
  );
}