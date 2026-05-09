import React from "react";
import { useApp } from "@/context/AppContext";
import { useNavigate } from "react-router-dom";
import { computeProjectStatus, getActiveStage, daysBetween } from "@/lib/helpers";
import { ProjectStatusBadge } from "@/components/Badges";

export default function Workload() {
  const { consultants, projects } = useApp();
  const navigate = useNavigate();

  const data = consultants.map((c) => {
    const proj = projects.filter((p) => p.consultant_id === c.id);
    const active = proj.filter((p) => computeProjectStatus(p) !== "completed");
    const stageBreakdown = active.reduce((acc, p) => {
      const stage = getActiveStage(p); const key = stage?.name || "—";
      acc[key] = (acc[key] || 0) + 1; return acc;
    }, {});
    const today = new Date();
    const overdue = active.filter((p) => daysBetween(today, p.go_live_date) < 0).length;
    const load = !c.active ? "inactive" : active.length === 0 ? "low" : active.length <= 1 ? "low" : active.length <= 2 ? "medium" : "high";
    return { c, proj, active, stageBreakdown, overdue, load };
  });

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-1">People · Capacity</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tighter">Team Workload</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.map(({ c, proj, active, stageBreakdown, overdue, load }) => {
          const loadMeta = {
            low: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", label: "Low Load" },
            medium: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", label: "Medium Load" },
            high: { bg: "bg-red-50", text: "text-red-700", border: "border-red-200", label: "High Load" },
            inactive: { bg: "bg-zinc-100", text: "text-zinc-500", border: "border-zinc-200", label: "Inactive" },
          }[load];
          return (
            <div key={c.id} className={`bg-white border border-zinc-200 rounded-md p-5 space-y-4 ${!c.active ? "opacity-70" : ""}`} data-testid={`workload-${c.id}`}>
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-md bg-zinc-900 text-white flex items-center justify-center font-display font-bold">{c.initials}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-display font-bold text-base tracking-tight">{c.name}</div>
                  <div className="text-[11px] text-zinc-500">{c.city} · {c.email}</div>
                </div>
                <span className={`text-[10px] px-2 py-0.5 font-semibold uppercase tracking-[0.08em] rounded border ${loadMeta.bg} ${loadMeta.text} ${loadMeta.border}`}>{loadMeta.label}</span>
              </div>

              <div className="grid grid-cols-3 gap-px bg-zinc-200 rounded overflow-hidden border border-zinc-200">
                <Stat label="Active" value={active.length} />
                <Stat label="Total" value={proj.length} />
                <Stat label="Overdue" value={overdue} accent={overdue > 0 ? "text-red-700" : "text-zinc-900"} />
              </div>

              {Object.keys(stageBreakdown).length > 0 && (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 mb-1.5">Stage Distribution</div>
                  <ul className="space-y-1">
                    {Object.entries(stageBreakdown).map(([stage, count]) => (
                      <li key={stage} className="flex justify-between text-xs">
                        <span className="text-zinc-700 truncate">{stage}</span>
                        <span className="font-mono-data text-zinc-900 font-semibold">×{count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {active.length > 0 && (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 mb-1.5">Active Engagements</div>
                  <ul className="space-y-1">
                    {active.map((p) => (
                      <li key={p.id}>
                        <button onClick={() => navigate(`/projects/${p.id}`)} className="w-full text-left flex items-center justify-between gap-2 text-xs hover:text-indigo-900">
                          <span className="truncate font-medium">{p.school_name}</span>
                          <ProjectStatusBadge status={computeProjectStatus(p)} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {active.length === 0 && <p className="text-xs italic text-zinc-400">No active projects assigned.</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const Stat = ({ label, value, accent = "text-zinc-900" }) => (
  <div className="bg-white px-3 py-2 text-center">
    <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500">{label}</div>
    <div className={`font-display text-xl font-bold ${accent}`}>{value}</div>
  </div>
);
