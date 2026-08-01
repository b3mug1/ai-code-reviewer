"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft, FileText, Filter, Bug,
  XCircle, CheckCircle2, RotateCcw,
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
  info:     { color: "#00e5ff", bg: "rgba(0,229,255,0.07)"  },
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

  const loadReview = async () => {
    try {
      const data = await reviewsApi.get(id);
      setReview(data);
      if (data.status === "completed" || data.total_findings > 0) {
        const fData = await reviewsApi.getFindings(id, {
          severity: selectedSeverity.length ? selectedSeverity : undefined,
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

  useEffect(() => { if (id) loadReview(); }, [id, selectedSeverity]);

  // Real-time polling
  useEffect(() => {
    if (!review || (review.status !== "running" && review.status !== "pending")) return;
    const interval = setInterval(async () => {
      try {
        const prog = await reviewsApi.getProgress(id);
        setReview((prev) => prev ? { ...prev, ...prog } : null);
        if (prog.status === "completed" || prog.status === "failed") {
          clearInterval(interval);
          loadReview();
        }
      } catch {}
    }, 2000);
    return () => clearInterval(interval);
  }, [id, review?.status]);

  const toggleSeverity = (sev: string) =>
    setSelectedSeverity((prev) =>
      prev.includes(sev) ? prev.filter((s) => s !== sev) : [...prev, sev]
    );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div
          className="w-10 h-10 rounded-full border-2 animate-spin"
          style={{ borderColor: "rgba(0,229,255,0.15)", borderTopColor: "#00e5ff" }}
        />
      </div>
    );
  }

  if (!review) return null;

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
            <span
              className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-lg font-bold tracking-wider"
              style={{ background: "rgba(0,229,255,0.08)", color: "#00e5ff", border: "1px solid rgba(0,229,255,0.2)" }}
            >
              {review.model_used}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Scope: {review.scope}{review.target_path ? ` (${review.target_path})` : ""}
          </p>
        </div>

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
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
            >
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Bug className="w-4 h-4" style={{ color: "#00e5ff" }} />
                Findings &amp; Code Issues
                <span
                  className="text-xs font-bold px-2 py-0.5 rounded-lg ml-1"
                  style={{ background: "rgba(0,229,255,0.08)", color: "#00e5ff" }}
                >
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
                      className="text-[10px] px-3 py-1 rounded-lg uppercase tracking-wider font-bold transition-all duration-200"
                      style={{
                        background: active ? bg : "rgba(255,255,255,0.03)",
                        color: active ? color : "rgba(255,255,255,0.35)",
                        border: active ? `1px solid ${color}44` : "1px solid rgba(255,255,255,0.07)",
                        boxShadow: active ? `0 0 12px ${color}30` : "none",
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
              <div
                className="rounded-xl p-10 text-center"
                style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}
              >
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
