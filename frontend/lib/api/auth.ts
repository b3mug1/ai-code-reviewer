import api from "./client";
import type { TokenResponse, User } from "@/types";

export const authApi = {
  register: async (data: {
    email: string;
    password: string;
    full_name?: string;
  }): Promise<User> => {
    const res = await api.post<User>("/auth/register", data);
    return res.data;
  },

  login: async (email: string, password: string): Promise<TokenResponse> => {
    const res = await api.post<TokenResponse>("/auth/login", { email, password });
    // Store tokens
    localStorage.setItem("access_token", res.data.access_token);
    localStorage.setItem("refresh_token", res.data.refresh_token);
    return res.data;
  },

  logout: () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
  },

  refresh: async (): Promise<TokenResponse> => {
    const refreshToken = localStorage.getItem("refresh_token");
    const res = await api.post<TokenResponse>("/auth/refresh", {
      refresh_token: refreshToken,
    });
    localStorage.setItem("access_token", res.data.access_token);
    localStorage.setItem("refresh_token", res.data.refresh_token);
    return res.data;
  },

  me: async (): Promise<User> => {
    const res = await api.get<User>("/auth/me");
    return res.data;
  },
};
