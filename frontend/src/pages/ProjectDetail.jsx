import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { projectsApi, apiError } from "@/lib/api";
import { STAGES, PHASES } from "@/lib/constants";
import { computeProjectProgress, computeProjectStatus, formatDate, formatINR, getActiveStage, phaseOf } from "@/lib/helpers";
import { ProjectStatusBadge, PriorityBadge } from "@/components/Badges";
import PhaseRail from "@/components/PhaseRail";
import ActiveStagePanel from "@/components/ActiveStagePanel";
import ReassignDialog from "@/components/ReassignDialog";
import DataCollectionPanel from "@/components/DataCollectionPanel";
import StakeholdersPanel from "@/components/StakeholdersPanel";
import ExpenseDialog from "@/components/ExpenseDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, MessageSquare, Calendar, Send } from "lucide-react";
import { toast } from "sonner";

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { consultants, users, refreshActivity } = useApp();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activePhase, setActivePhase] = useState("initiation");
  const [selectedStage, setSelectedStage] = useState("sales_handoff");

  const reload = async () => {
    try {
      const p = await projectsApi.get(id);
      setProject(p);
      const active = getActiveStage(p);
      const phase = phaseOf(active?.id)?.id || "initiation";
      setActivePhase((cur) => cur || phase);
      setSelectedStage((cur) => cur || active?.id || "sales_handoff");
      refreshActivity();
    } catch (e) {
      toast.error(apiError(e));
    } finally { setLoading(false); }
  };

  useEffect(() => { setLoading(true); reload(); /* eslint-disable-next-line */ }, [id]);

  if (loading) return <div className="text-sm text-zinc-500 italic">Loading…</div>;
  if (!project) return (
    <div className="text-center py-20">
      <p className="text-sm text-zinc-500">Project not found.</p>
      <Link to="/projects" className="text-indigo-900 underline text-sm">Back to projects</Link>
    </div>
  );

  const isSchool = user.role === "school";
  const canEdit = !isSchool;
  const consultant = consultants.find((c) => c.id === project.consultant_id);
  const status = computeProjectStatus(project);
  const progress = computeProjectProgress(project);
  const completedStages = project.stages.filter((s) => s.status === "completed").length;

  const onSelectPhase = (pid) => {
    setActivePhase(pid);
    const first = STAGES.find((s) => s.phase === pid);
    setSelectedStage(first.id);
  };

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      <button onClick={() => navigate(-1)} data-testid="project-back" className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 flex items-center gap-1">
        <ChevronLeft className="h-3.5 w-3.5" /> Back
      </button>

      {/* Header */}
      <div className="bg-white border border-zinc-200 rounded-md p-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-2">
              <span>Project</span><span>·</span><span className="font-mono-data">{project.id.slice(0, 8).toUpperCase()}</span>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tighter">{project.school_name}</h1>
            <p className="text-sm text-zinc-500 mt-1">
              {project.city}
              {project.stakeholders?.find((s) => s.primary) && ` · Primary: ${project.stakeholders.find((s) => s.primary).name}`}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <ProjectStatusBadge status={status} />
              <PriorityBadge priority={project.priority} />
              {consultant && <span className="text-xs text-zinc-600">Consultant: <strong className="text-zinc-900">{consultant.name}</strong></span>}
              <span className="text-xs text-zinc-600">Project Manager: <strong className="text-zinc-900">{users.find((u) => u.role === "head")?.name || "Implementation Head"}</strong></span>
              <span className="text-xs text-zinc-600">Go-live: <strong className="text-zinc-900 font-mono-data">{formatDate(project.go_live_date)}</strong></span>
            </div>
            {user.role === "head" && (
              <div className="mt-3"><ReassignDialog project={project} onChanged={reload} /></div>
            )}
          </div>
          <div className="flex flex-col items-start lg:items-end gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Overall Progress</div>
            <div className="flex items-center gap-3">
              <div className="font-display text-4xl font-black tracking-tighter">{progress}<span className="text-base text-zinc-400">%</span></div>
              <div className="h-12 w-32 bg-zinc-100 rounded-md overflow-hidden flex items-end">
                <div className={`w-full ${progress === 100 ? "bg-emerald-500" : "bg-indigo-900"} transition-all`} style={{ height: `${progress}%` }} />
              </div>
            </div>
            <p className="text-[11px] text-zinc-500">{completedStages} of {project.stages.length} stages complete</p>
          </div>
        </div>
      </div>

      {/* Stakeholders panel */}
      <StakeholdersPanel project={project} hideFinancialFlag={isSchool} />

      {/* Phase rail */}
      <PhaseRail project={project} activePhaseId={activePhase} onSelectPhase={onSelectPhase} onSelectStage={setSelectedStage} />

      {/* Tabs */}
      <Tabs defaultValue="active" className="w-full">
        <TabsList className="bg-white border border-zinc-200 rounded-md p-1 h-auto flex-wrap justify-start">
          <Trig v="active">Active Stage</Trig>
          <Trig v="data">Data Collection</Trig>
          <Trig v="modules">Modules Timeline</Trig>
          <Trig v="history">History</Trig>
          <Trig v="notes">Notes</Trig>
          <Trig v="timeline">Stage Gantt</Trig>
          {!isSchool && <Trig v="expenses">Expenses</Trig>}
        </TabsList>

        <TabsContent value="active" className="mt-4">
          <ActiveStagePanel project={project} stageId={selectedStage} readonly={isSchool} onChanged={reload} />
        </TabsContent>

        <TabsContent value="data" className="mt-4">
          <DataCollectionPanel project={project} onChanged={reload} />
        </TabsContent>

        <TabsContent value="modules" className="mt-4">
          <ModulesTimeline project={project} />
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <StageHistory project={project} />
        </TabsContent>

        <TabsContent value="notes" className="mt-4">
          <NotesTab project={project} onChanged={reload} canPost={!isSchool} />
        </TabsContent>

        <TabsContent value="timeline" className="mt-4">
          <ProjectTimeline project={project} />
        </TabsContent>

        {!isSchool && (
          <TabsContent value="expenses" className="mt-4">
            <ProjectExpenses project={project} onChanged={reload} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

const Trig = ({ v, children }) => (
  <TabsTrigger data-testid={`tab-${v}`} value={v} className="text-xs px-3 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">{children}</TabsTrigger>
);

/* ---- Modules Timeline (sub-modules with date ranges) ---- */
function ModulesTimeline({ project }) {
  if (!project.modules || project.modules.length === 0) {
    return <p className="text-sm italic text-zinc-500">No modules selected for this project.</p>;
  }
  return (
    <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
      <div className="px-5 py-3 border-b border-zinc-200">
        <h3 className="font-display font-bold text-sm tracking-tight">Modules & Sub-modules</h3>
        <p className="text-[11px] text-zinc-500">Sub-modules under each ERP module with planned date range.</p>
      </div>
      <div className="divide-y divide-zinc-200">
        {project.modules.map((m) => (
          <div key={m.module_id} className="px-5 py-4">
            <div className="flex items-baseline justify-between mb-2">
              <h4 className="font-semibold text-sm">{m.module_name}</h4>
              {(m.start_date || m.end_date) && (
                <span className="text-[10px] font-mono-data text-zinc-500">
                  {formatDate(m.start_date)} → {formatDate(m.end_date)}
                </span>
              )}
            </div>
            {m.sub_modules?.length === 0 && <p className="text-xs italic text-zinc-500">No sub-modules.</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {m.sub_modules?.map((sm, i) => (
                <div key={i} className="border border-zinc-200 rounded-md px-3 py-2 bg-zinc-50/40">
                  <div className="text-sm font-medium">{sm.name}</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5 flex items-center gap-1.5">
                    <Calendar className="h-3 w-3" />
                    {formatDate(sm.start_date)} → {formatDate(sm.end_date)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StageHistory({ project }) {
  const completed = project.stages.filter((s) => s.status === "completed");
  if (completed.length === 0) return <p className="text-sm italic text-zinc-500">No stages completed yet.</p>;
  return (
    <div className="bg-white border border-zinc-200 rounded-md divide-y divide-zinc-200">
      {completed.map((s) => {
        const phase = phaseOf(s.id);
        return (
          <div key={s.id} className="px-5 py-3.5 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">{phase?.name}</div>
              <div className="font-semibold text-sm">{s.name}</div>
            </div>
            <div className="text-right">
              <div className="text-xs font-mono-data text-zinc-600">{formatDate(s.completed_at)}</div>
              <div className="text-[11px] text-zinc-500">by {s.completed_by || "—"}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function NotesTab({ project, onChanged, canPost }) {
  const [text, setText] = useState("");
  const submit = async () => {
    if (!text.trim()) return;
    try {
      await projectsApi.addComment(project.id, text);
      setText("");
      toast.success("Comment added");
      onChanged?.();
    } catch (e) { toast.error(apiError(e)); }
  };
  const comments = project.comments || [];
  return (
    <div className="space-y-3">
      <div className="bg-white border border-zinc-200 rounded-md divide-y divide-zinc-200">
        {comments.length === 0 ? <p className="px-5 py-8 text-sm text-zinc-500 italic">No comments yet.</p> :
          [...comments].reverse().map((c) => (
            <div key={c.id} className="px-5 py-3.5 flex gap-3">
              <div className="h-8 w-8 rounded-md bg-zinc-900 text-white flex items-center justify-center font-display font-bold text-xs shrink-0">
                {c.author.split(" ").map((n) => n[0]).slice(0, 2).join("")}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{c.author}</span>
                  <span className="text-[10px] uppercase tracking-[0.1em] font-semibold px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600">{c.role}</span>
                  <span className="text-[10px] text-zinc-500 font-mono-data ml-auto">{new Date(c.created_at).toLocaleString("en-IN")}</span>
                </div>
                <p className="text-sm text-zinc-800 mt-1 leading-relaxed">{c.text}</p>
              </div>
            </div>
          ))
        }
      </div>
      {canPost && (
        <div className="bg-white border border-zinc-200 rounded-md p-3 flex gap-2 items-end">
          <Textarea data-testid="note-input" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a note or update…" className="resize-none" />
          <Button data-testid="note-submit" onClick={submit} className="bg-indigo-900 hover:bg-indigo-800 text-white shrink-0"><Send className="h-3.5 w-3.5 mr-1.5" /> Post</Button>
        </div>
      )}
    </div>
  );
}

function ProjectTimeline({ project }) {
  const allDates = project.stages.flatMap((s) => [s.started_at, s.completed_at]).filter(Boolean).map((d) => new Date(d));
  const earliest = allDates.length ? new Date(Math.min(...allDates)) : new Date(project.created_at);
  const goLive = new Date(project.go_live_date);
  const start = earliest;
  const end = goLive > new Date() ? goLive : new Date();
  const total = Math.max(end - start, 86400000);

  return (
    <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
      <div className="px-5 py-4 border-b border-zinc-200 flex items-center gap-2">
        <Calendar className="h-4 w-4 text-zinc-500" />
        <h3 className="font-display font-bold text-base tracking-tight">Stage Timeline</h3>
        <span className="text-[10px] uppercase tracking-[0.12em] text-zinc-500 ml-2">{formatDate(start)} → {formatDate(end)}</span>
      </div>
      <div className="p-5 space-y-2">
        {project.stages.map((s) => {
          const sStart = s.started_at ? new Date(s.started_at) : null;
          const sEnd = s.completed_at ? new Date(s.completed_at) : (s.status === "in_progress" ? new Date() : null);
          if (!sStart) {
            return (
              <div key={s.id} className="grid grid-cols-12 items-center gap-2 text-xs">
                <div className="col-span-3 truncate text-zinc-500">{s.name}</div>
                <div className="col-span-9 h-4 bg-zinc-50 border border-dashed border-zinc-200 rounded" />
              </div>
            );
          }
          const left = ((sStart - start) / total) * 100;
          const width = sEnd ? Math.max(((sEnd - sStart) / total) * 100, 2) : 2;
          const color = s.status === "completed" ? "bg-emerald-500" : s.status === "blocked" ? "bg-red-500" : "bg-indigo-700";
          return (
            <div key={s.id} className="grid grid-cols-12 items-center gap-2 text-xs">
              <div className="col-span-3 truncate font-medium text-zinc-700">{s.name}</div>
              <div className="col-span-9 relative h-5 bg-zinc-50 border border-zinc-200 rounded">
                <div className={`absolute top-0 bottom-0 ${color} rounded`} style={{ left: `${left}%`, width: `${width}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProjectExpenses({ project, onChanged }) {
  const { user } = useAuth();
  const expenses = project.expenses || [];
  const total = expenses.reduce((a, e) => a + Number(e.amount || 0), 0);
  const reimbursed = expenses.filter((e) => e.status === "Reimbursed").reduce((a, e) => a + Number(e.amount), 0);
  const pending = total - reimbursed;
  const canApprove = user.role === "head";

  const update = async (id, status) => {
    try {
      await projectsApi.updateExpenseStatus(project.id, id, status);
      toast.success("Status updated");
      onChanged?.();
    } catch (e) { toast.error(apiError(e)); }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-px bg-zinc-200 border border-zinc-200 rounded-md overflow-hidden">
        <Sum label="Total" value={formatINR(total)} />
        <Sum label="Reimbursed" value={formatINR(reimbursed)} accent="text-emerald-700" />
        <Sum label="Pending" value={formatINR(pending)} accent="text-amber-700" />
      </div>
      <div className="flex justify-end">
        {(user.role === "consultant" || user.role === "head") && <ExpenseDialog defaultProjectId={project.id} onCreated={onChanged} />}
      </div>
      <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] uppercase tracking-[0.1em] text-zinc-500 font-semibold">
                <Th>Date</Th><Th>Category</Th><Th>Stage</Th><Th>Bill Ref</Th><Th>Amount</Th><Th>Status</Th>{canApprove && <Th>Actions</Th>}
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id} className="border-b border-zinc-200 last:border-b-0">
                  <Td className="font-mono-data text-xs">{formatDate(e.date)}</Td>
                  <Td>{e.category}</Td>
                  <Td className="text-zinc-600 text-xs">{STAGES.find((s) => s.id === e.stage_id)?.name || "—"}</Td>
                  <Td className="font-mono-data text-xs">{e.bill_ref || "—"}</Td>
                  <Td className="font-mono-data font-semibold">{formatINR(e.amount)}</Td>
                  <Td><ExpStatus status={e.status} /></Td>
                  {canApprove && (
                    <Td>
                      <div className="flex gap-1 flex-wrap">
                        <button onClick={() => update(e.id, "Approved")} data-testid={`pe-approve-${e.id}`} className="text-[10px] uppercase font-semibold px-2 py-1 rounded border border-blue-200 text-blue-700 hover:bg-blue-50">Approve</button>
                        <button onClick={() => update(e.id, "Reimbursed")} data-testid={`pe-reimburse-${e.id}`} className="text-[10px] uppercase font-semibold px-2 py-1 rounded border border-emerald-200 text-emerald-700 hover:bg-emerald-50">Reimburse</button>
                        <button onClick={() => update(e.id, "Rejected")} data-testid={`pe-reject-${e.id}`} className="text-[10px] uppercase font-semibold px-2 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50">Reject</button>
                      </div>
                    </Td>
                  )}
                </tr>
              ))}
              {expenses.length === 0 && <tr><td colSpan={7} className="text-center py-10 text-sm text-zinc-500 italic">No expenses logged.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const Th = ({ children }) => <th className="text-left px-3 py-2.5 border-r border-zinc-200 last:border-r-0 font-semibold">{children}</th>;
const Td = ({ children, className = "" }) => <td className={`px-3 py-2.5 border-r border-zinc-200 last:border-r-0 ${className}`}>{children}</td>;
const Sum = ({ label, value, accent = "text-zinc-900" }) => (
  <div className="bg-white px-4 py-3">
    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 mb-1.5">{label}</div>
    <div className={`font-display text-xl font-bold tracking-tight ${accent}`}>{value}</div>
  </div>
);
const ExpStatus = ({ status }) => {
  const map = {
    Pending: "bg-amber-50 text-amber-700 border-amber-200",
    Approved: "bg-blue-50 text-blue-700 border-blue-200",
    Rejected: "bg-red-50 text-red-700 border-red-200",
    Reimbursed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
  return <span className={`inline-flex text-[10px] px-2 py-0.5 font-semibold uppercase tracking-[0.08em] rounded border ${map[status] || map.Pending}`}>{status}</span>;
};
