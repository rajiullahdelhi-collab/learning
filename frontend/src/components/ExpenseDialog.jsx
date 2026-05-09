import React, { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { EXPENSE_CATEGORIES, STAGES } from "@/lib/constants";
import { projectsApi, apiError } from "@/lib/api";
import { toast } from "sonner";
import { Plus } from "lucide-react";

export default function ExpenseDialog({ trigger, defaultProjectId, defaultStageId, onCreated }) {
  const { projects, refreshProjects } = useApp();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState(defaultProjectId || projects[0]?.id || "");
  const [stageId, setStageId] = useState(defaultStageId || "onsite_execution");
  const [category, setCategory] = useState("Travel");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [billRef, setBillRef] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const myProjects = user?.role === "consultant" ? projects.filter((p) => p.consultant_id === user.id) : projects;

  const submit = async () => {
    if (!projectId || !amount || !date) return toast.error("Project, amount and date are required");
    setBusy(true);
    try {
      await projectsApi.addExpense(projectId, {
        stage_id: stageId, category, amount: Number(amount), date, bill_ref: billRef, notes,
      });
      toast.success("Expense submitted");
      await refreshProjects();
      setOpen(false);
      setAmount(""); setBillRef(""); setNotes("");
      onCreated?.();
    } catch (e) { toast.error(apiError(e)); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button data-testid="new-expense-trigger" className="bg-indigo-900 hover:bg-indigo-800 text-white h-9"><Plus className="h-4 w-4 mr-1.5" /> Add Expense</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="font-display tracking-tight text-xl">Submit Expense</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="col-span-2 space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Project</Label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger data-testid="expense-project"><SelectValue /></SelectTrigger>
              <SelectContent>{myProjects.map((p) => <SelectItem key={p.id} value={p.id}>{p.school_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Stage</Label>
            <Select value={stageId} onValueChange={setStageId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{STAGES.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger data-testid="expense-category"><SelectValue /></SelectTrigger>
              <SelectContent>{EXPENSE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Amount (INR)</Label>
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} data-testid="expense-amount" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Bill Reference</Label>
            <Input value={billRef} onChange={(e) => setBillRef(e.target.value)} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Notes</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy} className="bg-indigo-900 hover:bg-indigo-800 text-white" data-testid="expense-submit">
            {busy ? "Submitting…" : "Submit"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
