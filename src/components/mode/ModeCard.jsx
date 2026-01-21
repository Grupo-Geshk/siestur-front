// src/components/mode/ModeCard.jsx
import Card from "@/components/ui/Card";

export default function ModeCard({ href, label, tag, description, button }) {
  return (
    <a href={href} className="group block focus:outline-none" aria-label={`Entrar a ${label}`}>
      <Card
        title={
          <div className="flex items-center justify-between">
            <span className="text-slate-900 font-medium">{label}</span>
            <span className="rounded-full bg-blue-50 text-blue-600 text-xs px-2 py-0.5">{tag}</span>
          </div>
        }
      >
        <div className="mt-3 space-y-4">
          <p className="text-sm text-slate-600">{description}</p>
          {button}
        </div>
      </Card>
    </a>
  );
}
