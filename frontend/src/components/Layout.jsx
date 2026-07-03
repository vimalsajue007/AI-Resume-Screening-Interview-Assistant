import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: "M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6V11h-6v9zm0-16v5h6V4h-6z" },
  { to: "/candidates", label: "Candidates", icon: "M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 0114 0" },
  { to: "/jobs", label: "Job Descriptions", icon: "M9 2h6a1 1 0 011 1v2h3a2 2 0 012 2v3H2V7a2 2 0 012-2h3V3a1 1 0 011-1zm-5 9h16v9a2 2 0 01-2 2H6a2 2 0 01-2-2v-9zm7 3v3h2v-3h-2z" },
  { to: "/evaluations", label: "History", icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" },
];

function LogoMark({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none">
      <circle cx="15" cy="15" r="13" stroke="#7C3AED" strokeWidth="2.2" />
      <path d="M15 7v8l6 3.5" stroke="#C026D3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function NavList({ onNavigate }) {
  return (
    <nav className="flex-1 px-3 py-4 space-y-1">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              isActive ? "bg-primary-light text-primary-dark" : "text-ink/70 hover:bg-paper hover:text-ink"
            }`
          }
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
            <path d={item.icon} />
          </svg>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-surface border-r border-line">
        <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2.5 px-6 py-6 border-b border-line">
          <LogoMark />
          <span className="font-display text-lg font-semibold text-ink tracking-tight">HireLens</span>
        </button>

        <NavList />

        <div className="px-4 py-4 border-t border-line">
          <p className="text-sm font-medium text-ink truncate">{user?.full_name}</p>
          <p className="text-xs text-muted mb-3">{user?.role}</p>
          <button onClick={logout} className="btn-secondary w-full text-sm">
            Log out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-30 bg-paper/90 backdrop-blur border-b border-line">
        <div className="flex items-center justify-between h-16 px-4">
          <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2">
            <LogoMark size={26} />
            <span className="font-display text-base font-semibold text-ink">HireLens</span>
          </button>
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg text-ink hover:bg-white"
            aria-label="Open menu"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 bg-surface h-full flex flex-col shadow-pop">
            <div className="flex items-center justify-between px-6 py-6 border-b border-line">
              <div className="flex items-center gap-2.5">
                <LogoMark />
                <span className="font-display text-lg font-semibold text-ink">HireLens</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="text-muted hover:text-ink text-xl leading-none">
                &times;
              </button>
            </div>
            <NavList onNavigate={() => setMobileOpen(false)} />
            <div className="px-4 py-4 border-t border-line">
              <p className="text-sm font-medium text-ink truncate">{user?.full_name}</p>
              <p className="text-xs text-muted mb-3">{user?.role}</p>
              <button onClick={logout} className="btn-secondary w-full text-sm">
                Log out
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 md:ml-64">
        <div className="max-w-6xl mx-auto px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
