import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export const AUTH_TOKEN_KEY = "pulse_token";
export const AUTH_USER_KEY = "pulse_user";

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 10000
});

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore storage access errors
  }
  return config;
});

export const healthApi = {
  check: () => api.get("/health")
};

export const authApi = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  me: () => api.get("/auth/me")
};

export const usersApi = {
  list: (params) => api.get("/users", { params }),
  create: (data) => api.post("/users", data),
  update: (id, data) => api.put(`/users/${id}`, data),
  remove: (id) => api.delete(`/users/${id}`)
};

export const projectsApi = {
  list: (params) => api.get("/projects", { params }),
  create: (data) => api.post("/projects", data),
  update: (id, data) => api.patch(`/projects/${id}`, data),
  remove: (id) => api.delete(`/projects/${id}`)
};

export const uploadApi = {
  list: () => api.get("/upload"),
  uploadFile: (formData, onProgress) =>
    api.post("/upload", formData, {
      onUploadProgress: (event) => {
        if (!event.total || !onProgress) return;
        const percent = Math.round((event.loaded * 100) / event.total);
        onProgress(percent);
      }
    }),
  remove: (id) => api.delete(`/upload/${id}`)
};

export const employeesApi = {
  list: () => axios.get("https://jsonplaceholder.typicode.com/users"),
  getById: (id) => axios.get(`https://jsonplaceholder.typicode.com/users/${id}`),
  getTodos: (userId) =>
    axios.get("https://jsonplaceholder.typicode.com/todos", {
      params: { userId }
    })
};
