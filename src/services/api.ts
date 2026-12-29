import axios from "axios";

export const TOKEN_KEY = "km_token";
export const USER_KEY = "km_user";

export const api = axios.create({
  // Default to same-origin relative URLs so the app works when the FastAPI
  // backend serves both the API and the built frontend on one URL/port.
  // Set VITE_API_URL (e.g. http://localhost:8000) only when running the Vite
  // dev server on a different origin (npm run dev on port 5173).
  baseURL: (import.meta.env.VITE_API_URL as string | undefined) || "",
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

export function apiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.join("; ");
    if (detail?.msg) return String(detail.msg);
    if (error.response) return `Request failed with status ${error.response.status}`;
    return "Cannot reach the server. Is the backend running?";
  }
  return "Something went wrong. Please try again.";
}

export async function downloadPdf(path: string, filename: string): Promise<void> {
  const response = await api.get(path, { responseType: "blob" });
  const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
