import React, { useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { formatDate, formatINR } from "@/lib/helpers";
import { STAGES, EXPENSE_CATEGORIES, EXPENSE_STATUSES } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";
import ExpenseDialog from "@/components/ExpenseDialog";
import { projectsApi, apiError } from "@/lib/api";
import { toast } from "sonner";

export default function Expenses() {
  const { projects, consultants, refreshProjects } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [consultantF, setConsultantF] = useState("all");
  const [projectF, setProjectF] = useState("all");
  const [categoryF, setCategoryF] = useState("all");
  const [statusF, setStatusF] = useState("all");

  const all = useMemo(() => {
    let rows = [];
    projects.forEach((p) => {
      (p.expenses || []).forEach((e) => rows.push({ ...e, project_name: p.school_name, consultant_id: p.consultant_id, project_id: p.id }));
    });
    if (user?.role === "consultant") rows = rows.filter((r) => r.submitted_by === user.id);
    if (q) rows = rows.filter((r) => `${r.project_name} ${r.bill_ref}`.toLowerCase().includes(q.toLowerCase()));
    if (consultantF !== "all") rows = rows.filter((r) => r.consultant_id === consultantF);
    if (projectF !== "all") rows = rows.filter((r) => r.project_id === projectF);
    if (categoryF !== "all") rows = rows.filter((r) => r.category === categoryF);
    if (statusF !== "all") rows = rows.filter((r) => r.status === statusF);
    return rows.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [projects, q, consultantF, projectF, categoryF, statusF, user]);

  const totals = all.reduce((acc, e) => {
    acc.total += Number(e.amount);
    if (e.status === "Reimbursed") acc.reimbursed += Number(e.amount);
    if (e.status === "Pending") acc.pending += Number(e.amount);
    if (e.status === "Approved") acc.approved += Number(e.amount);
    return acc;
  }, { total: 0, reimbursed: 0, pending: 0, approved: 0 });

  const canApprove = user?.role === "head";

  const update = async (projectId, expenseId, status) => {
    try {
      await projectsApi.updateExpenseStatus(projectId, expenseId, status);
      toast.success("Updated");
      await refreshProjects();
    } catch (e) { toast.error(apiError(e)); }
  };

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-1">Finance · Reimbursements</p>
          <h1 className="font-display text-3xl font-extrabold tracking-tighter">Expense Tracker</h1>
        </div>
        {user?.role === "consultant" && <ExpenseDialog />}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-zinc-200 border border-zinc-200 rounded-md overflow-hidden">
        <Sum label="Total Submitted" value={formatINR(totals.total)} />
        <Sum label="Pending" value={formatINR(totals.pending)} accent="text-amber-700" />
        <Sum label="Approved" value={formatINR(totals.approved)} accent="text-blue-700" />
        <Sum label="Reimbursed" value={formatINR(totals.reimbursed)} accent="text-emerald-700" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <Input className="pl-8 h-9" placeholder="Search project / bill ref…" value={q} onChange={(e) => setQ(e.target.value)} data-testid="expense-search" />
        </div>
        {user?.role !== "consultant" && (
          <Select value={consultantF} onValueChange={setConsultantF}>
            <SelectTrigger className="w-[170px] h-9" data-testid="filter-consultant"><SelectValue placeholder="Consultant" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Consultants</SelectItem>
              {consultants.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <Select value={projectF} onValueChange={setProjectF}>
          <SelectTrigger className="w-[200px] h-9" data-testid="filter-project"><SelectValue placeholder="Project" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.school_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={categoryF} onValueChange={setCategoryF}>
          <SelectTrigger className="w-[140px] h-9" data-testid="filter-category"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {EXPENSE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusF} onValueChange={setStatusF}>
          <SelectTrigger className="w-[140px] h-9" data-testid="filter-expstatus"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {EXPENSE_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="ml-auto text-[11px] font-mono-data text-zinc-500">{all.length} entries</span>
      </div>

      <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] uppercase tracking-[0.1em] text-zinc-500 font-semibold">
                <Th>Date</Th><Th>Project</Th><Th>Stage</Th><Th>Category</Th><Th>Bill Ref</Th><Th>Submitted By</Th><Th>Amount</Th><Th>Status</Th>
                {canApprove && <Th>Actions</Th>}
              </tr>
            </thead>
            <tbody>
              {all.map((e) => {
                const c = consultants.find((x) => x.id === e.submitted_by);
                return (
                  <tr key={e.id} className="border-b border-zinc-200 last:border-b-0 hover:bg-zinc-50">
                    <Td className="font-mono-data text-xs">{formatDate(e.date)}</Td>
                    <Td><button onClick={() => navigate(`/projects/${e.project_id}`)} className="text-left hover:text-indigo-900 font-medium">{e.project_name}</button></Td>
                    <Td className="text-zinc-600 text-xs">{STAGES.find((s) => s.id === e.stage_id)?.name || "—"}</Td>
                    <Td>{e.category}</Td>
                    <Td className="font-mono-data text-xs">{e.bill_ref || "—"}</Td>
                    <Td className="text-xs">{c?.name || e.submitted_by_name || "—"}</Td>
                    <Td className="font-mono-data font-semibold">{formatINR(e.amount)}</Td>
                    <Td><ExpStatus status={e.status} /></Td>
                    {canApprove && (
                      <Td>
                        <div className="flex gap-1 flex-wrap">
                          <button data-testid={`global-approve-${e.id}`} onClick={() => update(e.project_id, e.id, "Approved")} className="text-[10px] uppercase font-semibold px-2 py-1 rounded border border-blue-200 text-blue-700 hover:bg-blue-50">Approve</button>
                          <button data-testid={`global-reimburse-${e.id}`} onClick={() => update(e.project_id, e.id, "Reimbursed")} className="text-[10px] uppercase font-semibold px-2 py-1 rounded border border-emerald-200 text-emerald-700 hover:bg-emerald-50">Reimburse</button>
                          <button data-testid={`global-reject-${e.id}`} onClick={() => update(e.project_id, e.id, "Rejected")} className="text-[10px] uppercase font-semibold px-2 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50">Reject</button>
                        </div>
                      </Td>
                    )}
                  </tr>
                );
              })}
              {all.length === 0 && <tr><td colSpan={9} className="text-center py-12 text-sm italic text-zinc-500">No expenses found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const Th = ({ children }) => <th className="text-left px-3 py-2.5 border-r border-zinc-200 last:border-r-0 font-semibold">{children}</th>;
const Td = ({ children, className = "" }) => <td className={`px-3 py-2.5 border-r border-zinc-200 last:border-r-0 ${className}`}>{children}</td>;
const Sum = ({ label, value, accent = "text-zinc-900" }) => (
  <div className="bg-white px-4 py-4">
    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 mb-1.5">{label}</div>
    <div className={`font-display text-2xl font-bold tracking-tight ${accent}`}>{value}</div>
  </div>
);
const ExpStatus = ({ status }) => {
  const map = {
    Pending: "bg-amber-50 text-amber-700 border-amber-200",
    Approved: "bg-blue-50 text-blue-700 border-blue-200",
    Rejected: "bg-red-50 text-red-700 border-red-200",
    Reimbursed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
  return <span className={`inline-flex text-[10px] px-2 py-0.5 font-semibold uppercase tracking-[0.08em] rounded border ${map[status] || map.Pending}`}>{status}</span>;
};
