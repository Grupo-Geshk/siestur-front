// src/api/turns.js
import api from "./axios";

export const createTurn = async (payload) =>
  (await api.post("/turns", payload)).data;
// payload: { kind?: "NORMAL"|"DISABILITY"|"SPECIAL", startOverride?: number }

export const recentTurns = async (limit = 10) =>
  (await api.get(`/turns/recent`, { params: { limit } })).data;

export const pendingTurns = async () =>
  (await api.get(`/turns/pending`)).data;
