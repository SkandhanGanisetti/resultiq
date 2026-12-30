import { NavLink, Outlet } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import Button from '../ui/Button.jsx';
import ThemeToggle from '../ui/ThemeToggle.jsx';

// Responsive layout:
//  - phone  (< 768px):  top bar + bottom tab bar
//  - tablet (>= 768px): icon-only sidebar
//  - desktop (>= 1024px): full sidebar with labels
// Small red count shown on a nav item (for example unread notices).
function CountBadge({ count, className = '' }) {
  if (!count) return null;
  return (
    <span
      className={`absolute flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-none text-on-primary ${className}`}
      aria-label={`${count} unread`}
    >
      {count > 9 ? '9+' : count}
    </span>
  );
}

export default function AppShell({ items, panelName }) {
  const { user, logout } = useAuth();

  const sideLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors justify-center lg:justify-start ${
      isActive ? 'bg-primary-light text-primary' : 'text-muted hover:bg-hover hover:text-ink'
    }`;

  const tabLinkClass = ({ isActive }) =>
    `flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium ${
      isActive ? 'text-primary' : 'text-muted'
    }`;

  return (
    <div className="min-h-screen">
      {/* Sidebar (tablet and desktop) */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[72px] flex-col border-r border-line bg-surface md:flex lg:w-60">
        <div className="flex h-16 items-center justify-center gap-2.5 border-b border-line px-4 lg:justify-start lg:px-5">
          <span className="text-lg font-semibold text-primary lg:hidden">RIQ</span>
          <span className="hidden text-lg font-semibold lg:block">ResultIQ</span>
        </div>
        <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
          {items.map(({ to, label, icon: Icon, badge }) => (
            <NavLink key={to} to={to} className={sideLinkClass} title={label}>
              <span className="relative shrink-0">
                <Icon className="h-5 w-5" aria-hidden="true" />
                <CountBadge count={badge} className="-right-2 -top-2 lg:hidden" />
              </span>
              <span className="hidden lg:inline">{label}</span>
              {badge > 0 && (
                <span
                  className="ml-auto hidden h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-xs font-semibold text-on-primary lg:flex"
                  aria-label={`${badge} unread`}
                >
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="md:pl-[72px] lg:pl-60">
        {/* Top bar */}
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-line bg-surface px-4 md:px-8">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-ink">{panelName}</span>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{user?.fullName}</p>
              <p className="text-xs capitalize text-muted">{user?.role}</p>
            </div>
            <Button variant="secondary" onClick={logout} className="px-3 py-2">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </header>

        <main className="p-4 pb-24 md:p-8 md:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Bottom tab bar (phone) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Main navigation"
      >
        {items.map(({ to, label, icon: Icon, badge }) => (
          <NavLink key={to} to={to} className={tabLinkClass}>
            <span className="relative">
              <Icon className="h-5 w-5" aria-hidden="true" />
              <CountBadge count={badge} className="-right-2.5 -top-2" />
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
