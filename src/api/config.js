// src/api/config.js
// Centraliza configuración del cliente (sin condicionales inválidos)

const fromWindow = typeof window !== "undefined" ? window.__SIESTUR_API_BASE__ : undefined;

// En proyectos Vite, import.meta.env siempre existe:
const fromEnv = import.meta.env?.VITE_API_BASE;

// Usa prioridad: window -> .env -> localhost
const RAW = (fromWindow || fromEnv || "https://localhost:7035").trim();

// Base de la API (sin barra final)
export const API_BASE = RAW.replace(/\/+$/, "");

// Clave pública usada por la vista de TV
export const PUBLIC_TV_KEY =
  import.meta.env?.VITE_PUBLIC_TV_KEY ||
  (typeof window !== "undefined" ? window.__SIESTUR_PUBLIC_TV_KEY__ : undefined) ||
  "ThisIsAPublicKeyForEncryptingDataOnTVSide";
