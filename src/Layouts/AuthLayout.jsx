// src/Layouts/AuthLayout.jsx
export default function AuthLayout({ children, title = "Bienvenido 👋", subtitle = "Inicia sesión para continuar" }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-400 via-blue-300 to-violet-300 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>

        {children}

        <p className="mt-6 text-center text-xs text-slate-400">
          Powered by <span className="font-semibold">Geshk</span>
        </p>
      </div>
    </div>
  );
}
