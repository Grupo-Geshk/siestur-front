// src/api/auth.js
import api from "./axios";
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
