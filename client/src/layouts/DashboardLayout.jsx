import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, ChevronsLeft, ChevronsRight, ChevronDown, UserCircle } from "lucide-react";
import Logo from "../components/Logo";
import Avatar from "../components/Avatar";
import NotificationBell from "../components/NotificationBell";
import useAuth from "../hooks/useAuth";
import { sidebarLinks } from "../utils/navConfig";
import { dashboardPath } from "../utils/roles";

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false); // desktop only
  const [mobileOpen, setMobileOpen] = useState(false); // phones only
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const links = sidebarLinks[user?.role] || [];
  const base = dashboardPath(user?.role);

  // Close the profile dropdown when clicking elsewhere
  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  const sidebarButton = `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-blue-100/80 transition hover:bg-white/10 hover:text-white ${
    collapsed ? "lg:justify-center" : ""
  }`;

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Dark overlay behind the mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-brand-navy text-white transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          collapsed ? "lg:w-20" : "lg:w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div
          className={`flex h-16 items-center justify-between border-b border-white/10 px-4 ${
            collapsed ? "lg:justify-center lg:px-0" : ""
          }`}
        >
          <Link to={base} aria-label="EduNexa dashboard" className={collapsed ? "lg:hidden" : ""}>
            <Logo theme="light" size={34} />
          </Link>
          {collapsed && (
            <Link to={base} aria-label="EduNexa dashboard" className="hidden lg:block">
              <Logo variant="compact" size={38} />
            </Link>
          )}
          <button
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/10 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {links.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-brand-royal text-white shadow"
                    : "text-blue-100/80 hover:bg-white/10 hover:text-white"
                } ${collapsed ? "lg:justify-center" : ""}`
              }
            >
              <Icon size={20} className="shrink-0" />
              <span className={collapsed ? "lg:hidden" : ""}>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-3">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={`${sidebarButton} hidden lg:flex`}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronsRight size={20} /> : <ChevronsLeft size={20} />}
            <span className={collapsed ? "lg:hidden" : ""}>Collapse</span>
          </button>
          <button onClick={handleLogout} className={sidebarButton} title="Logout">
            <LogOut size={20} className="shrink-0" />
            <span className={collapsed ? "lg:hidden" : ""}>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button
            className="rounded-lg p-2 text-brand-navy hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>

          <div className="ml-auto flex items-center gap-2">
            <NotificationBell />

            <div ref={menuRef} className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-slate-100"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <Avatar name={user?.name || ""} src={user?.profileImage} size={36} />
                <span className="hidden text-left sm:block">
                  <span className="block text-sm font-semibold leading-tight text-brand-navy">{user?.name}</span>
                  <span className="block text-xs capitalize text-slate-500">{user?.role}</span>
                </span>
                <ChevronDown size={16} className="text-slate-500" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-sm font-semibold text-brand-navy">{user?.name}</p>
                    <p className="truncate text-xs text-slate-500">{user?.email}</p>
                  </div>
                  <Link
                    to={`${base}/profile`}
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <UserCircle size={16} /> My profile
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}