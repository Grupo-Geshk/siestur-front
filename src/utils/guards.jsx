// src/utils/guards.jsx
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { isAuthenticated } from "./auth";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";

const getUser = () => {
  try { return JSON.parse(localStorage.getItem("user") || "{}"); } catch { return {}; }
};

export function PrivateRoute() {
  useAuthRedirect(); 
  const loc = useLocation();
  if (!isAuthenticated()) return <Navigate to="/login" replace state={{ from: loc }} />;
  return <Outlet />;
}

export function RoleRoute({ role }) {
  useAuthRedirect();
  const loc = useLocation();
  if (!isAuthenticated()) return <Navigate to="/login" replace state={{ from: loc }} />;
  const userRole = String(getUser()?.role || "").toLowerCase();
  const needed = String(role || "").toLowerCase();
  if (userRole !== needed) return <Navigate to="/login" replace state={{ from: loc }} />;
  return <Outlet />;
}
