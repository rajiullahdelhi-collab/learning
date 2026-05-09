import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, AlertCircle, Lock, Plus, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/Badges";
import { useApp, useCurrentUser } from "@/context/AppContext";
import { STAGES, DATA_CHECKLIST_ITEMS, MIGRATION_MODULES } from "@/lib/constants";
import { formatDate, formatINR, uid } from "@/lib/helpers";
import { toast } from "sonner";

// Renders a stage form based on stageId
export default function ActiveStagePanel({ project, stageId, readonly = false }) {
  const { state, dispatch } = useApp();
  const user = useCurrentUser();
  const stage = project.stages.find((s) => s.id === stageId);
  const meta = STAGES.find((s) => s.id === stageId);
  if (!stage) return null;

  const update = (patchData) =>
    dispatch({ type: "UPDATE_STAGE", projectId: project.id, stageId, patch: { data: patchData } });

  const complete = () => {
    dispatch({ type: "COMPLETE_STAGE", projectId: project.id, stageId, completedBy: user?.name || "User" });
    toast.success(`Stage "${meta.name}" marked complete`);
  };

  const block = () => {
    const isBlocked = stage.status === "blocked";
    dispatch({ type: "BLOCK_STAGE", projectId: project.id, stageId, blocked: !isBlocked });
    toast(isBlocked ? "Stage unblocked" : "Stage marked as blocked");
  };

  const editable = !readonly && stage.status !== "completed";
  const data = stage.data || {};

  return (
    <div className="bg-white border border-zinc-200 rounded-md">
      {/* Header */}
      <div className="flex items-start justify-between px-5 py-4 border-b border-zinc-200">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-1">Active Stage</div>
          <h3 className="font-display text-xl font-bold tracking-tight">{meta.name}</h3>
          {stage.startedAt && (
            <p className="text-xs text-zinc-500 mt-1">Started {formatDate(stage.startedAt)}{stage.completedAt && ` · Completed ${formatDate(stage.completedAt)} by ${stage.completedBy}`}</p>
          )}
        </div>
        <StatusBadge status={stage.status} />
      </div>

      <div className="px-5 py-5">
        <StageForm stageId={stageId} data={data} update={update} editable={editable} project={project} />
      </div>

      {!readonly && (
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-zinc-200 bg-zinc-50/50">
          <button
            data-testid={`block-toggle-${stageId}`}
            onClick={block}
            className="text-xs font-semibold text-red-700 hover:text-red-900 flex items-center gap-1.5"
          >
            <AlertCircle className="h-3.5 w-3.5" />
            {stage.status === "blocked" ? "Unblock Stage" : "Mark as Blocked"}
          </button>
          {stage.status === "completed" ? (
            <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              Stage locked
            </span>
          ) : (
            <Button
              data-testid={`complete-stage-${stageId}`}
              onClick={complete}
              className="bg-indigo-900 hover:bg-indigo-800 text-white h-9 rounded-md"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Mark Complete
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------- Per-stage Forms -------------------- */

function StageForm({ stageId, data, update, editable, project }) {
  switch (stageId) {
    case "sales_handoff":
      return <ReadOnlyKV pairs={[
        ["School", project.schoolName],
        ["Contact", project.contactName],
        ["Email", project.contactEmail],
        ["Phone", project.contactPhone],
        ["Contract Value", formatINR(project.contractValue)],
        ["Modules", (project.modules || []).join(", ")],
        ["Go-live Target", formatDate(project.goLiveDate)],
        ["Notes", project.notes || "—"],
      ]} />;

    case "billing_approval":
      return <BillingForm data={data} update={update} editable={editable} />;

    case "assignment":
      return <AssignmentForm data={data} update={update} editable={editable} project={project} />;

    case "project_planning":
      return <MilestonesForm data={data} update={update} editable={editable} />;

    case "kickoff":
    case "handover_meeting":
      return <MeetingForm data={data} update={update} editable={editable} variant={stageId} />;

    case "plan_sharing":
      return <PlanSharingForm data={data} update={update} editable={editable} />;

    case "data_requirements":
      return <ChecklistForm data={data} update={update} editable={editable} />;

    case "data_migration":
      return <MigrationForm data={data} update={update} editable={editable} />;

    case "data_verification":
      return <VerificationForm data={data} update={update} editable={editable} />;

    case "travel_planning":
      return <TravelForm data={data} update={update} editable={editable} />;

    case "onsite_execution":
      return <OnsiteLogForm data={data} update={update} editable={editable} />;

    case "tech_support_handover":
      return <SupportHandoverForm data={data} update={update} editable={editable} />;

    case "school_signoff":
      return <SignoffForm data={data} update={update} editable={editable} />;

    case "certificate_issuance":
      return <CertificatesForm data={data} update={update} editable={editable} />;

    case "handover_submission":
      return <HandoverSubmitForm data={data} update={update} editable={editable} />;

    case "expense_submission":
      return <ExpenseStageNote project={project} />;

    default:
      return <p className="text-sm text-zinc-500">No form configured.</p>;
  }
}

/* ---- Reusable ---- */
const Field = ({ label, children }) => (
  <div className="space-y-1.5">
    <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">{label}</Label>
    {children}
  </div>
);

const ReadOnlyKV = ({ pairs }) => (
  <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
    {pairs.map(([k, v]) => (
      <div key={k} className="flex flex-col gap-0.5 border-b border-dashed border-zinc-200 pb-2">
        <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">{k}</dt>
        <dd className="text-sm text-zinc-900 font-medium">{v}</dd>
      </div>
    ))}
  </dl>
);

/* ---- Billing ---- */
function BillingForm({ data, update, editable }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Field label="PO Number">
        <Input data-testid="billing-po" value={data.poNumber || ""} onChange={(e) => update({ poNumber: e.target.value })} disabled={!editable} placeholder="PO-XXXX-2026-0000" />
      </Field>
      <Field label="Billing Entity">
        <Input data-testid="billing-entity" value={data.billingEntity || ""} onChange={(e) => update({ billingEntity: e.target.value })} disabled={!editable} placeholder="Trust / Society name" />
      </Field>
      <Field label="Invoice Status">
        <Select value={data.invoiceStatus || ""} onValueChange={(v) => update({ invoiceStatus: v })} disabled={!editable}>
          <SelectTrigger data-testid="billing-invoice-status"><SelectValue placeholder="Select status" /></SelectTrigger>
          <SelectContent>
            {["Pending", "In Review", "Partial", "Paid"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Approved By">
        <Input data-testid="billing-approver" value={data.approvedBy || ""} onChange={(e) => update({ approvedBy: e.target.value })} disabled={!editable} placeholder="Approver name" />
      </Field>
    </div>
  );
}

/* ---- Assignment ---- */
function AssignmentForm({ data, update, editable, project }) {
  const { state, dispatch } = useApp();
  const user = useCurrentUser();
  const assigned = !!project.consultantId;
  const [consultantId, setConsultantId] = useState(project.consultantId || "");
  const [priority, setPriority] = useState(project.priority || "medium");

  const assign = () => {
    if (!consultantId) return toast.error("Pick a consultant");
    dispatch({ type: "ASSIGN_CONSULTANT", projectId: project.id, consultantId, priority, assignedBy: user?.name || "Head" });
    toast.success("Consultant assigned");
  };

  if (assigned) {
    const c = state.consultants.find((x) => x.id === project.consultantId);
    return <ReadOnlyKV pairs={[
      ["Consultant", c?.name || project.consultantId],
      ["Priority", priority.toUpperCase()],
      ["Assigned By", data.assignedBy || "—"],
    ]} />;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
      <Field label="Consultant">
        <Select value={consultantId} onValueChange={setConsultantId} disabled={!editable}>
          <SelectTrigger data-testid="assign-consultant"><SelectValue placeholder="Select consultant" /></SelectTrigger>
          <SelectContent>
            {state.consultants.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} · {c.city}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Priority">
        <Select value={priority} onValueChange={setPriority} disabled={!editable}>
          <SelectTrigger data-testid="assign-priority"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Button data-testid="assign-btn" disabled={!editable} onClick={assign} className="bg-indigo-900 hover:bg-indigo-800 text-white">Assign Consultant</Button>
    </div>
  );
}

/* ---- Milestones ---- */
function MilestonesForm({ data, update, editable }) {
  const milestones = data.milestones || [];
  const add = () => update({ milestones: [...milestones, { id: uid("m"), task: "", start: "", end: "" }] });
  const change = (id, key, val) => update({ milestones: milestones.map((m) => (m.id === id ? { ...m, [key]: val } : m)) });
  const remove = (id) => update({ milestones: milestones.filter((m) => m.id !== id) });

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {milestones.map((m, i) => (
          <div key={m.id} className="grid grid-cols-12 gap-2 items-center">
            <div className="col-span-1 font-mono-data text-xs text-zinc-500">M{i + 1}</div>
            <Input className="col-span-5" data-testid={`milestone-task-${i}`} value={m.task} onChange={(e) => change(m.id, "task", e.target.value)} disabled={!editable} placeholder="Task / milestone" />
            <Input type="date" className="col-span-3" data-testid={`milestone-start-${i}`} value={m.start ? m.start.slice(0, 10) : ""} onChange={(e) => change(m.id, "start", e.target.value)} disabled={!editable} />
            <Input type="date" className="col-span-2" data-testid={`milestone-end-${i}`} value={m.end ? m.end.slice(0, 10) : ""} onChange={(e) => change(m.id, "end", e.target.value)} disabled={!editable} />
            <button data-testid={`milestone-remove-${i}`} disabled={!editable} onClick={() => remove(m.id)} className="col-span-1 text-zinc-400 hover:text-red-600 disabled:opacity-40 flex justify-center">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {milestones.length === 0 && <p className="text-sm text-zinc-500 italic">No milestones yet.</p>}
      </div>
      {editable && (
        <Button data-testid="add-milestone-btn" variant="outline" size="sm" onClick={add} className="border-dashed">
          <Plus className="h-3.5 w-3.5 mr-1.5" /> Add Milestone
        </Button>
      )}
    </div>
  );
}

/* ---- Meeting ---- */
function MeetingForm({ data, update, editable, variant }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Field label="Date">
        <Input type="date" data-testid={`${variant}-date`} value={data.date ? data.date.slice(0, 10) : ""} onChange={(e) => update({ date: e.target.value })} disabled={!editable} />
      </Field>
      <Field label="Attendees">
        <Input data-testid={`${variant}-attendees`} value={data.attendees || ""} onChange={(e) => update({ attendees: e.target.value })} disabled={!editable} placeholder="Names, designations" />
      </Field>
      <div className="md:col-span-2">
        <Field label="Agenda">
          <Textarea data-testid={`${variant}-agenda`} value={data.agenda || ""} onChange={(e) => update({ agenda: e.target.value })} disabled={!editable} rows={3} />
        </Field>
      </div>
      <div className="md:col-span-2">
        <Field label="MOM Notes">
          <Textarea data-testid={`${variant}-mom`} value={data.momNotes || ""} onChange={(e) => update({ momNotes: e.target.value })} disabled={!editable} rows={3} placeholder="Key decisions and action items" />
        </Field>
      </div>
      <div className="md:col-span-2 flex items-center gap-2">
        <Checkbox id={`${variant}-mom-check`} checked={!!data.momUploaded} onCheckedChange={(v) => update({ momUploaded: !!v })} disabled={!editable} data-testid={`${variant}-mom-uploaded`} />
        <Label htmlFor={`${variant}-mom-check`} className="text-sm">MOM document uploaded</Label>
      </div>
    </div>
  );
}

/* ---- Plan Sharing ---- */
function PlanSharingForm({ data, update, editable }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Field label="Shared On">
        <Input type="date" data-testid="plan-shared-date" value={data.sharedOn ? data.sharedOn.slice(0, 10) : ""} onChange={(e) => update({ sharedOn: e.target.value })} disabled={!editable} />
      </Field>
      <Field label="School Acknowledgement">
        <Select value={data.schoolAcknowledged ? "yes" : "no"} onValueChange={(v) => update({ schoolAcknowledged: v === "yes", ackOn: v === "yes" ? new Date().toISOString() : null })} disabled={!editable}>
          <SelectTrigger data-testid="plan-ack-select"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="yes">Acknowledged</SelectItem>
            <SelectItem value="no">Pending</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}

/* ---- Data Requirements Checklist ---- */
function ChecklistForm({ data, update, editable }) {
  const checklist = data.checklist || DATA_CHECKLIST_ITEMS.map((item) => ({ item, uploaded: false, remarks: "" }));
  const toggle = (i) => {
    const updated = checklist.map((c, idx) => (idx === i ? { ...c, uploaded: !c.uploaded } : c));
    update({ checklist: updated });
  };
  const remarks = (i, val) => {
    const updated = checklist.map((c, idx) => (idx === i ? { ...c, remarks: val } : c));
    update({ checklist: updated });
  };
  const total = checklist.length;
  const done = checklist.filter((c) => c.uploaded).length;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="uppercase tracking-[0.1em] text-zinc-500">Checklist Progress</span>
        <span className="font-mono-data text-zinc-900">{done} / {total}</span>
      </div>
      <div className="border border-zinc-200 rounded-md divide-y divide-zinc-200">
        {checklist.map((c, i) => (
          <div key={i} className="grid grid-cols-12 gap-2 items-center px-3 py-2">
            <div className="col-span-1">
              <Checkbox checked={c.uploaded} onCheckedChange={() => toggle(i)} disabled={!editable} data-testid={`checklist-${i}`} />
            </div>
            <div className="col-span-4 text-sm font-medium">{c.item}</div>
            <Input className="col-span-7 h-8 text-xs" placeholder="Remarks" value={c.remarks || ""} onChange={(e) => remarks(i, e.target.value)} disabled={!editable} data-testid={`checklist-remarks-${i}`} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---- Migration ---- */
function MigrationForm({ data, update, editable }) {
  const modules = data.modules || MIGRATION_MODULES.map((m) => ({ module: m, completion: 0 }));
  const set = (i, val) => {
    const updated = modules.map((m, idx) => (idx === i ? { ...m, completion: Math.max(0, Math.min(100, Number(val) || 0)) } : m));
    update({ modules: updated });
  };
  return (
    <div className="space-y-2">
      {modules.map((m, i) => (
        <div key={m.module} className="grid grid-cols-12 gap-3 items-center">
          <div className="col-span-3 text-sm font-medium">{m.module}</div>
          <div className="col-span-7 h-2 bg-zinc-100 rounded-full overflow-hidden">
            <div className={`h-full transition-all ${m.completion === 100 ? "bg-emerald-500" : "bg-indigo-900"}`} style={{ width: `${m.completion}%` }} />
          </div>
          <Input className="col-span-2 h-8 text-xs font-mono-data text-right" type="number" min={0} max={100} value={m.completion} onChange={(e) => set(i, e.target.value)} disabled={!editable} data-testid={`migration-${i}`} />
        </div>
      ))}
    </div>
  );
}

/* ---- Verification ---- */
function VerificationForm({ data, update, editable }) {
  const modules = data.modules || MIGRATION_MODULES.map((m) => ({ module: m, status: "Pending", issues: "" }));
  const change = (i, key, val) => {
    const updated = modules.map((m, idx) => (idx === i ? { ...m, [key]: val } : m));
    update({ modules: updated });
  };
  return (
    <div className="border border-zinc-200 rounded-md divide-y divide-zinc-200">
      {modules.map((m, i) => (
        <div key={m.module} className="grid grid-cols-12 gap-2 items-center px-3 py-2">
          <div className="col-span-3 text-sm font-medium">{m.module}</div>
          <Select value={m.status} onValueChange={(v) => change(i, "status", v)} disabled={!editable}>
            <SelectTrigger data-testid={`verify-status-${i}`} className="col-span-3 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["Pending", "In Review", "Verified", "Issues Found"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input className="col-span-6 h-8 text-xs" placeholder="Issues / resolution" value={m.issues || ""} onChange={(e) => change(i, "issues", e.target.value)} disabled={!editable} data-testid={`verify-issues-${i}`} />
        </div>
      ))}
    </div>
  );
}

/* ---- Travel ---- */
function TravelForm({ data, update, editable }) {
  const legs = data.legs || [];
  const add = () => update({ legs: [...legs, { id: uid("t"), city: "", date: "", mode: "Flight", hotel: "", objective: "" }] });
  const change = (id, key, val) => update({ legs: legs.map((l) => (l.id === id ? { ...l, [key]: val } : l)) });
  const remove = (id) => update({ legs: legs.filter((l) => l.id !== id) });
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {legs.map((l, i) => (
          <div key={l.id} className="grid grid-cols-12 gap-2">
            <Input className="col-span-3" placeholder="City" value={l.city} onChange={(e) => change(l.id, "city", e.target.value)} disabled={!editable} data-testid={`travel-city-${i}`} />
            <Input type="date" className="col-span-2" value={l.date ? l.date.slice(0, 10) : ""} onChange={(e) => change(l.id, "date", e.target.value)} disabled={!editable} data-testid={`travel-date-${i}`} />
            <Select value={l.mode} onValueChange={(v) => change(l.id, "mode", v)} disabled={!editable}>
              <SelectTrigger className="col-span-2" data-testid={`travel-mode-${i}`}><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Flight", "Train", "Cab", "Bus"].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input className="col-span-2" placeholder="Hotel" value={l.hotel} onChange={(e) => change(l.id, "hotel", e.target.value)} disabled={!editable} />
            <Input className="col-span-2" placeholder="Objective" value={l.objective} onChange={(e) => change(l.id, "objective", e.target.value)} disabled={!editable} />
            <button disabled={!editable} onClick={() => remove(l.id)} className="col-span-1 text-zinc-400 hover:text-red-600 disabled:opacity-40 flex justify-center items-center">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {legs.length === 0 && <p className="text-sm text-zinc-500 italic">No travel planned yet.</p>}
      </div>
      {editable && <Button data-testid="add-travel-btn" variant="outline" size="sm" onClick={add} className="border-dashed"><Plus className="h-3.5 w-3.5 mr-1.5" /> Add Travel Leg</Button>}
    </div>
  );
}

/* ---- Onsite Logs ---- */
function OnsiteLogForm({ data, update, editable }) {
  const logs = data.logs || [];
  const add = () => update({ logs: [...logs, { id: uid("ol"), date: new Date().toISOString().slice(0, 10), tasks: "", issues: "", feedback: "", signoff: false }] });
  const change = (id, key, val) => update({ logs: logs.map((l) => (l.id === id ? { ...l, [key]: val } : l)) });
  const remove = (id) => update({ logs: logs.filter((l) => l.id !== id) });
  return (
    <div className="space-y-3">
      <div className="space-y-3">
        {logs.map((l, i) => (
          <div key={l.id} className="border border-zinc-200 rounded-md p-3 grid grid-cols-12 gap-2 bg-zinc-50/40">
            <Input type="date" className="col-span-3 bg-white" value={l.date ? l.date.slice(0, 10) : ""} onChange={(e) => change(l.id, "date", e.target.value)} disabled={!editable} data-testid={`onsite-date-${i}`} />
            <div className="col-span-8 flex items-center gap-2">
              <Checkbox checked={!!l.signoff} onCheckedChange={(v) => change(l.id, "signoff", !!v)} disabled={!editable} data-testid={`onsite-signoff-${i}`} />
              <Label className="text-xs">Day signed off by school</Label>
            </div>
            <button disabled={!editable} onClick={() => remove(l.id)} className="col-span-1 text-zinc-400 hover:text-red-600 disabled:opacity-40 flex justify-center items-start">
              <Trash2 className="h-4 w-4" />
            </button>
            <Textarea className="col-span-12 bg-white" rows={2} placeholder="Tasks completed" value={l.tasks} onChange={(e) => change(l.id, "tasks", e.target.value)} disabled={!editable} data-testid={`onsite-tasks-${i}`} />
            <Input className="col-span-6 bg-white" placeholder="Issues encountered" value={l.issues} onChange={(e) => change(l.id, "issues", e.target.value)} disabled={!editable} />
            <Input className="col-span-6 bg-white" placeholder="School feedback" value={l.feedback} onChange={(e) => change(l.id, "feedback", e.target.value)} disabled={!editable} />
          </div>
        ))}
        {logs.length === 0 && <p className="text-sm text-zinc-500 italic">No daily logs yet.</p>}
      </div>
      {editable && <Button data-testid="add-onsite-log-btn" variant="outline" size="sm" onClick={add} className="border-dashed"><Plus className="h-3.5 w-3.5 mr-1.5" /> Add Daily Log</Button>}
    </div>
  );
}

/* ---- Support Handover ---- */
function SupportHandoverForm({ data, update, editable }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Field label="Support Lead Name">
        <Input value={data.supportLead || ""} onChange={(e) => update({ supportLead: e.target.value })} disabled={!editable} data-testid="support-lead" />
      </Field>
      <Field label="Support Email / Phone">
        <Input value={data.supportContact || ""} onChange={(e) => update({ supportContact: e.target.value })} disabled={!editable} data-testid="support-contact" />
      </Field>
      <div className="md:col-span-2">
        <Field label="Transition Notes">
          <Textarea rows={3} value={data.notes || ""} onChange={(e) => update({ notes: e.target.value })} disabled={!editable} data-testid="support-notes" />
        </Field>
      </div>
    </div>
  );
}

/* ---- School Sign-off ---- */
function SignoffForm({ data, update, editable }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Field label="Signee Name"><Input value={data.signeeName || ""} onChange={(e) => update({ signeeName: e.target.value })} disabled={!editable} data-testid="signoff-name" /></Field>
      <Field label="Designation"><Input value={data.designation || ""} onChange={(e) => update({ designation: e.target.value })} disabled={!editable} data-testid="signoff-designation" /></Field>
      <Field label="Date"><Input type="date" value={data.date ? data.date.slice(0, 10) : ""} onChange={(e) => update({ date: e.target.value })} disabled={!editable} data-testid="signoff-date" /></Field>
      <Field label="Rating (1–5)">
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} disabled={!editable} onClick={() => update({ rating: n })} data-testid={`signoff-rating-${n}`}
              className={`h-9 w-9 rounded-md border text-sm font-bold ${data.rating >= n ? "bg-amber-50 border-amber-300 text-amber-700" : "bg-white border-zinc-200 text-zinc-400"} disabled:cursor-not-allowed`}>
              {n}
            </button>
          ))}
        </div>
      </Field>
      <div className="md:col-span-2">
        <Field label="Feedback"><Textarea rows={3} value={data.feedback || ""} onChange={(e) => update({ feedback: e.target.value })} disabled={!editable} data-testid="signoff-feedback" /></Field>
      </div>
    </div>
  );
}

/* ---- Certificates ---- */
function CertificatesForm({ data, update, editable }) {
  const list = data.certificates || [];
  const add = () => update({ certificates: [...list, { id: uid("cert"), name: "", role: "", type: "Completion", issuedDate: new Date().toISOString().slice(0, 10), issuedBy: "" }] });
  const change = (id, key, val) => update({ certificates: list.map((c) => (c.id === id ? { ...c, [key]: val } : c)) });
  const remove = (id) => update({ certificates: list.filter((c) => c.id !== id) });
  return (
    <div className="space-y-3">
      {list.map((c, i) => (
        <div key={c.id} className="grid grid-cols-12 gap-2">
          <Input className="col-span-3" placeholder="Staff name" value={c.name} onChange={(e) => change(c.id, "name", e.target.value)} disabled={!editable} data-testid={`cert-name-${i}`} />
          <Input className="col-span-2" placeholder="Role" value={c.role} onChange={(e) => change(c.id, "role", e.target.value)} disabled={!editable} />
          <Select value={c.type} onValueChange={(v) => change(c.id, "type", v)} disabled={!editable}>
            <SelectTrigger className="col-span-2"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["Completion", "Power User", "Admin", "Train-the-Trainer"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input type="date" className="col-span-2" value={c.issuedDate} onChange={(e) => change(c.id, "issuedDate", e.target.value)} disabled={!editable} />
          <Input className="col-span-2" placeholder="Issued by" value={c.issuedBy} onChange={(e) => change(c.id, "issuedBy", e.target.value)} disabled={!editable} />
          <button disabled={!editable} onClick={() => remove(c.id)} className="col-span-1 text-zinc-400 hover:text-red-600 disabled:opacity-40 flex items-center justify-center">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      {list.length === 0 && <p className="text-sm text-zinc-500 italic">No certificates issued yet.</p>}
      {editable && <Button data-testid="add-cert-btn" variant="outline" size="sm" onClick={add} className="border-dashed"><Plus className="h-3.5 w-3.5 mr-1.5" /> Add Certificate</Button>}
    </div>
  );
}

/* ---- Handover Submit ---- */
function HandoverSubmitForm({ data, update, editable }) {
  return (
    <div className="space-y-3">
      <Field label="Handover Summary">
        <Textarea rows={5} value={data.summary || ""} onChange={(e) => update({ summary: e.target.value })} disabled={!editable} placeholder="Final summary of the engagement" data-testid="handover-summary" />
      </Field>
      <div className="flex items-center gap-2">
        <Checkbox checked={!!data.reviewed} onCheckedChange={(v) => update({ reviewed: !!v })} disabled={!editable} data-testid="handover-reviewed" />
        <Label className="text-sm">Reviewed and closed by Implementation Head</Label>
      </div>
    </div>
  );
}

/* ---- Expense stage ---- */
function ExpenseStageNote({ project }) {
  const total = (project.expenses || []).reduce((a, e) => a + Number(e.amount || 0), 0);
  return (
    <div className="text-sm text-zinc-600 space-y-1">
      <p>All project expenses captured under the <strong>Expenses</strong> tab. Submitted entries are auto-tracked here.</p>
      <p className="text-xs uppercase tracking-[0.1em] font-semibold text-zinc-500 pt-2">Total submitted</p>
      <p className="font-display text-2xl font-bold">{formatINR(total)}</p>
    </div>
  );
}
