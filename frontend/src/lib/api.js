import axios from "axios";

const BASE = process.env.REACT_APP_BACKEND_URL;
export const API_URL = `${BASE}/api`;

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Friendly error message extractor
export function apiError(e) {
  const detail = e?.response?.data?.detail;
  if (detail == null) return e?.message || "Something went wrong";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d) => d?.msg || JSON.stringify(d)).join(" · ");
  if (typeof detail === "object" && detail.msg) return detail.msg;
  return String(detail);
}

// Auth
export const authApi = {
  login: (email, password) => api.post("/auth/login", { email, password }),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
};

// Projects
export const projectsApi = {
  list: () => api.get("/projects").then((r) => r.data),
  get: (id) => api.get(`/projects/${id}`).then((r) => r.data),
  create: (payload) => api.post("/projects", payload).then((r) => r.data),
  patch: (id, patch) => api.patch(`/projects/${id}`, patch).then((r) => r.data),
  assign: (id, consultant_id, priority) =>
    api.post(`/projects/${id}/assign`, { consultant_id, priority }).then((r) => r.data),
  patchStage: (id, stageId, data) =>
    api.patch(`/projects/${id}/stages/${stageId}`, { data }).then((r) => r.data),
  completeStage: (id, stageId) =>
    api.post(`/projects/${id}/stages/${stageId}/complete`).then((r) => r.data),
  toggleBlock: (id, stageId) =>
    api.post(`/projects/${id}/stages/${stageId}/block`).then((r) => r.data),
  addComment: (id, text) => api.post(`/projects/${id}/comments`, { text }).then((r) => r.data),
  addExpense: (id, payload) => api.post(`/projects/${id}/expenses`, payload).then((r) => r.data),
  updateExpenseStatus: (projectId, expenseId, status) =>
    api.patch(`/projects/${projectId}/expenses/${expenseId}`, { status }).then((r) => r.data),
};

// Files
export const filesApi = {
  list: (projectId, moduleId) =>
    api.get(`/projects/${projectId}/files`, { params: moduleId ? { module_id: moduleId } : {} }).then((r) => r.data),
  upload: (projectId, file, moduleId, itemName, onUploadProgress) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("module_id", moduleId);
    fd.append("item_name", itemName || "");
    return api.post(`/projects/${projectId}/files`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
    }).then((r) => r.data);
  },
  validate: (fileId, validation_status, validation_notes) =>
    api.patch(`/files/${fileId}/validate`, { validation_status, validation_notes }).then((r) => r.data),
  remove: (fileId) => api.delete(`/files/${fileId}`).then((r) => r.data),
  downloadUrl: (fileId) => `${API_URL}/files/${fileId}/download`,
};

// Users
export const usersApi = {
  list: (params) => api.get("/users", { params }).then((r) => r.data),
  create: (payload) => api.post("/users", payload).then((r) => r.data),
  patch: (id, payload) => api.patch(`/users/${id}`, payload).then((r) => r.data),
};

// Modules
export const modulesApi = {
  list: () => api.get("/modules").then((r) => r.data),
  create: (payload) => api.post("/modules", payload).then((r) => r.data),
  patch: (id, payload) => api.patch(`/modules/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/modules/${id}`).then((r) => r.data),
};

// Activity
export const activityApi = {
  list: (limit = 20) => api.get("/activity", { params: { limit } }).then((r) => r.data),
};

// Notifications
export const notificationsApi = {
  list: (limit = 30, unread_only = false) =>
    api.get("/notifications", { params: { limit, unread_only } }).then((r) => r.data),
  unreadCount: () => api.get("/notifications/unread-count").then((r) => r.data.count),
  markRead: (id) => api.post(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.post("/notifications/read-all").then((r) => r.data),
};
