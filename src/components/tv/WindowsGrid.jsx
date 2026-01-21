// src/components/tv/WindowsGrid.jsx
import Card from "@/components/ui/Card";
import { themeFor } from "./theme";

export default function WindowsGrid({ windows }) {
  return (
    <Card className="bg-white">
      <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {(windows ?? []).map((w) => {
          const t = themeFor(w.status, w.kind);
          const isDis = String(w?.kind || "").toUpperCase() === "DISABILITY";
          return (
            <div
              key={w.windowNumber}
              className={`rounded-2xl bg-white/95 shadow-md ring-2 ${t.ring} p-3 sm:p-4 min-h-[140px]`}
            >
              <div className="font-semibold tracking-wide text-slate-900">
                Ventanilla <span className="font-extrabold text-2xl">{w.windowNumber}</span>
              </div>

              <div className="mt-1">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] sm:text-xs ${t.pill}`}>
                  {t.label}
                  {(w.status === "CALLED" || w.status === "SERVING") && isDis && (
                    <span aria-label="Turno de discapacidad" title="Turno de discapacidad">♿</span>
                  )}
                </span>
              </div>

              <div className={`mt-3 rounded-xl ${t.tint} p-3 text-center`}>
                <div className="text-slate-500 text-xs">
                  {w.currentTurn ? "Atendiendo turno" : "Turno actual"}
                </div>
                <div
                  className={`mt-1 flex items-center justify-center gap-2 text-3xl sm:text-4xl font-black tabular-nums ${t.num} ${t.pulse}`}
                  aria-live="polite"
                >
                  {isDis && w.currentTurn ? <span>♿</span> : null}
                  <span>{w.currentTurn ?? "—"}</span>
                </div>
              </div>
            </div>
          );
        })}
        {(windows ?? []).length === 0 && (
          <div className="col-span-full text-center text-slate-500">
            No hay ventanillas disponibles.
          </div>
        )}
      </div>
    </Card>
  );
}
