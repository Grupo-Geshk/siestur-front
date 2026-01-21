// src/components/admin/videos/youtube.js
export function getYoutubeId(url = "") {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return u.pathname.slice(1);
    if (u.searchParams.get("v")) return u.searchParams.get("v");
    const parts = u.pathname.split("/");
    const i = parts.indexOf("embed");
    if (i >= 0 && parts[i + 1]) return parts[i + 1];
  } catch {}
  return "";
}

export const ytThumb = (id) => (id ? `https://img.youtube.com/vi/${id}/mqdefault.jpg` : "");
