"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FolderGit2, GitBranch, Activity, Plus, ArrowRight,
  CheckCircle2, Clock, AlertTriangle, Zap,
} from "lucide-react";
import { projectsApi } from "@/lib/api/projects";
import { reviewsApi } from "@/lib/api/reviews";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { ScoreChart } from "@/components/dashboard/ScoreChart";
import type { Project, Review, FindingStats } from "@/types";
import { formatRelativeTime, getScoreColor, scoreLabel } from "@/lib/utils";
import toast from "react-hot-toast";

const STATUS_STYLES: Record<string, { color: string; bg: string; icon: React.ElementType }> = {
  completed:  { color: "#10b981", bg: "rgba(16,185,129,0.1)",   icon: CheckCircle2 },
  running:    { color: "#00e5ff", bg: "rgba(0,229,255,0.08)",   icon: Zap },
  pending:    { color: "#f59e0b", bg: "rgba(245,158,11,0.08)",  icon: Clock },
  failed:     { color: "#ef4444", bg: "rgba(239,68,68,0.08)",   icon: AlertTriangle },
};

export default function DashboardPage() {
  const [projects, setProjects]           = useState<Project[]>([]);
  const [recentReviews, setRecentReviews] = useState<Review[]>([]);
  const [latestReview, setLatestReview]   = useState<Review | null>(null);
  const [findingStats, setFindingStats]   = useState<FindingStats | null>(null);
  const [loading, setLoading]             = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [projRes, revRes] = await Promise.all([
          projectsApi.list(1, 5),
          reviewsApi.list({ page: 1, size: 5 }),
        ]);
        setProjects(projRes.items);
        setRecentReviews(revRes);
        const completed = revRes.find((r) => r.status === "completed");
        if (completed) {
          setLatestReview(completed);
          const fd = await reviewsApi.getFindings(completed.id, { size: 1 });
          setFindingStats(fd.stats);
        }
      } catch {
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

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

  return (
    <div className="space-y-8 max-w-7xl mx-auto">

      {/* ── Hero Banner ── */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-2xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
        style={{
          background: "linear-gradient(135deg, rgba(0,229,255,0.05) 0%, rgba(124,58,237,0.06) 100%)",
          border: "1px solid rgba(0,229,255,0.12)",
        }}
      >
        {/* Glow orbs */}
        <div className="absolute top-0 right-0 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(0,229,255,0.07) 0%, transparent 70%)", filter: "blur(40px)" }} />
        <div className="absolute bottom-0 left-32 w-48 h-48 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(124,58,237,0.07) 0%, transparent 70%)", filter: "blur(40px)" }} />

        <div className="relative">
          <p className="text-xs uppercase tracking-[0.2em] mb-2 font-semibold" style={{ color: "rgba(0,229,255,0.6)" }}>
            AI Code Intelligence
          </p>
          <h1 className="text-3xl font-black gradient-text">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Real-time security, performance &amp; quality metrics
          </p>
        </div>

        <Link
          href="/projects/new"
          className="relative flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 btn-gradient flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Project
        </Link>
      </motion.div>

      {/* ── Stats / Score Cards ── */}
      <StatsCards review={latestReview} />

      {/* ── Score Chart ── */}
      <ScoreChart review={latestReview} findingStats={findingStats} />

      {/* ── Recent Reviews & Projects ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Recent Reviews */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="neu-card p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Activity className="w-4 h-4" style={{ color: "#00e5ff" }} />
              Recent Reviews
            </h3>
            <Link
              href="/reviews"
              className="text-xs font-semibold flex items-center gap-1 transition-colors hover:opacity-80"
              style={{ color: "#00e5ff" }}
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentReviews.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No reviews yet. Upload a repository to get started.
            </p>
          ) : (
            <div className="space-y-2">
              {recentReviews.map((rev, i) => {
                const st = STATUS_STYLES[rev.status] || STATUS_STYLES.pending;
                const StatusIcon = st.icon;
                return (
                  <Link key={rev.id} href={`/reviews/${rev.id}`}>
                    <motion.div
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                      className="p-3.5 rounded-xl flex items-center justify-between gap-3 transition-all duration-200 group cursor-pointer"
                      style={{
                        background: "rgba(255,255,255,0.02)",
                        border: "1px solid rgba(255,255,255,0.05)",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "rgba(0,229,255,0.03)";
                        e.currentTarget.style.borderColor = "rgba(0,229,255,0.15)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = "rgba(255,255,255,0.02)";
                        e.currentTarget.style.borderColor = "rgba(255,255,255,0.05)";
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background: st.bg }}
                        >
                          <StatusIcon className="w-4 h-4" style={{ color: st.color }} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {rev.summary || `Review #${rev.id.substring(0, 8)}`}
                          </p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {rev.completed_at ? formatRelativeTime(rev.completed_at) : "In progress"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {rev.overall_score !== null && (
                          <span className="text-sm font-bold" style={{ color: st.color }}>
                            {Math.round(rev.overall_score)}
                          </span>
                        )}
                        <span
                          className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-lg"
                          style={{ background: st.bg, color: st.color }}
                        >
                          {rev.status}
                        </span>
                      </div>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Projects */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="neu-card p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <FolderGit2 className="w-4 h-4" style={{ color: "#a78bfa" }} />
              Active Projects
            </h3>
            <Link
              href="/projects"
              className="text-xs font-semibold flex items-center gap-1 transition-colors hover:opacity-80"
              style={{ color: "#a78bfa" }}
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {projects.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No projects yet. Create one to organize repositories.
            </p>
          ) : (
            <div className="space-y-2">
              {projects.map((proj, i) => (
                <Link key={proj.id} href={`/projects/${proj.id}`}>
                  <motion.div
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="p-3.5 rounded-xl flex items-center justify-between transition-all duration-200 group cursor-pointer"
                    style={{
                      background: "rgba(255,255,255,0.02)",
                      border: "1px solid rgba(255,255,255,0.05)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "rgba(167,139,250,0.04)";
                      e.currentTarget.style.borderColor = "rgba(167,139,250,0.2)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "rgba(255,255,255,0.02)";
                      e.currentTarget.style.borderColor = "rgba(255,255,255,0.05)";
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: "rgba(167,139,250,0.1)" }}
                      >
                        <FolderGit2 className="w-4 h-4" style={{ color: "#a78bfa" }} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-foreground truncate">{proj.name}</h4>
                        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                          {proj.description || "No description"}
                        </p>
                      </div>
                    </div>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-lg flex-shrink-0"
                      style={{ background: "rgba(167,139,250,0.1)", color: "#a78bfa" }}
                    >
                      {proj.repository_count} repo{proj.repository_count !== 1 ? "s" : ""}
                    </span>
                  </motion.div>
                </Link>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
