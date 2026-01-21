// src/pages/TvBoardPage.jsx
import { useEffect, useState, useMemo, useCallback } from "react";
import { board } from "@/api/public";
import signalrService from "@/services/signalr";
import { useBell } from "@/components/tv/useBell";
import { useClock } from "@/components/tv/useClock";
import { getYoutubeId } from "@/components/tv/youtube";
import LeftPanel from "@/components/tv/LeftPanel";
import WindowsGrid from "@/components/tv/WindowsGrid";
import VideoPlayer from "@/components/tv/VideoPlayer";
import UpcomingTurns from "@/components/tv/UpcomingTurns";

const EMPTY = { windows: [], upcoming: [], videos: [] };

export default function TvBoardPage() {
  const [data, setData] = useState(EMPTY);
  const { ding } = useBell();
  const [prevWindows, setPrevWindows] = useState([]);

  // Load board data
  const loadBoard = useCallback(async () => {
    try {
      const res = await board(12);
      if (!res?.windows || !res?.upcoming || !res?.videos) {
        setData(EMPTY);
      } else {
        setData(res);
      }
    } catch (err) {
      console.error("Failed to load board:", err);
      setData(EMPTY);
    }
  }, []);

  // Periodic board refresh + SignalR
  useEffect(() => {
    loadBoard();

    // Refresh every 5 seconds as fallback
    const interval = setInterval(loadBoard, 5000);

    // Start SignalR for real-time updates
    const initSignalR = async () => {
      try {
        await signalrService.startWindowsHub();
        await signalrService.startTurnsHub();

        // Subscribe to windows events
        signalrService.onWindowsEvents({
          updated: () => loadBoard(),
          bell: () => {
            console.log("🔔 Bell event received");
            ding();
          },
        });

        // Subscribe to turns events
        signalrService.onTurnsEvents({
          created: () => loadBoard(),
          updated: () => loadBoard(),
          reset: () => {
            setData(EMPTY);
            loadBoard();
          },
        });
      } catch (err) {
        console.error("SignalR connection failed:", err);
      }
    };

    initSignalR();

    return () => {
      clearInterval(interval);
      signalrService.offWindowsEvents();
      signalrService.offTurnsEvents();
    };
  }, [loadBoard, ding]);

  // Play sound when window status changes to CALLED or SERVING
  useEffect(() => {
    const currWins = data?.windows || [];
    if (prevWindows.length) {
      currWins.forEach((curr) => {
        const prev = prevWindows.find(
          (x) => x.windowNumber === curr.windowNumber
        );
        const sPrev = String(prev?.status || "").toUpperCase();
        const sCurr = String(curr?.status || "").toUpperCase();
        if ((sCurr === "CALLED" || sCurr === "SERVING") && sCurr !== sPrev) {
          console.log(`🔔 Window ${curr.windowNumber} status changed to ${sCurr}`);
          ding();
        }
      });
    }
    setPrevWindows(currWins);
  }, [data?.windows, prevWindows, ding]);

  // Derivados
  const playlistIds = useMemo(
    () => (data?.videos || []).map((v) => getYoutubeId(v?.url)).filter(Boolean),
    [data?.videos]
  );

  const { date, time } = useClock();
  const upcoming = data?.upcoming ?? [];

  return (
    <div className="h-screen w-screen bg-gradient-to-b from-slate-50 to-slate-100 p-4 lg:p-6">
      <div className="mx-auto grid h-full max-w-[1920px] grid-cols-12 gap-4 lg:gap-6">
        <div className="col-span-12 lg:col-span-2">
          <LeftPanel date={date} time={time} />
        </div>

        <div className="col-span-12 lg:col-span-8 grid grid-rows-[auto,1fr] gap-4 lg:gap-6">
          <WindowsGrid windows={data?.windows} />
          <VideoPlayer playlistIds={playlistIds} />
        </div>

        <div className="col-span-12 lg:col-span-2">
          <UpcomingTurns
            // Si el back ya manda listas separadas, úsalas tal cual:
            upcomingDisability={data?.upcomingDisability ?? []}
            upcomingNormal={data?.upcomingNormal ?? []}
            // Fallback: si todavía llega "upcoming" plano con {number, kind},
            // lo separamos aquí. (Ignora SPECIAL en TV)
            fallbackCombined={data?.upcoming ?? []}
            upcomingOrdered={data?.upcomingOrdered ?? []}   // <-- nuevo
          />
        </div>
      </div>
    </div>
  );
}
