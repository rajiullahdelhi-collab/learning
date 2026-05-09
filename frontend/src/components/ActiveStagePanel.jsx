import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, AlertCircle, Lock, Plus, Trash2, Save } from "lucide-react";
import { StatusBadge } from "@/components/Badges";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { STAGES } from "@/lib/constants";
import { formatDate, formatINR } from "@/lib/helpers";
import { projectsApi, apiError } from "@/lib/api";
import { toast } from "sonner";

const DATA_CHECKLIST_DEFAULT = [
  "Student Master Data", "Staff Master Data", "Class & Section Mapping",
  "Subject Master", "Timetable Data", "Fee Structure", "Historical Attendance",
  "Examination Records", "Library Catalogue", "Transport Routes",
];

const MIGRATION_MODS_DEFAULT = ["Admissions", "Fees", "Academics", "HR & Payroll", "Timetable", "Library", "Transport"];

const uid = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export default function ActiveStagePanel({ project, stageId, readonly, onChanged }) {
  const { user } = useAuth();
  const stage = project.stages.find((s) => s.id === stageId);
  const meta = STAGES.find((s) => s.id === stageId);
  const [data, setData] = useState(stage?.data || {});
  const [busy, setBusy] = useState(false);

  // Reset local data when stage changes
  React.useEffect(() => { setData(stage?.data || {}); }, [stage?.id, stage?.data]);

  if (!stage) return null;

  const editable = !readonly && stage.status !== "completed";

  const save = async () => {
    setBusy(true);
    try {
      await projectsApi.patchStage(project.id, stageId, data);
      toast.success("Saved");
      onChanged?.();
    } catch (e) { toast.error(apiError(e)); } finally { setBusy(false); }
  };

  const complete = async () => {
    setBusy(true);
    try {
      // Save data first, then complete
      await projectsApi.patchStage(project.id, stageId, data);
      await projectsApi.completeStage(project.id, stageId);
      toast.success(`"${meta.name}" complete`);
      onChanged?.();
    } catch (e) { toast.error(apiError(e)); } finally { setBusy(false); }
  };

  const block = async () => {
    setBusy(true);
    try {
      await projectsApi.toggleBlock(project.id, stageId);
      toast(stage.status === "blocked" ? "Stage unblocked" : "Stage marked as blocked");
      onChanged?.();
    } catch (e) { toast.error(apiError(e)); } finally { setBusy(false); }
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-md">
      <div className="flex items-start justify-between px-5 py-4 border-b border-zinc-200">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-1">Active Stage</div>
          <h3 className="font-display text-xl font-bold tracking-tight">{meta.name}</h3>
          {stage.started_at && (
            <p className="text-xs text-zinc-500 mt-1">Started {formatDate(stage.started_at)}{stage.completed_at && ` · Completed ${formatDate(stage.completed_at)} by ${stage.completed_by}`}</p>
          )}
        </div>
        <StatusBadge status={stage.status} />
      </div>

      <div className="px-5 py-5">
        <StageForm stageId={stageId} data={data} setData={setData} editable={editable} project={project} />
      </div>

      {!readonly && (
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-zinc-200 bg-zinc-50/50">
          <button data-testid={`block-toggle-${stageId}`} onClick={block} disabled={busy}
            className="text-xs font-semibold text-red-700 hover:text-red-900 flex items-center gap-1.5 disabled:opacity-50">
            <AlertCircle className="h-3.5 w-3.5" />
            {stage.status === "blocked" ? "Unblock Stage" : "Mark as Blocked"}
          </button>
          <div className="flex gap-2">
            {stage.status === "completed" ? (
              <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" /> Stage locked
              </span>
            ) : (
              <>
                <Button data-testid={`save-stage-${stageId}`} variant="outline" onClick={save} disabled={busy}>
                  <Save className="h-4 w-4 mr-1.5" /> Save
                </Button>
                <Button data-testid={`complete-stage-${stageId}`} onClick={complete} disabled={busy}
                  className="bg-indigo-900 hover:bg-indigo-800 text-white">
                  <CheckCircle2 className="h-4 w-4 mr-2" /> Mark Complete
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StageForm({ stageId, data, setData, editable, project }) {
  const set = (patch) => setData((d) => ({ ...d, ...patch }));

  switch (stageId) {
    case "sales_handoff":
      return <KV pairs={[
        ["School", project.school_name],
        ["City", project.city],
        ["Contract Value", project.contract_value != null ? formatINR(project.contract_value) : "(hidden)"],
        ["Modules", (project.modules || []).map((m) => m.module_name).join(", ") || "—"],
        ["Go-live Target", formatDate(project.go_live_date)],
        ["Notes", project.notes || "—"],
      ]} />;

    case "billing_approval":
      return (
        <Grid>
          <Field label="PO Number"><Input value={data.po_number || ""} onChange={(e) => set({ po_number: e.target.value })} disabled={!editable} data-testid="billing-po" /></Field>
          <Field label="Billing Entity"><Input value={data.billing_entity || ""} onChange={(e) => set({ billing_entity: e.target.value })} disabled={!editable} /></Field>
          <Field label="Invoice Status">
            <Select value={data.invoice_status || ""} onValueChange={(v) => set({ invoice_status: v })} disabled={!editable}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{["Pending", "In Review", "Partial", "Paid"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Approved By"><Input value={data.approved_by || ""} onChange={(e) => set({ approved_by: e.target.value })} disabled={!editable} /></Field>
        </Grid>
      );

    case "assignment":
      // Assignment is handled by the Reassign button on header; show readonly summary
      return <p className="text-sm text-zinc-600">Assignment is managed by the Implementation Head from the project header. Once a consultant is assigned, this stage auto-completes.</p>;

    case "project_planning": {
      const milestones = data.milestones || [];
      const change = (id, k, v) => set({ milestones: milestones.map((m) => (m.id === id ? { ...m, [k]: v } : m)) });
      const add = () => set({ milestones: [...milestones, { id: uid("m"), task: "", start: "", end: "" }] });
      const rm = (id) => set({ milestones: milestones.filter((m) => m.id !== id) });
      return (
        <div className="space-y-3">
          {milestones.map((m, i) => (
            <div key={m.id} className="grid grid-cols-12 gap-2 items-center">
              <span className="col-span-1 font-mono-data text-xs text-zinc-500">M{i + 1}</span>
              <Input className="col-span-5" placeholder="Task" value={m.task} onChange={(e) => change(m.id, "task", e.target.value)} disabled={!editable} />
              <Input type="date" className="col-span-3" value={m.start ? m.start.slice(0, 10) : ""} onChange={(e) => change(m.id, "start", e.target.value)} disabled={!editable} />
              <Input type="date" className="col-span-2" value={m.end ? m.end.slice(0, 10) : ""} onChange={(e) => change(m.id, "end", e.target.value)} disabled={!editable} />
              <button onClick={() => rm(m.id)} disabled={!editable} className="col-span-1 text-zinc-400 hover:text-red-600 disabled:opacity-40 flex justify-center">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {milestones.length === 0 && <p className="text-sm italic text-zinc-500">No milestones yet.</p>}
          {editable && <Button variant="outline" size="sm" onClick={add} className="border-dashed"><Plus className="h-3.5 w-3.5 mr-1.5" /> Add Milestone</Button>}
        </div>
      );
    }

    case "kickoff":
    case "handover_meeting":
      return (
        <Grid>
          <Field label="Date"><Input type="date" value={data.date ? data.date.slice(0, 10) : ""} onChange={(e) => set({ date: e.target.value })} disabled={!editable} /></Field>
          <Field label="Attendees"><Input value={data.attendees || ""} onChange={(e) => set({ attendees: e.target.value })} disabled={!editable} /></Field>
          <div className="md:col-span-2"><Field label="Agenda"><Textarea rows={3} value={data.agenda || ""} onChange={(e) => set({ agenda: e.target.value })} disabled={!editable} /></Field></div>
          <div className="md:col-span-2"><Field label="MOM Notes"><Textarea rows={3} value={data.mom_notes || ""} onChange={(e) => set({ mom_notes: e.target.value })} disabled={!editable} /></Field></div>
          <div className="md:col-span-2 flex items-center gap-2">
            <Checkbox checked={!!data.mom_uploaded} onCheckedChange={(v) => set({ mom_uploaded: !!v })} disabled={!editable} />
            <Label className="text-sm">MOM document uploaded</Label>
          </div>
        </Grid>
      );

    case "plan_sharing":
      return (
        <Grid>
          <Field label="Shared On"><Input type="date" value={data.shared_on ? data.shared_on.slice(0, 10) : ""} onChange={(e) => set({ shared_on: e.target.value })} disabled={!editable} /></Field>
          <Field label="School Acknowledgement">
            <Select value={data.school_acknowledged ? "yes" : "no"} onValueChange={(v) => set({ school_acknowledged: v === "yes" })} disabled={!editable}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="yes">Acknowledged</SelectItem>
                <SelectItem value="no">Pending</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </Grid>
      );

    case "data_requirements": {
      const checklist = data.checklist || DATA_CHECKLIST_DEFAULT.map((item) => ({ item, uploaded: false, remarks: "" }));
      const tog = (i) => set({ checklist: checklist.map((c, idx) => (idx === i ? { ...c, uploaded: !c.uploaded } : c)) });
      const rmk = (i, v) => set({ checklist: checklist.map((c, idx) => (idx === i ? { ...c, remarks: v } : c)) });
      const done = checklist.filter((c) => c.uploaded).length;
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="uppercase tracking-[0.1em] text-zinc-500">Checklist Progress</span>
            <span className="font-mono-data">{done} / {checklist.length}</span>
          </div>
          <div className="border border-zinc-200 rounded-md divide-y divide-zinc-200">
            {checklist.map((c, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center px-3 py-2">
                <Checkbox className="col-span-1" checked={c.uploaded} onCheckedChange={() => tog(i)} disabled={!editable} />
                <div className="col-span-4 text-sm font-medium">{c.item}</div>
                <Input className="col-span-7 h-8 text-xs" placeholder="Remarks" value={c.remarks || ""} onChange={(e) => rmk(i, e.target.value)} disabled={!editable} />
              </div>
            ))}
          </div>
          <p className="text-[11px] text-zinc-500 italic">Tip: Use the <strong>Data Collection</strong> tab on this project to attach files for each module-wise item.</p>
        </div>
      );
    }

    case "data_migration": {
      const mods = data.modules || MIGRATION_MODS_DEFAULT.map((m) => ({ module: m, completion: 0 }));
      const setCmpl = (i, v) => set({ modules: mods.map((m, idx) => (idx === i ? { ...m, completion: Math.max(0, Math.min(100, Number(v) || 0)) } : m)) });
      return (
        <div className="space-y-2">
          {mods.map((m, i) => (
            <div key={m.module} className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-3 text-sm font-medium">{m.module}</div>
              <div className="col-span-7 h-2 bg-zinc-100 rounded-full overflow-hidden">
                <div className={`h-full ${m.completion === 100 ? "bg-emerald-500" : "bg-indigo-900"}`} style={{ width: `${m.completion}%` }} />
              </div>
              <Input className="col-span-2 h-8 text-xs font-mono-data text-right" type="number" min={0} max={100} value={m.completion} onChange={(e) => setCmpl(i, e.target.value)} disabled={!editable} />
            </div>
          ))}
        </div>
      );
    }

    case "data_verification": {
      const mods = data.modules || MIGRATION_MODS_DEFAULT.map((m) => ({ module: m, status: "Pending", issues: "" }));
      const change = (i, k, v) => set({ modules: mods.map((m, idx) => (idx === i ? { ...m, [k]: v } : m)) });
      return (
        <div className="border border-zinc-200 rounded-md divide-y divide-zinc-200">
          {mods.map((m, i) => (
            <div key={m.module} className="grid grid-cols-12 gap-2 items-center px-3 py-2">
              <div className="col-span-3 text-sm font-medium">{m.module}</div>
              <Select value={m.status} onValueChange={(v) => change(i, "status", v)} disabled={!editable}>
                <SelectTrigger className="col-span-3 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>{["Pending", "In Review", "Verified", "Issues Found"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
              <Input className="col-span-6 h-8 text-xs" placeholder="Issues / resolution" value={m.issues || ""} onChange={(e) => change(i, "issues", e.target.value)} disabled={!editable} />
            </div>
          ))}
        </div>
      );
    }

    case "travel_planning": {
      const legs = data.legs || [];
      const add = () => set({ legs: [...legs, { id: uid("t"), city: "", date: "", mode: "Flight", hotel: "", objective: "" }] });
      const change = (id, k, v) => set({ legs: legs.map((l) => (l.id === id ? { ...l, [k]: v } : l)) });
      const rm = (id) => set({ legs: legs.filter((l) => l.id !== id) });
      return (
        <div className="space-y-3">
          {legs.map((l) => (
            <div key={l.id} className="grid grid-cols-12 gap-2">
              <Input className="col-span-3" placeholder="City" value={l.city} onChange={(e) => change(l.id, "city", e.target.value)} disabled={!editable} />
              <Input type="date" className="col-span-2" value={l.date ? l.date.slice(0, 10) : ""} onChange={(e) => change(l.id, "date", e.target.value)} disabled={!editable} />
              <Select value={l.mode} onValueChange={(v) => change(l.id, "mode", v)} disabled={!editable}>
                <SelectTrigger className="col-span-2"><SelectValue /></SelectTrigger>
                <SelectContent>{["Flight", "Train", "Cab", "Bus"].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
              <Input className="col-span-2" placeholder="Hotel" value={l.hotel} onChange={(e) => change(l.id, "hotel", e.target.value)} disabled={!editable} />
              <Input className="col-span-2" placeholder="Objective" value={l.objective} onChange={(e) => change(l.id, "objective", e.target.value)} disabled={!editable} />
              <button disabled={!editable} onClick={() => rm(l.id)} className="col-span-1 text-zinc-400 hover:text-red-600 disabled:opacity-40 flex justify-center items-center">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {legs.length === 0 && <p className="text-sm italic text-zinc-500">No travel planned yet.</p>}
          {editable && <Button variant="outline" size="sm" onClick={add} className="border-dashed"><Plus className="h-3.5 w-3.5 mr-1.5" /> Add Travel Leg</Button>}
        </div>
      );
    }

    case "onsite_execution": {
      const logs = data.logs || [];
      const add = () => set({ logs: [...logs, { id: uid("ol"), date: new Date().toISOString().slice(0, 10), tasks: "", issues: "", feedback: "", signoff: false }] });
      const change = (id, k, v) => set({ logs: logs.map((l) => (l.id === id ? { ...l, [k]: v } : l)) });
      const rm = (id) => set({ logs: logs.filter((l) => l.id !== id) });
      return (
        <div className="space-y-3">
          {logs.map((l) => (
            <div key={l.id} className="border border-zinc-200 rounded-md p-3 grid grid-cols-12 gap-2 bg-zinc-50/40">
              <Input type="date" className="col-span-3 bg-white" value={l.date ? l.date.slice(0, 10) : ""} onChange={(e) => change(l.id, "date", e.target.value)} disabled={!editable} />
              <div className="col-span-8 flex items-center gap-2">
                <Checkbox checked={!!l.signoff} onCheckedChange={(v) => change(l.id, "signoff", !!v)} disabled={!editable} />
                <Label className="text-xs">Day signed off by school</Label>
              </div>
              <button disabled={!editable} onClick={() => rm(l.id)} className="col-span-1 text-zinc-400 hover:text-red-600 disabled:opacity-40 flex justify-center"><Trash2 className="h-4 w-4" /></button>
              <Textarea className="col-span-12 bg-white" rows={2} placeholder="Tasks completed" value={l.tasks} onChange={(e) => change(l.id, "tasks", e.target.value)} disabled={!editable} />
              <Input className="col-span-6 bg-white" placeholder="Issues encountered" value={l.issues} onChange={(e) => change(l.id, "issues", e.target.value)} disabled={!editable} />
              <Input className="col-span-6 bg-white" placeholder="School feedback" value={l.feedback} onChange={(e) => change(l.id, "feedback", e.target.value)} disabled={!editable} />
            </div>
          ))}
          {logs.length === 0 && <p className="text-sm italic text-zinc-500">No daily logs yet.</p>}
          {editable && <Button variant="outline" size="sm" onClick={add} className="border-dashed"><Plus className="h-3.5 w-3.5 mr-1.5" /> Add Daily Log</Button>}
        </div>
      );
    }

    case "tech_support_handover":
      return (
        <Grid>
          <Field label="Support Lead Name"><Input value={data.support_lead || ""} onChange={(e) => set({ support_lead: e.target.value })} disabled={!editable} /></Field>
          <Field label="Support Email / Phone"><Input value={data.support_contact || ""} onChange={(e) => set({ support_contact: e.target.value })} disabled={!editable} /></Field>
          <div className="md:col-span-2"><Field label="Transition Notes"><Textarea rows={3} value={data.notes || ""} onChange={(e) => set({ notes: e.target.value })} disabled={!editable} /></Field></div>
        </Grid>
      );

    case "school_signoff":
      return (
        <Grid>
          <Field label="Signee Name"><Input value={data.signee_name || ""} onChange={(e) => set({ signee_name: e.target.value })} disabled={!editable} /></Field>
          <Field label="Designation"><Input value={data.designation || ""} onChange={(e) => set({ designation: e.target.value })} disabled={!editable} /></Field>
          <Field label="Date"><Input type="date" value={data.date ? data.date.slice(0, 10) : ""} onChange={(e) => set({ date: e.target.value })} disabled={!editable} /></Field>
          <Field label="Rating (1–5)">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} disabled={!editable} onClick={() => set({ rating: n })}
                  className={`h-9 w-9 rounded-md border text-sm font-bold ${data.rating >= n ? "bg-amber-50 border-amber-300 text-amber-700" : "bg-white border-zinc-200 text-zinc-400"} disabled:cursor-not-allowed`}>
                  {n}
                </button>
              ))}
            </div>
          </Field>
          <div className="md:col-span-2"><Field label="Feedback"><Textarea rows={3} value={data.feedback || ""} onChange={(e) => set({ feedback: e.target.value })} disabled={!editable} /></Field></div>
        </Grid>
      );

    case "certificate_issuance": {
      const list = data.certificates || [];
      const add = () => set({ certificates: [...list, { id: uid("cert"), name: "", role: "", type: "Completion", issued_date: new Date().toISOString().slice(0, 10), issued_by: "" }] });
      const change = (id, k, v) => set({ certificates: list.map((c) => (c.id === id ? { ...c, [k]: v } : c)) });
      const rm = (id) => set({ certificates: list.filter((c) => c.id !== id) });
      return (
        <div className="space-y-3">
          {list.map((c) => (
            <div key={c.id} className="grid grid-cols-12 gap-2">
              <Input className="col-span-3" placeholder="Staff name" value={c.name} onChange={(e) => change(c.id, "name", e.target.value)} disabled={!editable} />
              <Input className="col-span-2" placeholder="Role" value={c.role} onChange={(e) => change(c.id, "role", e.target.value)} disabled={!editable} />
              <Select value={c.type} onValueChange={(v) => change(c.id, "type", v)} disabled={!editable}>
                <SelectTrigger className="col-span-2"><SelectValue /></SelectTrigger>
                <SelectContent>{["Completion", "Power User", "Admin", "Train-the-Trainer"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
              <Input type="date" className="col-span-2" value={c.issued_date} onChange={(e) => change(c.id, "issued_date", e.target.value)} disabled={!editable} />
              <Input className="col-span-2" placeholder="Issued by" value={c.issued_by} onChange={(e) => change(c.id, "issued_by", e.target.value)} disabled={!editable} />
              <button disabled={!editable} onClick={() => rm(c.id)} className="col-span-1 text-zinc-400 hover:text-red-600 disabled:opacity-40 flex items-center justify-center"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          {list.length === 0 && <p className="text-sm italic text-zinc-500">No certificates issued yet.</p>}
          {editable && <Button variant="outline" size="sm" onClick={add} className="border-dashed"><Plus className="h-3.5 w-3.5 mr-1.5" /> Add Certificate</Button>}
        </div>
      );
    }

    case "handover_submission":
      return (
        <div className="space-y-3">
          <Field label="Handover Summary"><Textarea rows={5} value={data.summary || ""} onChange={(e) => set({ summary: e.target.value })} disabled={!editable} /></Field>
          <div className="flex items-center gap-2">
            <Checkbox checked={!!data.reviewed} onCheckedChange={(v) => set({ reviewed: !!v })} disabled={!editable} />
            <Label className="text-sm">Reviewed and closed by Implementation Head</Label>
          </div>
        </div>
      );

    case "expense_submission": {
      const total = (project.expenses || []).reduce((a, e) => a + Number(e.amount || 0), 0);
      return (
        <div className="text-sm text-zinc-600 space-y-1">
          <p>All project expenses captured under the <strong>Expenses</strong> tab.</p>
          <p className="text-xs uppercase tracking-[0.1em] font-semibold text-zinc-500 pt-2">Total submitted</p>
          <p className="font-display text-2xl font-bold">{formatINR(total)}</p>
        </div>
      );
    }

    default:
      return <p className="text-sm text-zinc-500">No form configured.</p>;
  }
}

const Grid = ({ children }) => <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>;
const Field = ({ label, children }) => (
  <div className="space-y-1.5">
    <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">{label}</Label>
    {children}
  </div>
);
const KV = ({ pairs }) => (
  <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
    {pairs.map(([k, v]) => (
      <div key={k} className="flex flex-col gap-0.5 border-b border-dashed border-zinc-200 pb-2">
        <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">{k}</dt>
        <dd className="text-sm text-zinc-900 font-medium">{v}</dd>
      </div>
    ))}
  </dl>
);
