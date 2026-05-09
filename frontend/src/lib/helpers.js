import { STAGES, PHASES } from "./constants";

export const uid = (prefix = "id") =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const formatINR = (n) => {
  if (n == null || isNaN(n)) return "₹0";
  return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
};

export const formatDate = (d) => {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  if (isNaN(date)) return "—";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatDateShort = (d) => {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  if (isNaN(date)) return "—";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};

export const daysBetween = (a, b) => {
  const ms = new Date(b) - new Date(a);
  return Math.round(ms / 86400000);
};

export const computeProjectProgress = (project) => {
  if (!project?.stages) return 0;
  const completed = project.stages.filter((s) => s.status === "completed").length;
  return Math.round((completed / project.stages.length) * 100);
};

export const getActiveStage = (project) => {
  if (!project?.stages) return null;
  // first non-completed
  return project.stages.find((s) => s.status !== "completed") || project.stages[project.stages.length - 1];
};

export const getPhaseProgress = (project, phaseId) => {
  const phaseStages = project.stages.filter((s) => {
    const meta = STAGES.find((m) => m.id === s.id);
    return meta?.phase === phaseId;
  });
  if (!phaseStages.length) return 0;
  const completed = phaseStages.filter((s) => s.status === "completed").length;
  return Math.round((completed / phaseStages.length) * 100);
};

export const computeProjectStatus = (project) => {
  const progress = computeProjectProgress(project);
  if (progress === 100) return "completed";
  const today = new Date();
  const goLive = new Date(project.goLiveDate);
  const blocked = project.stages.some((s) => s.status === "blocked");
  if (blocked) return "delayed";
  const daysToGoLive = daysBetween(today, goLive);
  if (daysToGoLive < 0 && progress < 100) return "delayed";
  if (daysToGoLive < 14 && progress < 70) return "at_risk";
  return "on_track";
};

export const downloadCSV = (filename, rows) => {
  if (!rows || !rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (v) => {
    if (v == null) return "";
    const s = String(v).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const phaseOf = (stageId) => {
  const meta = STAGES.find((s) => s.id === stageId);
  return PHASES.find((p) => p.id === meta?.phase);
};
