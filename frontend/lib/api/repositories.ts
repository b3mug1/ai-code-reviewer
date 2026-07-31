import api from "./client";
import type { Repository, FileTreeNode, FileContent } from "@/types";

export const repositoriesApi = {
  list: async (projectId: string, page = 1, size = 20): Promise<Repository[]> => {
    const res = await api.get<Repository[]>("/repositories", {
      params: { project_id: projectId, page, size },
    });
    return res.data;
  },

  uploadZip: async (
    projectId: string,
    name: string,
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<Repository> => {
    const formData = new FormData();
    formData.append("project_id", projectId);
    formData.append("name", name);
    formData.append("file", file);

    const res = await api.post<Repository>("/repositories/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (event) => {
        if (event.total && onProgress) {
          onProgress(Math.round((event.loaded * 100) / event.total));
        }
      },
    });
    return res.data;
  },

  connectGithub: async (data: {
    project_id: string;
    name: string;
    github_url: string;
    github_branch?: string;
  }): Promise<Repository> => {
    const res = await api.post<Repository>("/repositories/github", data);
    return res.data;
  },

  get: async (id: string): Promise<Repository> => {
    const res = await api.get<Repository>(`/repositories/${id}`);
    return res.data;
  },

  getFileTree: async (id: string): Promise<FileTreeNode[]> => {
    const res = await api.get<FileTreeNode[]>(`/repositories/${id}/tree`);
    return res.data;
  },

  getFileContent: async (repoId: string, fileId: string): Promise<FileContent> => {
    const res = await api.get<FileContent>(
      `/repositories/${repoId}/files/${fileId}/content`
    );
    return res.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/repositories/${id}`);
  },
};
