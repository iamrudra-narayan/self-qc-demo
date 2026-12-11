import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  ClipboardCheck,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PlayCircle,
  ScrollText,
  SlidersHorizontal,
  UserCircle,
  Users,
  X,
  Globe,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND } from '../config/brand';
import { initials } from '../lib/format';
import { Toaster } from './ui/Toaster';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

interface PortalLayoutProps {
  mode: 'ADMIN' | 'USER';
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({ mode }) => {
  const { currentUser, isAuthenticated, signOut, users } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const pendingCount = users.filter((u) => u.status === 'PENDING_APPROVAL').length;

  const groups: NavGroup[] = useMemo(
    () =>
      mode === 'ADMIN'
        ? [
            { label: 'Overview', items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
            {
              label: 'Access',
              items: [{ to: '/admin/users', label: 'Users & approvals', icon: Users, badge: pendingCount }],
            },
            {
              label: 'Policy',
              items: [
                { to: '/admin/settings', label: 'Domains & settings', icon: SlidersHorizontal },
                { to: '/admin/checklists', label: 'Checklists & samples', icon: ClipboardCheck },
              ],
            },
            {
              label: 'Monitoring',
              items: [
                { to: '/admin/runs', label: 'QC runs', icon: Activity },
                { to: '/admin/audit-logs', label: 'Audit log', icon: ScrollText },
                { to: '/admin/error-logs', label: 'Error log', icon: AlertOctagon },
              ],
            },
          ]
        : [
            {
              label: 'Workspace',
              items: [
                { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { to: '/app/run-qc', label: 'New QC run', icon: PlayCircle },
                { to: '/app/history', label: 'Run history', icon: History },
                { to: '/app/checklists', label: 'Checklists', icon: ListChecks },
              ],
            },
            {
              label: 'Account',
              items: [{ to: '/app/profile', label: 'Profile & security', icon: UserCircle }],
            },
          ],
    [mode, pendingCount]
  );

  if (!isAuthenticated) {
    return <Navigate to="/auth/signin" replace />;
  }
  if (mode === 'ADMIN' && currentUser.role !== 'SUPER_ADMIN') {
    return <Navigate to="/app/dashboard" replace />;
  }

  const allItems = groups.flatMap((g) => g.items);
  const activeItem = allItems.find((i) => location.pathname.startsWith(i.to));
  const sectionLabel = mode === 'ADMIN' ? 'Super Admin' : 'Workspace';
  const pageLabel = activeItem?.label ?? 'Run result';

  const handleSignOut = () => {
    signOut();
    navigate('/auth/signin', { replace: true });
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-rail text-white">
      <div className="flex h-14 items-center gap-2.5 border-b border-rail-line px-5">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-[11px] font-bold tracking-wide text-white">
          {BRAND.mark}
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold leading-4">{BRAND.productName}</div>
          <div className="truncate text-[11px] leading-4 text-rail-muted">{sectionLabel}</div>
        </div>
      </div>

      <nav className="scroll-thin flex-1 space-y-5 overflow-y-auto px-3 py-5" aria-label="Main">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-rail-muted">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `group relative flex items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition ${
                        isActive ? 'bg-rail-active text-white' : 'text-rail-muted hover:bg-rail-hover hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-accent-ring" />}
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          {item.label}
                        </span>
                        {item.badge ? (
                          <span className="rounded-full bg-flag px-1.5 py-px text-[11px] font-semibold tabular-nums text-white">
                            {item.badge}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-rail-line p-3">
        <div className="flex items-center gap-3 rounded-md px-2 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rail-active text-[11px] font-semibold text-white">
            {initials(currentUser.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium">{currentUser.fullName}</div>
            <div className="truncate text-[11px] text-rail-muted">{currentUser.email}</div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="rounded-md p-1.5 text-rail-muted transition hover:bg-rail-hover hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 lg:block">{sidebar}</aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-[260px] shadow-pop">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3 z-10 rounded-md p-1.5 text-rail-muted hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-line bg-white/95 px-4 backdrop-blur lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-md p-1.5 text-ink-3 hover:bg-canvas lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[13px]">
              <span className="truncate text-ink-3">{sectionLabel}</span>
              <span className="text-ink-4">/</span>
              <span className="truncate font-medium text-ink">{pageLabel}</span>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1.5 rounded-full border border-line bg-canvas px-3 py-1 text-[12px] text-ink-3 md:flex">
              <Globe className="h-3.5 w-3.5" />
              <span className="font-mono text-[12px] text-ink-2">{currentUser.domain}</span>
              <span className="text-ink-4">·</span>
              <span>PDF only</span>
            </div>
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent lg:hidden"
              aria-label={currentUser.fullName}
            >
              {initials(currentUser.fullName)}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1280px]">
            <Outlet />
          </div>
        </main>
      </div>

      <Toaster />
    </div>
  );
};
