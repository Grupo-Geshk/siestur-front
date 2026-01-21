// src/components/window/WindowSelectorModal.jsx
import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function WindowSelectorModal({
  open,
  windows = [],
  defaultSelected,
  onClose,
  onUse,        // async (number) => boolean
}) {
  const [selected, setSelected] = useState(defaultSelected ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setSelected(defaultSelected ?? windows?.[0]?.number ?? 1);
      setError("");
    }
  }, [open, defaultSelected, windows]);

  if (!open) return null;

  const doUse = async () => {
    setBusy(true);
    setError("");
    try {
      const ok = await onUse(Number(selected));
      if (ok) onClose();
      else setError("Esa ventanilla ya está en uso. Elige otra.");
    } catch {
      setError("No se pudo iniciar la sesión de ventanilla.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-md">
        <Card title="Elegir ventanilla">
          <div className="space-y-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Ventanilla</span>
              <select
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
                value={selected ?? ""}
                onChange={(e) => setSelected(Number(e.target.value))}
                disabled={busy}
              >
                {(windows || []).map((w) => (
                  <option key={w.id ?? w.number} value={w.number}>
                    Ventanilla {w.number}{w.inUse ? " — (En uso)" : ""}
                  </option>
                ))}
              </select>
            </label>

            {error && (
              <div className="rounded-lg bg-rose-50 text-rose-700 ring-1 ring-rose-200 px-3 py-2 text-sm">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <Button kind="ghost" onClick={onClose} disabled={busy}>Cancelar</Button>
              <Button
                onClick={() => (confirm(`¿Usar ventanilla #${selected}?`) ? doUse() : null)}
                disabled={busy}
              >
                Usar ventanilla
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
