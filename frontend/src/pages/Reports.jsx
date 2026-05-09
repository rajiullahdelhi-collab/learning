import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { computeProjectProgress, computeProjectStatus, formatDate, formatINR, daysBetween, downloadCSV } from "@/lib/helpers";
import { STAGES, PROJECT_STATUS_META } from "@/lib/constants";
import { Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

export default function Reports() {
  const { state } = useApp();

  const projectRows = state.projects.map((p) => {
    const c = state.consultants.find((x) => x.id === p.consultantId);
    return {
      project_id: p.id,
      school: p.schoolName,
      city: p.city,
      consultant: c?.name || "Unassigned",
      priority: p.priority,
      status: PROJECT_STATUS_META[computeProjectStatus(p)]?.label,
      progress_pct: computeProjectProgress(p),
      stages_completed: p.stages.filter((s) => s.status === "completed").length,
      total_stages: p.stages.length,
      contract_value_inr: p.contractValue,
      go_live_date: formatDate(p.goLiveDate),
      days_to_golive: daysBetween(new Date(), p.goLiveDate),
      created_at: formatDate(p.createdAt),
    };
  });

  const consultantRows = state.consultants.map((c) => {
    const projects = state.projects.filter((p) => p.consultantId === c.id);
    const completed = projects.filter((p) => computeProjectStatus(p) === "completed");
    const onTime = completed.filter((p) => {
      const last = p.stages.find((s) => s.id === "school_signoff");
      return last?.completedAt && new Date(last.completedAt) <= new Date(p.goLiveDate);
    });
    const ratings = projects.flatMap((p) => {
      const so = p.stages.find((s) => s.id === "school_signoff");
      return so?.data?.rating ? [Number(so.data.rating)] : [];
    });
    const avgRating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : "—";
    const avgProgress = projects.length ? Math.round(projects.reduce((a, p) => a + computeProjectProgress(p), 0) / projects.length) : 0;
    return {
      consultant: c.name,
      city: c.city,
      total_projects: projects.length,
      completed_projects: completed.length,
      avg_progress_pct: avgProgress,
      on_time_pct: completed.length ? Math.round((onTime.length / completed.length) * 100) : 0,
      avg_school_rating: avgRating,
    };
  });

  const expenseRows = [];
  state.projects.forEach((p) => {
    (p.expenses || []).forEach((e) => {
      const c = state.consultants.find((x) => x.id === e.submittedBy);
      expenseRows.push({
        project: p.schoolName,
        consultant: c?.name || "—",
        category: e.category,
        amount_inr: e.amount,
        date: formatDate(e.date),
        bill_ref: e.billRef,
        status: e.status,
        stage: STAGES.find((s) => s.id === e.stageId)?.name,
      });
    });
  });

  const feedbackRows = [];
  state.projects.forEach((p) => {
    const so = p.stages.find((s) => s.id === "school_signoff");
    if (so?.data?.rating || so?.data?.feedback) {
      feedbackRows.push({
        project: p.schoolName,
        signee: so.data.signeeName || "—",
        designation: so.data.designation || "—",
        rating: so.data.rating || "—",
        feedback: so.data.feedback || "—",
        date: so.data.date ? formatDate(so.data.date) : "—",
      });
    }
    (p.stages.find((s) => s.id === "onsite_execution")?.data?.logs || []).forEach((log) => {
      if (log.feedback) feedbackRows.push({
        project: p.schoolName, signee: "Daily log", designation: "—",
        rating: "—", feedback: log.feedback, date: formatDate(log.date),
      });
    });
  });

  const exportFn = (filename, rows) => () => {
    if (!rows.length) return toast.error("No data to export");
    downloadCSV(filename, rows);
    toast.success(`${filename} downloaded`);
  };

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-1">Analytics · Exports</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tighter">Reports</h1>
      </div>

      <Tabs defaultValue="projects" className="w-full">
        <TabsList className="bg-white border border-zinc-200 rounded-md p-1 h-auto">
          <TabsTrigger data-testid="rt-projects" value="projects" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">Project Summary</TabsTrigger>
          <TabsTrigger data-testid="rt-consultant" value="consultant" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">Consultant Performance</TabsTrigger>
          <TabsTrigger data-testid="rt-expense" value="expense" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">Expense Report</TabsTrigger>
          <TabsTrigger data-testid="rt-feedback" value="feedback" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">School Feedback</TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="mt-4">
          <ReportSection rows={projectRows} onExport={exportFn("project_summary.csv", projectRows)} testid="export-projects" />
        </TabsContent>
        <TabsContent value="consultant" className="mt-4">
          <ReportSection rows={consultantRows} onExport={exportFn("consultant_performance.csv", consultantRows)} testid="export-consultants" />
        </TabsContent>
        <TabsContent value="expense" className="mt-4">
          <ReportSection rows={expenseRows} onExport={exportFn("expense_report.csv", expenseRows)} testid="export-expenses" />
        </TabsContent>
        <TabsContent value="feedback" className="mt-4">
          <ReportSection rows={feedbackRows} onExport={exportFn("school_feedback.csv", feedbackRows)} testid="export-feedback" />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ReportSection({ rows, onExport, testid }) {
  if (!rows.length) {
    return (
      <div className="bg-white border border-zinc-200 rounded-md p-12 text-center">
        <FileSpreadsheet className="h-8 w-8 mx-auto text-zinc-300 mb-2" />
        <p className="text-sm text-zinc-500">No data available for this report.</p>
      </div>
    );
  }
  const cols = Object.keys(rows[0]);
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button onClick={onExport} className="bg-indigo-900 hover:bg-indigo-800 text-white" data-testid={testid}>
          <Download className="h-4 w-4 mr-2" /> Export CSV
        </Button>
      </div>
      <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200">
                {cols.map((c) => <th key={c} className="text-left px-3 py-2.5 border-r border-zinc-200 last:border-r-0 text-[10px] uppercase tracking-[0.1em] text-zinc-500 font-semibold">{c.replace(/_/g, " ")}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-zinc-200 last:border-b-0">
                  {cols.map((c) => <td key={c} className="px-3 py-2.5 border-r border-zinc-200 last:border-r-0 text-zinc-800">{String(r[c] ?? "—")}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
