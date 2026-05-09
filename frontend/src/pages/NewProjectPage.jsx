import React from "react";
import NewProjectDialog from "@/components/NewProjectDialog";

export default function NewProjectPage() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-4 max-w-md">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Sales Workflow</p>
        <h2 className="font-display text-3xl font-extrabold tracking-tighter">Capture a new school</h2>
        <p className="text-sm text-zinc-600">Start a fresh implementation engagement. The project will move through the 17-stage pipeline once Billing approves.</p>
        <NewProjectDialog />
      </div>
    </div>
  );
}
