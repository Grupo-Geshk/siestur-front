// src/components/window/WindowActions.jsx
import { Button } from "@/components/ui/Button";

function CountPill({ value = 0, tone = "slate" }) {
  const cls = {
    slate:  "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
    red:    "bg-red-50 text-red-700 ring-1 ring-red-200",
    yellow: "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200",
    blue:   "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
    green:  "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  }[tone] || "bg-slate-100 text-slate-700 ring-1 ring-slate-200";
  return <span className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{value}</span>;
}

export default function WindowActions({
  usingWin,
  canServe,
  canFinish,
  canSkip,
  onNextNormal,
  onNextDisability,
  onServe,
  onFinish,
  onSkip,
  onRing,
  counts = { normal: 0, disability: 0 },
}) {
  const hasWin = Boolean(usingWin);
  const hasDis = (counts?.disability ?? 0) > 0;
  const hasNor = (counts?.normal ?? 0) > 0;

  return (
    <div className="grid grid-cols-1 gap-3">
      {/* Llamar siguiente */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Button onClick={onNextNormal} className="h-14 text-base font-semibold" disabled={!hasWin || !hasNor}>
          🧍‍♂️ Llamar turno normal
          <CountPill value={counts?.normal ?? 0} tone="slate" />
        </Button>
        <Button onClick={onNextDisability} className="h-14 text-base font-semibold" kind="outline" disabled={!hasWin || !hasDis}>
          ♿ Llamar turno discapacidad
          <CountPill value={counts?.disability ?? 0} tone="blue" />
        </Button>
      </div>

      {/* Flujo: atender / completar / omitir */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {!canFinish ? (
          <Button onClick={onServe} className="h-12 text-base" disabled={!canServe}>
            Atender
          </Button>
        ) : (
          <Button onClick={onFinish} className="h-12 text-base" kind="success" disabled={!canFinish}>
            Completar
          </Button>
        )}

        <Button onClick={onSkip} className="h-12 text-base" kind="danger" disabled={!canSkip}>
          Omitir
        </Button>

        <Button onClick={onRing} className="h-12 text-base" kind="ghost" disabled={!hasWin}>
          🔔 Hacer sonar turno
        </Button>
      </div>

      <p className="text-[11px] text-slate-500 mt-1">
        Los turnos se asignan automáticamente a la ventanilla en uso. Si no hay disponibilidad, los botones se deshabilitan.
      </p>
    </div>
  );
}
