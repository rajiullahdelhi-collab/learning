import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, UserPlus, Layers, Pencil, Save } from "lucide-react";
import { usersApi, modulesApi, apiError } from "@/lib/api";
import { toast } from "sonner";
import { ROLE_LABELS } from "@/lib/constants";

export default function Settings() {
  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-1">Setup & Configuration</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tighter">Masters</h1>
        <p className="text-sm text-zinc-600 mt-1.5 max-w-2xl">Manage your team, school stakeholders, and the ERP modules-with-sub-modules catalogue used across all projects.</p>
      </div>

      <Tabs defaultValue="team" className="w-full">
        <TabsList className="bg-white border border-zinc-200 rounded-md p-1 h-auto">
          <TabsTrigger data-testid="settings-tab-team" value="team" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">Team & Users</TabsTrigger>
          <TabsTrigger data-testid="settings-tab-modules" value="modules" className="text-xs px-4 py-2 data-[state=active]:bg-zinc-900 data-[state=active]:text-white">Modules & Sub-modules</TabsTrigger>
        </TabsList>
        <TabsContent value="team" className="mt-4"><TeamMaster /></TabsContent>
        <TabsContent value="modules" className="mt-4"><ModulesMaster /></TabsContent>
      </Tabs>
    </div>
  );
}

/* ============ Team & Users ============ */
function TeamMaster() {
  const { users, refreshUsers } = useApp();
  const [filter, setFilter] = useState("all");

  const visible = users
    .filter((u) => (filter === "all" ? true : u.role === filter))
    .sort((a, b) => a.name.localeCompare(b.name));

  const toggleActive = async (u) => {
    try {
      await usersApi.patch(u.id, { active: !u.active });
      toast.success(`${u.name} marked ${!u.active ? "active" : "inactive"}`);
      refreshUsers();
    } catch (e) { toast.error(apiError(e)); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-center gap-2">
          <Label className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">Filter</Label>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-[200px] h-9" data-testid="users-filter"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="head">Implementation Head</SelectItem>
              <SelectItem value="sales">Sales</SelectItem>
              <SelectItem value="billing">Billing</SelectItem>
              <SelectItem value="consultant">Consultants</SelectItem>
              <SelectItem value="school">School Stakeholders</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <UserDialog onSaved={refreshUsers} />
      </div>

      <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] uppercase tracking-[0.1em] text-zinc-500 font-semibold">
              <Th>Name</Th><Th>Email</Th><Th>Role</Th><Th>City</Th><Th>Active</Th><Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {visible.map((u) => (
              <tr key={u.id} className={`border-b border-zinc-200 last:border-b-0 ${!u.active ? "opacity-60" : ""}`} data-testid={`user-row-${u.id}`}>
                <Td>
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-md bg-zinc-900 text-white flex items-center justify-center font-display font-bold text-[10px]">{u.initials}</div>
                    <span className="font-semibold">{u.name}</span>
                  </div>
                </Td>
                <Td className="text-xs">{u.email}</Td>
                <Td><span className="text-[10px] uppercase tracking-[0.08em] font-semibold px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200">{ROLE_LABELS[u.role]}</span></Td>
                <Td className="text-xs">{u.city || "—"}</Td>
                <Td>
                  <Switch checked={u.active} onCheckedChange={() => toggleActive(u)} data-testid={`user-active-${u.id}`} />
                </Td>
                <Td>
                  <UserDialog initial={u} onSaved={refreshUsers} trigger={<button className="text-[10px] uppercase font-semibold px-2 py-1 rounded border border-zinc-200 hover:bg-zinc-50" data-testid={`user-edit-${u.id}`}><Pencil className="h-3 w-3 inline mr-1" /> Edit</button>} />
                </Td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-sm italic text-zinc-500">No users.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function UserDialog({ initial, onSaved, trigger }) {
  const { projects } = useApp();
  const [open, setOpen] = useState(false);
  const isEdit = !!initial;
  const [form, setForm] = useState(() => initial || {
    name: "", email: "", role: "consultant", password: "edunext123",
    city: "", phone: "", initials: "", active: true, school_project_id: null,
  });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.name || !form.email || !form.role) return toast.error("Name, email and role are required");
    setBusy(true);
    try {
      if (isEdit) {
        const patch = { name: form.name, role: form.role, city: form.city, phone: form.phone, initials: form.initials, active: form.active, school_project_id: form.school_project_id };
        if (form.password && form.password !== "edunext123") patch.password = form.password;
        await usersApi.patch(initial.id, patch);
        toast.success("User updated");
      } else {
        await usersApi.create(form);
        toast.success("User created");
      }
      onSaved?.();
      setOpen(false);
    } catch (e) { toast.error(apiError(e)); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button data-testid="add-user-btn" className="bg-indigo-900 hover:bg-indigo-800 text-white"><UserPlus className="h-4 w-4 mr-1.5" /> Add User</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="font-display tracking-tight">{isEdit ? "Edit User" : "Add User"}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          <Field label="Name *"><Input value={form.name} onChange={(e) => set("name", e.target.value)} data-testid="user-name" /></Field>
          <Field label="Email *"><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} disabled={isEdit} data-testid="user-email" /></Field>
          <Field label="Role *">
            <Select value={form.role} onValueChange={(v) => set("role", v)}>
              <SelectTrigger data-testid="user-role"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="consultant">Consultant</SelectItem>
                <SelectItem value="sales">Sales</SelectItem>
                <SelectItem value="billing">Billing</SelectItem>
                <SelectItem value="head">Head</SelectItem>
                <SelectItem value="school">School Stakeholder</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="City"><Input value={form.city || ""} onChange={(e) => set("city", e.target.value)} /></Field>
          <Field label="Phone"><Input value={form.phone || ""} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="Initials"><Input value={form.initials || ""} onChange={(e) => set("initials", e.target.value)} maxLength={3} /></Field>
          <Field label={isEdit ? "Reset Password (optional)" : "Initial Password"}><Input type="password" value={form.password || ""} onChange={(e) => set("password", e.target.value)} /></Field>
          {form.role === "school" && (
            <Field label="Linked Project">
              <Select value={form.school_project_id || ""} onValueChange={(v) => set("school_project_id", v)}>
                <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                <SelectContent>
                  {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.school_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          )}
          <div className="col-span-2 flex items-center gap-2">
            <Switch checked={!!form.active} onCheckedChange={(v) => set("active", !!v)} />
            <Label>Active (can log in)</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy} className="bg-indigo-900 hover:bg-indigo-800 text-white" data-testid="user-save">
            {busy ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ============ Modules & Sub-modules ============ */
function ModulesMaster() {
  const { modules, refreshModules } = useApp();

  const toggleActive = async (m) => {
    try { await modulesApi.patch(m.id, { active: !m.active }); toast.success("Updated"); refreshModules(); }
    catch (e) { toast.error(apiError(e)); }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end">
        <p className="text-sm text-zinc-600">Modules listed here are the ERP modules that schools can purchase. Each module has sub-modules with optional dates per project.</p>
        <ModuleDialog onSaved={refreshModules} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {modules.map((m) => (
          <div key={m.id} className={`bg-white border border-zinc-200 rounded-md p-4 ${!m.active ? "opacity-60" : ""}`} data-testid={`module-card-${m.id}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-900" />
                  <h4 className="font-display font-bold text-sm tracking-tight">{m.name}</h4>
                </div>
                {m.description && <p className="text-[11px] text-zinc-500 mt-1">{m.description}</p>}
              </div>
              <Switch checked={m.active} onCheckedChange={() => toggleActive(m)} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {(m.sub_modules || []).map((sm, i) => (
                <span key={i} className="text-[10px] uppercase tracking-[0.08em] font-semibold px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200">{sm.name}</span>
              ))}
              {(!m.sub_modules || m.sub_modules.length === 0) && <span className="text-[10px] italic text-zinc-400">No sub-modules</span>}
            </div>
            <div className="mt-3 flex justify-end">
              <ModuleDialog initial={m} onSaved={refreshModules} trigger={<button className="text-[10px] uppercase font-semibold px-2 py-1 rounded border border-zinc-200 hover:bg-zinc-50" data-testid={`module-edit-${m.id}`}><Pencil className="h-3 w-3 inline mr-1" /> Edit</button>} />
            </div>
          </div>
        ))}
        {modules.length === 0 && <p className="col-span-full text-sm italic text-zinc-500 text-center py-8">No modules yet.</p>}
      </div>
    </div>
  );
}

function ModuleDialog({ initial, onSaved, trigger }) {
  const [open, setOpen] = useState(false);
  const isEdit = !!initial;
  const [name, setName] = useState(initial?.name || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [active, setActive] = useState(initial?.active ?? true);
  const [subs, setSubs] = useState(() => (initial?.sub_modules || []).map((s) => s.name));
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim()) return toast.error("Module name required");
    setBusy(true);
    try {
      const payload = { name, description, active, sub_modules: subs.filter((s) => s.trim()).map((s) => ({ name: s })) };
      if (isEdit) await modulesApi.patch(initial.id, payload);
      else await modulesApi.create(payload);
      toast.success(isEdit ? "Module updated" : "Module created");
      onSaved?.();
      setOpen(false);
      if (!isEdit) { setName(""); setDescription(""); setSubs([]); }
    } catch (e) { toast.error(apiError(e)); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button data-testid="add-module-btn" className="bg-indigo-900 hover:bg-indigo-800 text-white"><Plus className="h-4 w-4 mr-1.5" /> Add Module</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="font-display tracking-tight">{isEdit ? "Edit Module" : "Add Module"}</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <Field label="Name *"><Input value={name} onChange={(e) => setName(e.target.value)} data-testid="module-name" /></Field>
          <Field label="Description"><Input value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Sub-modules</Label>
            {subs.map((s, i) => (
              <div key={i} className="flex gap-2">
                <Input value={s} onChange={(e) => setSubs((cur) => cur.map((x, idx) => (idx === i ? e.target.value : x)))} data-testid={`submod-${i}`} />
                <button onClick={() => setSubs((cur) => cur.filter((_, idx) => idx !== i))} className="text-zinc-400 hover:text-red-600 px-2"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setSubs((cur) => [...cur, ""])} className="border-dashed" data-testid="add-submod"><Plus className="h-3.5 w-3.5 mr-1.5" /> Add Sub-module</Button>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={active} onCheckedChange={setActive} />
            <Label>Active</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy} className="bg-indigo-900 hover:bg-indigo-800 text-white" data-testid="module-save">
            <Save className="h-4 w-4 mr-1.5" /> {busy ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const Th = ({ children }) => <th className="text-left px-3 py-2.5 border-r border-zinc-200 last:border-r-0 font-semibold">{children}</th>;
const Td = ({ children, className = "" }) => <td className={`px-3 py-2.5 border-r border-zinc-200 last:border-r-0 ${className}`}>{children}</td>;
const Field = ({ label, children }) => (
  <div className="space-y-1.5">
    <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">{label}</Label>
    {children}
  </div>
);
