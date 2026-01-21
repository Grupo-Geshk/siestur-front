import Card from "@/components/ui/Card";

export default function VideoPlayer({ playlistIds }) {
  return (
    <Card className="min-h-0">
      {playlistIds.length > 0 ? (
        <div className="relative h-full w-full">
          <div className="aspect-video w-full overflow-hidden rounded-2xl border border-blue-300">
            <iframe
              key={playlistIds.join(",")}
              className="h-full w-full"
              src={(() => {
                const first = playlistIds[0];
                const restIds = playlistIds.length > 1 ? playlistIds.slice(1) : [first];
                const params = [
                  "autoplay=1",
                  "mute=0",
                  "controls=1",
                  "modestbranding=1",
                  "rel=0",
                  "playsinline=1",
                  "loop=1",
                  `playlist=${restIds.join(",")}`,
                ].join("&");
                return `https://www.youtube.com/embed/${first}?${params}`;
              })()}
              title="SIESTUR TV"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      ) : (
        <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-blue-300 text-center">
          <div>
            <div className="text-slate-400">No hay videos disponibles</div>
            <div className="text-3xl font-bold text-slate-800">Estén pendientes de su turno</div>
            <div className="text-slate-400">No queremos que lo pierdan</div>
          </div>
        </div>
      )}
    </Card>
  );
}
