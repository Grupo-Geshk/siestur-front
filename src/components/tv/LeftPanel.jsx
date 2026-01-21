// src/components/tv/LeftPanel.jsx
import Card from "@/components/ui/Card";
import CajaLogo from "@/assets/CAJA.webp";

export default function LeftPanel({ date, time }) {
  return (
    <Card className="h-full flex items-center justify-center">
      <div className="text-center">
        <div className="mb-2">
          <img src={CajaLogo} alt="SIESTUR" className="mx-auto h-36" />
        </div>
        <div className="text-2xl font-extrabold tracking-wide text-indigo-700">SIESTUR</div>
        <div className="mt-1 text-md text-slate-500">Mantener silencio • Orden</div>
        <div className="mt-6">
          <div className="text-xs uppercase tracking-wider text-slate-400">{date}</div>
          <div className="text-3xl font-black text-slate-800 tabular-nums">{time}</div>
        </div>
      </div>
    </Card>
  );
}
