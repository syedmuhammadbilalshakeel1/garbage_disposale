import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  ClipboardCheck,
  FilePlus2,
  FileText,
  HandHelping,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  Menu,
  Settings,
  ShieldAlert,
  Sparkles,
  Truck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Role } from '../../types';
import { formatRelativeTime, roleLabel } from '../../lib/format';

interface NavItem {
  label: string;
  to: string;
  Icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface DashboardLayoutProps {
  section: Role;
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  section,
  title,
  subtitle,
  headerAction,
  children,
}) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const {
    currentUser,
    authReady,
    signInWithGoogle,
    notifications,
    reports,
    logout,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const userNotifications = useMemo(() => {
    const list =
      currentUser && currentUser.role !== 'ADMIN'
        ? notifications.filter((n) => n.userId === currentUser.uid)
        : notifications;
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [notifications, currentUser]);

  const unreadCount = userNotifications.filter((n) => !n.read).length;
  const pendingCount = reports.filter((r) => r.status === 'PENDING').length;

  const navByRole: Record<Role, NavItem[]> = {
    CITIZEN: [
      { label: 'Dashboard', to: '/citizen/dashboard', Icon: LayoutDashboard },
      { label: 'Report Garbage', to: '/citizen/report', Icon: FilePlus2 },
      { label: 'My Reports', to: '/citizen/my-reports', Icon: FileText },
      { label: 'Notifications', to: '/citizen/notifications', Icon: Bell, badge: unreadCount },
      { label: 'Profile', to: '/citizen/profile', Icon: UserCircle },
    ],
    VOLUNTEER: [
      { label: 'Dashboard', to: '/volunteer/dashboard', Icon: LayoutDashboard },
      { label: 'Available Tasks', to: '/volunteer/tasks', Icon: ClipboardCheck, badge: pendingCount },
      { label: 'My Tasks', to: '/volunteer/my-tasks', Icon: HandHelping },
      { label: 'Profile', to: '/volunteer/profile', Icon: UserCircle },
    ],
    DRIVER: [
      { label: 'Collector Route & Map', to: '/driver/dashboard', Icon: Truck },
    ],
    ADMIN: [
      { label: 'Dashboard', to: '/admin/dashboard', Icon: LayoutDashboard },
      { label: 'Manage Reports', to: '/admin/reports', Icon: ShieldAlert, badge: pendingCount },
      { label: 'Manage Users', to: '/admin/users', Icon: Users },
      { label: 'Cleanup Service', to: '/admin/volunteers', Icon: Sparkles },
      { label: 'Manage Trucks', to: '/admin/trucks', Icon: Truck },
      { label: 'Manage Areas', to: '/admin/areas', Icon: Map },
      { label: 'Manage Locations', to: '/admin/locations', Icon: MapPin },
      { label: 'Settings', to: '/admin/settings', Icon: Settings },
    ],
  };

  const navItems = navByRole[section];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-[#E6ECE8] px-5">
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-[#0F6A43] whitespace-nowrap"
        >
          Saaf Karachi
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1 text-[#4E6056] hover:bg-[#F1F5F2] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="px-3 pb-2 text-xs font-medium text-[#64746B]">
          {roleLabel(section)} Portal
        </div>
        <nav aria-label={`${roleLabel(section)} navigation`} className="space-y-1">
          {navItems.map(({ label, to, Icon, badge }) => {
            const active =
              pathname === to ||
              (to !== '/citizen/dashboard' &&
                to !== '/volunteer/dashboard' &&
                to !== '/driver/dashboard' &&
                to !== '/admin/dashboard' &&
                pathname.startsWith(to));
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#EAF3EE] text-[#0F6A43]'
                    : 'text-[#3C4D43] hover:bg-[#F3F6F4] hover:text-[#122019]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </span>
                {typeof badge === 'number' && badge > 0 && (
                  <span className="ml-2 font-mono text-xs font-medium text-[#0F6A43] tabular-nums">
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E6ECE8] p-4">
        {currentUser ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[#122019]">
                {currentUser.name}
              </div>
              <div className="truncate text-xs text-[#4E6056]">
                {roleLabel(currentUser.role)} · {currentUser.email}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-2 text-[#4E6056] hover:bg-[#F3F6F4] hover:text-[#B91C1C]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="flex w-full items-center justify-center rounded-lg bg-[#0F6A43] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0B5234]"
          >
            Login / Sign Up
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F9F8] text-[#122019]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[252px] shrink-0 border-r border-[#DDE4DF] lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[268px] border-r border-[#DDE4DF] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#DDE4DF] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DDE4DF] text-[#122019] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 truncate text-sm text-[#4E6056]">
              <span>{roleLabel(section)}</span>
              <span className="mx-2 text-[#9AA9A0]" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#122019]">{title}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {/* Top-Bar Notifications Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-expanded={notifOpen}
                aria-haspopup="menu"
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DDE4DF] bg-white text-[#122019] transition-colors hover:border-[#0F6A43] hover:text-[#0F6A43]"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#B91C1C] px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="menu"
                  aria-label="Notifications dropdown"
                  className="fixed inset-x-3 top-18 z-50 overflow-hidden rounded-xl border border-[#DDE4DF] bg-white shadow-xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-[360px]"
                >
                  <div className="flex items-center justify-between border-b border-[#E6ECE8] px-4 py-3">
                    <div className="text-sm font-semibold text-[#122019]">
                      Notifications{' '}
                      <span className="font-mono text-xs font-normal text-[#4E6056]">
                        ({unreadCount} unread)
                      </span>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6A43] hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark all
                      </button>
                    )}
                  </div>

                  <div className="max-h-[340px] divide-y divide-[#E6ECE8] overflow-y-auto">
                    {userNotifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#4E6056]">
                        No notifications yet.
                      </div>
                    ) : (
                      userNotifications.slice(0, 6).map((n) => {
                        const isCancel = n.type === 'TRIP_CANCELLED';
                        const isReport = n.type === 'REPORT_ASSIGNED';
                        return (
                          <div
                            key={n.id}
                            className={`flex items-start gap-3 px-4 py-3 ${
                              !n.read ? 'bg-[#F4FAF6]' : 'bg-white'
                            }`}
                          >
                            <div
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                                isCancel
                                  ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                  : isReport
                                    ? 'bg-[#FFFBEB] text-[#B45309]'
                                    : 'bg-[#EAF3EE] text-[#0F6A43]'
                              }`}
                            >
                              {isCancel ? (
                                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : isReport ? (
                                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2 text-[11px] text-[#4E6056]">
                                <span className="font-semibold text-[#122019]">
                                  {isCancel
                                    ? 'Trip Cancelled'
                                    : isReport
                                      ? 'Nearest Report'
                                      : 'Truck Alert'}
                                </span>
                                <span>{formatRelativeTime(n.createdAt)}</span>
                              </div>
                              <p className="mt-0.5 text-xs leading-snug text-[#3C4D43]">
                                {n.message}
                              </p>
                              {!n.read && (
                                <button
                                  type="button"
                                  onClick={() => markNotificationRead(n.id)}
                                  className="mt-1 text-[11px] font-semibold text-[#0F6A43] hover:underline"
                                >
                                  Mark read
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="border-t border-[#E6ECE8] bg-[#FAFBF9] px-4 py-2.5 text-center">
                    <Link
                      to={section === 'DRIVER' ? '/driver/dashboard' : '/citizen/notifications'}
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-[#0F6A43] hover:underline"
                    >
                      {section === 'DRIVER' ? 'Open Collector Console' : 'View all notifications'}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {headerAction}
            <Link
              to="/"
              className="hidden text-xs font-medium text-[#4E6056] whitespace-nowrap hover:text-[#0F6A43] sm:inline-block"
            >
              Public Site
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#122019] sm:text-3xl">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-sm text-[#4E6056]">{subtitle}</p>}
            </div>
          </div>
          {!authReady ? (
            <div className="rounded-xl border border-[#DDE4DF] bg-white p-10 text-center text-sm text-[#4E6056]">
              Connecting to Firebase...
            </div>
          ) : !currentUser ? (
            <div className="mx-auto max-w-md rounded-xl border border-[#DDE4DF] bg-white p-8 text-center">
              <h2 className="font-display text-lg font-bold text-[#122019]">
                Sign in with Firebase to continue
              </h2>
              <p className="mt-2 text-sm text-[#4E6056]">
                All reports, users, areas, trucks, and alerts are stored live in Cloud Firestore.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="mt-5 rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234]"
              >
                Continue with Google
              </button>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
};
