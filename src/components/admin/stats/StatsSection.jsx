import { useEffect, useState } from "react";
import StatCard from "./StatCard";
import { getStatsToday, getStatsRange, getOpsToday, getOpsRange, exportCsv } from "@/api/stats";

const toYMD = (d = new Date()) => {
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};
const fmtSec = (s) => (s == null ? "—" : `${Math.round(s)}s`);

export default function StatsSection() {
  const [from, setFrom] = useState(toYMD());
  const [to, setTo] = useState(toYMD());
  const [today, setToday] = useState(null);
  const [range, setRange] = useState(null);
  const [opsToday, setOpsToday] = useState([]);
  const [opsRange, setOpsRange] = useState([]);
  const [loadingToday, setLoadingToday] = useState(false);
  const [loadingRange, setLoadingRange] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoadingToday(true);
    Promise.all([getStatsToday(), getOpsToday()])
      .then(([t, o]) => { if (alive) { setToday(t); setOpsToday(o || []); } })
      .catch(e => alive && setErr(e?.message || "Error cargando estadísticas"))
      .finally(() => alive && setLoadingToday(false));
    return () => { alive = false; };
  }, []);

  const fetchRange = async () => {
    try {
      setLoadingRange(true);
      setErr(null);
      if (to < from) throw new Error("La fecha final debe ser >= a la inicial.");
      const [r, o] = await Promise.all([getStatsRange(from, to), getOpsRange(from, to)]);
      setRange(r); setOpsRange(o || []);
    } catch (e) { setErr(e?.message || "Error cargando rango"); }
    finally { setLoadingRange(false); }
  };

  const handleExport = async () => {
    try {
      const { data } = await exportCsv(from, to);
      const blob = new Blob([data], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `siestur_stats_${from}_${to}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch { alert("No se pudo exportar el CSV."); }
  };

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-lg font-semibold">Resumen de hoy</h2>
          {loadingToday && <span className="text-xs text-slate-500">Cargando…</span>}
        </div>
        {err && <div className="mb-3 rounded-md bg-rose-50 text-rose-700 ring-1 ring-rose-200 p-2 text-sm">{err}</div>}

        {today ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard title="Turnos totales" value={today.summary?.totalTurns} />
              <StatCard title="Atendidos (DONE)" value={today.summary?.doneCount} emphasis="green" />
              <StatCard title="Omitidos (SKIPPED)" value={today.summary?.skippedCount} emphasis="red" />
              <StatCard title="♿ Discapacidad" value={today.summary?.disabilityCount} emphasis="blue" />
            </div>

            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard title="Prom. espera→llamado" value={fmtSec(today.summary?.avgWaitToCallSec)} />
              <StatCard title="Prom. llamado→atención" value={fmtSec(today.summary?.avgCallToServeSec)} />
              <StatCard title="Prom. atención→cierre" value={fmtSec(today.summary?.avgServeToCompleteSec)} />
              <StatCard title="Lead time total" value={fmtSec(today.summary?.avgTotalLeadTimeSec)} />
            </div>

            <div className="mt-6 grid md:grid-cols-2 gap-6">
              {/* Por ventanilla */}
              <div>
                <h3 className="text-sm font-semibold mb-2">Por ventanilla (hoy)</h3>
                <div className="overflow-auto rounded-lg ring-1 ring-slate-200">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 text-left">Ventanilla</th>
                        <th className="px-3 py-2 text-right">Atendidos</th>
                        <th className="px-3 py-2 text-right">Prom. atención→cierre</th>
                        <th className="px-3 py-2 text-right">Lead time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(today.byWindow ?? []).map(w => (
                        <tr key={w.windowNumber} className="odd:bg-white even:bg-slate-50/50">
                          <td className="px-3 py-2">#{w.windowNumber}</td>
                          <td className="px-3 py-2 text-right">{w.servedCount}</td>
                          <td className="px-3 py-2 text-right">{fmtSec(w.avgServeToCompleteSec)}</td>
                          <td className="px-3 py-2 text-right">{fmtSec(w.avgTotalLeadTimeSec)}</td>
                        </tr>
                      ))}
                      {(today.byWindow ?? []).length === 0 &&
                        <tr><td className="px-3 py-3 text-center text-slate-500" colSpan={4}>Sin datos.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Por operador */}
              <div>
                <h3 className="text-sm font-semibold mb-2">Por operador (hoy)</h3>
                <div className="overflow-auto rounded-lg ring-1 ring-slate-200">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 text-left">Operador</th>
                        <th className="px-3 py-2 text-right">Atendidos</th>
                        <th className="px-3 py-2 text-right">Prom. atención→cierre</th>
                        <th className="px-3 py-2 text-right">Lead time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(opsToday ?? []).map(o => (
                        <tr key={o.operatorUserId} className="odd:bg-white even:bg-slate-50/50">
                          <td className="px-3 py-2">{o.operatorName ?? o.operatorUserId}</td>
                          <td className="px-3 py-2 text-right">{o.servedCount}</td>
                          <td className="px-3 py-2 text-right">{fmtSec(o.avgServeToCompleteSec)}</td>
                          <td className="px-3 py-2 text-right">{fmtSec(o.avgTotalLeadTimeSec)}</td>
                        </tr>
                      ))}
                      {(opsToday ?? []).length === 0 &&
                        <tr><td className="px-3 py-3 text-center text-slate-500" colSpan={4}>Sin datos.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        ) : (!loadingToday && <div className="text-slate-500">Sin datos del día.</div>)}
      </section>

      {/* ====== RANGO ====== */}
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Rango de fechas</h2>
          <div className="flex items-center gap-2">
            <label className="text-sm">Desde</label>
            <input type="date" value={from} onChange={(e)=>setFrom(e.target.value)} className="rounded-md border px-2 py-1 text-sm"/>
            <label className="text-sm">Hasta</label>
            <input type="date" value={to} onChange={(e)=>setTo(e.target.value)} className="rounded-md border px-2 py-1 text-sm"/>
            <button onClick={fetchRange} disabled={loadingRange} className="rounded-md bg-slate-900 text-white text-sm px-3 py-1.5 disabled:opacity-50">
              {loadingRange ? "Cargando…" : "Aplicar"}
            </button>
            <button onClick={handleExport} className="rounded-md bg-amber-600 text-white text-sm px-3 py-1.5">
              Exportar CSV
            </button>
          </div>
        </div>

        {range ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <StatCard title="Turnos totales" value={range.summary?.totalTurns} />
              <StatCard title="Atendidos (DONE)" value={range.summary?.doneCount} emphasis="green" />
              <StatCard title="Omitidos (SKIPPED)" value={range.summary?.skippedCount} emphasis="red" />
              <StatCard title="♿ Discapacidad" value={range.summary?.disabilityCount} emphasis="blue" />
              <StatCard title="Especiales" value={range.summary?.specialCount} />
            </div>

            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard title="Prom. espera→llamado" value={fmtSec(range.summary?.avgWaitToCallSec)} />
              <StatCard title="Prom. llamado→atención" value={fmtSec(range.summary?.avgCallToServeSec)} />
              <StatCard title="Prom. atención→cierre" value={fmtSec(range.summary?.avgServeToCompleteSec)} />
              <StatCard title="Lead time total" value={fmtSec(range.summary?.avgTotalLeadTimeSec)} />
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-semibold mb-2">Por operador (rango)</h3>
              <div className="overflow-auto rounded-lg ring-1 ring-slate-200">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-left">Operador</th>
                      <th className="px-3 py-2 text-right">Atendidos</th>
                      <th className="px-3 py-2 text-right">Prom. atención→cierre</th>
                      <th className="px-3 py-2 text-right">Lead time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(opsRange ?? []).map((o, i) => (
                      <tr key={`${o.operatorUserId}-${i}`} className="odd:bg-white even:bg-slate-50/50">
                        <td className="px-3 py-2">{o.operatorName ?? o.operatorUserId}</td>
                        <td className="px-3 py-2 text-right">{o.servedCount}</td>
                        <td className="px-3 py-2 text-right">{fmtSec(o.avgServeToCompleteSec)}</td>
                        <td className="px-3 py-2 text-right">{fmtSec(o.avgTotalLeadTimeSec)}</td>
                      </tr>
                    ))}
                    {(opsRange ?? []).length === 0 &&
                      <tr><td className="px-3 py-3 text-center text-slate-500" colSpan={4}>Sin datos.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <div className="text-slate-500">Selecciona un rango y pulsa “Aplicar”.</div>
        )}
      </section>
    </div>
  );
}
