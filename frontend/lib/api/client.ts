import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from "axios";
import toast from "react-hot-toast";

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: unknown; detail?: unknown } | undefined;
    if (typeof data?.error === "string") return data.error;
    if (typeof data?.detail === "string") return data.detail;
  }
  return fallback;
}

const API_URL =
  typeof window !== "undefined"
    ? ""
    : process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
let accessToken: string | null = null;
let refreshPromise: Promise<string> | null = null;
let authEpoch = 0;

export function setAccessToken(token: string | null): void {
  accessToken = token;
  if (token === null) {
    authEpoch += 1;
    refreshPromise = null;
  }
}

export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    const epoch = authEpoch;
    refreshPromise = axios.post<{ access_token: string }>(
      `${API_URL}/api/v1/auth/refresh`, {}, { withCredentials: true }
    ).then((response) => {
      if (epoch !== authEpoch) {
        throw new Error("Session cleared during refresh");
      }
      accessToken = response.data.access_token;
      return accessToken;
    }).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export const api: AxiosInstance = axios.create({
  baseURL: `${API_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
  withCredentials: true,
  paramsSerializer: { indexes: null },
});

// ── Request interceptor: attach token ─────────────────────────────────
api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

// ── Response interceptor: handle 401, show errors ────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ error: string; detail?: string }>) => {
    const status = error.response?.status;
    if (status === 401) {
      const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
      const path = original?.url ?? "";
      const authAction = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"];
      if (typeof window !== "undefined" && original && !original._retried && !authAction.includes(path)) {
        original._retried = true;
        try {
          const token = await refreshAccessToken();
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        } catch {
          // The refresh cookie has expired or was revoked.
        }
      }
      accessToken = null;
      if (typeof window !== "undefined") {
        if (!window.location.pathname.startsWith("/login") && !window.location.pathname.startsWith("/register")) {
          window.location.href = "/login";
        }
      }
    } else if (status === 503) {
        toast.error("Token Harbor AI is unavailable. Check the server API key.");
    } else if (status && status >= 500) {
      toast.error("Server error. Please try again.");
    }

    return Promise.reject(error);
  }
);

export default api;
