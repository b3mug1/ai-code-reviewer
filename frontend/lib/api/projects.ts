import api from "./client";
import type { Project, ProjectListResponse } from "@/types";

export const projectsApi = {
  list: async (page = 1, size = 20): Promise<ProjectListResponse> => {
    const res = await api.get<ProjectListResponse>("/projects", {
      params: { page, size },
    });
    return res.data;
  },

  create: async (data: { name: string; description?: string }): Promise<Project> => {
    const res = await api.post<Project>("/projects", data);
    return res.data;
  },

  get: async (id: string): Promise<Project> => {
    const res = await api.get<Project>(`/projects/${id}`);
    return res.data;
  },

  update: async (
    id: string,
    data: { name?: string; description?: string }
  ): Promise<Project> => {
    const res = await api.put<Project>(`/projects/${id}`, data);
    return res.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/projects/${id}`);
  },
};
