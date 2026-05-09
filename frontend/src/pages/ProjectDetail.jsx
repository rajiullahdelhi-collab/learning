import React, { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useApp, useCurrentUser } from "@/context/AppContext";
import { STAGES, PHASES } from "@/lib/constants";
import { computeProjectProgress, computeProjectStatus, formatDate, formatINR, getActiveStage, phaseOf } from "@/lib/helpers";
import { ProjectStatusBadge, PriorityBadge, StatusBadge } from "@/components/Badges";
import PhaseRail from "@/components/PhaseRail";
import ActiveStagePanel from "@/components/ActiveStagePanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ChevronLeft, FileText, MessageSquare, Calendar, Receipt, Upload, Send } from "lucide-react";
import { toast } from "sonner";
import ExpenseDialog from "@/components/ExpenseDialog";

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, dispatch } = useApp();
  const user = useCurrentUser();
  const project = state.projects.find((p) => p.id === id);

  const active = project ? getActiveStage(project) : null;
  const initialPhase = phaseOf(active?.id)?.id || "initiation";
  const [activePhase, setActivePhase] = useState(initialPhase);
  const [selectedStage, setSelectedStage] = useState(active?.id || "sales_handoff");

  if (!project) {
    return (
      <div className="text-center py-20">
        <p className="text-sm text-zinc-500">Project not found.</p>
        <Link to="/projects" className="text-indigo-900 underline text-sm">Back to projects</Link>
      </div>
    );
  }

  const onSelectPhase = (pid) => {
    setActivePhase(pid);
    const first = STAGES.find((s) => s.phase === pid);
    setSelectedStage(first.id);
  };
  const onSelectStage = (sid) => setSelectedStage(sid);

  const consultant = state.consultants.find((c) => c.id === project.consultantId);
  const status = computeProjectStatus(project);
  const progress = computeProjectProgress(project);
  const completedStages = project.stages.filter((s) => s.status === "completed");

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Back */}
      <button onClick={() => navigate(-1)} data-testid="project-back" className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 flex items-center gap-1">
        <ChevronLeft className="h-3.5 w-3.5" /> Back
      </button>

      {/* Header */}
      <div className="bg-white border border-zinc-200 rounded-md p-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-2">
              <span>Project</span>
              <span>·</span>
              <span className="font-mono-data">{project.id.toUpperCase().slice(0, 12)}</span>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tighter">{project.schoolName}</h1>
            <p className="text-sm text-zinc-500 mt-1">{project.city} · {project.contactName}</p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <ProjectStatusBadge status={status} />
              <PriorityBadge priority={project.priority} />
              {consultant && <span className="text-xs text-zinc-600">Consultant: <strong className="text-zinc-900">{consultant.name}</strong></span>}
              <span className="text-xs text-zinc-600">Go-live: <strong className="text-zinc-900 font-mono-data">{formatDate(project.goLiveDate)}</strong></span>
            </div>
          </div>
          <div className="flex flex-col items-start lg:items-end gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Overall Progress</div>
            <div className="flex items-center gap-3">
              <div className="font-display text-4xl font-black tracking-tighter">{progress}<span className="text-base text-zinc-400">%</span></div>
              <div className="h-12 w-32 bg-zinc-100 rounded-md overflow-hidden flex items-end">
                <div className={`w-full ${progress === 100 ? "bg-emerald-500" : "bg-indigo-900"} transition-all`} style={{ height: `${progress}%` }} />
              </div>
            </div>
            <p className="text-[11px] text-zinc-500">{completedStages.length} of {project.stages.length} stages complete</p>
          </div>
        </div>
      </div>

      {/* Stage Rail */}
      <PhaseRail project={project} activePhaseId={activePhase} onSelectPhase={onSelectPhase} onSelectStage={onSelectStage} />

      {/* Tabs */}
      <Tabs defaultValue="active" className="w-full">
        <TabsList className="bg-white border border-zinc-200 rounded-md p-1 h-auto">
          <TabsTrigger data-testid="tab-active" value="active" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">Active Stage</TabsTrigger>
          <TabsTrigger data-testid="tab-history" value="history" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">History</TabsTrigger>
          <TabsTrigger data-testid="tab-notes" value="notes" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">Notes</TabsTrigger>
          <TabsTrigger data-testid="tab-documents" value="documents" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">Documents</TabsTrigger>
          <TabsTrigger data-testid="tab-timeline" value="timeline" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">Timeline</TabsTrigger>
          <TabsTrigger data-testid="tab-expenses" value="expenses" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">Expenses</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-4">
          <ActiveStagePanel project={project} stageId={selectedStage} readonly={state.role === "school"} />
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <StageHistory project={project} />
        </TabsContent>

        <TabsContent value="notes" className="mt-4">
          <NotesTab project={project} />
        </TabsContent>

        <TabsContent value="documents" className="mt-4">
          <DocumentsTab project={project} />
        </TabsContent>

        <TabsContent value="timeline" className="mt-4">
          <ProjectTimeline project={project} />
        </TabsContent>

        <TabsContent value="expenses" className="mt-4">
          <ProjectExpenses project={project} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ---- History ---- */
function StageHistory({ project }) {
  const completed = project.stages.filter((s) => s.status === "completed");
  if (completed.length === 0) return <p className="text-sm text-zinc-500 italic">No stages completed yet.</p>;
  return (
    <div className="bg-white border border-zinc-200 rounded-md divide-y divide-zinc-200">
      {completed.map((s) => {
        const phase = phaseOf(s.id);
        return (
          <div key={s.id} className="px-5 py-3.5 flex items-center justify-between" data-testid={`history-${s.id}`}>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">{phase?.name}</div>
              <div className="font-semibold text-sm">{s.name}</div>
            </div>
            <div className="text-right">
              <div className="text-xs font-mono-data text-zinc-600">{formatDate(s.completedAt)}</div>
              <div className="text-[11px] text-zinc-500">by {s.completedBy || "—"}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---- Notes ---- */
function NotesTab({ project }) {
  const { state, dispatch } = useApp();
  const user = useCurrentUser();
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    dispatch({ type: "ADD_COMMENT", projectId: project.id, author: user?.name || "User", role: state.role, text });
    setText("");
    toast.success("Comment added");
  };
  const comments = project.comments || [];
  return (
    <div className="space-y-3">
      <div className="bg-white border border-zinc-200 rounded-md divide-y divide-zinc-200">
        {comments.length === 0 ? <p className="px-5 py-8 text-sm text-zinc-500 italic">No comments yet.</p> :
          comments.slice().reverse().map((c) => (
            <div key={c.id} className="px-5 py-3.5 flex gap-3" data-testid={`note-${c.id}`}>
              <div className="h-8 w-8 rounded-md bg-zinc-900 text-white flex items-center justify-center font-display font-bold text-xs shrink-0">
                {c.author.split(" ").map((n) => n[0]).slice(0, 2).join("")}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{c.author}</span>
                  <span className="text-[10px] uppercase tracking-[0.1em] font-semibold px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600">{c.role}</span>
                  <span className="text-[10px] text-zinc-500 font-mono-data ml-auto">{new Date(c.createdAt).toLocaleString("en-IN")}</span>
                </div>
                <p className="text-sm text-zinc-800 mt-1 leading-relaxed">{c.text}</p>
              </div>
            </div>
          ))
        }
      </div>
      {state.role !== "school" && (
        <div className="bg-white border border-zinc-200 rounded-md p-3 flex gap-2 items-end">
          <Textarea data-testid="note-input" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a note or update…" className="resize-none" />
          <Button data-testid="note-submit" onClick={submit} className="bg-indigo-900 hover:bg-indigo-800 text-white shrink-0"><Send className="h-3.5 w-3.5 mr-1.5" /> Post</Button>
        </div>
      )}
    </div>
  );
}

/* ---- Documents ---- */
function DocumentsTab({ project }) {
  const { state, dispatch } = useApp();
  const user = useCurrentUser();
  const [name, setName] = useState("");
  const [stageId, setStageId] = useState("project_planning");

  const upload = () => {
    if (!name.trim()) return toast.error("File name required");
    const size = `${(Math.random() * 4 + 0.2).toFixed(1)} MB`;
    dispatch({ type: "ADD_DOCUMENT", projectId: project.id, name, stageId, size, uploadedBy: user?.name || "User" });
    toast.success("Document uploaded (simulated)");
    setName("");
  };

  const docs = project.documents || [];
  return (
    <div className="space-y-3">
      {state.role !== "school" && (
        <div className="bg-white border border-zinc-200 rounded-md p-3 flex flex-wrap items-center gap-2">
          <Input className="flex-1 min-w-[200px]" placeholder="Filename.pdf" value={name} onChange={(e) => setName(e.target.value)} data-testid="doc-name" />
          <select value={stageId} onChange={(e) => setStageId(e.target.value)} data-testid="doc-stage" className="h-9 px-3 border border-zinc-200 rounded-md text-sm bg-white">
            {STAGES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <Button onClick={upload} className="bg-indigo-900 hover:bg-indigo-800 text-white" data-testid="doc-upload"><Upload className="h-3.5 w-3.5 mr-1.5" /> Upload</Button>
        </div>
      )}
      <div className="bg-white border border-zinc-200 rounded-md">
        {docs.length === 0 ? <p className="px-5 py-8 text-sm text-zinc-500 italic">No documents yet.</p> : (
          <ul className="divide-y divide-zinc-200">
            {docs.map((d) => (
              <li key={d.id} className="px-5 py-3 flex items-center gap-3" data-testid={`doc-${d.id}`}>
                <div className="h-8 w-8 rounded-md bg-zinc-100 flex items-center justify-center"><FileText className="h-4 w-4 text-zinc-600" /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{d.name}</div>
                  <div className="text-[11px] text-zinc-500">{STAGES.find((s) => s.id === d.stageId)?.name} · {d.size} · uploaded by {d.uploadedBy} · {formatDate(d.uploadedAt)}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---- Project Timeline (Gantt) ---- */
function ProjectTimeline({ project }) {
  // Compute date range
  const allDates = project.stages.flatMap((s) => [s.startedAt, s.completedAt]).filter(Boolean).map((d) => new Date(d));
  const earliest = allDates.length ? new Date(Math.min(...allDates)) : new Date(project.createdAt);
  const goLive = new Date(project.goLiveDate);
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
          const sStart = s.startedAt ? new Date(s.startedAt) : null;
          const sEnd = s.completedAt ? new Date(s.completedAt) : (s.status === "in_progress" ? new Date() : null);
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

/* ---- Project Expenses ---- */
function ProjectExpenses({ project }) {
  const { state, dispatch } = useApp();
  const expenses = project.expenses || [];
  const total = expenses.reduce((a, e) => a + Number(e.amount || 0), 0);
  const reimbursed = expenses.filter((e) => e.status === "Reimbursed").reduce((a, e) => a + Number(e.amount), 0);
  const pending = total - reimbursed;
  const canApprove = state.role === "head";

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-px bg-zinc-200 border border-zinc-200 rounded-md overflow-hidden">
        <SummaryStat label="Total" value={formatINR(total)} />
        <SummaryStat label="Reimbursed" value={formatINR(reimbursed)} accent="text-emerald-700" />
        <SummaryStat label="Pending" value={formatINR(pending)} accent="text-amber-700" />
      </div>
      <div className="flex justify-end">
        {(state.role === "consultant" || state.role === "head") &&
          <ExpenseDialog defaultProjectId={project.id} />
        }
      </div>
      <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] uppercase tracking-[0.1em] text-zinc-500 font-semibold">
                <Th>Date</Th><Th>Category</Th><Th>Stage</Th><Th>Bill Ref</Th><Th>Amount</Th><Th>Status</Th>
                {canApprove && <Th>Actions</Th>}
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id} className="border-b border-zinc-200 last:border-b-0" data-testid={`pe-${e.id}`}>
                  <Td className="font-mono-data text-xs">{formatDate(e.date)}</Td>
                  <Td>{e.category}</Td>
                  <Td className="text-zinc-600 text-xs">{STAGES.find((s) => s.id === e.stageId)?.name || "—"}</Td>
                  <Td className="font-mono-data text-xs">{e.billRef || "—"}</Td>
                  <Td className="font-mono-data font-semibold">{formatINR(e.amount)}</Td>
                  <Td><ExpStatus status={e.status} /></Td>
                  {canApprove && (
                    <Td>
                      <div className="flex gap-1">
                        <button data-testid={`expense-approve-${e.id}`} onClick={() => dispatch({ type: "UPDATE_EXPENSE", projectId: project.id, expenseId: e.id, patch: { status: "Approved" } })}
                          className="text-[10px] uppercase font-semibold px-2 py-1 rounded border border-emerald-200 text-emerald-700 hover:bg-emerald-50">Approve</button>
                        <button data-testid={`expense-reject-${e.id}`} onClick={() => dispatch({ type: "UPDATE_EXPENSE", projectId: project.id, expenseId: e.id, patch: { status: "Rejected" } })}
                          className="text-[10px] uppercase font-semibold px-2 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50">Reject</button>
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
const SummaryStat = ({ label, value, accent = "text-zinc-900" }) => (
  <div className="bg-white px-4 py-3">
    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 mb-1.5">{label}</div>
    <div className={`font-display text-xl font-bold tracking-tight ${accent}`}>{value}</div>
  </div>
);
const ExpStatus = ({ status }) => {
  const map = {
    Pending:    "bg-amber-50 text-amber-700 border-amber-200",
    Approved:   "bg-blue-50 text-blue-700 border-blue-200",
    Rejected:   "bg-red-50 text-red-700 border-red-200",
    Reimbursed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
  return <span className={`inline-flex text-[10px] px-2 py-0.5 font-semibold uppercase tracking-[0.08em] rounded border ${map[status] || map.Pending}`}>{status}</span>;
};
