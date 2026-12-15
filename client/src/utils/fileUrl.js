const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const API_ORIGIN = apiUrl.replace(/\/api\/?$/, "");

export default function fileUrl(path) {
  if (!path) return "";
  return path.startsWith("http") ? path : `${API_ORIGIN}${path}`;
}