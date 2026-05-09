import React from "react";
import { Outlet, NavLink, useNavigate, Navigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard, FolderKanban, Plus, GitBranch, Users, Receipt, BarChart3,
  Bell, ChevronRight, LogOut, Settings,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useApp } from "@/context/AppContext";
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
                  {activity?.length > 0 && <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-orange-600" />}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="text-xs uppercase tracking-[0.12em] text-zinc-500 font-semibold">Recent Activity</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(activity || []).slice(0, 5).map((a) => (
                  <DropdownMenuItem key={a.id} className="flex flex-col items-start py-2.5">
                    <span className="text-xs leading-snug">{a.message}</span>
                    <span className="text-[10px] text-zinc-500 font-mono-data mt-1">{new Date(a.created_at).toLocaleString("en-IN")}</span>
                  </DropdownMenuItem>
                ))}
                {(!activity || activity.length === 0) && <DropdownMenuItem className="text-xs text-zinc-500 italic">No activity yet</DropdownMenuItem>}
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
