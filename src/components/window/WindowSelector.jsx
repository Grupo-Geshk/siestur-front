// src/components/window/WindowSelector.jsx
import { Button } from "@/components/ui/Button";

export default function WindowSelector({ windows, selected, usingWin, onChange, onUse }) {
  return (
    <div className="space-y-4">
      {/* Selector de ventanillas */}
      <label className="w-full">
        <span className="block text-xs font-medium text-slate-600 mb-1">Selecciona ventanilla</span>
        <select
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          value={selected ?? ""}
          onChange={(e) => onChange(Number(e.target.value))}
        >
          {(windows || []).map((w) => (
            <option key={w.id ?? w.number} value={w.number}>
              Ventanilla {w.number}
            </option>
          ))}
        </select>
      </label>

      {/* Estado de uso */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
        {usingWin ? (
          <>Usando <strong>ventanilla #{usingWin}</strong></>
        ) : (
          <>Selecciona y pulsa <strong>Usar ventanilla</strong> para iniciar.</>
        )}
      </div>

      {/* Acción - iniciar sesión */}
      <Button
        onClick={() => {
          if (!selected) return;
          if (confirm(`¿Usar ventanilla #${selected}?`)) onUse();
        }}
        className="h-12 text-base"
        kind="outline"
      >
        Usar ventanilla
      </Button>
    </div>
  );
}
