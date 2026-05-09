import React, { createContext, useContext, useReducer, useEffect } from "react";
import { SEED_PROJECTS, SEED_ACTIVITY, CONSULTANTS, TEAM } from "@/lib/seed";
import { STAGES } from "@/lib/constants";
import { uid } from "@/lib/helpers";

const STORAGE_KEY = "edunext_erp_tracker_v1";

const defaultState = {
  role: "head",
  currentUserId: "h_meera",
  currentSchoolProjectId: "p_dps_blr", // for school stakeholder demo
  projects: SEED_PROJECTS,
  activity: SEED_ACTIVITY,
  consultants: CONSULTANTS,
  team: TEAM,
};

const loadInitial = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    return { ...defaultState, ...parsed };
  } catch {
    return defaultState;
  }
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_ROLE": {
      // map role → currentUserId for demo
      const userMap = {
        sales: "s_vikram",
        billing: "b_suresh",
        head: "h_meera",
        consultant: "c_priya",
        school: "school_dps",
      };
      return { ...state, role: action.role, currentUserId: userMap[action.role] };
    }
    case "SET_CONSULTANT_USER":
      return { ...state, currentUserId: action.userId };
    case "ADD_PROJECT": {
      const project = {
        id: uid("p"),
        ...action.payload,
        priority: "medium",
        consultantId: null,
        createdAt: new Date().toISOString(),
        comments: [],
        documents: [],
        expenses: [],
        stages: STAGES.map((s, idx) => ({
          id: s.id,
          name: s.name,
          status: idx === 0 ? "completed" : idx === 1 ? "in_progress" : "not_started",
          startedAt: idx <= 1 ? new Date().toISOString() : null,
          completedAt: idx === 0 ? new Date().toISOString() : null,
          completedBy: idx === 0 ? action.payload.createdBy : null,
          data: idx === 0 ? {
            contractValue: action.payload.contractValue,
            modules: action.payload.modules,
            notes: action.payload.notes,
          } : {},
        })),
      };
      return {
        ...state,
        projects: [project, ...state.projects],
        activity: [
          { id: uid("a"), message: `${action.payload.createdBy} created new project: ${action.payload.schoolName}`, actor: action.payload.createdBy, createdAt: new Date().toISOString() },
          ...state.activity,
        ],
      };
    }
    case "UPDATE_PROJECT": {
      return {
        ...state,
        projects: state.projects.map((p) => (p.id === action.projectId ? { ...p, ...action.patch } : p)),
      };
    }
    case "ASSIGN_CONSULTANT": {
      const projects = state.projects.map((p) => {
        if (p.id !== action.projectId) return p;
        const stages = p.stages.map((s) => {
          if (s.id === "assignment") {
            return {
              ...s,
              status: "completed",
              completedAt: new Date().toISOString(),
              completedBy: action.assignedBy,
              data: { ...s.data, consultantId: action.consultantId, priority: action.priority, assignedBy: action.assignedBy },
            };
          }
          if (s.id === "project_planning" && s.status === "not_started") {
            return { ...s, status: "in_progress", startedAt: new Date().toISOString() };
          }
          return s;
        });
        return { ...p, consultantId: action.consultantId, priority: action.priority, stages };
      });
      return {
        ...state,
        projects,
        activity: [
          { id: uid("a"), message: `${action.assignedBy} assigned project to consultant`, actor: action.assignedBy, createdAt: new Date().toISOString() },
          ...state.activity,
        ],
      };
    }
    case "UPDATE_STAGE": {
      const projects = state.projects.map((p) => {
        if (p.id !== action.projectId) return p;
        const stages = p.stages.map((s) =>
          s.id === action.stageId ? { ...s, ...action.patch, data: { ...s.data, ...(action.patch.data || {}) } } : s
        );
        return { ...p, stages };
      });
      return { ...state, projects };
    }
    case "COMPLETE_STAGE": {
      const projects = state.projects.map((p) => {
        if (p.id !== action.projectId) return p;
        const idx = p.stages.findIndex((s) => s.id === action.stageId);
        const stages = p.stages.map((s, i) => {
          if (i === idx) return { ...s, status: "completed", completedAt: new Date().toISOString(), completedBy: action.completedBy };
          if (i === idx + 1 && s.status === "not_started") return { ...s, status: "in_progress", startedAt: new Date().toISOString() };
          return s;
        });
        return { ...p, stages };
      });
      const proj = state.projects.find((p) => p.id === action.projectId);
      const stage = proj?.stages.find((s) => s.id === action.stageId);
      return {
        ...state,
        projects,
        activity: [
          { id: uid("a"), message: `${action.completedBy} marked "${stage?.name}" complete on ${proj?.schoolName}`, actor: action.completedBy, createdAt: new Date().toISOString() },
          ...state.activity,
        ],
      };
    }
    case "BLOCK_STAGE": {
      const projects = state.projects.map((p) => {
        if (p.id !== action.projectId) return p;
        const stages = p.stages.map((s) =>
          s.id === action.stageId ? { ...s, status: action.blocked ? "blocked" : "in_progress" } : s
        );
        return { ...p, stages };
      });
      return { ...state, projects };
    }
    case "ADD_COMMENT": {
      const projects = state.projects.map((p) => {
        if (p.id !== action.projectId) return p;
        return {
          ...p,
          comments: [
            ...(p.comments || []),
            { id: uid("cm"), author: action.author, role: action.role, text: action.text, createdAt: new Date().toISOString() },
          ],
        };
      });
      return { ...state, projects };
    }
    case "ADD_DOCUMENT": {
      const projects = state.projects.map((p) => {
        if (p.id !== action.projectId) return p;
        return {
          ...p,
          documents: [
            ...(p.documents || []),
            { id: uid("d"), name: action.name, stageId: action.stageId, size: action.size, uploadedBy: action.uploadedBy, uploadedAt: new Date().toISOString() },
          ],
        };
      });
      return { ...state, projects };
    }
    case "ADD_EXPENSE": {
      const projects = state.projects.map((p) => {
        if (p.id !== action.projectId) return p;
        return {
          ...p,
          expenses: [
            ...(p.expenses || []),
            {
              id: uid("e"), projectId: action.projectId, stageId: action.stageId || "onsite_execution",
              category: action.category, amount: Number(action.amount), date: action.date,
              billRef: action.billRef, status: "Pending", submittedBy: action.submittedBy, notes: action.notes,
            },
          ],
        };
      });
      return { ...state, projects };
    }
    case "UPDATE_EXPENSE": {
      const projects = state.projects.map((p) => {
        if (p.id !== action.projectId) return p;
        const expenses = p.expenses.map((e) => (e.id === action.expenseId ? { ...e, ...action.patch } : e));
        return { ...p, expenses };
      });
      return { ...state, projects };
    }
    case "RESET_DATA":
      return defaultState;
    default:
      return state;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitial);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota / disabled */
    }
  }, [state]);

  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
};

export const useCurrentUser = () => {
  const { state } = useApp();
  if (state.role === "consultant") {
    return state.consultants.find((c) => c.id === state.currentUserId) || state.consultants[0];
  }
  if (state.role === "sales") return state.team.sales.find((u) => u.id === state.currentUserId) || state.team.sales[0];
  if (state.role === "billing") return state.team.billing[0];
  if (state.role === "head") return state.team.head[0];
  if (state.role === "school") return { id: "school_dps", name: "Dr. Anand Rao", email: "principal@dpsblrsouth.edu.in" };
  return null;
};
