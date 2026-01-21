// src/components/tv/useClock.js
import { useEffect, useState } from "react";

export function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return {
    date: now.toLocaleDateString(undefined, { weekday: "long", day: "2-digit", month: "short" }),
    time: now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }),
  };
}
