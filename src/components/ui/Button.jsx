// src/components/Button.jsx
export function Button({ children, kind = "primary", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed";
  const kinds = {
    primary:
      "bg-indigo-600 text-white hover:bg-indigo-500 active:bg-indigo-700 focus-visible:ring-indigo-600 ring-offset-white",
    ghost:
      "bg-transparent text-slate-700 hover:bg-slate-100 active:bg-slate-200",
    outline:
      "border border-slate-300 text-slate-800 hover:bg-slate-50 active:bg-slate-100",
    success:
      "bg-emerald-600 text-white hover:bg-emerald-500 active:bg-emerald-700 focus-visible:ring-emerald-600 ring-offset-white",
    danger:
      "bg-rose-600 text-white hover:bg-rose-500 active:bg-rose-700 focus-visible:ring-rose-600 ring-offset-white",
  };
  const cls = [base, kinds[kind] || kinds.primary, className].join(" ");
  return (
    <button className={cls} {...props}>
      {children}
    </button>
  );
}
