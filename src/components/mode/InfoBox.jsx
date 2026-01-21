// src/components/mode/InfoBox.jsx
export default function InfoBox() {
  return (
    <div className="mt-6 sm:mt-8 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 text-sm text-slate-600">
      <p className="leading-relaxed">
        <strong className="text-slate-900">Asignador</strong> = gestión de la cola.{" "}
        <strong className="text-slate-900">Ventanilla</strong> = llamado y atención por puesto.{" "}
        <strong className="text-slate-900">Admin</strong> = configuración y métricas.
      </p>
    </div>
  );
}
