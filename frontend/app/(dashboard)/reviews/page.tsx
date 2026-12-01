"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity } from "lucide-react";
import { reviewsApi } from "@/lib/api/reviews";
import type { Review } from "@/types";
import { formatRelativeTime, getScoreColor } from "@/lib/utils";
import toast from "react-hot-toast";

export default function ReviewsListPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReviews = async () => {
      try {
        const data = await reviewsApi.list({ page: 1, size: 50 });
        setReviews(data);
      } catch {
        toast.error("Failed to load reviews");
      } finally {
        setLoading(false);
      }
    };
    loadReviews();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-foreground">Review History</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          All AI code reviews conducted across your repositories
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-base font-semibold text-foreground">No Reviews Executed</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            Select a repository and launch an AI review to see analysis results here.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="divide-y divide-border">
            {reviews.map((rev) => (
              <Link key={rev.id} href={`/reviews/${rev.id}`}>
                <div className="p-4 hover:bg-muted/30 transition-colors flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      title={rev.model_used}
                      className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center font-mono text-[11px] font-bold text-primary flex-shrink-0 overflow-hidden px-1"
                    >
                      {rev.model_used.split(":")[0].slice(0, 4).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-foreground truncate">
                        {rev.summary || `Review #${rev.id.substring(0, 8)}`}
                      </h4>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                        <span>Model: {rev.model_used}</span>
                        <span>•</span>
                        <span>Scope: {rev.scope}</span>
                        <span>•</span>
                        <span>
                          {rev.completed_at
                            ? formatRelativeTime(rev.completed_at)
                            : "In progress"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 flex-shrink-0">
                    {rev.overall_score !== null && (
                      <div className="text-right">
                        <span className={`text-base font-bold ${getScoreColor(rev.overall_score)}`}>
                          {Math.round(rev.overall_score)}/100
                        </span>
                        <p className="text-[10px] text-muted-foreground">Overall</p>
                      </div>
                    )}

                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider ${
                        rev.status === "completed" ? "bg-green-500/10 text-green-400" :
                        rev.status === "running" ? "bg-yellow-500/10 text-yellow-400" :
                        rev.status === "failed" ? "bg-red-500/10 text-red-400" :
                        "bg-muted text-muted-foreground"
                      }`}
                    >
                      {rev.status}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
