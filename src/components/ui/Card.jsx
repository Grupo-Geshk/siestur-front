// src/components/Card.jsx
export default function Card({ title, right, children, className = "" }) {
  return (
    <section
      className={`rounded-2xl bg-white shadow-sm border border-slate-200 p-4 sm:p-5 ${className}`}
    >
      {(title || right) && (
        <div className="mb-3 flex items-center justify-between">
          {title && (
            <h3 className="text-slate-900 font-semibold tracking-wide">
              {title}
            </h3>
          )}
          <div className="text-slate-500">{right}</div>
        </div>
      )}
      {children}
    </section>
  );
}
