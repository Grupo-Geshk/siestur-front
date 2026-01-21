// src/components/admin/day/ResetDaySection.jsx
import { useState } from "react";
import Card from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { resetDay } from "@/api/admin";

export default function ResetDaySection() {
  const [confirmation, setConfirmation] = useState("");
  const [msg, setMsg] = useState("");

  const run = async () => {
    setMsg("");
    try {
      const res = await resetDay(confirmation);
      setMsg(`✅ Día reiniciado. Inicio = ${res.startDefault}, Turnos archivados = ${res.turnsArchived}`);
      setConfirmation("");
    } catch (e) {
      setMsg(e.response?.data || "❌ Error al reiniciar día");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <Card title="Reset diario">
        <p className="text-slate-500">
          Escribe exactamente <span className="font-bold">Estoy seguro de eliminar.</span> para confirmar.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2 max-w-lg">
          <Input
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            placeholder="Estoy seguro de eliminar."
          />
          <Button
            kind="danger"
            onClick={run}
            disabled={confirmation !== "Estoy seguro de eliminar."}
          >
            Reiniciar
          </Button>
        </div>
        {msg && <p className="mt-3">{msg}</p>}
      </Card>
    </div>
  );
}
