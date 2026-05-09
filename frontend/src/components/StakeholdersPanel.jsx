import React from "react";
import { useApp } from "@/context/AppContext";

export default function StakeholdersPanel({ project, hideFinancialFlag }) {
  const stakeholders = project.stakeholders || [];
  if (stakeholders.length === 0) return <p className="text-sm italic text-zinc-500">No stakeholders captured.</p>;
  return (
    <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
      <div className="px-5 py-3 border-b border-zinc-200">
        <h3 className="font-display font-bold text-sm tracking-tight">School Stakeholders</h3>
        <p className="text-[11px] text-zinc-500">Direct contacts at the school for this project.</p>
      </div>
      <div className="divide-y divide-zinc-200">
        {stakeholders.map((s) => (
          <div key={s.id || s.email} className="px-5 py-3 flex items-center gap-4" data-testid={`stakeholder-${s.email || s.name}`}>
            <div className="h-9 w-9 rounded-md bg-indigo-50 text-indigo-900 flex items-center justify-center font-display font-bold text-xs shrink-0">
              {(s.name || "?").split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm">{s.name}</span>
                {s.primary && <span className="text-[10px] uppercase tracking-[0.1em] font-semibold px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200">Primary</span>}
                {!hideFinancialFlag && s.financial_access && <span className="text-[10px] uppercase tracking-[0.1em] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">Finance Access</span>}
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">{s.role || "—"}</div>
            </div>
            <div className="text-right text-[11px] text-zinc-600 hidden sm:block">
              {s.email && <div>{s.email}</div>}
              {s.phone && <div className="font-mono-data">{s.phone}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
