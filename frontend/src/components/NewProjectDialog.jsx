import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/context/AppContext";
import { projectsApi, apiError } from "@/lib/api";
import { STAKEHOLDER_ROLES } from "@/lib/constants";

const empty = () => ({
  school_name: "", city: "", contact_name: "", contract_value: "",
  go_live_date: "", notes: "", priority: "medium",
});

const emptyStakeholder = () => ({
  name: "", role: "Principal", email: "", phone: "",
  primary: false, financial_access: false,
});

export default function NewProjectDialog({ trigger, onCreated }) {
  const { modules, refreshAll } = useApp();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [stakeholders, setStakeholders] = useState([{ ...emptyStakeholder(), primary: true, financial_access: true }]);
  const [moduleIds, setModuleIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const reset = () => { setForm(empty()); setStakeholders([{ ...emptyStakeholder(), primary: true, financial_access: true }]); setModuleIds([]); setErrors({}); };
  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };
  const setSh = (i, k, v) => setStakeholders((cur) => cur.map((s, idx) => (idx === i ? { ...s, [k]: v } : s)));
  const addSh = () => setStakeholders((cur) => [...cur, emptyStakeholder()]);
  const rmSh = (i) => setStakeholders((cur) => cur.filter((_, idx) => idx !== i));
  const togModule = (id) => setModuleIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const validate = () => {
    const e = {};
    if (!form.school_name.trim()) e.school_name = "School name is required";
    if (!form.go_live_date) e.go_live_date = "Go-live date is required";
    if (form.contract_value && Number(form.contract_value) < 0) e.contract_value = "Must be positive";
    const validStakeholders = stakeholders.filter((s) => s.name.trim());
    if (validStakeholders.length === 0) e.stakeholders = "At least one stakeholder with name is required";
    const primaries = validStakeholders.filter((s) => s.primary).length;
    if (validStakeholders.length > 0 && primaries === 0) e.stakeholders = "Mark one stakeholder as primary";
    if (primaries > 1) e.stakeholders = "Only one stakeholder can be primary";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ...form,
        contract_value: Number(form.contract_value || 0),
        go_live_date: form.go_live_date,
        stakeholders: stakeholders.filter((s) => s.name.trim()),
        module_ids: moduleIds,
      };
      await projectsApi.create(payload);
      toast.success("Project created and handed off to Billing");
      await refreshAll();
      setOpen(false);
      reset();
      onCreated?.();
    } catch (e) {
      toast.error(apiError(e));
    } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        {trigger || <Button data-testid="new-project-trigger" className="bg-indigo-900 hover:bg-indigo-800 text-white"><Plus className="h-4 w-4 mr-1.5" /> New Project</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl tracking-tight">New Project — Sales Handoff</DialogTitle>
          <DialogDescription>Capture school details, stakeholders, and modules. Project moves to Billing for approval next.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* School details */}
          <Section title="School">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="School Name *" error={errors.school_name}>
                <Input value={form.school_name} onChange={(e) => set("school_name", e.target.value)} data-testid="np-school" />
              </Field>
              <Field label="City"><Input value={form.city} onChange={(e) => set("city", e.target.value)} data-testid="np-city" /></Field>
              <Field label="Contract Value (INR)" error={errors.contract_value}>
                <Input type="number" value={form.contract_value} onChange={(e) => set("contract_value", e.target.value)} data-testid="np-value" />
              </Field>
              <Field label="Go-live Target *" error={errors.go_live_date}>
                <Input type="date" value={form.go_live_date} onChange={(e) => set("go_live_date", e.target.value)} data-testid="np-golive" />
              </Field>
              <Field label="Priority">
                <Select value={form.priority} onValueChange={(v) => set("priority", v)}>
                  <SelectTrigger data-testid="np-priority"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <div className="md:col-span-2"><Field label="Notes"><Textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} data-testid="np-notes" /></Field></div>
            </div>
          </Section>

          {/* Stakeholders */}
          <Section title="School Stakeholders" subtitle="One must be marked as primary. Mark who has financial visibility.">
            {errors.stakeholders && <p className="text-xs text-red-700 mb-2">{errors.stakeholders}</p>}
            <div className="space-y-2">
              {stakeholders.map((s, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-start border border-zinc-200 rounded-md p-3 bg-zinc-50/40" data-testid={`np-sh-${i}`}>
                  <Input className="col-span-3 bg-white" placeholder="Name" value={s.name} onChange={(e) => setSh(i, "name", e.target.value)} />
                  <Select value={s.role} onValueChange={(v) => setSh(i, "role", v)}>
                    <SelectTrigger className="col-span-2 bg-white"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STAKEHOLDER_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Input className="col-span-3 bg-white" placeholder="Email" value={s.email} onChange={(e) => setSh(i, "email", e.target.value)} />
                  <Input className="col-span-2 bg-white" placeholder="Phone" value={s.phone} onChange={(e) => setSh(i, "phone", e.target.value)} />
                  <div className="col-span-1 flex flex-col gap-1.5">
                    <label className="flex items-center gap-1 text-[10px] font-semibold cursor-pointer">
                      <Checkbox checked={s.primary} onCheckedChange={(v) => setSh(i, "primary", !!v)} /> Primary
                    </label>
                    <label className="flex items-center gap-1 text-[10px] font-semibold cursor-pointer">
                      <Checkbox checked={s.financial_access} onCheckedChange={(v) => setSh(i, "financial_access", !!v)} /> Finance
                    </label>
                  </div>
                  <button type="button" onClick={() => rmSh(i)} className="col-span-1 flex justify-end text-zinc-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addSh} className="border-dashed mt-2" data-testid="np-add-sh">
              <UserPlus className="h-3.5 w-3.5 mr-1.5" /> Add Stakeholder
            </Button>
          </Section>

          {/* Modules */}
          <Section title="Modules Purchased" subtitle="Select ERP modules covered by this engagement. Sub-modules are auto-attached.">
            <div className="flex flex-wrap gap-2">
              {modules.filter((m) => m.active).map((m) => {
                const active = moduleIds.includes(m.id);
                return (
                  <button key={m.id} type="button" data-testid={`np-mod-${m.name}`} onClick={() => togModule(m.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${active ? "bg-indigo-900 text-white border-indigo-900" : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"}`}>
                    {m.name}
                  </button>
                );
              })}
              {modules.length === 0 && <span className="text-xs italic text-zinc-500">No modules in master. Add via Settings → Modules.</span>}
            </div>
          </Section>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} data-testid="np-cancel">Cancel</Button>
          <Button onClick={submit} disabled={busy} className="bg-indigo-900 hover:bg-indigo-800 text-white" data-testid="np-submit">
            {busy ? "Creating…" : "Create Project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const Section = ({ title, subtitle, children }) => (
  <div>
    <div className="mb-3">
      <h4 className="font-display text-sm font-bold tracking-tight">{title}</h4>
      {subtitle && <p className="text-[11px] text-zinc-500">{subtitle}</p>}
    </div>
    {children}
  </div>
);
const Field = ({ label, error, children }) => (
  <div className="space-y-1.5">
    <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">{label}</Label>
    {children}
    {error && <p className="text-[11px] text-red-700">{error}</p>}
  </div>
);
