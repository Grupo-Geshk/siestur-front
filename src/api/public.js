// src/api/public.js
import axios from "axios";
import { API_BASE, PUBLIC_TV_KEY } from "./config";

// Vista pública de TV / panel
export const board = async (upcoming = 10) => {
  const { data } = await axios.get(`${API_BASE}/public/board`, {
    params: { key: PUBLIC_TV_KEY, upcoming },
  });
  return data;
};

// (elimina la función duplicada getBoard() para evitar confusión)
