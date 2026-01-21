import { useEffect, useState, useCallback } from "react";
import { recentTurns } from "@/api/turns";
import ActionsPanel from "@/components/assigner/ActionsPanel.jsx";
import TurnsList from "@/components/assigner/TurnsList.jsx";
import signalrService from "@/services/signalr";

export default function AssignerPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await recentTurns(30);
      // backend: { items: [...] }
      setItems(data.items ?? data.Items ?? data); // tolerante a mayúsculas o versiones viejas
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();

    // Start SignalR connections
    const initSignalR = async () => {
      try {
        await signalrService.startTurnsHub();

        // Subscribe to turns events - reload list on any change
        signalrService.onTurnsEvents({
          created: () => load(),
          updated: () => load(),
          reset: () => {
            setItems([]);
            load();
          },
        });
      } catch (err) {
        console.error("SignalR connection failed:", err);
      }
    };

    initSignalR();

    return () => {
      signalrService.offTurnsEvents();
    };
  }, [load]);


  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="rounded-xl border p-6">
        <h2 className="font-semibold mb-4">Acciones</h2>
        <ActionsPanel onCreated={load} />
      </div>

      <div className="rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Turnos asignados (hoy)</h2>
          <button onClick={load} className="text-sm text-indigo-600">Actualizar</button>
        </div>
        <TurnsList items={items} loading={loading} />
      </div>
    </div>
  );
}
