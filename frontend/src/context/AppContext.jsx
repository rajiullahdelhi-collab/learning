import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { projectsApi, usersApi, modulesApi, activityApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [modules, setModules] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshProjects = useCallback(async () => {
    try { setProjects(await projectsApi.list()); } catch { /* maybe 401 */ }
  }, []);
  const refreshUsers = useCallback(async () => {
    try { setUsers(await usersApi.list()); } catch { /* */ }
  }, []);
  const refreshModules = useCallback(async () => {
    try { setModules(await modulesApi.list()); } catch { /* */ }
  }, []);
  const refreshActivity = useCallback(async () => {
    try { setActivity(await activityApi.list(20)); } catch { /* */ }
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([refreshProjects(), refreshUsers(), refreshModules(), refreshActivity()]);
    setLoading(false);
  }, [refreshProjects, refreshUsers, refreshModules, refreshActivity]);

  useEffect(() => {
    if (user) refreshAll();
    else {
      setProjects([]); setUsers([]); setModules([]); setActivity([]);
      setLoading(false);
    }
  }, [user, refreshAll]);

  // Convenience selectors
  const consultants = users.filter((u) => u.role === "consultant");

  return (
    <AppContext.Provider value={{
      projects, users, consultants, modules, activity, loading,
      refreshAll, refreshProjects, refreshUsers, refreshModules, refreshActivity,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
};
