import { useState } from "react";
import AdminTabs from "@/components/admin/AdminTabs";
import UsersSection from "@/components/admin/users/UsersSection";
import WindowsSection from "@/components/admin/windows/WindowsSection";
import VideosSection from "@/components/admin/videos/VideosSection";
import ResetDaySection from "@/components/admin/day/ResetDaySection";
import StatsSection from "@/components/admin/stats/StatsSection";

export default function AdminPage() {
  const [tab, setTab] = useState("users");

  return (
    <div className="flex flex-col gap-4">
      {/* Header + tabs */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900">Panel Admin</h2>
        <AdminTabs tab={tab} onChange={setTab} />
      </div>

      {/* Secciones por dominio */}
      {tab === "users" && <UsersSection />}
      {tab === "windows" && <WindowsSection />}
      {tab === "videos" && <VideosSection />}
      {tab === "day" && <ResetDaySection />}
      {tab === "stats" && <StatsSection />} 
    </div>
  );
}
