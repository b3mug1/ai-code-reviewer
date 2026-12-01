"use client";

import { scoreLabel } from "@/lib/utils";
import {
  Shield,
  Zap,
  Building2,
  Wrench,
  GitMerge,
  BookOpen,
  Bug,
  FileCode2,
} from "lucide-react";

interface StatsCardsProps {
  review?: {
    overall_score: number | null;
    security_score: number | null;
    performance_score: number | null;
    architecture_score: number | null;
    maintainability_score: number | null;
    complexity_score: number | null;
    documentation_score: number | null;
    total_findings: number;
    files_analyzed: number;
  } | null;
}

function scoreTone(score: number) {
  if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 60) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

function strokeTone(score: number) {
  if (score >= 80) return "#10b981";
  if (score >= 60) return "#f59e0b";
  return "#ef4444";
}

function barTone(score: number) {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 60) return "bg-amber-500";
  return "bg-red-500";
}

export function StatsCards({ review }: StatsCardsProps) {
  if (!review) return null;

  const scores = [
    { label: "Security", value: review.security_score, icon: Shield },
    { label: "Performance", value: review.performance_score, icon: Zap },
    { label: "Architecture", value: review.architecture_score, icon: Building2 },
    { label: "Maintainability", value: review.maintainability_score, icon: Wrench },
    { label: "Complexity", value: review.complexity_score, icon: GitMerge },
    { label: "Documentation", value: review.documentation_score, icon: BookOpen },
  ];

  const overall = review.overall_score;
  const clamped = overall == null ? 0 : Math.max(0, Math.min(100, overall));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      {/* Radial Health Gauge */}
      <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">Overall health</span>
          <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
            {overall == null ? "Pending" : scoreLabel(overall)}
          </span>
        </div>

        <div className="my-5 flex items-center gap-5">
          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 104 104" aria-hidden="true">
              <circle
                cx="52"
                cy="52"
                r={radius}
                fill="none"
                stroke="hsl(var(--muted))"
                strokeWidth="8"
              />
              {overall != null && (
                <circle
                  cx="52"
                  cy="52"
                  r={radius}
                  fill="none"
                  stroke={strokeTone(overall)}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  className="transition-all duration-700"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`font-display text-3xl font-bold tabular-nums tracking-tight ${
                  overall == null ? "text-muted-foreground" : scoreTone(overall)
                }`}
              >
                {overall == null ? "—" : Math.round(overall)}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">/ 100</span>
            </div>
          </div>

          <div className="space-y-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Bug className="h-3.5 w-3.5 text-primary" />
              <span className="font-mono font-medium text-foreground">
                {review.total_findings}
              </span>
              <span>findings</span>
            </div>
            <div className="flex items-center gap-2">
              <FileCode2 className="h-3.5 w-3.5 text-primary" />
              <span className="font-mono font-medium text-foreground">
                {review.files_analyzed}
              </span>
              <span>files</span>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Dimension Matrix */}
      <div className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-3">
        {scores.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between gap-2 text-muted-foreground">
              <span className="truncate text-xs font-medium">{label}</span>
              <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
            </div>
            <div className="mt-4">
              <p
                className={`font-display text-2xl font-semibold tabular-nums ${
                  value == null ? "text-muted-foreground" : scoreTone(value)
                }`}
              >
                {value == null ? "—" : Math.round(value)}
              </p>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    value == null ? "bg-muted-foreground/30" : barTone(value)
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
