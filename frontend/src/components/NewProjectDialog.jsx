import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useApp, useCurrentUser } from "@/context/AppContext";
import { ERP_MODULES } from "@/lib/constants";
import { toast } from "sonner";
import { Plus } from "lucide-react";

export default function NewProjectDialog({ trigger }) {
  const { dispatch } = useApp();
  const user = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    schoolName: "", city: "", contactName: "", contactEmail: "", contactPhone: "",
    contractValue: "", goLiveDate: "", notes: "",
  });
  const [modules, setModules] = useState([]);

  const submit = () => {
    if (!form.schoolName || !form.contactName || !form.goLiveDate) {
      return toast.error("School name, contact, and go-live date are required");
    }
    dispatch({
      type: "ADD_PROJECT",
      payload: {
        ...form,
        contractValue: Number(form.contractValue || 0),
        modules,
        createdBy: user?.name || "Sales",
      },
    });
    toast.success("Project created and handed off to Billing");
    setOpen(false);
    setForm({ schoolName: "", city: "", contactName: "", contactEmail: "", contactPhone: "", contractValue: "", goLiveDate: "", notes: "" });
    setModules([]);
  };

  const toggle = (m) => setModules((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button data-testid="new-project-trigger" className="bg-indigo-900 hover:bg-indigo-800 text-white"><Plus className="h-4 w-4 mr-1.5" /> New Project</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl tracking-tight">New Project — Sales Handoff</DialogTitle>
          <DialogDescription>Capture details. Project will move to Billing for approval.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
          <Field label="School Name *"><Input value={form.schoolName} onChange={(e) => set("schoolName", e.target.value)} data-testid="new-project-school" /></Field>
          <Field label="City"><Input value={form.city} onChange={(e) => set("city", e.target.value)} data-testid="new-project-city" /></Field>
          <Field label="Contact Name *"><Input value={form.contactName} onChange={(e) => set("contactName", e.target.value)} data-testid="new-project-contact" /></Field>
          <Field label="Contact Email"><Input value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} data-testid="new-project-email" /></Field>
          <Field label="Contact Phone"><Input value={form.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} data-testid="new-project-phone" /></Field>
          <Field label="Contract Value (INR)"><Input type="number" value={form.contractValue} onChange={(e) => set("contractValue", e.target.value)} data-testid="new-project-value" /></Field>
          <Field label="Go-live Target *"><Input type="date" value={form.goLiveDate} onChange={(e) => set("goLiveDate", e.target.value)} data-testid="new-project-golive" /></Field>
          <div className="md:col-span-2">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">ERP Modules Purchased</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {ERP_MODULES.map((m) => {
                const active = modules.includes(m);
                return (
                  <button key={m} type="button" data-testid={`module-${m}`} onClick={() => toggle(m)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${active ? "bg-indigo-900 text-white border-indigo-900" : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400"}`}>
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="md:col-span-2">
            <Field label="Notes"><Textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} data-testid="new-project-notes" /></Field>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} data-testid="new-project-cancel">Cancel</Button>
          <Button onClick={submit} className="bg-indigo-900 hover:bg-indigo-800 text-white" data-testid="new-project-submit">Create Project</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const Field = ({ label, children }) => (
  <div className="space-y-1.5">
    <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">{label}</Label>
    {children}
  </div>
);
