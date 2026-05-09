import React, { useState, useMemo } from "react";
import { useApp } from "@/context/AppContext";
import { useNavigate } from "react-router-dom";
import { computeProjectProgress, computeProjectStatus, formatDate, formatINR, getActiveStage } from "@/lib/helpers";
import { ProjectStatusBadge, PriorityBadge } from "@/components/Badges";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";
import NewProjectDialog from "@/components/NewProjectDialog";

export default function ProjectsList({ scope = "all" }) {
  const { state } = useApp();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("all");
  const [priorityF, setPriorityF] = useState("all");

  const projects = useMemo(() => {
    let list = state.projects;
    if (scope === "my" && state.role === "consultant") list = list.filter((p) => p.consultantId === state.currentUserId);
    if (scope === "my" && state.role === "school") list = list.filter((p) => p.id === state.currentSchoolProjectId);
    if (q) list = list.filter((p) => `${p.schoolName} ${p.city}`.toLowerCase().includes(q.toLowerCase()));
    if (statusF !== "all") list = list.filter((p) => computeProjectStatus(p) === statusF);
    if (priorityF !== "all") list = list.filter((p) => p.priority === priorityF);
    return list;
  }, [state, q, statusF, priorityF, scope]);

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-1">{scope === "my" ? "My Scope" : "Portfolio"}</p>
          <h1 className="font-display text-3xl font-extrabold tracking-tighter">{scope === "my" ? "My Projects" : "All Projects"}</h1>
        </div>
        {state.role === "sales" && <NewProjectDialog />}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <Input data-testid="projects-search" placeholder="Search school, city…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-8 h-9" />
        </div>
        <Select value={statusF} onValueChange={setStatusF}>
          <SelectTrigger className="w-[150px] h-9" data-testid="filter-status"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="on_track">On Track</SelectItem>
            <SelectItem value="at_risk">At Risk</SelectItem>
            <SelectItem value="delayed">Delayed</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityF} onValueChange={setPriorityF}>
          <SelectTrigger className="w-[140px] h-9" data-testid="filter-priority"><SelectValue placeholder="Priority" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-[11px] font-mono-data text-zinc-500 ml-auto">{projects.length} project{projects.length !== 1 ? "s" : ""}</span>
      </div>

      {/* Table */}
      <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] uppercase tracking-[0.1em] text-zinc-500 font-semibold">
                <Th>School</Th><Th>City</Th><Th>Stage</Th><Th>Consultant</Th><Th>Priority</Th><Th>Status</Th><Th>Progress</Th><Th>Go-Live</Th><Th>Value</Th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => {
                const active = getActiveStage(p);
                const c = state.consultants.find((x) => x.id === p.consultantId);
                const status = computeProjectStatus(p);
                const progress = computeProjectProgress(p);
                return (
                  <tr key={p.id} onClick={() => navigate(`/projects/${p.id}`)} data-testid={`project-row-${p.id}`}
                    className="border-b border-zinc-200 last:border-b-0 hover:bg-zinc-50 cursor-pointer">
                    <Td><span className="font-semibold text-zinc-900">{p.schoolName}</span></Td>
                    <Td className="text-zinc-600">{p.city}</Td>
                    <Td className="text-zinc-700">{active?.name || "—"}</Td>
                    <Td className="text-zinc-600">{c?.name || <span className="italic text-zinc-400">Unassigned</span>}</Td>
                    <Td><PriorityBadge priority={p.priority} /></Td>
                    <Td><ProjectStatusBadge status={status} /></Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 bg-zinc-100 rounded-full overflow-hidden">
                          <div className={`h-full ${progress === 100 ? "bg-emerald-500" : "bg-indigo-900"}`} style={{ width: `${progress}%` }} />
                        </div>
                        <span className="font-mono-data text-[11px] text-zinc-700">{progress}%</span>
                      </div>
                    </Td>
                    <Td className="font-mono-data text-zinc-700 text-xs">{formatDate(p.goLiveDate)}</Td>
                    <Td className="font-mono-data text-zinc-700 text-xs">{formatINR(p.contractValue)}</Td>
                  </tr>
                );
              })}
              {projects.length === 0 && (
                <tr><td colSpan={9} className="text-center py-12 text-sm text-zinc-500 italic">No projects match filters</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const Th = ({ children }) => <th className="text-left px-4 py-3 border-r border-zinc-200 last:border-r-0 font-semibold">{children}</th>;
const Td = ({ children, className = "" }) => <td className={`px-4 py-3 border-r border-zinc-200 last:border-r-0 ${className}`}>{children}</td>;
