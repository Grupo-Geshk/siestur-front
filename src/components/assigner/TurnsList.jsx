import { statusStyle, statusLabel, kindBadge } from "./status";

export default function TurnsList({ items = [], loading = false }) {
  if (loading) {
    return (
      <div className="py-10 text-center text-slate-400">
        Cargando turnos...
      </div>
    );
  }

  if (!Array.isArray(items) || items.length === 0) {
    return (
      <div className="py-10 text-center text-slate-500">
        Aún no hay turnos asignados.
      </div>
    );
  }

  return (
    <ul className="mt-1 max-h-[460px] overflow-y-auto divide-y divide-slate-200">
      {items.map((t) => {
        const kb = kindBadge(t.kind || t.Kind);
        return (
          <li key={t.id || t.Id} className="py-3 px-1 flex items-center justify-between">
            <div className="flex items-baseline gap-3">
              <span className="font-semibold text-slate-900 text-lg">
                #{t.number ?? t.Number}
              </span>

              {/* Chip de tipo (con ♿ si aplica) */}
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${kb.cls}`}>
                <span aria-hidden>{kb.icon}</span>
                <span>{kb.label}</span>
              </span>

              {/* Hora */}
              <span className="text-xs text-slate-500">
                {new Date(t.createdAt ?? t.CreatedAt ?? Date.now()).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>

            {/* Estado */}
            <span
              className={
                "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium " +
                statusStyle(t.status ?? t.Status)
              }
            >
              {statusLabel(t.status ?? t.Status)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
