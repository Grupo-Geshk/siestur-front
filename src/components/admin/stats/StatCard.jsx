// src/components/admin/stats/StatCard.jsx
export default function StatCard({ title, value, subtitle, emphasis = "neutral" }) {
  const palette = {
    neutral: "bg-slate-50 ring-slate-200 text-slate-800",
    green: "bg-emerald-50 ring-emerald-200 text-emerald-800",
    red: "bg-rose-50 ring-rose-200 text-rose-800",
    blue: "bg-sky-50 ring-sky-200 text-sky-800",
  }[emphasis];

  return (
    <div className={`rounded-xl ring-1 p-4 ${palette}`}>
      <div className="text-xs uppercase tracking-wider opacity-70">{title}</div>
      <div className="mt-1 text-3xl font-extrabold tabular-nums">{value ?? "—"}</div>
      {subtitle && <div className="mt-1 text-xs opacity-70">{subtitle}</div>}
    </div>
  );
}
