// Centralized API base URL for local development and Vercel production builds.
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export function getApiEndpoints(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const primary = `${API_BASE_URL}${normalizedPath}`;
  if (API_BASE_URL.includes("localhost")) {
    return [primary, `${API_BASE_URL.replace("localhost", "127.0.0.1")}${normalizedPath}`];
  }
  return [primary];
}
