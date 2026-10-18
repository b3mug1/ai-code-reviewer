"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FolderGit2, Activity, Plus, ArrowUpRight, ArrowRight,
  CheckCircle2, Clock3, AlertCircle, Files, ShieldCheck,
} from "lucide-react";
import { projectsApi } from "@/lib/api/projects";
import { reviewsApi } from "@/lib/api/reviews";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { ScoreChart } from "@/components/dashboard/ScoreChart";
import type { Project, Review, FindingStats } from "@/types";
import { formatRelativeTime } from "@/lib/utils";
import toast from "react-hot-toast";

const statusMeta: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  completed: { label: "Completed", icon: CheckCircle2, className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  running: { label: "Running", icon: Activity, className: "bg-sky-500/10 text-sky-700 dark:text-sky-300" },
  pending: { label: "Pending", icon: Clock3, className: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  failed: { label: "Failed", icon: AlertCircle, className: "bg-red-500/10 text-red-700 dark:text-red-300" },
  cancelled: { label: "Cancelled", icon: AlertCircle, className: "bg-muted text-muted-foreground" },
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
    return <div className="mx-auto max-w-7xl space-y-5" aria-label="Loading dashboard">
      <div className="h-32 animate-pulse rounded-xl bg-muted" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-xl bg-muted" />)}</div>
    </div>;
  }

  const activeReviews = recentReviews.filter((review) => review.status === "running" || review.status === "pending").length;
  const metricCards = [
    { label: "Projects", value: projectCount, icon: FolderGit2, note: "In your workspace" },
    { label: "Recent reviews", value: recentReviews.length, icon: Activity, note: "Latest activity" },
    { label: "In progress", value: activeReviews, icon: Clock3, note: "Running or queued" },
    { label: "Latest score", value: latestReview?.overall_score == null ? "—" : Math.round(latestReview.overall_score), icon: ShieldCheck, note: "Out of 100" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col gap-6 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[.2em] text-primary">Workspace overview</p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-[38px]">Your code, clearly reviewed.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Follow project health, review activity, and the issues that need your attention.
          </p>
        </div>
        <Link href="/projects/new" className="btn-gradient inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New project
        </Link>
      </div>

      <section aria-label="Workspace metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metricCards.map(({ label, value, icon: Icon, note }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">{label}</p>
              <Icon className="h-4 w-4 text-primary" strokeWidth={1.8} />
            </div>
            <p className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">{value}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <section className="rounded-xl border border-border bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-base font-semibold">Recent reviews</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Latest analysis across your repositories</p>
            </div>
            <Link href="/reviews" className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">View all <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </div>
          {recentReviews.length ? (
            <div className="divide-y divide-border">
              {recentReviews.map((review) => {
                const meta = statusMeta[review.status] || statusMeta.pending;
                const StatusIcon = meta.icon;
                return (
                  <Link key={review.id} href={`/reviews/${review.id}`} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/60">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${meta.className}`}><StatusIcon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{review.summary || `Review ${review.id.slice(0, 8)}`}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">{formatRelativeTime(review.created_at)}</span>
                    </span>
                    <span className={`hidden rounded-md px-2 py-1 text-[11px] font-medium sm:block ${meta.className}`}>{meta.label}</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <Files className="mx-auto mb-3 h-7 w-7 text-primary" />
              <p className="text-sm font-medium">No reviews yet</p>
              <p className="mt-1 text-xs text-muted-foreground">Add a repository to start your first analysis.</p>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-base font-semibold">Projects</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Repositories in one place</p>
            </div>
            <Link href="/projects" className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">View all <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </div>
          {projects.length ? (
            <div className="divide-y divide-border">
              {projects.map((project) => (
                <Link key={project.id} href={`/projects/${project.id}`} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/60">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FolderGit2 className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{project.name}</span>
                    <span className="mt-1 block truncate text-xs text-muted-foreground">{project.description || "No description"}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">{project.repository_count} repos</span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <FolderGit2 className="mx-auto mb-3 h-7 w-7 text-primary" />
              <p className="text-sm font-medium">Your workspace is ready</p>
              <p className="mt-1 text-xs text-muted-foreground">Create a project to organize your code.</p>
            </div>
          )}
        </section>
      </div>

      {latestReview && (
        <section className="space-y-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-primary">Latest completed review</p>
            <h2 className="mt-1 text-xl font-semibold">Code health</h2>
          </div>
          <StatsCards review={latestReview} />
          <ScoreChart review={latestReview} findingStats={findingStats} />
        </section>
      )}
    </div>
  );
}
