// src/api/admin.js
import api from "./axios";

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

export const purgeNow = async () => { await api.post("/admin/turns/purge-now"); return true; };

