import { Routes, Route, Navigate } from "react-router-dom";
import { PrivateRoute, RoleRoute } from "./utils/guards";
import { isAuthenticated } from "./utils/auth";

// Layout principal (con Navbar y contenedor)
import AppLayout from "./layouts/AppLayout";

// Páginas
import LoginPage from "./pages/LoginPage";
import ModePicker from "./pages/ModePicker";
import AssignerPage from "./pages/AssignerPage";
import ChooseWindowPage from "./pages/ChooseWindowPage";
import WindowPage from "./pages/WindowPage";
import AdminPage from "./pages/AdminPage";
import TvBoardPage from "./pages/TvBoardPage";

export default function App() {
  return (
    <Routes>
      {/*
        === RUTAS PÚBLICAS ===
        Accesibles sin autenticación ni layout.
      */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/tv" element={<TvBoardPage />} />

      {/*
        === REDIRECCIÓN AL RAÍZ (/)
        Si hay sesión activa → /home
        Si no → /login
      */}
      <Route
        path="/"
        element={
          isAuthenticated()
            ? <Navigate to="/home" replace />
            : <Navigate to="/login" replace />
        }
      />

      {/*
        === RUTAS PRIVADAS (requieren login) ===
        Se envuelven en <PrivateRoute>.
        Dentro se aplica <AppLayout>, que agrega Navbar y el contenedor general.
      */}
      <Route element={<PrivateRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/home" element={<ModePicker />} />
          <Route path="/assigner" element={<AssignerPage />} />
          <Route path="/window" element={<WindowPage />} />
          <Route path="/choose-window" element={<ChooseWindowPage />} />
        </Route>
      </Route>

      {/*
        === RUTAS DE ADMINISTRADOR ===
        Se validan por rol usando <RoleRoute>.
        También usan el mismo <AppLayout>.
      */}
      <Route element={<RoleRoute role="Admin" />}>
        <Route element={<AppLayout />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>
      </Route>

      {/*
        === CATCH-ALL (404) ===
        Si la ruta no existe, redirige a /login.
      */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
