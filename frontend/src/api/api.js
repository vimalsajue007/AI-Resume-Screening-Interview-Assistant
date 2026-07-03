import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;

// ---- Auth ----
export const registerUser = (data) => api.post("/auth/register", data);

export const loginUser = (email, password) => {
  const form = new URLSearchParams();
  form.append("username", email);
  form.append("password", password);
  return api.post("/auth/login", form, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
};

// ---- Candidates ----
export const uploadCandidate = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return api.post("/candidates/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const getCandidates = (params) => api.get("/candidates", { params });
export const getCandidate = (id) => api.get(`/candidates/${id}`);
export const deleteCandidate = (id) => api.delete(`/candidates/${id}`);

// ---- Jobs ----
export const createJob = (data) => api.post("/jobs", data);
export const getJobs = (params) => api.get("/jobs", { params });
export const getJob = (id) => api.get(`/jobs/${id}`);
export const updateJob = (id, data) => api.put(`/jobs/${id}`, data);
export const deleteJob = (id) => api.delete(`/jobs/${id}`);

// ---- AI ----
export const aiMatch = (candidate_id, job_id) => api.post("/ai/match", { candidate_id, job_id });
export const aiQuestions = (candidate_id, job_id) => api.post("/ai/questions", { candidate_id, job_id });
export const aiSummary = (candidate_id, job_id) => api.post("/ai/summary", { candidate_id, job_id });
export const aiSearch = (query, top_k = 10) => api.post("/ai/search", { query, top_k });

// ---- Evaluations & Analytics ----
export const getEvaluations = (params) => api.get("/evaluations", { params });
export const getAnalytics = () => api.get("/analytics");

// ---- Leaderboard ----
export const getLeaderboard = (jobId) => api.get(`/jobs/${jobId}/leaderboard`);

// ---- Interview invitations ----
export const inviteCandidate = (candidateId, data) => api.post(`/candidates/${candidateId}/invite`, data);

// ---- Streaming AI (questions / summary) ----
// These use fetch directly (not the axios instance) because we need access
// to the raw ReadableStream body to render text as it arrives.
async function streamPost(path, body, onChunk) {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token ? `Bearer ${token}` : "",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let detail = "Request failed";
    try {
      const errJson = await response.json();
      detail = errJson.detail || detail;
    } catch {
      /* ignore parse errors */
    }
    throw new Error(detail);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let full = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    full += chunk;
    onChunk(full);
  }
  return full;
}

export const streamQuestions = (candidate_id, job_id, onChunk) =>
  streamPost("/ai/questions/stream", { candidate_id, job_id }, onChunk);

export const streamSummary = (candidate_id, job_id, onChunk) =>
  streamPost("/ai/summary/stream", { candidate_id, job_id }, onChunk);
