import api from "./client";
import type { OllamaStatus, OllamaModel, UserSettings } from "@/types";

export const ollamaApi = {
  getStatus: async (baseUrl?: string): Promise<OllamaStatus> => {
    const res = await api.get<OllamaStatus>("/ollama/status", {
      params: baseUrl ? { base_url: baseUrl } : undefined,
    });
    return res.data;
  },

  listModels: async (): Promise<OllamaModel[]> => {
    const res = await api.get<OllamaModel[]>("/ollama/models");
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
