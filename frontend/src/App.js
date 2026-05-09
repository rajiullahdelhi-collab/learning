import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { AppProvider } from "@/context/AppContext";
import Layout from "@/components/Layout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import ProjectsList from "@/pages/ProjectsList";
import ProjectDetail from "@/pages/ProjectDetail";
import Timeline from "@/pages/Timeline";
import Workload from "@/pages/Workload";
import Expenses from "@/pages/Expenses";
import Reports from "@/pages/Reports";
import Settings from "@/pages/Settings";
import NewProjectPage from "@/pages/NewProjectPage";

function RoleGuard({ roles, children }) {
  const { user, checking } = useAuth();
  if (checking) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="projects" element={<ProjectsList scope="all" />} />
        <Route path="my-projects" element={<ProjectsList scope="my" />} />
        <Route path="projects/new" element={<RoleGuard roles={["sales", "head"]}><NewProjectPage /></RoleGuard>} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="timeline" element={<Timeline />} />
        <Route path="workload" element={<RoleGuard roles={["head"]}><Workload /></RoleGuard>} />
        <Route path="expenses" element={<RoleGuard roles={["head", "consultant"]}><Expenses /></RoleGuard>} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<RoleGuard roles={["head"]}><Settings /></RoleGuard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <AppRoutes />
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
