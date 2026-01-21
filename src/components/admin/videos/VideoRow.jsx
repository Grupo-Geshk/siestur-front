// src/components/admin/videos/VideoRow.jsx
import { Button } from "@/components/ui/Button";
import { getYoutubeId, ytThumb } from "./youtube";

export default function VideoRow({ v, onPosChange, onSave, onRemove }) {
  const id = getYoutubeId(v.url);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 flex flex-wrap items-center gap-3">
      <img
        src={ytThumb(id) || undefined}
        alt=""
        className="h-16 w-28 rounded-lg object-cover bg-slate-100"
        onError={(e) => (e.currentTarget.style.visibility = "hidden")}
      />
      <div className="min-w-[260px] flex-1">
        <div className="font-medium text-slate-800 break-all">{v.url}</div>
        <small className="text-slate-500">ID: {v.id}</small>
      </div>
      <div className="flex items-center gap-2">
        <input
          className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          type="number"
          value={v.position ?? 0}
          onChange={(e) => onPosChange(v.id, Number(e.target.value))}
          title="Posición (0 = primero)"
        />
        <a href={v.url} target="_blank" rel="noreferrer" className="text-xs text-slate-500 hover:text-slate-700">
          Abrir
        </a>
        <Button onClick={() => onSave(v)}>Guardar</Button>
        <Button kind="danger" onClick={() => onRemove(v.id)}>Eliminar</Button>
      </div>
    </div>
  );
}
