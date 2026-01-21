// src/layouts/AppLayout.jsx
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 text-slate-800">
      {/* Usa el Navbar global */}
      <Navbar />

      {/* Page */}
      <main className="mx-auto max-w-7xl px-4 py-10 sm:py-12">
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
