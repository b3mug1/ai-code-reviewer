"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft, FileText, Filter, Bug,
  XCircle, CheckCircle2,
} from "lucide-react";
import { reviewsApi } from "@/lib/api/reviews";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { FindingCard } from "@/components/review/FindingCard";
import { ReviewProgress } from "@/components/review/ReviewProgress";
import { ReportExporter } from "@/components/review/ReportExporter";
import type { Review, Finding, FindingStats } from "@/types";
import toast from "react-hot-toast";

const SEV_COLORS: Record<string, { color: string; bg: string }> = {
  critical: { color: "#ef4444", bg: "rgba(239,68,68,0.08)"  },
  high:     { color: "#f97316", bg: "rgba(249,115,22,0.08)" },
  medium:   { color: "#f59e0b", bg: "rgba(245,158,11,0.08)" },
  low:      { color: "#22c55e", bg: "rgba(34,197,94,0.08)"  },
  info:     { color: "#256b89", bg: "rgba(37,107,137,0.09)"  },
};

export default function ReviewDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [review, setReview]                   = useState<Review | null>(null);
  const [findings, setFindings]               = useState<Finding[]>([]);
  const [stats, setStats]                     = useState<FindingStats | null>(null);
  const [selectedSeverity, setSelectedSeverity] = useState<string[]>([]);
  const [loading, setLoading]                 = useState(true);
  const [cancelling, setCancelling]           = useState(false);
  const findingsReqRef                        = useRef(0);
  const reviewStatus = review?.status;

  const loadFindings = useCallback(async (severities: string[]) => {
    const reqId = ++findingsReqRef.current;
    try {
      const fData = await reviewsApi.getFindings(id, {
        severity: severities.length ? severities : undefined,
        size: 200,
      });
      if (reqId === findingsReqRef.current) {
        setFindings(fData.items);
        setStats(fData.stats);
      }
    } catch {
      if (reqId === findingsReqRef.current) {
        toast.error("Failed to load findings");
      }
    }
  }, [id]);

  const loadReview = useCallback(async () => {
    try {
      const data = await reviewsApi.get(id);
      setReview(data);
    } catch {
      toast.error("Failed to load review details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { if (id) void loadReview(); }, [id, loadReview]);

  useEffect(() => {
    if (id && review && (review.status === "completed" || review.total_findings > 0)) {
      void loadFindings(selectedSeverity);
    }
  }, [id, review?.status, review?.total_findings, selectedSeverity, loadFindings]);

  // Real-time polling
  useEffect(() => {
    if (reviewStatus !== "running" && reviewStatus !== "pending") return;
    const interval = setInterval(async () => {
      try {
        const prog = await reviewsApi.getProgress(id);
        setReview((prev) => prev ? { ...prev, ...prog } : null);
        if (prog.status === "completed" || prog.status === "failed" || prog.status === "cancelled") {
          clearInterval(interval);
          void loadReview();
        }
      } catch {
        clearInterval(interval);
        toast.error("Review progress unavailable");
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [id, reviewStatus, loadReview]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await reviewsApi.cancel(id);
      toast.success("Review cancelled");
      void loadReview();
    } catch {
      toast.error("Failed to cancel review");
    } finally {
      setCancelling(false);
    }
  };

  const toggleSeverity = (sev: string) =>
    setSelectedSeverity((prev) =>
      prev.includes(sev) ? prev.filter((s) => s !== sev) : [...prev, sev]
    );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
      </div>
    );
  }

  if (!review) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <p className="text-sm text-muted-foreground">Review not found or failed to load.</p>
        <button
          type="button"
          onClick={() => router.push("/reviews")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Reviews
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">

      {/* ── Back ── */}
      <button
        onClick={() => router.push("/reviews")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors group"
      >
        <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
        Back to Reviews
      </button>

      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="neu-card rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold gradient-text">AI Code Review</h1>
            <span className="rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
              {review.model_used}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Scope: {review.scope}{review.target_path ? ` (${review.target_path})` : ""}
          </p>
        </div>

        {(review.status === "running" || review.status === "pending") && (
          <button
            type="button"
            disabled={cancelling}
            onClick={handleCancel}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border border-destructive/30 text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" />
            {cancelling ? "Cancelling..." : "Cancel Review"}
          </button>
        )}

        {review.status === "completed" && (
          <div className="flex items-center gap-3">
            <Link
              href={`/reviews/${id}/report`}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all btn-gradient"
            >
              <FileText className="w-3.5 h-3.5" />
              Full Report
            </Link>
            <ReportExporter reviewId={id} />
          </div>
        )}
      </motion.div>

      {/* ── Progress ── */}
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

      {/* ── Cancelled ── */}
      {review.status === "cancelled" && (
        <div className="p-4 rounded-xl text-sm border border-border bg-muted/40">
          <p className="font-bold flex items-center gap-2 text-muted-foreground">
            <XCircle className="w-4 h-4" /> Analysis Cancelled
          </p>
          <p className="text-xs mt-1 text-muted-foreground">
            This review was cancelled before completion.
          </p>
        </div>
      )}

      {/* ── Failed ── */}
      {review.status === "failed" && (
        <div
          className="p-4 rounded-xl text-sm"
          style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)" }}
        >
          <p className="font-bold flex items-center gap-2 text-red-400">
            <XCircle className="w-4 h-4" /> Analysis Failed
          </p>
          <p className="text-xs mt-1 text-muted-foreground">{review.error_message}</p>
        </div>
      )}

      {/* ── Completed: Scores + Findings ── */}
      {review.status === "completed" && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
            <StatsCards review={review} />
          </motion.div>

          {/* Severity filters + findings */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-4"
          >
            {/* Filter header */}
            <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-center">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Bug className="h-4 w-4 text-primary" />
                Findings &amp; Code Issues
                <span className="ml-1 rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                  {stats?.total || findings.length}
                </span>
              </h3>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Filter className="w-3 h-3" /> Filter:
                </span>
                {["critical", "high", "medium", "low", "info"].map((sev) => {
                  const active = selectedSeverity.includes(sev);
                  const { color, bg } = SEV_COLORS[sev];
                  const count = stats?.by_severity?.[sev] || 0;
                  return (
                    <button
                      key={sev}
                      onClick={() => toggleSeverity(sev)}
                      className="rounded-lg border border-border bg-card px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground transition-colors"
                      style={{
                        background: active ? bg : undefined,
                        color: active ? color : undefined,
                        borderColor: active ? `${color}44` : undefined,
                      }}
                    >
                      {sev} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Findings list */}
            {findings.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-10 text-center">
                <CheckCircle2 className="w-10 h-10 mx-auto mb-3" style={{ color: "#10b981" }} />
                <p className="text-sm font-semibold text-foreground">No findings match the selected filters.</p>
                <p className="text-xs text-muted-foreground mt-1">Try removing a filter to see more results.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {findings.map((f, i) => (
                  <FindingCard key={f.id} finding={f} index={i} />
                ))}
              </div>
            )}
          </motion.div>
        </>
      )}
    </div>
  );
}
