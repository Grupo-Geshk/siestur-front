// src/components/PageShell.jsx
import { useEffect } from "react";
import { isAuthenticated, TOKEN_KEY } from "../utils/auth";


export default function PageShell({ children }) {
  useEffect(() => {
  const onStorage = (e) => {
    if (e.key === TOKEN_KEY && !e.newValue) {
      location.assign("/login");
    }
  };
  window.addEventListener("storage", onStorage);
  // chequeo inmediato por si ya no hay token
  if (!isAuthenticated()) location.assign("/login");
  return () => window.removeEventListener("storage", onStorage);
}, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 text-slate-800">
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
