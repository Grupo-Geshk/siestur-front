// src/components/tv/useBell.js
import { useEffect, useRef, useState } from "react";

// Campanita para TV (WebAudio)
export function useBell() {
  const ctxRef = useRef(null);
  const lastRef = useRef(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      ctxRef.current = new Ctx();
      setReady(true);
    } catch { 
        ctxRef.current = null; // no WebAudio
    }
    return () => ctxRef.current?.close?.().catch(() => {});
  }, []);

  const ding = () => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    if (ctx.state !== "running") {
      ctx.resume().catch(() => {});
      if (ctx.state !== "running") return;
    }

    const nowMs = Date.now();
    if (nowMs - lastRef.current < 500) return;
    lastRef.current = nowMs;

    const g = ctx.createGain();
    g.connect(ctx.destination);

    const tone = (freq, start, dur, vol = 0.22) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, start);
      const gn = ctx.createGain();
      gn.gain.setValueAtTime(0, start);
      gn.gain.linearRampToValueAtTime(vol, start + 0.01);
      gn.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(gn);
      gn.connect(g);
      o.start(start);
      o.stop(start + dur + 0.05);
    };

    const t = ctx.currentTime;
    tone(880, t, 0.28, 0.22);
    tone(1320, t + 0.22, 0.20);
  };

  return { ding, ready };
}
