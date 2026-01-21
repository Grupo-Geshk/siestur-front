import { Link } from "react-router-dom";
import { logout } from "../utils/auth";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-indigo-600" />
          <strong className="text-slate-900">SIESTUR</strong>
        </div>

        <nav className="ml-auto flex items-center gap-2">
          <Link
            to="/home"
            className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-blue-700 hover:bg-blue-50"
          >
            Inicio
          </Link>

          <button
            onClick={logout}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Salir
          </button>
        </nav>
      </div>
    </header>
  );
}
