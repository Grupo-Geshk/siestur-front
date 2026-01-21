import { useState, useEffect, useCallback } from "react";
import { createTurn } from "@/api/turns";

const KIND = {
  NORMAL: "NORMAL",
  DISABILITY: "DISABILITY",
  SPECIAL: "SPECIAL",
};

export default function ActionsPanel({ onCreated }) {
  const [kind, setKind] = useState(KIND.NORMAL);
  const [startInput, setStartInput] = useState(1); // sigue arrancando en 1
  const [showAdvanced, setShowAdvanced] = useState(false); // <-- menos protagonista
  const [settingStart, setSettingStart] = useState(false);
  const [creating, setCreating] = useState(false);

  const canSetStart = Number.isFinite(+startInput) && +startInput >= 1;

  async function handleSetStart() {
    const start = Number(startInput);
    if (!Number.isFinite(start) || start < 1) return;

    setSettingStart(true);
    try {
      // El backend aplicará startOverride solo si es > al contador actual.
      await createTurn({ startOverride: start });
      onCreated?.();
    } catch (error) {
      console.error("Failed to set start number:", error);
    } finally {
      setSettingStart(false);
    }
  }

  /**
   * CRITICAL: Create turn with selected kind
   * This function MUST pass { kind } to the backend
   */
  const handleAssign = useCallback(async () => {
    setCreating(true);
    try {
      // Explicitly create payload with kind
      const payload = { kind };
      console.log("📝 Creating turn with payload:", payload);

      const result = await createTurn(payload);
      console.log("✅ Turn created successfully:", result);

      // Refresh turn list immediately
      onCreated?.();
    } catch (error) {
      console.error("❌ Failed to create turn:", error);
    } finally {
      setCreating(false);
    }
  }, [kind, onCreated]);

  /**
   * Keyboard shortcuts: n=NORMAL, d=DISABILITY, s=SPECIAL, Enter=Create
   */
  useEffect(() => {
    const onKey = (e) => {
      // Ignore if typing in input/textarea
      if (
        e.target &&
        (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")
      )
        return;

      const k = e.key.toLowerCase();

      // Update kind
      if (k === "n") {
        setKind(KIND.NORMAL);
        console.log("⌨️ Keyboard: NORMAL selected");
      }
      if (k === "d") {
        setKind(KIND.DISABILITY);
        console.log("⌨️ Keyboard: DISABILITY selected");
      }
      if (k === "s") {
        setKind(KIND.SPECIAL);
        console.log("⌨️ Keyboard: SPECIAL selected");
      }

      // Create turn on Enter (only if not already creating)
      if (k === "enter" && !creating) {
        console.log("⌨️ Keyboard: Creating turn");
        handleAssign();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleAssign, creating]);
  return (
    <div className="space-y-6">
      {/* Turn Type Cards */}
      <div>
        <p className="text-sm font-medium mb-2">Tipo de turno</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <TypeCard
            active={kind === KIND.NORMAL}
            onClick={() => {
              setKind(KIND.NORMAL);
              console.log("🖱️ Card: NORMAL selected");
            }}
            title="Turnos normales"
            icon="🧑‍🦰"
            desc="Atención regular"
            ring="ring-slate-200"
            bgActive="bg-indigo-600 text-white ring-indigo-600"
          />
          <TypeCard
            active={kind === KIND.DISABILITY}
            onClick={() => {
              setKind(KIND.DISABILITY);
              console.log("🖱️ Card: DISABILITY selected");
            }}
            title="Turnos para personas discapacitadas"
            icon="♿"
            desc="Tienen prioridad al ser llamados"
            ring="ring-indigo-200"
            bgActive="bg-indigo-700 text-white ring-indigo-700"
          />
          <TypeCard
            active={kind === KIND.SPECIAL}
            onClick={() => {
              setKind(KIND.SPECIAL);
              console.log("🖱️ Card: SPECIAL selected");
            }}
            title="Turnos especiales"
            icon="⭐"
            desc="No aparecen en TV, pero se registran en estadísticas"
            ring="ring-violet-200"
            bgActive="bg-violet-700 text-white ring-violet-700"
          />
        </div>
      </div>

      {/* Debug Info - Shows selected kind */}
      <div className="text-xs text-slate-500 border border-slate-200 rounded p-2">
        <strong>Debug:</strong> Tipo seleccionado = <code className="bg-slate-100 px-1 rounded">{kind}</code>
      </div>

      {/* Main Action Button */}
      <button
        type="button"
        onClick={handleAssign}
        disabled={creating}
        className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-4 text-white font-semibold text-base disabled:opacity-60 transition"
      >
        {creating
          ? "Asignando..."
          : kind === KIND.DISABILITY
          ? "♿ Asignar turno para personas discapacitadas"
          : kind === KIND.SPECIAL
          ? "⭐ Asignar turno especial"
          : "🧑‍🦰 Asignar turno normal"}
      </button>

      {/* Opciones avanzadas (contador de inicio) */}
      <div className="pt-2 border-t">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="text-sm text-slate-600 hover:text-slate-900"
        >
          {showAdvanced
            ? "Ocultar opciones avanzadas"
            : "Mostrar opciones avanzadas"}
        </button>

        {showAdvanced && (
          <div className="mt-3">
            <label className="block text-sm font-medium mb-1">
              Iniciar numeración desde
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                className="w-40 rounded-lg border px-3 py-2"
                placeholder="1"
              />
              <button
                type="button"
                onClick={handleSetStart}
                disabled={!canSetStart || settingStart}
                className="rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-2 text-sm disabled:opacity-60"
              >
                {settingStart ? "Guardando..." : "Setear inicio"}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              El inicio solo se aplica si es mayor que el contador actual del
              día.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Type selection card component
 */
function TypeCard({ active, onClick, title, icon, desc, ring, bgActive }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "w-full text-left rounded-2xl ring-1 p-4 transition shadow-sm hover:shadow-md",
        active ? bgActive : `bg-white text-slate-900 ${ring} hover:ring-2`,
      ].join(" ")}
      aria-pressed={active}
    >
      <div className="flex flex-col items-center text-center gap-3">
        <div className="text-2xl leading-none">{icon}</div>
        <div>
          <div className="font-semibold text-sm">{title}</div>
          <div
            className={
              active ? "text-white/90 text-xs" : "text-slate-500 text-xs"
            }
          >
            {desc}
          </div>
        </div>
      </div>
    </button>
  );
}
