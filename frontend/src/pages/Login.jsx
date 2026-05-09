import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogIn, KeyRound } from "lucide-react";
import { toast } from "sonner";

const DEMO = [
  { email: "meera@edunext.in", role: "Implementation Head", pw: "edunext123" },
  { email: "vikram@edunext.in", role: "Sales", pw: "edunext123" },
  { email: "suresh@edunext.in", role: "Billing", pw: "edunext123" },
  { email: "priya@edunext.in", role: "Consultant", pw: "edunext123" },
  { email: "anand.rao@dpsblrsouth.edu.in", role: "School Stakeholder", pw: "school123" },
];

export default function Login() {
  const { user, checking, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (checking) return <div className="min-h-screen flex items-center justify-center text-sm text-zinc-500">Loading…</div>;
  if (user) return <Navigate to={user.role === "school" ? `/projects/${user.school_project_id}` : "/"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const u = await login(email.trim().toLowerCase(), password);
      toast.success(`Welcome, ${u.name}`);
      navigate(u.role === "school" ? `/projects/${u.school_project_id}` : "/", { replace: true });
    } catch (e) {
      setErr(e.message || "Login failed");
    } finally { setBusy(false); }
  };

  const fillDemo = (d) => {
    setEmail(d.email); setPassword(d.pw); setErr("");
  };

  return (
    <div className="min-h-screen bg-[#FAFAFC] flex">
      {/* Left: form */}
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2.5 mb-10">
            <div className="h-9 w-9 rounded-md bg-indigo-900 flex items-center justify-center">
              <span className="text-white font-display font-black text-base">E</span>
            </div>
            <div className="leading-tight">
              <div className="font-display font-extrabold text-base tracking-tight">EduNext</div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Implementation Tracker</div>
            </div>
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-2">Sign in</p>
          <h1 className="font-display text-4xl font-extrabold tracking-tighter mb-2">Welcome back</h1>
          <p className="text-sm text-zinc-600 mb-8">Sign in with your role-specific credentials. Your console adapts to who you are.</p>

          <form onSubmit={submit} className="space-y-4" data-testid="login-form">
            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus placeholder="you@edunext.in" data-testid="login-email" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" data-testid="login-password" />
            </div>
            {err && <p data-testid="login-error" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{err}</p>}
            <Button type="submit" disabled={busy} className="w-full bg-indigo-900 hover:bg-indigo-800 text-white h-10" data-testid="login-submit">
              <LogIn className="h-4 w-4 mr-2" /> {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-zinc-200">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-3">Demo accounts — click to fill</p>
            <ul className="space-y-1.5">
              {DEMO.map((d) => (
                <li key={d.email}>
                  <button type="button" onClick={() => fillDemo(d)} data-testid={`demo-${d.role.toLowerCase().split(" ")[0]}`}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300 transition text-left">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{d.email}</div>
                      <div className="text-[10px] text-zinc-500 uppercase tracking-[0.1em] font-semibold">{d.role}</div>
                    </div>
                    <KeyRound className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Right: visual */}
      <div className="hidden lg:flex flex-1 bg-zinc-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-[0.04]" />
        <div className="relative">
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-orange-400 mb-2">Operations console</div>
          <h2 className="font-display text-5xl font-black tracking-tighter leading-[0.95]">
            Every school<br />
            onboarding,<br />
            <span className="text-orange-400">on the rails.</span>
          </h2>
          <p className="text-sm text-zinc-400 mt-6 max-w-md">17 stages, 5 macro phases, 5 roles, one console. From first sales touch to school sign-off — track every step that matters.</p>
        </div>
        <div className="relative grid grid-cols-3 gap-4 max-w-md">
          <Stat n="17" label="Pipeline stages" />
          <Stat n="5" label="Role personas" />
          <Stat n="100%" label="Visibility" />
        </div>
      </div>
    </div>
  );
}

const Stat = ({ n, label }) => (
  <div className="border-l-2 border-orange-400 pl-3">
    <div className="font-display text-3xl font-black tracking-tighter">{n}</div>
    <div className="text-[10px] uppercase tracking-[0.14em] font-semibold text-zinc-400">{label}</div>
  </div>
);
