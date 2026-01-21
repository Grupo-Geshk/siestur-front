// src/components/window/TurnPanel.jsx

const statusLabel = (s) => {
  const k = String(s || "").toUpperCase();
  const map = {
    PENDING: "Pendiente",
    CALLED: "Llamado",
    SERVING: "Atendiendo",
    COMPLETED: "Completado",
    DONE: "Completado",
    SKIPPED: "Omitido",
    CANCELLED: "Cancelado",
    CANCELED: "Cancelado",
  };
  return map[k] || "—";
};

const statusChip = (s) => {
  const k = String(s || "").toUpperCase();
  const map = {
    PENDING:   "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
    CALLED:    "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    SERVING:   "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    COMPLETED: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    DONE:      "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    SKIPPED:   "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    CANCELLED: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    CANCELED:  "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
  };
  return map[k] || "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
};

export default function TurnPanel({ current }) {
  // Soporte a camelCase/PascalCase desde la API
  const turnNumber = current?.turnNumber ?? current?.TurnNumber;
  const statusRaw  = current?.status ?? current?.Status;
  const calledAt   = current?.calledAt ?? current?.CalledAt;
  const servedAt   = current?.servedAt ?? current?.ServedAt;
  const kindRaw    = (current?.kind ?? current?.Kind ?? "NORMAL").toString().toUpperCase();

  const hasTurn = turnNumber !== undefined && turnNumber !== null;
  const status  = String(statusRaw || "").toUpperCase();

  if (!hasTurn) {
    return <div className="py-10 text-center text-slate-500">Aún no hay turno activo para esta ventanilla.</div>;
  }

  const kindLabel = (
    kindRaw === "DISABILITY" ? "Turno de discapacidad ♿" :
    kindRaw === "SPECIAL"    ? "Turno especial ⭐"       : "Turno normal"
  );
  const kindChip = (
    kindRaw === "DISABILITY" ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200" :
    kindRaw === "SPECIAL"    ? "bg-violet-50 text-violet-700 ring-1 ring-violet-200" :
                               "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
  );

  return (
    <div className="grid gap-4 sm:gap-6 md:grid-cols-12 items-center">
      {/* Número de turno */}
      <div className="md:col-span-6">
        <div className="text-sm text-slate-500">Turno actual</div>
        <div className="mt-1 text-5xl font-bold text-slate-900 tabular-nums">#{turnNumber}</div>
        <div className={`mt-2 inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${kindChip}`}>
          {kindLabel}
        </div>
      </div>

      {/* Estado y tiempos */}
      <div className="md:col-span-6">
        <div className="text-sm text-slate-500">Estado</div>
        <div className="mt-1">
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${statusChip(status)}`}>
            {statusLabel(status)}
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-slate-500">Llamado</dt>
            <dd className="text-slate-800">
              {calledAt ? new Date(calledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Atendido</dt>
            <dd className="text-slate-800">
              {servedAt ? new Date(servedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
