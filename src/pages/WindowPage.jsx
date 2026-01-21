// src/pages/WindowPage.jsx
import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Card from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  endMyWindowSession,
  getMySession,
  takeNext,
  serve,
  completeTurn,
  skipTurn,
  ringBell,
} from "../api/windows";
import { pendingTurns as getPendingTurns } from "../api/turns";
import signalrService from "../services/signalr";

const KINDS = {
  NORMAL: "NORMAL",
  DISABILITY: "DISABILITY",
  SPECIAL: "SPECIAL",
};

function BadgeKind({ kind }) {
  const k = String(kind || "NORMAL").toUpperCase();
  if (k === "DISABILITY")
    return (
      <span className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs ring-1 ring-indigo-200 bg-indigo-50 text-indigo-700">
        ♿ Discapacidad
      </span>
    );
  if (k === "SPECIAL")
    return (
      <span className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs ring-1 ring-violet-200 bg-violet-50 text-violet-700">
        ⭐ Especial
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs ring-1 ring-slate-200 bg-slate-50 text-slate-700">
      🧑‍🦰 Normal
    </span>
  );
}

function BadgeStatus({ status }) {
  const k = String(status || "").toUpperCase();
  const map = {
    PENDING: "bg-blue-50 text-blue-700 ring-blue-200",
    CALLED: "bg-sky-50 text-sky-700 ring-sky-200",
    SERVING: "bg-amber-50 text-amber-700 ring-amber-200",
    DONE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    SKIPPED: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  const cls = map[k] || "bg-slate-100 text-slate-600 ring-slate-200";
  const label =
    {
      PENDING: "Pendiente",
      CALLED: "Llamado",
      SERVING: "Atendiendo",
      DONE: "Completado",
      COMPLETED: "Completado",
      SKIPPED: "Omitido",
    }[k] || status || "—";
  return (
    <span className={`inline-flex items-center rounded-lg px-2 py-1 text-xs ring-1 ${cls}`}>
      {label}
    </span>
  );
}

/**
 * Maps WindowActionResponseDto from backend to frontend shape
 * Backend uses: turnId, turnNumber, status, etc.
 * Frontend expects: id, turnNumber, status, etc.
 */
function mapWindowActionDto(dto) {
  if (!dto) return null;

  return {
    id: dto.turnId,
    turnNumber: dto.turnNumber,
    status: dto.status,
    windowNumber: dto.windowNumber,
    calledAt: dto.calledAt,
    servedAt: dto.servedAt,
    completedAt: dto.completedAt,
    skippedAt: dto.skippedAt,
    kind: dto.kind,
  };
}

export default function WindowPage() {
  const navigate = useNavigate();

  // Session state
  const [windowNumber, setWindowNumber] = useState("");
  const [sessionActive, setSessionActive] = useState(false);
  const [currentTurn, setCurrentTurn] = useState(null);
  const [pendingTurns, setPendingTurns] = useState([]);

  // Loading states
  const [initialLoading, setInitialLoading] = useState(true);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [bellLoading, setBellLoading] = useState(false);

  // Error state
  const [error, setError] = useState(null);

  /**
   * Load pending turns list
   */
  const loadPendingTurns = useCallback(async () => {
    try {
      const data = await getPendingTurns();
      // Backend returns array directly or { items: [...] }
      const turns = Array.isArray(data) ? data : (data?.items || []);
      setPendingTurns(turns);
    } catch (err) {
      console.error("Failed to load pending turns:", err);
      setPendingTurns([]);
    }
  }, []);

  /**
   * Load current session on mount
   */
  const loadSession = useCallback(async () => {
    try {
      const session = await getMySession();
      console.log("📥 Session loaded:", session);
      if (session?.windowNumber) {
        setWindowNumber(String(session.windowNumber));
        setSessionActive(true);
        // Map the currentTurn DTO to frontend format (turnId → id)
        const mappedTurn = session.currentTurn ? mapWindowActionDto(session.currentTurn) : null;
        console.log("📥 Current turn mapped:", mappedTurn);
        setCurrentTurn(mappedTurn);
        // Load pending turns if session exists
        await loadPendingTurns();
      } else {
        // No active session - redirect to window selection
        navigate("/choose-window", { replace: true });
      }
    } catch (err) {
      // No active session - redirect to window selection
      console.log("No active session");
      navigate("/choose-window", { replace: true });
    } finally {
      setInitialLoading(false);
    }
  }, [navigate, loadPendingTurns]);

  /**
   * Initialize session and SignalR on mount
   */
  useEffect(() => {
    loadSession();

    // Start SignalR connections
    const initSignalR = async () => {
      try {
        await signalrService.startWindowsHub();
        await signalrService.startTurnsHub();

        // Subscribe to windows events
        signalrService.onWindowsEvents({
          updated: () => {
            console.log("🔄 Windows updated");
            loadSession(); // Reload session when windows change
          },
        });

        // Subscribe to turns events
        signalrService.onTurnsEvents({
          created: () => {
            console.log("🔄 Turn created - refreshing pending list");
            loadPendingTurns();
          },
          updated: (turn) => {
            console.log("🔄 Turn updated:", turn);
            // Backend sends WindowActionResponseDto with turnId (not id)
            // Map it to frontend format
            const mappedTurn = mapWindowActionDto(turn);
            // If this is our turn, update it
            if (currentTurn && mappedTurn.id === currentTurn.id) {
              setCurrentTurn(mappedTurn);
            }
            // Refresh pending list
            loadPendingTurns();
          },
          reset: () => {
            console.log("🔄 Day reset");
            setCurrentTurn(null);
            setPendingTurns([]);
          },
        });
      } catch (err) {
        console.error("SignalR connection failed:", err);
      }
    };

    initSignalR();

    return () => {
      signalrService.offWindowsEvents();
      signalrService.offTurnsEvents();
    };
  }, [loadSession, loadPendingTurns, currentTurn]);

  /**
   * End window session and return to home
   */
  async function handleEndSession() {
    setSessionLoading(true);
    setError(null);
    try {
      await endMyWindowSession();
      localStorage.removeItem("usingWin");
      // Clear operator state
      setSessionActive(false);
      setCurrentTurn(null);
      setPendingTurns([]);
      // Redirect back to home
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Error al cerrar sesión");
      setSessionLoading(false);
    }
  }

  /**
   * Take next turn from queue
   */
  async function handleTake(kind) {
    if (!sessionActive || !windowNumber) return;

    setActionLoading(true);
    setError(null);
    try {
      const res = await takeNext(Number(windowNumber), kind);
      setCurrentTurn(mapWindowActionDto(res));
      // Refresh pending turns after taking one
      await loadPendingTurns();
    } catch (err) {
      const msg = err.response?.data?.message || "Error al tomar turno";
      setError(msg);
      // If 404, no pending turns
      if (err.response?.status === 404) {
        setError("No hay turnos pendientes en la cola");
      }
    } finally {
      setActionLoading(false);
    }
  }

  /**
   * Start serving current turn
   */
  async function handleServe() {
    console.log("🔵 handleServe called", { currentTurn, windowNumber });
    if (!currentTurn?.id || !windowNumber) {
      console.error("❌ Missing data:", { hasId: !!currentTurn?.id, windowNumber });
      return;
    }

    setActionLoading(true);
    setError(null);
    try {
      console.log("📡 Calling serve API:", { windowNumber: Number(windowNumber), turnId: currentTurn.id });
      const res = await serve(Number(windowNumber), currentTurn.id);
      console.log("✅ Serve response:", res);
      setCurrentTurn(mapWindowActionDto(res));
    } catch (err) {
      console.error("❌ Serve error:", err);
      setError(err.response?.data?.message || err.response?.data || err.message || "Error al iniciar atención");
    } finally {
      setActionLoading(false);
    }
  }

  /**
   * Complete current turn
   */
  async function handleComplete() {
    if (!currentTurn?.id || !windowNumber) return;

    setActionLoading(true);
    setError(null);
    try {
      const res = await completeTurn(Number(windowNumber), currentTurn.id);
      setCurrentTurn(mapWindowActionDto(res));
      // Clear turn after completion
      setTimeout(() => setCurrentTurn(null), 1000);
    } catch (err) {
      setError(err.response?.data?.message || "Error al completar turno");
    } finally {
      setActionLoading(false);
    }
  }

  /**
   * Skip current turn
   */
  async function handleSkip() {
    console.log("🔵 handleSkip called", { currentTurn, windowNumber });
    if (!currentTurn?.id || !windowNumber) {
      console.error("❌ Missing data:", { hasId: !!currentTurn?.id, windowNumber });
      return;
    }

    setActionLoading(true);
    setError(null);
    try {
      console.log("📡 Calling skip API:", { windowNumber: Number(windowNumber), turnId: currentTurn.id });
      const res = await skipTurn(Number(windowNumber), currentTurn.id);
      console.log("✅ Skip response:", res);
      setCurrentTurn(mapWindowActionDto(res));
      // Clear turn after skip
      setTimeout(() => setCurrentTurn(null), 1000);
    } catch (err) {
      console.error("❌ Skip error:", err);
      setError(err.response?.data?.message || err.response?.data || err.message || "Error al omitir turno");
    } finally {
      setActionLoading(false);
    }
  }

  /**
   * Ring bell
   */
  async function handleBell() {
    if (!windowNumber) return;

    setBellLoading(true);
    try {
      await ringBell(Number(windowNumber));
    } catch (err) {
      console.error("Error al tocar campana:", err);
    } finally {
      setBellLoading(false);
    }
  }

  // Show loading on initial mount
  if (initialLoading) {
    return (
      <div className="max-w-6xl mx-auto p-4 sm:p-6">
        <Card title="Panel de Ventanilla">
          <p className="text-slate-600">Cargando...</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6">
      {/* Error banner */}
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-4">
          <p className="text-sm text-red-800">{error}</p>
          <button
            onClick={() => setError(null)}
            className="text-xs text-red-600 underline mt-2"
          >
            Cerrar
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Left Column: Main Workflow */}
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          {/* Session Status Card */}
          <Card
            title="Sesión de ventanilla"
            right={
              <div className="flex items-center gap-2">
                <span className="text-xs text-emerald-700 bg-emerald-50 ring-1 ring-emerald-200 px-2 py-1 rounded-lg">
                  Activa - Ventanilla #{windowNumber}
                </span>
              </div>
            }
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-600">
                Operando en <strong>Ventanilla #{windowNumber}</strong>
              </p>
              <div className="flex items-center gap-2">
                <Button
                  kind="ghost"
                  onClick={handleBell}
                  disabled={bellLoading}
                  className="text-sm"
                >
                  🔔 Campana
                </Button>
                <Button
                  kind="outline"
                  onClick={handleEndSession}
                  disabled={sessionLoading}
                  className="text-sm"
                >
                  {sessionLoading ? "Cerrando..." : "Cerrar sesión"}
                </Button>
              </div>
            </div>
          </Card>

          {/* Current Turn Card */}
          <Card title="Turno actual">
            {currentTurn ? (
              <div className="flex flex-col gap-4">
                {/* DEBUG INFO - Remove after testing */}
                <div className="text-xs text-slate-400 font-mono bg-slate-100 p-2 rounded">
                  DEBUG: id={currentTurn.id} | turnNumber={currentTurn.turnNumber} | status={currentTurn.status}
                </div>

                {/* Turn info */}
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="text-5xl font-bold tracking-tight text-slate-900">
                    #{currentTurn.turnNumber ?? "—"}
                  </div>
                  <div className="flex flex-col gap-2">
                    <BadgeKind kind={currentTurn.kind} />
                    <BadgeStatus status={currentTurn.status} />
                  </div>
                </div>

                {/* Timestamps */}
                <div className="text-xs text-slate-500 space-y-1">
                  {currentTurn.calledAt && (
                    <div>📞 Llamado: {new Date(currentTurn.calledAt).toLocaleString()}</div>
                  )}
                  {currentTurn.servedAt && (
                    <div>👤 Atención iniciada: {new Date(currentTurn.servedAt).toLocaleString()}</div>
                  )}
                  {currentTurn.completedAt && (
                    <div>✅ Completado: {new Date(currentTurn.completedAt).toLocaleString()}</div>
                  )}
                  {currentTurn.skippedAt && (
                    <div>⏭️ Omitido: {new Date(currentTurn.skippedAt).toLocaleString()}</div>
                  )}
                </div>

                {/* Action buttons based on status */}
                <div className="flex flex-wrap items-center gap-2">
                  {currentTurn.status === "CALLED" && (
                    <>
                      <Button
                        onClick={handleServe}
                        disabled={actionLoading}
                        className="text-base py-3 px-6"
                      >
                        {actionLoading ? "Procesando..." : "Iniciar atención"}
                      </Button>
                      <Button
                        kind="outline"
                        onClick={handleSkip}
                        disabled={actionLoading}
                        className="text-base py-3 px-6"
                      >
                        {actionLoading ? "Procesando..." : "⏭ Omitir"}
                      </Button>
                    </>
                  )}

                  {currentTurn.status === "SERVING" && (
                    <>
                      <Button
                        kind="success"
                        onClick={handleComplete}
                        disabled={actionLoading}
                        className="text-base py-3 px-6"
                      >
                        {actionLoading ? "Procesando..." : "✓ Completar"}
                      </Button>
                      <Button
                        kind="outline"
                        onClick={handleSkip}
                        disabled={actionLoading}
                        className="text-base py-3 px-6"
                      >
                        {actionLoading ? "Procesando..." : "⏭ Omitir"}
                      </Button>
                    </>
                  )}

                  {(currentTurn.status === "DONE" || currentTurn.status === "SKIPPED" || currentTurn.status === "COMPLETED") && (
                    <div className="text-sm text-slate-600">
                      {currentTurn.status === "DONE" || currentTurn.status === "COMPLETED"
                        ? "✅ Turno completado. Puede llamar al siguiente."
                        : "⏭️ Turno omitido. Puede llamar al siguiente."}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-slate-500 mb-4">
                  Sin turno seleccionado. Llame al siguiente turno para comenzar.
                </p>
              </div>
            )}
          </Card>

          {/* Call Next Turn Card */}
          <Card title="Llamar siguiente turno">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  onClick={() => handleTake(KINDS.NORMAL)}
                  disabled={actionLoading || currentTurn}
                  className="flex-1 min-w-[140px]"
                >
                  🧑‍🦰 Normal
                </Button>
                <Button
                  kind="outline"
                  onClick={() => handleTake(KINDS.DISABILITY)}
                  disabled={actionLoading || currentTurn}
                  className="flex-1 min-w-[140px]"
                >
                  ♿ Discapacidad
                </Button>
                <Button
                  kind="ghost"
                  onClick={() => handleTake(KINDS.SPECIAL)}
                  disabled={actionLoading || currentTurn}
                  className="flex-1 min-w-[140px]"
                >
                  ⭐ Especial
                </Button>
              </div>
              {currentTurn && (
                <p className="text-xs text-slate-500">
                  Para llamar otro turno, primero complete o omita el turno actual.
                </p>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column: Pending Turns */}
        <div className="lg:col-span-1">
          <Card title="Próximos turnos">
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {pendingTurns.length > 0 ? (
                pendingTurns.map((turn) => (
                  <div
                    key={turn.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-xl font-bold text-slate-900">
                        #{turn.number}
                      </div>
                      <BadgeKind kind={turn.kind} />
                    </div>
                    <BadgeStatus status={turn.status} />
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500 text-center py-4">
                  No hay turnos pendientes
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
