"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, FileText, Filter, Shield, AlertTriangle, Bug, Zap,
  XCircle, CheckCircle2, RotateCcw
} from "lucide-react";
import { reviewsApi } from "@/lib/api/reviews";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { FindingCard } from "@/components/review/FindingCard";
import { ReviewProgress } from "@/components/review/ReviewProgress";
import { ReportExporter } from "@/components/review/ReportExporter";
import type { Review, Finding, FindingStats } from "@/types";
import toast from "react-hot-toast";

export default function ReviewDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [review, setReview] = useState<Review | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [stats, setStats] = useState<FindingStats | null>(null);
  const [selectedSeverity, setSelectedSeverity] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReview = async () => {
    try {
      const data = await reviewsApi.get(id);
      setReview(data);

      if (data.status === "completed" || data.total_findings > 0) {
        const fData = await reviewsApi.getFindings(id, {
          severity: selectedSeverity.length ? selectedSeverity : undefined,
          category: selectedCategory.length ? selectedCategory : undefined,
          size: 200,
        });
        setFindings(fData.items);
        setStats(fData.stats);
      }
    } catch {
      toast.error("Failed to load review details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadReview();
  }, [id, selectedSeverity, selectedCategory]);

  // Real-time polling while running
  useEffect(() => {
    if (!review || (review.status !== "running" && review.status !== "pending")) return;

    const interval = setInterval(async () => {
      try {
        const prog = await reviewsApi.getProgress(id);
        setReview((prev) => prev ? {
          ...prev,
          status: prog.status,
          progress: prog.progress,
          progress_message: prog.progress_message,
          files_analyzed: prog.files_analyzed,
          total_findings: prog.total_findings,
        } : null);

        if (prog.status === "completed" || prog.status === "failed") {
          clearInterval(interval);
          loadReview();
        }
      } catch {}
    }, 2000);

    return () => clearInterval(interval);
  }, [id, review?.status]);

  const toggleSeverity = (sev: string) => {
    setSelectedSeverity((prev) =>
      prev.includes(sev) ? prev.filter((s) => s !== sev) : [...prev, sev]
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!review) return null;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <button
        onClick={() => router.push("/reviews")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Reviews
      </button>

      {/* Header & Export Actions */}
      <div className="bg-card border border-border rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-foreground">AI Code Review</h1>
            <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-primary/10 text-primary font-semibold">
              {review.model_used}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Scope: {review.scope} {review.target_path ? `(${review.target_path})` : ""}
          </p>
        </div>

        {review.status === "completed" && (
          <div className="flex items-center gap-3">
            <Link
              href={`/reviews/${id}/report`}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
            >
              <FileText className="w-3.5 h-3.5" />
              Full Report
            </Link>
            <ReportExporter reviewId={id} />
          </div>
        )}
      </div>

      {/* Progress banner if active */}
      {(review.status === "running" || review.status === "pending") && (
        <ReviewProgress
          progress={{
            review_id: review.id,
            status: review.status,
            progress: review.progress,
            progress_message: review.progress_message,
            files_analyzed: review.files_analyzed,
            total_findings: review.total_findings,
          }}
        />
      )}

      {/* Failed Banner */}
      {review.status === "failed" && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          <p className="font-semibold flex items-center gap-2">
            <XCircle className="w-4 h-4" /> Analysis Failed
          </p>
          <p className="text-xs mt-1 text-muted-foreground">{review.error_message}</p>
        </div>
      )}

      {/* Scores Grid */}
      {review.status === "completed" && (
        <>
          <StatsCards review={review} />

          {/* Severity Filter & Findings */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Bug className="w-4 h-4 text-primary" />
                Findings & Code Issues ({stats?.total || findings.length})
              </h3>

              {/* Severity filter pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground mr-1 flex items-center gap-1">
                  <Filter className="w-3 h-3" /> Filter:
                </span>
                {["critical", "high", "medium", "low", "info"].map((sev) => {
                  const active = selectedSeverity.includes(sev);
                  const count = stats?.by_severity?.[sev] || 0;
                  return (
                    <button
                      key={sev}
                      onClick={() => toggleSeverity(sev)}
                      className={`text-xs px-2.5 py-1 rounded-lg border uppercase tracking-wider font-semibold transition-all ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {sev} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {findings.length === 0 ? (
              <div className="bg-card border border-border rounded-xl p-8 text-center text-muted-foreground">
                <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="text-sm font-medium">No findings match the selected filters.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {findings.map((f, i) => (
                  <FindingCard key={f.id} finding={f} index={i} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
