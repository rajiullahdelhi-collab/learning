import React, { useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { useNavigate } from "react-router-dom";
import { computeProjectStatus, formatDate } from "@/lib/helpers";
import { PROJECT_STATUS_META } from "@/lib/constants";

const DAY_MS = 86400000;

export default function Timeline() {
  const { state } = useApp();
  const navigate = useNavigate();
  const [view, setView] = useState("monthly");

  let projects = state.projects;
  if (state.role === "consultant") projects = projects.filter((p) => p.consultantId === state.currentUserId);
  if (state.role === "school") projects = projects.filter((p) => p.id === state.currentSchoolProjectId);

  const range = useMemo(() => {
    const allStarts = projects.map((p) => new Date(p.createdAt));
    const allEnds = projects.map((p) => new Date(p.goLiveDate));
    const minD = allStarts.length ? new Date(Math.min(...allStarts)) : new Date();
    const maxD = allEnds.length ? new Date(Math.max(...allEnds)) : new Date();
    minD.setDate(1);
    maxD.setMonth(maxD.getMonth() + 1, 1);
    return { start: minD, end: maxD };
  }, [projects]);

  const totalMs = Math.max(range.end - range.start, DAY_MS);

  // generate month markers
  const months = [];
  const cursor = new Date(range.start);
  while (cursor < range.end) {
    months.push(new Date(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }

  const today = new Date();
  const todayPct = ((today - range.start) / totalMs) * 100;

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-1">Portfolio Timeline</p>
          <h1 className="font-display text-3xl font-extrabold tracking-tighter">All Projects · Gantt</h1>
        </div>
        <div className="flex border border-zinc-200 rounded-md overflow-hidden">
          {["weekly", "monthly"].map((v) => (
            <button key={v} data-testid={`timeline-${v}`} onClick={() => setView(v)}
              className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] ${view === v ? "bg-zinc-900 text-white" : "bg-white text-zinc-600 hover:bg-zinc-50"}`}>
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
        {/* Month axis */}
        <div className="flex border-b border-zinc-200 bg-zinc-50">
          <div className="w-56 shrink-0 px-4 py-2.5 border-r border-zinc-200 text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500">Project</div>
          <div className="flex-1 relative h-9">
            {months.map((m, i) => {
              const pct = ((m - range.start) / totalMs) * 100;
              return (
                <div key={i} className="absolute top-0 bottom-0 border-l border-zinc-200 px-2 flex items-center" style={{ left: `${pct}%` }}>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500 font-mono-data">
                    {m.toLocaleDateString("en-IN", { month: "short", year: "2-digit" })}
                  </span>
                </div>
              );
            })}
            <div className="absolute top-0 bottom-0 border-l-2 border-orange-500" style={{ left: `${todayPct}%` }}>
              <span className="absolute -top-0.5 left-1 text-[9px] font-bold uppercase tracking-[0.1em] text-orange-600 bg-orange-50 px-1 rounded-sm">Today</span>
            </div>
          </div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-zinc-200">
          {projects.map((p) => {
            const start = new Date(p.createdAt);
            const end = new Date(p.goLiveDate);
            const left = ((start - range.start) / totalMs) * 100;
            const width = Math.max(((end - start) / totalMs) * 100, 2);
            const status = computeProjectStatus(p);
            const meta = PROJECT_STATUS_META[status];
            const barColor = {
              on_track: "bg-emerald-500",
              at_risk: "bg-amber-500",
              delayed: "bg-red-500",
              completed: "bg-zinc-400",
            }[status];
            return (
              <div key={p.id} className="flex hover:bg-zinc-50 transition-colors">
                <button onClick={() => navigate(`/projects/${p.id}`)} data-testid={`timeline-row-${p.id}`}
                  className="w-56 shrink-0 px-4 py-3 border-r border-zinc-200 text-left">
                  <div className="font-semibold text-sm truncate">{p.schoolName}</div>
                  <div className="text-[10px] text-zinc-500 mt-0.5 uppercase tracking-[0.08em] font-semibold">{meta.label}</div>
                </button>
                <div className="flex-1 relative h-12">
                  {months.map((m, i) => {
                    const pct = ((m - range.start) / totalMs) * 100;
                    return <div key={i} className="absolute top-0 bottom-0 border-l border-zinc-100" style={{ left: `${pct}%` }} />;
                  })}
                  <div className="absolute top-0 bottom-0 border-l-2 border-orange-500/50" style={{ left: `${todayPct}%` }} />
                  <button data-testid={`timeline-bar-${p.id}`} onClick={() => navigate(`/projects/${p.id}`)}
                    className={`absolute top-1/2 -translate-y-1/2 h-5 ${barColor} rounded shadow-sm hover:ring-2 hover:ring-offset-1 hover:ring-zinc-300 transition-all flex items-center px-2 min-w-[40px]`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                    title={`${p.schoolName}: ${formatDate(start)} → ${formatDate(end)}`}>
                    <span className="text-[10px] text-white font-semibold truncate">{p.schoolName.split(" — ")[0]}</span>
                  </button>
                </div>
              </div>
            );
          })}
          {projects.length === 0 && <div className="p-10 text-center text-sm text-zinc-500 italic">No projects in scope.</div>}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-600">
        <Legend color="bg-emerald-500" label="On Track" />
        <Legend color="bg-amber-500" label="At Risk" />
        <Legend color="bg-red-500" label="Delayed" />
        <Legend color="bg-zinc-400" label="Completed" />
        <Legend color="bg-orange-500" label="Today" />
      </div>
    </div>
  );
}

const Legend = ({ color, label }) => (
  <div className="flex items-center gap-1.5">
    <span className={`h-2.5 w-2.5 ${color} rounded-sm`} />
    <span>{label}</span>
  </div>
);
