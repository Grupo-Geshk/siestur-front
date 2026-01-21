// src/components/tv/UpcomingTurns.jsx
import Card from "@/components/ui/Card";

/** Normaliza cualquier entrada a { number, kind } */
function normalize(entry) {
  if (typeof entry === "number" || typeof entry === "string") {
    return { number: String(entry), kind: "NORMAL" };
  }
  if (entry && typeof entry === "object") {
    const n =
      entry.number ??
      entry.turnNumber ??
      entry.code ??
      entry.id ??
      entry.value ??
      "";
    const k = String(entry.kind || "NORMAL").toUpperCase();
    return {
      number: String(n),
      kind: ["DISABILITY", "SPECIAL"].includes(k) ? k : "NORMAL",
    };
  }
  return { number: "", kind: "NORMAL" };
}

/** Tarjeta “A continuación” (amarillo suave) */
function NextCard({ turn }) {
  const isDis = String(turn?.kind || "").toUpperCase() === "DISABILITY";
  return (
    <div className="rounded-2xl bg-yellow-50 ring-1 ring-amber-200 px-4 py-4 text-center shadow-sm">
      <div className="text-xs uppercase tracking-wider font-bold text-amber-700">
        A continuación
      </div>
      <div className="mt-1 flex items-center justify-center gap-2">
        {isDis && (
          <span aria-label="Turno de discapacidad" title="Turno de discapacidad">
            ♿
          </span>
        )}
        <span className="text-5xl font-black tabular-nums text-amber-700">
          {turn.number}
        </span>
      </div>
    </div>
  );
}

/** Ítem de la cola (rojo suave) */
function QueueItem({ t }) {
  const isDis = t.kind === "DISABILITY";

  const box = isDis
    ? "bg-indigo-50 ring-1 ring-indigo-200"
    : "bg-red-50 ring-1 ring-rose-200";

  const num = isDis ? "text-indigo-700" : "text-rose-700";

  return (
    <li className={`flex items-center justify-center rounded-xl px-3 py-2 ${box}`}>
      <div className="flex items-center gap-2">
        {isDis && (
          <span
            aria-label="Turno de discapacidad"
            title="Turno de discapacidad"
            className="text-xl leading-none"
          >
            ♿
          </span>
        )}
        <span className={`text-2xl font-extrabold tabular-nums ${num}`}>
          {t.number}
        </span>
      </div>
    </li>
  );
}


export default function UpcomingTurns({
  upcomingDisability = [],
  upcomingNormal = [],
  fallbackCombined = [],
  upcomingOrdered = [],  
  maxQueue = 10,
}) {
  let list = [];

  if (upcomingOrdered?.length) {
    // Ya viene en el orden correcto y con tipo
    list = upcomingOrdered.map(normalize);
  } else if ((upcomingDisability?.length || upcomingNormal?.length)) {
    // Compat: si NO hay ordered, usa las listas separadas como antes
    list = [...(upcomingDisability||[]), ...(upcomingNormal||[])].map(normalize);
  } else {
    list = (fallbackCombined ?? []).map(normalize);
  }

  // Oculta SPECIAL en TV si no quieres mostrarlo
  list = list.filter(x => x.kind !== "SPECIAL" && x.number !== "");

  const next = list[0];
  const rest = list.slice(1, 1 + maxQueue);

  return (
    <Card className="h-full">
      <div className="flex h-full flex-col">
        <div className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
          Siguientes turnos
        </div>

        {/* A continuación (amarillo suave) */}
        {next ? (
          <NextCard turn={next} />
        ) : (
          <div className="rounded-xl border border-slate-200 px-3 py-4 text-center text-slate-500">
            Sin turnos en espera.
          </div>
        )}

        {/* Cola (rojo suave) en una sola columna */}
        {rest.length > 0 && (
          <ul className="mt-3 grid gap-2">
            {rest.map((t, i) => (
              <QueueItem key={`${t.number}-${i}`} t={t} />
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
