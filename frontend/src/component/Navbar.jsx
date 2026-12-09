import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/authState";
import { healthApi } from "../services/api";
import NotificationBell from "./NotificationBell";

const NAV_LINKS = [
  { to: "/home", label: "Dashboard" },
  { to: "/projects", label: "Projects" },
  { to: "/employees", label: "Employees" },
  { to: "/users", label: "Users" },
  { to: "/upload", label: "Media" },
  { to: "/ai", label: "AI Assistant" },
  { to: "/live", label: "Live" },
];

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [apiStatus, setApiStatus] = useState("checking");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    healthApi
      .check()
      .then(() => {
        if (active) setApiStatus("online");
      })
      .catch(() => {
        if (active) setApiStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const linkClass = ({ isActive }) =>
    isActive
      ? "rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm shadow-indigo-500/25 transition"
      : "rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900";

  const statusBadge =
    apiStatus === "online"
      ? { dot: "bg-emerald-500", bg: "bg-emerald-50 text-emerald-700", text: "API Online" }
      : apiStatus === "offline"
        ? { dot: "bg-rose-500", bg: "bg-rose-50 text-rose-700", text: "API Offline" }
        : { dot: "bg-amber-500", bg: "bg-amber-50 text-amber-700", text: "Checking API" };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to={isAuthenticated ? "/home" : "/login"} className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-bold text-white shadow-sm shadow-indigo-500/30">
            P
          </span>
          <div>
            <span className="block text-base font-bold leading-tight tracking-tight text-slate-900">
              Pulse Work
            </span>
            <span className="block text-[11px] font-medium text-slate-400">
              Team Workspace
            </span>
          </div>
        </Link>

        {isAuthenticated && (
          <div className="hidden items-center gap-1.5 md:flex">
            {NAV_LINKS.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <span
            className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex ${statusBadge.bg}`}
          >
            <span className={`h-2 w-2 rounded-full ${statusBadge.dot}`} />
            {statusBadge.text}
          </span>

          {isAuthenticated ? (
            <div className="hidden items-center gap-2 md:flex">
              <NotificationBell />
              <span className="max-w-28 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {user?.name}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                  user?.role === "admin"
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {user?.role || "user"}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Sign in
            </Link>
          )}

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label="Toggle menu"
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 md:hidden cursor-pointer"
            >
              {mobileOpen ? "Close" : "Menu"}
            </button>
          )}
        </div>
      </nav>

      {isAuthenticated && mobileOpen && (
        <div className="border-t border-slate-200/80 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={linkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="truncate text-xs font-medium text-slate-600">{user?.email}</span>
            <button
              type="button"
              onClick={() => {
                logout();
                setMobileOpen(false);
              }}
              className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
