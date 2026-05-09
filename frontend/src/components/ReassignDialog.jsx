import React, { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/context/AppContext";
import { projectsApi, apiError } from "@/lib/api";
import { toast } from "sonner";
import { UserCog } from "lucide-react";

export default function ReassignDialog({ project, onChanged }) {
  const { consultants } = useApp();
  const [open, setOpen] = useState(false);
  const [consultantId, setConsultantId] = useState(project.consultant_id || "");
  const [priority, setPriority] = useState(project.priority || "medium");
  const [busy, setBusy] = useState(false);

  const isReassign = !!project.consultant_id;
  const activeConsultants = consultants.filter((c) => c.active);

  const submit = async () => {
    if (!consultantId) return toast.error("Pick a consultant");
    setBusy(true);
    try {
      await projectsApi.assign(project.id, consultantId, priority);
      toast.success(isReassign ? "Project re-assigned" : "Consultant assigned");
      onChanged?.();
      setOpen(false);
    } catch (e) { toast.error(apiError(e)); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid="reassign-btn">
          <UserCog className="h-3.5 w-3.5 mr-1.5" /> {isReassign ? "Re-assign" : "Assign"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display tracking-tight text-xl">
            {isReassign ? "Re-assign Consultant" : "Assign Consultant"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Consultant</Label>
            <Select value={consultantId} onValueChange={setConsultantId}>
              <SelectTrigger data-testid="reassign-consultant"><SelectValue placeholder="Select consultant" /></SelectTrigger>
              <SelectContent>
                {activeConsultants.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} · {c.city}</SelectItem>)}
                {activeConsultants.length === 0 && <div className="px-3 py-2 text-xs italic text-zinc-500">No active consultants</div>}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Priority</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger data-testid="reassign-priority"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy} className="bg-indigo-900 hover:bg-indigo-800 text-white" data-testid="reassign-submit">
            {busy ? "Saving…" : (isReassign ? "Re-assign" : "Assign")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
