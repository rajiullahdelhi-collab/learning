import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider, useApp } from "@/context/AppContext";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import ProjectsList from "@/pages/ProjectsList";
import ProjectDetail from "@/pages/ProjectDetail";
import Timeline from "@/pages/Timeline";
import Workload from "@/pages/Workload";
import Expenses from "@/pages/Expenses";
import Reports from "@/pages/Reports";
import NewProjectDialog from "@/components/NewProjectDialog";

function NewProjectRoute() {
  // Renders the dialog open as a route
  const { state } = useApp();
  // simply navigate to dashboard with dialog opened
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-4 max-w-md">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Sales Workflow</p>
        <h2 className="font-display text-3xl font-extrabold tracking-tighter">Capture a new school</h2>
        <p className="text-sm text-zinc-600">Start a fresh implementation engagement. The project will move through the 17-stage pipeline once Billing approves.</p>
        <NewProjectDialog />
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="projects" element={<ProjectsList scope="all" />} />
        <Route path="my-projects" element={<ProjectsList scope="my" />} />
        <Route path="projects/new" element={<NewProjectRoute />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="timeline" element={<Timeline />} />
        <Route path="workload" element={<Workload />} />
        <Route path="expenses" element={<Expenses />} />
        <Route path="reports" element={<Reports />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}
