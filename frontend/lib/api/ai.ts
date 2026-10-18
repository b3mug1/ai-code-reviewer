import api from "./client";
import type { AIProviderStatus, AIModel, UserSettings } from "@/types";

export const aiApi = {
  getStatus: async (): Promise<AIProviderStatus> => {
    const res = await api.get<AIProviderStatus>("/ai/status");
    return res.data;
  },

  listModels: async (): Promise<AIModel[]> => {
    const res = await api.get<AIModel[]>("/ai/models");
    return res.data;
  },
};

export const settingsApi = {
  get: async (): Promise<UserSettings> => {
    const res = await api.get<UserSettings>("/settings");
    return res.data;
  },

  update: async (data: Partial<UserSettings>): Promise<UserSettings> => {
    const res = await api.put<UserSettings>("/settings", data);
    return res.data;
  },
};

export const searchApi = {
  search: async (params: {
    q: string;
    scope?: string[];
    severity?: string[];
    category?: string[];
    page?: number;
    size?: number;
  }) => {
    const res = await api.get("/search", { params });
    return res.data;
  },
};
