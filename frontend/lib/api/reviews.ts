import api from "./client";
import type { Review, ReviewProgress, FindingListResponse } from "@/types";

export const reviewsApi = {
  create: async (data: {
    repository_id: string;
    model: string;
    scope?: string;
    target_path?: string;
  }): Promise<Review> => {
    const res = await api.post<Review>("/reviews", data);
    return res.data;
  },

  list: async (params?: {
    repository_id?: string;
    page?: number;
    size?: number;
  }): Promise<Review[]> => {
    const res = await api.get<Review[]>("/reviews", { params });
    return res.data;
  },

  get: async (id: string): Promise<Review> => {
    const res = await api.get<Review>(`/reviews/${id}`);
    return res.data;
  },

  getProgress: async (id: string): Promise<ReviewProgress> => {
    const res = await api.get<ReviewProgress>(`/reviews/${id}/progress`);
    return res.data;
  },

  getFindings: async (
    id: string,
    params?: {
      severity?: string[];
      category?: string[];
      file_path?: string;
      page?: number;
      size?: number;
    }
  ): Promise<FindingListResponse> => {
    const res = await api.get<FindingListResponse>(`/reviews/${id}/findings`, {
      params,
    });
    return res.data;
  },

  cancel: async (id: string): Promise<Review> => {
    const res = await api.post<Review>(`/reviews/${id}/cancel`);
    return res.data;
  },

  downloadReport: async (id: string, format: "pdf" | "markdown" | "json"): Promise<Blob> => {
    const res = await api.get<Blob>(`/reviews/${id}/report/${format}`, {
      responseType: "blob",
      timeout: 120000,
    });
    return res.data;
  },
};
