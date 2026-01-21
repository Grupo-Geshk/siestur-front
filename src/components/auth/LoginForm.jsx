import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "@/api/auth";
import { TOKEN_KEY } from "@/utils/auth";

export default function LoginForm() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setErr("");
    try {
      const { token, user } = await login({ email, password });
      localStorage.setItem(TOKEN_KEY, token);
      if (user) localStorage.setItem("user", JSON.stringify(user)); // opcional si tu API lo retorna
      nav("/home", { replace: true });
    } catch (e) {
      setErr(e?.response?.data || "Error al iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5" aria-label="Formulario de inicio de sesión">
      {/* Email */}
      <div>
        <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-slate-600">Email</label>
        <div className="relative">
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 pl-10 text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="correo@ejemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400" aria-hidden>📧</span>
        </div>
      </div>

      {/* Password */}
      <div>
        <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-slate-600">Contraseña</label>
        <div className="relative">
          <input
            id="login-password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 pl-10 pr-12 text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400" aria-hidden>🔒</span>
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-2 rounded-md px-2 text-xs text-slate-500 hover:text-slate-700"
            aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            tabIndex={0}
          >
            {show ? "Ocultar" : "Mostrar"}
          </button>
        </div>
      </div>

      {/* Error */}
      {err && <div role="alert" className="text-sm text-rose-600">{err}</div>}

      {/* Botones */}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-indigo-500 px-4 py-2.5 font-semibold text-white shadow-sm transition hover:bg-indigo-600 disabled:opacity-60"
      >
        {loading ? "Cargando..." : "Iniciar sesión"}
      </button>

      <button
        type="button"
        onClick={() => nav("/tv")}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
      >
        Abrir vista TV
      </button>
    </form>
  );
}
