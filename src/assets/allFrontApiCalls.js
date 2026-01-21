// src/api/axios.js
import axios from "axios";
import { TOKEN_KEY } from "../utils/auth";

const api = axios.create({
  //baseURL: "https://siestur-production.up.railway.app",
  baseURL: "https://localhost:7035",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
// src/api/admin.js
import api from "../api/axios";
export const getUsers = async () => (await api.get("/admin/users")).data;
export const createUser = async (p) => (await api.post("/admin/users", p)).data;
export const updateUser = async (id, p) => (await api.put(`/admin/users/${id}`, p)).data;
export const deleteUser = async (id) => (await api.delete(`/admin/users/${id}`)).data;

export const getWindows = async () => (await api.get("/admin/windows")).data;
export const createWindow = async (p) => (await api.post("/admin/windows", p)).data;
export const updateWindow = async (id, p) => (await api.put(`/admin/windows/${id}`, p)).data;
export const deleteWindow = async (id) => (await api.delete(`/admin/windows/${id}`)).data;

export const getVideos = async () => (await api.get("/admin/videos")).data;
export const createVideo = async (p) => (await api.post("/admin/videos", p)).data;
export const updateVideo = async (id, p) => (await api.put(`/admin/videos/${id}`, p)).data;
export const deleteVideo = async (id) => (await api.delete(`/admin/videos/${id}`)).data;

export const resetDay = async (confirmation) =>
  (await api.post("/admin/reset-day", { confirmation })).data;
// src/api/auth.js
import api from "../api/axios";
import { TOKEN_KEY } from "../utils/auth";

export const login = async (credentials) => {
  const { data } = await api.post("/auth/login", credentials);
  // { token, expiresAt?, user }
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem("user", JSON.stringify(data.user));
  return data;
};

export const adminRegister = async (payload) => {
  const { data } = await api.post("/auth/admin-register", payload);
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem("user", JSON.stringify(data.user));
  return data;
};

export const me = async () => {
  const { data } = await api.get("/auth/me");
  return data; // { id, name, email, role }
};
// src/api/hubs.js
import * as signalR from "@microsoft/signalr";

const hubBase = import.meta.env.VITE_API_BASE;

export const connectTurnsHub = () =>
  new signalR.HubConnectionBuilder()
    .withUrl(`${hubBase}/hubs/turns`)
    .withAutomaticReconnect()
    .build();

export const connectWindowsHub = () =>
  new signalR.HubConnectionBuilder()
    .withUrl(`${hubBase}/hubs/windows`)
    .withAutomaticReconnect()
    .build();

export const connectVideosHub = () =>
  new signalR.HubConnectionBuilder()
    .withUrl(`${hubBase}/hubs/videos`)
    .withAutomaticReconnect()
    .build();
// src/api/public.js
import axios from "axios";
//const base = "https://siestur-production.up.railway.app";
const base = "https://localhost:7035";
const key = "ThisIsAPublicKeyForEncryptingDataOnTVSide";
export const board = async (upcoming = 10) =>
  (await axios.get(`${base}/public/board?key=${key}&upcoming=${upcoming}`)).data;
// src/api/stats.js// src/api/windows.js
import api from "../api/axios";
export const startWindowSession = async (windowNumber) =>
  (await api.post("/windows/sessions", { windowNumber })).data;
export const takeNext = async (windowNumber) =>
  (await api.post(`/windows/${windowNumber}/next`)).data;
export const serve = async (windowNumber, turnId) =>
  (await api.post(`/windows/${windowNumber}/serve/${turnId}`)).data;
export const completeTurn = async (windowNumber, turnId) =>
  (await api.post(`/windows/${windowNumber}/complete/${turnId}`)).data;
export const skipTurn = async (windowNumber, turnId) =>
  (await api.post(`/windows/${windowNumber}/skip/${turnId}`)).data;
export const overview = async (upcoming = 10) =>
  (await api.get(`/windows/overview?upcoming=${upcoming}`)).data;
export const ringBell = async (windowNumber) =>
  (await api.post(`/windows/${windowNumber}/bell`)).data;

import api from "../api/axios";

export const statsToday = async () =>
  (await api.get("/stats/today")).data;

export const statsRange = async (from, to) =>
  (await api.get(`/stats/range?from=${from}&to=${to}`)).data;

export const statsPaged = async (page = 0, pageSize = 1) =>
  (await api.get(`/stats/paged?page=${page}&pageSize=${pageSize}`)).data;

export const statsOperatorsToday = async () =>
  (await api.get("/stats/operators/today")).data;

export const statsOperatorsRange = async (from, to) =>
  (await api.get(`/stats/operators/range?from=${from}&to=${to}`)).data;

export const statsExport = async (from, to) =>
  (await api.get(`/stats/export?from=${from}&to=${to}`, { responseType: "blob" })).data;
// src/api/turns.js
import api from "../api/axios";
export const createTurn = async (payload) =>
  (await api.post("/turns", payload)).data;
export const recentTurns = async (limit = 10) =>
  (await api.get(`/turns/recent?limit=${limit}`)).data;
export const pendingTurns = async () =>
  (await api.get(`/turns/pending`)).data;
