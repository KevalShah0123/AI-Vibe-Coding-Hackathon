import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const linkClass = ({ isActive }) =>
  [
    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive ? 'bg-surface-600 text-accent' : 'text-slate-400 hover:bg-surface-700 hover:text-slate-200',
  ].join(' ');

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-svh flex-col overflow-hidden">
      <header className="z-20 shrink-0 border-b border-slate-800/80 bg-surface-900/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="font-display text-lg font-semibold tracking-tight text-white">
              Call<span className="text-accent">Coach</span>
            </span>
            <nav className="flex flex-wrap gap-1">
              <NavLink to="/dashboard" className={linkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/calls" className={linkClass}>
                Calls
              </NavLink>
              <NavLink to="/upload" className={linkClass}>
                Upload
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="max-w-[160px] truncate text-sm text-slate-400" title={user?.email}>
              {user?.name}
            </span>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-surface-700"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col overflow-y-auto px-4 py-4">
        <Outlet />
      </main>
    </div>
  );
}
