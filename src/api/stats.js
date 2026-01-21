// /src/api/stats.js
import api from "./axios";

// ---------- KPIs agregados ----------
export const getStatsToday = async () => {
  try {
    return (await api.get("/api/stats/today")).data;
  } catch (err) {
    if (err?.response?.status === 404) {
      // Fallback: pedir HOY usando /api/stats/range
      const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD UTC
      return (await api.get("/api/stats/range", { params: { from: today, to: today } })).data;
    }
    throw err;
  }
};


export const getStatsRange = async (from, to) =>
  (await api.get("/api/stats/range", { params: { from, to } })).data;

// ---------- Derivados: por operador (SIN endpoints extra) ----------
export const getOpsToday = async () => {
  const t = await getStatsToday();
  return t?.byOperator ?? [];
};


export const getOpsRange = async (from, to) => {
  const r = await getStatsRange(from, to);
  return r?.byOperator ?? [];
};

// ---------- Listas detalladas (paginación + filtros) ----------
export const getTodayList = async (params) => {
  try {
    return (await api.get("/api/stats/today-list", { params })).data;
  } catch (err) {
    if (err?.response?.status === 404) {
      // Fallback: usar range-list solo para HOY
      const today = new Date().toISOString().slice(0, 10);
      return (await api.get("/api/stats/range-list", { params: { ...params, from: today, to: today } })).data;
    }
    throw err;
  }
};

// Nota: firma compatible con tu UI: le pasas un objeto { from, to, ...filtros }
export const getRangeList = async (params) =>
  (await api.get("/api/stats/range-list", { params })).data;

// ---------- Export CSV (cliente) ----------
/**
 * Genera un CSV a partir de /api/stats/range-list y lo devuelve como { data: string }.
 * Mantiene el contrato que usa StatsSection.jsx.
 */
export async function exportCsv(from, to, extra = {}) {
  const params = {
    from,
    to,
    page: 1,
    pageSize: 10000, // ajusta si necesitas paginar más fino
    order: "created",
    ...extra, // status, kind, windowNumber, operatorUserId, onlyAttended, etc.
  };

  const res = await api.get("/api/stats/range-list", { params });
  const items = res?.data?.items ?? [];

  const headers = [
    "serviceDate",
    "number",
    "kind",
    "finalStatus",
    "windowNumber",
    "operatorUserId",
    "operatorName",
    "createdAt",
    "calledAt",
    "servedAt",
    "completedAt",
    "skippedAt",
    "waitToCallSec",
    "callToServeSec",
    "serveToCompleteSec",
    "totalLeadTimeSec",
  ];

  const esc = (v) => {
    const s = v == null ? "" : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };

  const lines = [];
  lines.push(headers.join(","));
  for (const r of items) {
    lines.push([
      r.serviceDate,
      r.number,
      r.kind,
      r.finalStatus,
      r.windowNumber,
      r.operatorUserId,
      r.operatorName,
      r.createdAt,
      r.calledAt,
      r.servedAt,
      r.completedAt,
      r.skippedAt,
      r.waitToCallSec,
      r.callToServeSec,
      r.serveToCompleteSec,
      r.totalLeadTimeSec,
    ].map(esc).join(","));
  }

  return { data: lines.join("\n") };
}
