"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FolderGit2, GitBranch, Activity, ShieldAlert,
  Plus, ArrowRight, Play, CheckCircle2, Clock, AlertTriangle, Bug
} from "lucide-react";
import { projectsApi } from "@/lib/api/projects";
import { reviewsApi } from "@/lib/api/reviews";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { ScoreChart } from "@/components/dashboard/ScoreChart";
import { ReviewProgress } from "@/components/review/ReviewProgress";
import type { Project, Review, FindingStats } from "@/types";
import { formatRelativeTime, getScoreColor, scoreLabel } from "@/lib/utils";
import toast from "react-hot-toast";

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [recentReviews, setRecentReviews] = useState<Review[]>([]);
  const [latestReview, setLatestReview] = useState<Review | null>(null);
  const [findingStats, setFindingStats] = useState<FindingStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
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
          const findingsData = await reviewsApi.getFindings(completed.id, { size: 1 });
          setFindingStats(findingsData.stats);
        }
      } catch (err) {
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Welcome & Action Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border rounded-2xl p-6 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time local repository quality and security metrics
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/projects/new"
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground text-sm font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            New Project
          </Link>
        </div>
      </div>

      {/* Metrics & Overview */}
      <StatsCards review={latestReview} />

      {/* Charts */}
      <ScoreChart review={latestReview} findingStats={findingStats} />

      {/* Recent Reviews & Projects Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Reviews */}
        <div className="bg-card rounded-xl border border-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              Recent Reviews
            </h3>
            <Link
              href="/reviews"
              className="text-xs text-primary font-medium hover:underline flex items-center gap-1"
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentReviews.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No reviews run yet. Upload a repository to get started.
            </p>
          ) : (
            <div className="space-y-3">
              {recentReviews.map((rev) => (
                <Link key={rev.id} href={`/reviews/${rev.id}`}>
                  <div className="p-3.5 rounded-xl border border-border/60 hover:border-primary/40 bg-muted/20 hover:bg-muted/40 transition-all flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-mono text-xs font-bold">
                        {rev.model_used.split(":")[0].substring(0, 4)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {rev.summary || `Review #${rev.id.substring(0, 8)}`}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {rev.completed_at ? formatRelativeTime(rev.completed_at) : "In progress"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      {rev.overall_score !== null && (
                        <div className="text-right">
                          <span className={`text-sm font-bold ${getScoreColor(rev.overall_score)}`}>
                            {Math.round(rev.overall_score)}/100
                          </span>
                        </div>
                      )}
                      <span className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground uppercase font-medium">
                        {rev.status}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Projects */}
        <div className="bg-card rounded-xl border border-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-primary" />
              Active Projects
            </h3>
            <Link
              href="/projects"
              className="text-xs text-primary font-medium hover:underline flex items-center gap-1"
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {projects.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No projects created yet. Create one to organize repositories.
            </p>
          ) : (
            <div className="space-y-3">
              {projects.map((proj) => (
                <Link key={proj.id} href={`/projects/${proj.id}`}>
                  <div className="p-3.5 rounded-xl border border-border/60 hover:border-primary/40 bg-muted/20 hover:bg-muted/40 transition-all flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">{proj.name}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {proj.description || "No description"}
                      </p>
                    </div>
                    <span className="text-xs font-medium px-2 py-1 bg-primary/10 text-primary rounded-lg">
                      {proj.repository_count} repo{proj.repository_count !== 1 ? "s" : ""}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
