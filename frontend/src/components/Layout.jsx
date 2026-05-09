import React from "react";
import { Outlet, NavLink, useNavigate, Navigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard, FolderKanban, Plus, GitBranch, Users, Receipt, BarChart3,
  Bell, ChevronRight, LogOut, Settings, CheckCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useApp } from "@/context/AppContext";
import { useNotifications } from "@/hooks/useNotifications";
import { ROLE_LABELS, ROLE_NAV } from "@/lib/constants";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Toaster } from "@/components/ui/sonner";

const NAV_ITEMS = {
  dashboard:    { label: "Dashboard", icon: LayoutDashboard, to: "/" },
  all_projects: { label: "All Projects", icon: FolderKanban, to: "/projects" },
  my_projects:  { label: "My Projects", icon: FolderKanban, to: "/my-projects" },
  new_project:  { label: "New Project", icon: Plus, to: "/projects/new" },
  timeline:     { label: "Timeline", icon: GitBranch, to: "/timeline" },
  workload:     { label: "Team Workload", icon: Users, to: "/workload" },
  expenses:     { label: "Expenses", icon: Receipt, to: "/expenses" },
  reports:      { label: "Reports", icon: BarChart3, to: "/reports" },
  settings:     { label: "Setup & Masters", icon: Settings, to: "/settings" },
};

export default function Layout() {
  const { user, checking, logout } = useAuth();
  const { activity } = useApp();
  const { items: notifications, unread, markRead, markAllRead } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();

  if (checking) return <div className="min-h-screen flex items-center justify-center text-sm text-zinc-500">Loading…</div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  const allowed = ROLE_NAV[user.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-[#FAFAFC]">
      <aside className="w-64 bg-white border-r border-zinc-200 hidden md:flex flex-col" data-testid="sidebar">
        <div className="px-5 py-5 border-b border-zinc-200">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-md bg-indigo-900 flex items-center justify-center">
              <span className="text-white font-display font-black text-sm">E</span>
            </div>
            <div className="leading-tight">
              <div className="font-display font-extrabold text-[15px] tracking-tight">EduNext</div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Implementation Tracker</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto scrollbar-thin">
          {allowed.map((key) => {
            const item = NAV_ITEMS[key];
            if (!item) return null;
            const Icon = item.icon;
            return (
              <NavLink
                key={key}
                to={item.to}
                end={item.to === "/"}
                data-testid={`nav-${key}`}
                className={({ isActive }) =>
                  `group flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-zinc-100 text-zinc-900 border-l-[3px] border-indigo-900 pl-[9px]"
                      : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                  }`
                }
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-zinc-200">
          <button
            data-testid="logout-btn"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500 hover:text-red-700 hover:bg-red-50/40"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-zinc-200 flex items-center justify-between px-5 sticky top-0 z-30" data-testid="topbar">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <div className="h-8 w-8 rounded-md bg-indigo-900 flex items-center justify-center">
                <span className="text-white font-display font-black text-sm">E</span>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">
              <span>EduNext</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-zinc-900">Operations Console</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button data-testid="notifications-btn" className="relative h-9 w-9 rounded-md border border-zinc-200 hover:bg-zinc-50 flex items-center justify-center">
                  <Bell className="h-4 w-4 text-zinc-700" strokeWidth={1.75} />
                  {unread > 0 && (
                    <span data-testid="notifications-badge" className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-96 p-0 max-h-[480px] overflow-hidden flex flex-col">
                <div className="flex items-center justify-between px-3 py-2.5 border-b border-zinc-200">
                  <DropdownMenuLabel className="text-xs uppercase tracking-[0.12em] text-zinc-500 font-semibold p-0">Notifications</DropdownMenuLabel>
                  {unread > 0 && (
                    <button onClick={markAllRead} data-testid="mark-all-read"
                      className="flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] font-semibold text-indigo-900 hover:text-indigo-700">
                      <CheckCheck className="h-3 w-3" /> Mark all read
                    </button>
                  )}
                </div>
                <div className="overflow-y-auto scrollbar-thin flex-1">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <Bell className="h-6 w-6 mx-auto text-zinc-300 mb-2" strokeWidth={1.5} />
                      <p className="text-xs text-zinc-500 italic">No notifications yet</p>
                      <p className="text-[10px] text-zinc-400 mt-1">You'll get pinged on assignments, stage updates, and comments.</p>
                    </div>
                  ) : notifications.map((n) => (
                    <button key={n.id} data-testid={`notif-${n.id}`}
                      onClick={() => {
                        if (!n.read_at) markRead(n.id);
                        if (n.project_id) navigate(`/projects/${n.project_id}`);
                      }}
                      className={`w-full text-left px-3 py-2.5 border-b border-zinc-100 last:border-b-0 hover:bg-zinc-50 transition-colors flex gap-2 ${!n.read_at ? "bg-orange-50/40" : ""}`}>
                      {!n.read_at && <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-orange-600 shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className={`text-xs font-semibold truncate ${!n.read_at ? "text-zinc-900" : "text-zinc-600"}`}>{n.title}</p>
                          <span className="text-[9px] text-zinc-500 font-mono-data shrink-0">
                            {timeAgo(n.created_at)}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-600 mt-0.5 leading-snug line-clamp-2">{n.message}</p>
                      </div>
                    </button>
                  ))}
                </div>
                {(activity || []).length > 0 && (
                  <div className="border-t border-zinc-200 px-3 py-2 bg-zinc-50">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Last activity · {timeAgo(activity[0].created_at)}</p>
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User badge */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button data-testid="user-menu" className="flex items-center gap-2 px-2 py-1 border border-zinc-200 rounded-md hover:bg-zinc-50">
                  <div className="h-7 w-7 rounded-md bg-zinc-900 text-white flex items-center justify-center font-display font-bold text-xs">
                    {user.initials || user.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                  </div>
                  <div className="leading-tight text-left hidden sm:block">
                    <div className="text-xs font-semibold truncate max-w-[140px]">{user.name}</div>
                    <div className="text-[10px] text-zinc-500 uppercase tracking-[0.1em]">{ROLE_LABELS[user.role]}</div>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="text-xs font-semibold">{user.name}</div>
                  <div className="text-[10px] text-zinc-500 mt-0.5">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-700 focus:text-red-700" data-testid="user-menu-logout">
                  <LogOut className="h-3.5 w-3.5 mr-2" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 min-w-0 px-5 md:px-8 py-6">
          <Outlet />
        </main>
      </div>

      <Toaster position="bottom-right" />
    </div>
  );
}


function timeAgo(iso) {
  if (!iso) return "—";
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const sec = Math.round(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.round(hr / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}
