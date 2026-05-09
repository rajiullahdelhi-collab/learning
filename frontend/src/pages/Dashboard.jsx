import React from "react";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { computeProjectProgress, computeProjectStatus, formatINR, formatDate, daysBetween, getActiveStage } from "@/lib/helpers";
import { STAGES, ROLE_LABELS } from "@/lib/constants";
import { ProjectStatusBadge, PriorityBadge } from "@/components/Badges";
import NewProjectDialog from "@/components/NewProjectDialog";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  PieChart, Pie, Legend,
} from "recharts";
import { ArrowUpRight, AlertTriangle, CheckCircle2, Activity, CalendarClock, TrendingUp } from "lucide-react";

const COLORS = ["#312E81", "#EA580C", "#1D4ED8", "#15803D", "#B91C1C", "#71717A"];

export default function Dashboard() {
  const { projects, activity, consultants, loading } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (loading) return <div className="text-sm text-zinc-500 italic">Loading…</div>;

  const kpis = projects.reduce((acc, p) => {
    const status = computeProjectStatus(p);
    acc.total++;
    if (status === "completed") acc.completed++;
    else acc.active++;
    if (status === "on_track") acc.onTrack++;
    if (status === "at_risk") acc.atRisk++;
    if (status === "delayed") acc.delayed++;
    return acc;
  }, { total: 0, active: 0, onTrack: 0, atRisk: 0, delayed: 0, completed: 0 });

  const stageCounts = STAGES.map((s) => ({
    name: s.name.length > 14 ? s.name.slice(0, 13) + "…" : s.name,
    full: s.name,
    count: projects.filter((p) => getActiveStage(p)?.id === s.id).length,
  })).filter((x) => x.count > 0);

  const consultantCounts = consultants.map((c) => ({
    name: c.name,
    value: projects.filter((p) => p.consultant_id === c.id).length,
  })).filter((x) => x.value > 0);
  if (projects.some((p) => !p.consultant_id)) {
    consultantCounts.push({ name: "Unassigned", value: projects.filter((p) => !p.consultant_id).length });
  }

  const today = new Date();
  const upcoming = projects
    .filter((p) => { const d = daysBetween(today, p.go_live_date); return d >= -30 && d <= 90; })
    .sort((a, b) => new Date(a.go_live_date) - new Date(b.go_live_date))
    .slice(0, 6);

  const isSchool = user?.role === "school";

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-1">{ROLE_LABELS[user?.role]} · Overview</p>
          <h1 className="font-display text-4xl font-extrabold tracking-tighter">Implementation Console</h1>
          <p className="text-sm text-zinc-600 mt-1.5 max-w-2xl">{isSchool
            ? "Live status of your school onboarding programme — milestones, checklists, and team in one place."
            : "Operational state of every school onboarding — from sales handoff to closure. Filtered to your scope."}</p>
        </div>
        {(user?.role === "sales" || user?.role === "head") && <NewProjectDialog />}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px bg-zinc-200 border border-zinc-200 rounded-md overflow-hidden">
        <Kpi label="Total Projects" value={kpis.total} icon={<Activity className="h-3.5 w-3.5" />} />
        <Kpi label="Active" value={kpis.active} accent="indigo" />
        <Kpi label="On Track" value={kpis.onTrack} accent="emerald" icon={<CheckCircle2 className="h-3.5 w-3.5" />} />
        <Kpi label="At Risk" value={kpis.atRisk} accent="amber" />
        <Kpi label="Delayed" value={kpis.delayed} accent="red" icon={<AlertTriangle className="h-3.5 w-3.5" />} />
        <Kpi label="Completed" value={kpis.completed} accent="zinc" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-zinc-200 rounded-md p-5">
          <ChartHeader title="Projects by Current Stage" subtitle="Where each engagement currently sits in the 17-stage pipeline" />
          {stageCounts.length === 0 ? <EmptyChart /> : (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={stageCounts} margin={{ top: 10, right: 10, left: -10, bottom: 40 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#52525B" }} angle={-30} textAnchor="end" height={60} interval={0} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#52525B" }} />
                  <Tooltip cursor={{ fill: "#F4F4F5" }} contentStyle={{ fontSize: 11, borderRadius: 6, border: "1px solid #E4E4E7" }} labelFormatter={(_, p) => p?.[0]?.payload?.full || ""} />
                  <Bar dataKey="count" fill="#312E81" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        <div className="bg-white border border-zinc-200 rounded-md p-5">
          <ChartHeader title="Workload by Consultant" subtitle="Project distribution" />
          {consultantCounts.length === 0 ? <EmptyChart /> : (
            <div className="h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={consultantCounts} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                    {consultantCounts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6, border: "1px solid #E4E4E7" }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} iconType="square" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-zinc-200 rounded-md">
          <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
            <div className="flex items-center gap-2"><CalendarClock className="h-4 w-4 text-zinc-500" /><h3 className="font-display font-bold text-base tracking-tight">Upcoming Go-Lives</h3></div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Next 90 days</span>
          </div>
          {upcoming.length === 0 ? (
            <p className="px-5 py-8 text-sm text-zinc-500 italic">No upcoming go-lives.</p>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {upcoming.map((p) => {
                const d = daysBetween(today, p.go_live_date);
                const status = computeProjectStatus(p);
                const progress = computeProjectProgress(p);
                return (
                  <li key={p.id}>
                    <button onClick={() => navigate(`/projects/${p.id}`)} data-testid={`upcoming-${p.id}`}
                      className="w-full text-left px-5 py-3.5 hover:bg-zinc-50 flex items-center gap-4 group">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-sm truncate">{p.school_name}</span>
                          <ProjectStatusBadge status={status} />
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                          <span className="font-mono-data">{formatDate(p.go_live_date)}</span>
                          <span>·</span>
                          <span>{d >= 0 ? `in ${d} days` : `${Math.abs(d)} days overdue`}</span>
                          <span>·</span>
                          <span className="font-mono-data">{progress}% complete</span>
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-zinc-300 group-hover:text-zinc-900 transition-colors" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="bg-white border border-zinc-200 rounded-md">
          <div className="px-5 py-4 border-b border-zinc-200 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-zinc-500" />
            <h3 className="font-display font-bold text-base tracking-tight">Recent Activity</h3>
          </div>
          <ul className="divide-y divide-zinc-200 max-h-[350px] overflow-y-auto scrollbar-thin">
            {(activity || []).slice(0, 8).map((a) => (
              <li key={a.id} className="px-5 py-3">
                <p className="text-xs leading-snug text-zinc-800">{a.message}</p>
                <p className="text-[10px] text-zinc-500 font-mono-data mt-1">{new Date(a.created_at).toLocaleString("en-IN")}</p>
              </li>
            ))}
            {(!activity || activity.length === 0) && <li className="px-5 py-6 text-xs italic text-zinc-500">No activity yet</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

const Kpi = ({ label, value, accent = "zinc", icon }) => {
  const colors = { zinc: "text-zinc-900", indigo: "text-indigo-900", emerald: "text-emerald-700", amber: "text-amber-700", red: "text-red-700" };
  return (
    <div className="bg-white px-4 py-4">
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 mb-2">
        {icon}<span>{label}</span>
      </div>
      <div className={`font-display text-3xl font-black tracking-tighter ${colors[accent]}`}>{value}</div>
    </div>
  );
};
const ChartHeader = ({ title, subtitle }) => (
  <div className="mb-3"><h3 className="font-display font-bold text-base tracking-tight">{title}</h3><p className="text-[11px] text-zinc-500 mt-0.5">{subtitle}</p></div>
);
const EmptyChart = () => <div className="h-72 flex items-center justify-center text-xs text-zinc-400 italic">No data to display</div>;
