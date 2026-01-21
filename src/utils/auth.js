// src/utils/auth.js
export const TOKEN_KEY = "siestur_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function isAuthenticated() {
  const t = getToken();
  return Boolean(t && t.length > 0);
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("user");
  location.assign("/login");
}
