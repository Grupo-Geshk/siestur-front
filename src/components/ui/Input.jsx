// src/components/Input.jsx
export function Input({ label, className = "", ...props }) {
  return (
    <label className="w-full">
      {label && (
        <span className="block text-xs font-medium text-slate-600 mb-1">
          {label}
        </span>
      )}
      <input
        className={[
          "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800",
          "placeholder:text-slate-400 shadow-sm",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
          className,
        ].join(" ")}
        {...props}
      />
    </label>
  );
}
