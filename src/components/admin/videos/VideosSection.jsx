// src/components/admin/users/UsersSection.jsx
import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { getVideos, createVideo, updateVideo, deleteVideo } from "@/api/admin";
import VideoRow from "./VideoRow";
import { getYoutubeId, ytThumb } from "./youtube";

export default function VideosSection() {
  const [form, setForm] = useState({ url: "", position: "" });
  const [previewId, setPreviewId] = useState("");
  const [list, setList] = useState([]);

  const refresh = async () => setList(await getVideos());
  useEffect(() => { refresh(); }, []);
  useEffect(() => { setPreviewId(getYoutubeId(form.url)); }, [form.url]);

  const create = async (e) => {
    e.preventDefault();
    const payload = { url: form.url.trim() };
    if (form.position !== "") payload.position = Number(form.position);
    await createVideo(payload);
    setForm({ url: "", position: "" });
    await refresh();
  };

  const onPosChange = (id, position) => setList((l) => l.map((x) => (x.id === id ? { ...x, position } : x)));

  const save = async (v) => {
    await updateVideo(v.id, { url: v.url, position: v.position ?? 0 });
    await refresh();
  };

  const remove = async (id) => {
    if (!confirm("¿Eliminar video?")) return;
    await deleteVideo(id);
    await refresh();
  };

  const ordered = [...(list || [])].sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9));

  return (
    <div className="grid gap-6 md:grid-cols-12">
      <div className="md:col-span-5 lg:col-span-4">
        <Card title="Agregar video">
          <form onSubmit={create} className="grid gap-3 sm:gap-4">
            <Input label="URL de YouTube" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://www.youtube.com/watch?v=..." />
            <Input label="Posición (opcional · 0 = primero)" type="number" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />

            {previewId ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-xs text-slate-600 mb-2">Vista previa</div>
                <img src={ytThumb(previewId)} alt="Miniatura de YouTube" className="w-full rounded-lg object-cover" />
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                Pega una URL válida de YouTube para ver la miniatura.
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button disabled={!form.url.trim()}>Agregar</Button>
              <div className="text-xs text-slate-500">Se tomará la <span className="font-bold">posición</span> para el orden en TV.</div>
            </div>
          </form>
        </Card>
      </div>

      <div className="md:col-span-7 lg:col-span-8">
        <Card title="Cola de videos" right={<small className="text-slate-500">{ordered.length} video(s)</small>}>
          {ordered.length === 0 ? (
            <div className="py-10 text-center text-slate-500">Aún no hay videos en la cola.</div>
          ) : (
            <div className="space-y-2">
              {ordered.map((v) => (
                <VideoRow key={v.id} v={v} onPosChange={onPosChange} onSave={save} onRemove={remove} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
