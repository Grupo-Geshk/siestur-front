// Estado visual (igual que antes)
export function statusStyle(s) {
  const k = String(s || "").toUpperCase();
  const map = {
    PENDING: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
    SERVING: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    ATTENDING: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    COMPLETED: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    DONE: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    SKIPPED: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
    CANCELLED: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    CANCELED: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
  };
  return map[k] || "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
}
export function statusLabel(s) {
  const k = String(s || "").toUpperCase();
  const map = {
    PENDING: "Pendiente",
    SERVING: "Atendiendo",
    ATTENDING: "Atendiendo",
    COMPLETED: "Completado",
    DONE: "Completado",
    SKIPPED: "Omitido",
    CANCELLED: "Cancelado",
    CANCELED: "Cancelado",
  };
  return map[k] || s || "—";
}

// NUEVO: badge por tipo de turno
export function kindBadge(kind) {
  const k = String(kind || "NORMAL").toUpperCase();
  if (k === "DISABILITY") {
    return { label: "Discapacidad", icon: "♿", cls: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200" };
  }
  if (k === "SPECIAL") {
    return { label: "Especial", icon: "⭐", cls: "bg-violet-50 text-violet-700 ring-1 ring-violet-200" };
  }
  return { label: "Normal", icon: "🧑‍🦰", cls: "bg-slate-50 text-slate-700 ring-1 ring-slate-200" };
}
