// src/hooks/useAuthRedirect.js
import { useEffect } from "react";
import { isAuthenticated, TOKEN_KEY } from "@/utils/auth";

export function useAuthRedirect() {
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === TOKEN_KEY && !e.newValue) location.assign("/login");
    };
    window.addEventListener("storage", onStorage);

    if (!isAuthenticated()) location.assign("/login");

    return () => window.removeEventListener("storage", onStorage);
  }, []);
}
