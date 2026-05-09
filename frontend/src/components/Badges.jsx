import React from "react";
import { STATUS_META, PROJECT_STATUS_META, PRIORITIES } from "@/lib/constants";

export function StatusBadge({ status, size = "sm" }) {
  const meta = STATUS_META[status] || STATUS_META.not_started;
  const cls = size === "xs" ? "text-[10px] px-1.5 py-0.5" : "text-[11px] px-2 py-0.5";
  return (
    <span className={`inline-flex items-center gap-1.5 ${cls} font-semibold uppercase tracking-[0.08em] rounded ${meta.bg} ${meta.text} border ${meta.border}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function ProjectStatusBadge({ status }) {
  const meta = PROJECT_STATUS_META[status] || PROJECT_STATUS_META.on_track;
  return (
    <span className={`inline-flex items-center text-[11px] px-2 py-0.5 font-semibold uppercase tracking-[0.08em] rounded ${meta.bg} ${meta.text} border ${meta.border}`}>
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const p = PRIORITIES.find((x) => x.id === priority) || PRIORITIES[1];
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 font-semibold uppercase tracking-[0.08em] rounded border border-zinc-200 bg-white text-zinc-700">
      <span className={`h-1.5 w-1.5 rounded-full ${p.dot}`} />
      {p.name}
    </span>
  );
}
