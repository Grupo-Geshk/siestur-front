// src/pages/ChooseWindowPage.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getWindows } from "@/api/admin";
import { startWindowSession, getAllWindows } from "@/api/windows";
import signalrService from "@/services/signalr";

export default function ChooseWindowPage() {
  const nav = useNavigate();
  const [windows, setWindows] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  /**
   * Load windows with session status
   */
  const loadWindows = async () => {
    try {
      // Get windows with current session info from /windows endpoint
      const data = await getAllWindows();
      const list = data?.items || data || [];
      setWindows(list.filter((w) => w.active !== false));
    } catch {
      // Fallback to admin endpoint if /windows fails
      try {
        const list = await getWindows();
        setWindows((list || []).filter((w) => w.active !== false));
      } catch {
        setWindows([{ id: 1, number: 1, active: true }]);
      }
    }
  };

  useEffect(() => {
    loadWindows();

    // Start SignalR connection and listen for window updates
    const initSignalR = async () => {
      try {
        await signalrService.startWindowsHub();
        signalrService.onWindowsEvents({
          updated: () => {
            console.log("🔄 Windows updated - refreshing list");
            loadWindows();
          },
        });
      } catch (err) {
        console.error("SignalR connection failed:", err);
      }
    };

    initSignalR();

    return () => {
      signalrService.offWindowsEvents();
    };
  }, []);

  const items = useMemo(() => [...windows].sort((a, b) => a.number - b.number), [windows]);

  const choose = async (win) => {
    // Don't allow selecting occupied windows
    if (win.inUse) {
      setError(`La ventanilla ${win.number} está ocupada. Elige otra.`);
      return;
    }

    setError("");
    setBusyId(win.number);
    try {
      // Start session immediately on window selection
      await startWindowSession(win.number);
      localStorage.setItem("usingWin", String(win.number));
      // Navigate directly to operator dashboard (already in session)
      nav("/window", { replace: true });
    } catch (e) {
      const code = e?.status || e?.response?.status;
      if (code === 409) {
        setError(`La ventanilla ${win.number} ya está en uso. Elige otra.`);
        loadWindows(); // Refresh to show updated status
      } else {
        setError("No se pudo iniciar sesión de ventanilla.");
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <Card title="Elegir ventanilla">
        <p className="text-slate-600 mb-4">
          Selecciona tu ventanilla. Si otra persona la toma antes que tú, se bloqueará.
        </p>

        {error && (
          <div className="mb-3 rounded-lg bg-rose-50 text-rose-700 ring-1 ring-rose-200 px-3 py-2 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {items.map((w) => {
            const isOccupied = w.inUse || false;
            const isLoading = busyId === w.number;
            return (
              <button
                key={w.id ?? w.number}
                onClick={() => choose(w)}
                disabled={isOccupied || isLoading}
                className={[
                  "group rounded-2xl p-4 text-left ring-1 shadow-sm transition",
                  isOccupied
                    ? "bg-slate-50 ring-slate-200 cursor-not-allowed opacity-60"
                    : "bg-white ring-slate-200 hover:ring-indigo-300 hover:shadow-md",
                  isLoading && "opacity-50",
                ].join(" ")}
              >
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Ventanilla
                </div>
                <div className="mt-1 text-3xl font-extrabold text-slate-900">
                  {w.number}
                </div>
                <div className="mt-3">
                  {isOccupied ? (
                    <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 bg-slate-100 text-slate-600 ring-slate-300">
                      Ocupada
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 bg-emerald-50 text-emerald-700 ring-emerald-200">
                      Disponible
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {items.length === 0 && (
          <div className="mt-4 text-slate-500">No hay ventanillas activas.</div>
        )}

        <div className="mt-6">
          <Button kind="ghost" onClick={() => nav("/home")}>
            Volver
          </Button>
        </div>
      </Card>
    </div>
  );
}
