import React, { useState } from "react";
import { PHASES, STAGES, STATUS_META } from "@/lib/constants";
import { getPhaseProgress } from "@/lib/helpers";
import { StatusBadge } from "@/components/Badges";

export default function PhaseRail({ project, activePhaseId, onSelectPhase, onSelectStage }) {
  return (
    <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
      {/* Phase tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 border-b border-zinc-200">
        {PHASES.map((phase) => {
          const progress = getPhaseProgress(project, phase.id);
          const active = phase.id === activePhaseId;
          return (
            <button
              key={phase.id}
              data-testid={`phase-tab-${phase.id}`}
              onClick={() => onSelectPhase(phase.id)}
              className={`relative px-4 py-4 text-left border-r border-zinc-200 last:border-r-0 transition-colors ${
                active ? "bg-zinc-50" : "bg-white hover:bg-zinc-50/50"
              }`}
            >
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="font-mono-data text-[10px] font-semibold tracking-wider text-zinc-400">{phase.short}</span>
                <span className={`font-mono-data text-[10px] font-semibold ${progress === 100 ? "text-emerald-600" : "text-zinc-500"}`}>
                  {progress}%
                </span>
              </div>
              <div className={`font-display font-bold text-sm tracking-tight ${active ? "text-zinc-900" : "text-zinc-700"}`}>
                {phase.name}
              </div>
              <div className="mt-2 h-0.5 bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${progress === 100 ? "bg-emerald-500" : "bg-indigo-900"}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              {active && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-900" />}
            </button>
          );
        })}
      </div>

      {/* Stages within active phase */}
      <div className="p-4 bg-zinc-50/50">
        <div className="flex items-center gap-2 flex-wrap">
          {STAGES.filter((s) => s.phase === activePhaseId).map((meta, idx, arr) => {
            const stage = project.stages.find((s) => s.id === meta.id);
            const sm = STATUS_META[stage.status];
            return (
              <React.Fragment key={meta.id}>
                <button
                  data-testid={`stage-chip-${meta.id}`}
                  onClick={() => onSelectStage(meta.id)}
                  className={`group flex items-center gap-2 px-3 py-2 rounded-md border ${sm.border} ${sm.bg} hover:shadow-sm transition-all`}
                >
                  <span className={`h-2 w-2 rounded-full ${sm.dot}`} />
                  <span className={`text-xs font-semibold ${sm.text}`}>{meta.name}</span>
                </button>
                {idx < arr.length - 1 && <div className="h-px w-4 bg-zinc-300" />}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
