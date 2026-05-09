import React, { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp, useCurrentUser } from "@/context/AppContext";
import { EXPENSE_CATEGORIES, STAGES } from "@/lib/constants";
import { toast } from "sonner";
import { Plus } from "lucide-react";

export default function ExpenseDialog({ trigger, defaultProjectId, defaultStageId }) {
  const { state, dispatch } = useApp();
  const user = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState(defaultProjectId || state.projects[0]?.id || "");
  const [stageId, setStageId] = useState(defaultStageId || "onsite_execution");
  const [category, setCategory] = useState("Travel");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [billRef, setBillRef] = useState("");
  const [notes, setNotes] = useState("");

  // restrict consultants to their projects
  const myProjects = state.role === "consultant"
    ? state.projects.filter((p) => p.consultantId === user?.id)
    : state.projects;

  const submit = () => {
    if (!projectId || !amount || !date) return toast.error("Project, amount and date are required");
    dispatch({
      type: "ADD_EXPENSE",
      projectId, stageId, category, amount, date, billRef, notes,
      submittedBy: user?.id || "user",
    });
    toast.success("Expense submitted");
    setOpen(false);
    setAmount(""); setBillRef(""); setNotes("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button data-testid="new-expense-trigger" className="bg-indigo-900 hover:bg-indigo-800 text-white h-9"><Plus className="h-4 w-4 mr-1.5" /> Add Expense</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display tracking-tight text-xl">Submit Expense</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="col-span-2 space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Project</Label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger data-testid="expense-project"><SelectValue /></SelectTrigger>
              <SelectContent>
                {myProjects.map((p) => <SelectItem key={p.id} value={p.id}>{p.schoolName}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Stage</Label>
            <Select value={stageId} onValueChange={setStageId}>
              <SelectTrigger data-testid="expense-stage"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STAGES.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger data-testid="expense-category"><SelectValue /></SelectTrigger>
              <SelectContent>
                {EXPENSE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Amount (INR)</Label>
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} data-testid="expense-amount" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="expense-date" />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Bill Reference</Label>
            <Input value={billRef} onChange={(e) => setBillRef(e.target.value)} placeholder="Receipt / Invoice no." data-testid="expense-billref" />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Notes</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} data-testid="expense-notes" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} data-testid="expense-cancel">Cancel</Button>
          <Button onClick={submit} className="bg-indigo-900 hover:bg-indigo-800 text-white" data-testid="expense-submit">Submit</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
