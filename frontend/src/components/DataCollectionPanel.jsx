import React, { useEffect, useState, useRef } from "react";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { filesApi, apiError } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { VALIDATION_STATUS_META } from "@/lib/constants";
import { formatBytes, formatDate } from "@/lib/helpers";
import {
  UploadCloud, FileText, Download, CheckCircle2, XCircle, Trash2, FileSpreadsheet,
  FileImage, FileArchive, File as FileIcon, Paperclip,
} from "lucide-react";

function fileIcon(ct = "") {
  if (ct.startsWith("image/")) return FileImage;
  if (ct.includes("pdf")) return FileText;
  if (ct.includes("sheet") || ct.includes("excel") || ct.includes("csv")) return FileSpreadsheet;
  if (ct.includes("zip") || ct.includes("tar")) return FileArchive;
  return FileIcon;
}

export default function DataCollectionPanel({ project, onChanged }) {
  const { user } = useAuth();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeModule, setActiveModule] = useState(project.modules?.[0]?.module_id || null);

  const refresh = async () => {
    setLoading(true);
    try { setFiles(await filesApi.list(project.id)); }
    catch (e) { toast.error(apiError(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, [project.id]);

  if (!project.modules || project.modules.length === 0) {
    return (
      <div className="bg-white border border-zinc-200 rounded-md p-12 text-center">
        <Paperclip className="h-8 w-8 mx-auto text-zinc-300 mb-2" />
        <p className="text-sm text-zinc-500">No modules selected for this project.</p>
        <p className="text-xs text-zinc-400 mt-1">Add modules from project setup to enable data collection.</p>
      </div>
    );
  }

  const activeMod = project.modules.find((m) => m.module_id === activeModule);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4">
      {/* Module list (sidebar) */}
      <aside className="bg-white border border-zinc-200 rounded-md overflow-hidden h-fit">
        <div className="px-4 py-3 border-b border-zinc-200">
          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Modules</div>
          <p className="text-[11px] text-zinc-500 mt-0.5">Select a module to manage its data collection</p>
        </div>
        <ul className="divide-y divide-zinc-200">
          {project.modules.map((m) => {
            const moduleFiles = files.filter((f) => f.module_id === m.module_id);
            const validCount = moduleFiles.filter((f) => f.validation_status === "valid").length;
            const isActive = activeModule === m.module_id;
            return (
              <li key={m.module_id}>
                <button onClick={() => setActiveModule(m.module_id)} data-testid={`dc-module-${m.module_id}`}
                  className={`w-full text-left px-4 py-2.5 transition-colors ${isActive ? "bg-zinc-50 border-l-[3px] border-indigo-900 pl-[13px]" : "hover:bg-zinc-50"}`}>
                  <div className={`text-sm font-semibold ${isActive ? "text-zinc-900" : "text-zinc-700"}`}>{m.module_name}</div>
                  <div className="text-[10px] text-zinc-500 mt-0.5 font-mono-data">{validCount}/{moduleFiles.length} validated</div>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Module detail */}
      <div className="space-y-4">
        {activeMod && (
          <ModuleDetail
            project={project}
            module={activeMod}
            files={files.filter((f) => f.module_id === activeMod.module_id)}
            user={user}
            onRefresh={() => { refresh(); onChanged?.(); }}
          />
        )}
      </div>
    </div>
  );
}

function ModuleDetail({ project, module, files, user, onRefresh }) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [itemName, setItemName] = useState("");
  const canUpload = ["school", "consultant", "head"].includes(user.role);
  const canValidate = ["consultant", "head"].includes(user.role);

  const onPickFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error("File too large (max 50 MB)");
      return;
    }
    setUploading(true); setProgress(0);
    try {
      await filesApi.upload(project.id, file, module.module_id, itemName, (evt) => {
        if (evt.total) setProgress(Math.round((evt.loaded / evt.total) * 100));
      });
      toast.success(`${file.name} uploaded`);
      setItemName("");
      onRefresh();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setUploading(false); setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const validate = async (fileId, status) => {
    let notes = "";
    if (status === "rejected") {
      notes = window.prompt("Reason for rejection (optional):") || "";
    }
    try {
      await filesApi.validate(fileId, status, notes);
      toast.success(status === "valid" ? "File validated" : status === "rejected" ? "File rejected" : "Status updated");
      onRefresh();
    } catch (e) { toast.error(apiError(e)); }
  };

  const remove = async (fileId, name) => {
    if (!window.confirm(`Delete ${name}?`)) return;
    try {
      await filesApi.remove(fileId);
      toast.success("File deleted");
      onRefresh();
    } catch (e) { toast.error(apiError(e)); }
  };

  return (
    <>
      <div className="bg-white border border-zinc-200 rounded-md p-5">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Module Data Collection</div>
            <h3 className="font-display text-2xl font-bold tracking-tight">{module.module_name}</h3>
          </div>
        </div>

        {/* Sub-modules with timelines */}
        {module.sub_modules?.length > 0 && (
          <div className="mt-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 mb-2">Sub-modules & Timeline</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {module.sub_modules.map((sm, i) => (
                <div key={i} className="border border-zinc-200 rounded-md px-3 py-2.5">
                  <div className="text-sm font-semibold">{sm.name}</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    {sm.start_date ? formatDate(sm.start_date) : "—"} → {sm.end_date ? formatDate(sm.end_date) : "—"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upload bar */}
        {canUpload && (
          <div className="mt-5 border-t border-zinc-200 pt-4">
            <div className="flex flex-wrap gap-2 items-end">
              <div className="flex-1 min-w-[200px]">
                <label className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">Data Item / Tag (optional)</label>
                <Input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g., Student Master Sheet" data-testid="dc-item-name" />
              </div>
              <input ref={fileInputRef} type="file" className="hidden" onChange={onPickFile} data-testid="dc-file-input" />
              <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}
                className="bg-indigo-900 hover:bg-indigo-800 text-white" data-testid="dc-upload-btn">
                <UploadCloud className="h-4 w-4 mr-1.5" />
                {uploading ? `Uploading… ${progress}%` : "Upload File"}
              </Button>
            </div>
            <p className="text-[11px] text-zinc-500 mt-2">Accepts xls, doc, pdf, image and any file up to 50 MB. Upload once and Implementation team will validate.</p>
          </div>
        )}
      </div>

      {/* Files list */}
      <div className="bg-white border border-zinc-200 rounded-md">
        <div className="px-5 py-3 border-b border-zinc-200 flex items-center justify-between">
          <h4 className="font-display font-bold text-sm tracking-tight">Uploaded files</h4>
          <span className="text-[10px] font-mono-data text-zinc-500">{files.length} file{files.length !== 1 ? "s" : ""}</span>
        </div>
        {files.length === 0 ? (
          <p className="px-5 py-10 text-sm text-center text-zinc-500 italic">No files uploaded for this module yet.</p>
        ) : (
          <ul className="divide-y divide-zinc-200">
            {files.map((f) => {
              const Icon = fileIcon(f.content_type);
              const status = f.validation_status || "pending";
              const meta = VALIDATION_STATUS_META[status];
              const downloadUrl = filesApi.downloadUrl(f.id);
              return (
                <li key={f.id} className="px-5 py-3 flex items-center gap-3" data-testid={`dc-file-${f.id}`}>
                  <div className="h-9 w-9 rounded-md bg-zinc-100 flex items-center justify-center shrink-0"><Icon className="h-4 w-4 text-zinc-600" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm truncate">{f.original_filename}</span>
                      {f.item_name && <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-zinc-500 px-1.5 py-0.5 rounded bg-zinc-100">{f.item_name}</span>}
                      <span className={`text-[10px] px-2 py-0.5 font-semibold uppercase tracking-[0.08em] rounded border ${meta.bg} ${meta.text} ${meta.border}`}>{meta.label}</span>
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      {formatBytes(f.size)} · uploaded by {f.uploaded_by_name} ({f.uploaded_by_role}) · {formatDate(f.uploaded_at)}
                    </div>
                    {f.validation_notes && <p className="text-[11px] text-red-700 mt-1">Note: {f.validation_notes}</p>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <a href={downloadUrl} target="_blank" rel="noopener noreferrer" data-testid={`dc-download-${f.id}`}
                      className="h-8 w-8 rounded-md border border-zinc-200 hover:bg-zinc-50 flex items-center justify-center" title="Download">
                      <Download className="h-3.5 w-3.5 text-zinc-700" />
                    </a>
                    {canValidate && status !== "valid" && (
                      <button onClick={() => validate(f.id, "valid")} title="Approve" data-testid={`dc-validate-${f.id}`}
                        className="h-8 w-8 rounded-md border border-emerald-200 hover:bg-emerald-50 flex items-center justify-center">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      </button>
                    )}
                    {canValidate && status !== "rejected" && (
                      <button onClick={() => validate(f.id, "rejected")} title="Reject" data-testid={`dc-reject-${f.id}`}
                        className="h-8 w-8 rounded-md border border-red-200 hover:bg-red-50 flex items-center justify-center">
                        <XCircle className="h-3.5 w-3.5 text-red-700" />
                      </button>
                    )}
                    {(user.role === "head" || f.uploaded_by === user.id) && (
                      <button onClick={() => remove(f.id, f.original_filename)} title="Delete"
                        className="h-8 w-8 rounded-md border border-zinc-200 hover:bg-red-50 flex items-center justify-center">
                        <Trash2 className="h-3.5 w-3.5 text-zinc-500" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
