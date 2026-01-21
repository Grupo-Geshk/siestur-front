// src/pages/ModePicker.jsx
import Card from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import ModeCard from "@/components/mode/ModeCard";
import InfoBox from "@/components/mode/InfoBox";

export default function ModePicker() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">
          Hola{user?.name ? `, ${user.name}` : ""} 👋
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Selecciona un modo para continuar
        </p>
      </div>

      {/* Opciones de modo */}
      <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
        <ModeCard
          href="/assigner"
          label="Modo asignador"
          tag="Cola"
          description="Gestiona turnos, reasigna y llama números desde una sola vista."
          button={<Button className="w-full group-hover:translate-y-[-1px] transition">Entrar</Button>}
        />
        <ModeCard
          href="/choose-window"
          label="Modo ventanilla"
          tag="Operador"
          description="Atiende, anuncia y cierra turnos con atajos rápidos."
          button={<Button kind="outline" className="w-full group-hover:ring-2 group-hover:ring-blue-200 transition">Entrar</Button>}
        />
        {user?.role === "Admin" && (
          <ModeCard
            href="/admin"
            label="Panel admin"
            tag="Config"
            description="Ajustes, métricas y personalización del tablero."
            button={<Button kind="ghost" className="w-full group-hover:bg-blue-50 group-hover:text-blue-700 transition">Entrar</Button>}
          />
        )}
      </div>

      {/* Caja informativa */}
      <InfoBox />
    </div>
  );
}
