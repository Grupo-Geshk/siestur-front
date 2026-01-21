// src/api/windows.js
import api from "./axios";

// ========== SESSION MANAGEMENT ==========

/**
 * Start a window session (operator logs into a window)
 * POST /windows/sessions
 * @param {number} windowNumber - Window number to open session on
 * @returns {Promise<{message: string, windowNumber: number}>}
 */
export async function startWindowSession(windowNumber) {
  const { data } = await api.post("/windows/sessions", {
    windowNumber: Number(windowNumber),
  });
  return data;
}

/**
 * Get my current window session
 * GET /windows/sessions/me
 * @returns {Promise<{windowNumber: number, currentTurn: object|null}>}
 */
export async function getMySession() {
  const { data } = await api.get("/windows/sessions/me");
  return data;
}

/**
 * End my window session (operator logs out)
 * DELETE /windows/sessions
 * @returns {Promise<{message: string}>}
 */
export async function endMyWindowSession() {
  const { data } = await api.delete("/windows/sessions");
  return data;
}

// ========== WINDOW ACTIONS ==========

/**
 * Take next pending turn from queue
 * POST /windows/{windowNumber}/next?kind=...
 * @param {number} windowNumber - Window number
 * @param {string} kind - Optional: "NORMAL" | "DISABILITY" | "SPECIAL"
 * @returns {Promise<WindowActionResponseDto>}
 */
export async function takeNext(windowNumber, kind) {
  const params = kind ? { kind } : undefined;
  const { data } = await api.post(`/windows/${Number(windowNumber)}/next`, null, { params });
  return data;
}

/**
 * Mark current turn as serving
 * POST /windows/{windowNumber}/serve/{turnId}
 * @param {number} windowNumber - Window number
 * @param {string} turnId - Turn ID (GUID)
 * @returns {Promise<WindowActionResponseDto>}
 */
export async function serve(windowNumber, turnId) {
  const { data } = await api.post(`/windows/${Number(windowNumber)}/serve/${turnId}`);
  return data;
}

/**
 * Complete current turn (mark as DONE)
 * POST /windows/{windowNumber}/complete/{turnId}
 * @param {number} windowNumber - Window number
 * @param {string} turnId - Turn ID (GUID)
 * @returns {Promise<WindowActionResponseDto>}
 */
export async function completeTurn(windowNumber, turnId) {
  const { data } = await api.post(`/windows/${Number(windowNumber)}/complete/${turnId}`);
  return data;
}

/**
 * Skip current turn (mark as SKIPPED)
 * POST /windows/{windowNumber}/skip/{turnId}
 * @param {number} windowNumber - Window number
 * @param {string} turnId - Turn ID (GUID)
 * @returns {Promise<WindowActionResponseDto>}
 */
export async function skipTurn(windowNumber, turnId) {
  const { data } = await api.post(`/windows/${Number(windowNumber)}/skip/${turnId}`);
  return data;
}

/**
 * Ring bell (triggers sound and TV flash)
 * POST /windows/{windowNumber}/bell
 * @param {number} windowNumber - Window number
 * @returns {Promise<{message: string}>}
 */
export async function ringBell(windowNumber) {
  const { data } = await api.post(`/windows/${Number(windowNumber)}/bell`);
  return data;
}

// ========== WINDOW INFO ==========

/**
 * Get all windows with current status
 * GET /windows
 * @returns {Promise<{items: Array}>}
 */
export async function getAllWindows() {
  const { data } = await api.get("/windows");
  return data;
}
