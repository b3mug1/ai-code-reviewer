"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FolderGit2,
  Activity,
  Plus,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Files,
  ChevronRight,
} from "lucide-react";
import { projectsApi } from "@/lib/api/projects";
import { reviewsApi } from "@/lib/api/reviews";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { ScoreChart } from "@/components/dashboard/ScoreChart";
import type { Project, Review, FindingStats } from "@/types";
import { formatRelativeTime } from "@/lib/utils";
import toast from "react-hot-toast";

const statusMeta: Record<
  string,
  { label: string; icon: React.ElementType; className: string }
> = {
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  running: {
    label: "Running",
    icon: Activity,
    className: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  pending: {
    label: "Pending",
    icon: Clock3,
    className: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  failed: {
    label: "Failed",
    icon: AlertCircle,
    className: "bg-red-500/10 text-red-600 dark:text-red-400",
  },
  cancelled: {
    label: "Cancelled",
    icon: AlertCircle,
    className: "bg-muted text-muted-foreground",
  },
};

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectCount, setProjectCount] = useState(0);
  const [recentReviews, setRecentReviews] = useState<Review[]>([]);
  const [latestReview, setLatestReview] = useState<Review | null>(null);
  const [findingStats, setFindingStats] = useState<FindingStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [projectResult, reviews] = await Promise.all([
          projectsApi.list(1, 5),
          reviewsApi.list({ page: 1, size: 5 }),
        ]);
        setProjects(projectResult.items);
        setProjectCount(projectResult.total);
        setRecentReviews(reviews);
        const completed = reviews.find((review) => review.status === "completed");
        if (completed) {
          setLatestReview(completed);
          const findings = await reviewsApi.getFindings(completed.id, { size: 1 });
          setFindingStats(findings.stats);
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
      <div className="mx-auto max-w-7xl space-y-5" aria-label="Loading dashboard">
        <div className="h-24 animate-pulse rounded-xl bg-muted" />
        <div className="h-24 animate-pulse rounded-xl bg-muted" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  const activeReviews = recentReviews.filter(
    (review) => review.status === "running" || review.status === "pending"
  ).length;

  const telemetryItems = [
    { label: "Projects", value: projectCount, note: "Active workspaces" },
    { label: "Recent reviews", value: recentReviews.length, note: "Latest runs" },
    { label: "In progress", value: activeReviews, note: "Queued or running" },
    {
      label: "Latest score",
      value:
        latestReview?.overall_score == null
          ? "—"
          : `${Math.round(latestReview.overall_score)}`,
      note: "Out of 100",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Codebase health & reviews
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor repository quality, security findings, and active AI analyses.
          </p>
        </div>
        <Link
          href="/projects/new"
          className="btn-gradient inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium"
        >
          <Plus className="h-4 w-4" />
          New project
        </Link>
      </div>

      {/* Unified Telemetry Strip */}
      <section
        aria-label="Workspace telemetry"
        className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-4 lg:divide-y-0"
      >
        {telemetryItems.map(({ label, value, note }) => (
          <div key={label} className="p-5">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums tracking-tight text-foreground">
              {value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{note}</p>
          </div>
        ))}
      </section>

      {/* Main Split: Recent Reviews + Projects */}
      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-foreground">
                Recent reviews
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Latest analysis runs across your repositories
              </p>
            </div>
            <Link
              href="/reviews"
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          {recentReviews.length ? (
            <div className="divide-y divide-border">
              {recentReviews.map((review) => {
                const meta = statusMeta[review.status] || statusMeta.pending;
                const StatusIcon = meta.icon;
                return (
                  <Link
                    key={review.id}
                    href={`/reviews/${review.id}`}
                    className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-muted/50"
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.className}`}
                    >
                      <StatusIcon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {review.summary || `Review ${review.id.slice(0, 8)}`}
                      </span>
                      <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-mono text-[11px]">{review.model_used}</span>
                        <span>{formatRelativeTime(review.created_at)}</span>
                      </span>
                    </span>
                    {review.overall_score != null && (
                      <span className="hidden rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-medium text-foreground sm:inline">
                        {Math.round(review.overall_score)}/100
                      </span>
                    )}
                    <span
                      className={`hidden rounded-md px-2 py-0.5 text-[11px] font-medium sm:inline ${meta.className}`}
                    >
                      {meta.label}
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <Files className="mx-auto mb-3 h-7 w-7 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">No reviews yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Upload a repository or connect GitHub to run your first analysis.
              </p>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-foreground">
                Projects
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Your active codebases
              </p>
            </div>
            <Link
              href="/projects"
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          {projects.length ? (
            <div className="divide-y divide-border">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-muted/50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FolderGit2 className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {project.name}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {project.description || "No description"}
                    </span>
                  </span>
                  <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {project.repository_count}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <FolderGit2 className="mx-auto mb-3 h-7 w-7 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">No projects yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Create a project to organize your repositories.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Latest completed review breakdown */}
      {latestReview && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-foreground">
              Latest completed review
            </h2>
            <Link
              href={`/reviews/${latestReview.id}`}
              className="text-xs font-medium text-primary hover:underline"
            >
              Open full review
            </Link>
          </div>
          <StatsCards review={latestReview} />
          <ScoreChart review={latestReview} findingStats={findingStats} />
        </section>
      )}
    </div>
  );
}
