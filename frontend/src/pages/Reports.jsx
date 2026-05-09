import React from "react";
import { useApp } from "@/context/AppContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { computeProjectProgress, computeProjectStatus, formatDate, daysBetween, downloadCSV } from "@/lib/helpers";
import { STAGES, PROJECT_STATUS_META } from "@/lib/constants";
import { Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

export default function Reports() {
  const { projects, consultants } = useApp();

  const projectRows = projects.map((p) => {
    const c = consultants.find((x) => x.id === p.consultant_id);
    return {
      project_id: p.id, school: p.school_name, city: p.city,
      consultant: c?.name || "Unassigned", priority: p.priority,
      status: PROJECT_STATUS_META[computeProjectStatus(p)]?.label,
      progress_pct: computeProjectProgress(p),
      stages_completed: p.stages.filter((s) => s.status === "completed").length,
      total_stages: p.stages.length,
      contract_value_inr: p.contract_value,
      go_live_date: formatDate(p.go_live_date),
      days_to_golive: daysBetween(new Date(), p.go_live_date),
      created_at: formatDate(p.created_at),
    };
  });

  const consultantRows = consultants.map((c) => {
    const proj = projects.filter((p) => p.consultant_id === c.id);
    const completed = proj.filter((p) => computeProjectStatus(p) === "completed");
    const onTime = completed.filter((p) => {
      const last = p.stages.find((s) => s.id === "school_signoff");
      return last?.completed_at && new Date(last.completed_at) <= new Date(p.go_live_date);
    });
    const ratings = proj.flatMap((p) => {
      const so = p.stages.find((s) => s.id === "school_signoff");
      return so?.data?.rating ? [Number(so.data.rating)] : [];
    });
    const avgRating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : "—";
    const avgProgress = proj.length ? Math.round(proj.reduce((a, p) => a + computeProjectProgress(p), 0) / proj.length) : 0;
    return {
      consultant: c.name, city: c.city, active: c.active ? "Yes" : "No",
      total_projects: proj.length, completed_projects: completed.length,
      avg_progress_pct: avgProgress,
      on_time_pct: completed.length ? Math.round((onTime.length / completed.length) * 100) : 0,
      avg_school_rating: avgRating,
    };
  });

  const expenseRows = [];
  projects.forEach((p) => {
    (p.expenses || []).forEach((e) => {
      const c = consultants.find((x) => x.id === e.submitted_by);
      expenseRows.push({
        project: p.school_name, consultant: c?.name || e.submitted_by_name || "—",
        category: e.category, amount_inr: e.amount, date: formatDate(e.date),
        bill_ref: e.bill_ref, status: e.status,
        stage: STAGES.find((s) => s.id === e.stage_id)?.name,
      });
    });
  });

  const feedbackRows = [];
  projects.forEach((p) => {
    const so = p.stages.find((s) => s.id === "school_signoff");
    if (so?.data?.rating || so?.data?.feedback) {
      feedbackRows.push({
        project: p.school_name, signee: so.data.signee_name || "—",
        designation: so.data.designation || "—", rating: so.data.rating || "—",
        feedback: so.data.feedback || "—",
        date: so.data.date ? formatDate(so.data.date) : "—",
      });
    }
    (p.stages.find((s) => s.id === "onsite_execution")?.data?.logs || []).forEach((log) => {
      if (log.feedback) feedbackRows.push({
        project: p.school_name, signee: "Daily log", designation: "—",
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

        <TabsContent value="projects" className="mt-4"><Section rows={projectRows} onExport={exportFn("project_summary.csv", projectRows)} testid="export-projects" /></TabsContent>
        <TabsContent value="consultant" className="mt-4"><Section rows={consultantRows} onExport={exportFn("consultant_performance.csv", consultantRows)} testid="export-consultants" /></TabsContent>
        <TabsContent value="expense" className="mt-4"><Section rows={expenseRows} onExport={exportFn("expense_report.csv", expenseRows)} testid="export-expenses" /></TabsContent>
        <TabsContent value="feedback" className="mt-4"><Section rows={feedbackRows} onExport={exportFn("school_feedback.csv", feedbackRows)} testid="export-feedback" /></TabsContent>
      </Tabs>
    </div>
  );
}

function Section({ rows, onExport, testid }) {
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
