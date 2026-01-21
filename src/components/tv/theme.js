// src/components/tv/theme.js
export function themeFor(status, kind) {
  const kStatus = String(status || "").toUpperCase();
  const kKind = String(kind || "").toUpperCase();

  // Base "libre"
  const base = {
    label: "Libre",
    ring: "ring-slate-200",
    tint: "bg-slate-50",
    pill: "bg-slate-100 text-slate-700",
    num: "text-slate-800",
    pulse: "",
  };

  // Temas para estados no activos
  const map = {
    ENDING:     { label: "Pendiente",  ring: "ring-sky-300",    tint: "bg-sky-50",     pill: "bg-sky-100 text-sky-800",     num: "text-sky-700" },
    COMPLETED:  { label: "Completado", ring: "ring-emerald-200",tint: "bg-emerald-50", pill: "bg-emerald-100 text-emerald-800", num: "text-emerald-700" },
    SKIPPED:    { label: "Cancelado",  ring: "ring-rose-300",   tint: "bg-rose-50",    pill: "bg-rose-100 text-rose-800",   num: "text-rose-700" },
    CANCELLED:  { label: "Cancelado",  ring: "ring-rose-300",   tint: "bg-rose-50",    pill: "bg-rose-100 text-rose-800",   num: "text-rose-700" },
    CANCELED:   { label: "Cancelado",  ring: "ring-rose-300",   tint: "bg-rose-50",    pill: "bg-rose-100 text-rose-800",   num: "text-rose-700" },
  };

  // Estados activos (semáforo):
  // - Verde = atendiendo/llamado normal
  // - Azul  = atendiendo/llamado discapacidad
  if (kStatus === "CALLED" || kStatus === "SERVING") {
    const isDis = kKind === "DISABILITY";
    const label = kStatus === "CALLED" ? "En ventanilla" : "Atendiendo";
    if (isDis) {
      return {
        ...base,
        label,
        ring: "ring-sky-300",
        tint: "bg-sky-50",
        pill: "bg-sky-100 text-sky-800",
        num: "text-sky-700",
        pulse: kStatus === "CALLED" ? "animate-pulse" : "",
      };
    }
    return {
      ...base,
      label,
      ring: "ring-emerald-300",
      tint: "bg-emerald-50",
      pill: "bg-emerald-100 text-emerald-800",
      num: "text-emerald-700",
      pulse: kStatus === "CALLED" ? "animate-pulse" : "",
    };
  }

  return { ...base, ...(map[kStatus] || {}) };
}
