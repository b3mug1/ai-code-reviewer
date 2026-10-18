import api, { refreshAccessToken, setAccessToken } from "./client";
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
    setAccessToken(res.data.access_token);
    return res.data;
  },

  logout: async () => {
    setAccessToken(null);
    await api.post("/auth/logout");
  },

  refresh: async (): Promise<TokenResponse> => {
    return { access_token: await refreshAccessToken(), token_type: "bearer" };
  },

  me: async (): Promise<User> => {
    const res = await api.get<User>("/auth/me");
    return res.data;
  },
};
