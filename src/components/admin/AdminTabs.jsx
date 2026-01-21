// src/components/admin/AdminTabs.jsx
const TabBtn = ({ active, children, ...p }) => (
  <button
    className={[
      "rounded-xl px-3.5 py-2 text-sm font-medium border",
      active
        ? "bg-indigo-600 text-white border-indigo-600"
        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50",
    ].join(" ")}
    {...p}
  >
    {children}
  </button>
);

export default function AdminTabs({ tab, onChange }) {
  return (
    <div className="flex gap-2">
      <TabBtn active={tab === "users"} onClick={() => onChange("users")}>Usuarios</TabBtn>
      <TabBtn active={tab === "windows"} onClick={() => onChange("windows")}>Ventanillas</TabBtn>
      <TabBtn active={tab === "videos"} onClick={() => onChange("videos")}>Videos</TabBtn>
      <TabBtn active={tab === "day"} onClick={() => onChange("day")}>Reset diario</TabBtn>
      <TabBtn active={tab === "stats"} onClick={() => onChange("stats")}>Estadísticas</TabBtn>
    </div>
  );
}
