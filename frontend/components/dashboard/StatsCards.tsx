"use client";

import { scoreLabel } from "@/lib/utils";
import { Shield, Zap, Building2, Wrench, GitMerge, BookOpen, Bug, FileCode2 } from "lucide-react";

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
  if (score >= 80) return "text-emerald-700 dark:text-emerald-300";
  if (score >= 60) return "text-amber-700 dark:text-amber-300";
  return "text-red-700 dark:text-red-300";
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

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(250px,.8fr)_2fr]">
      <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-sm">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Overall health score</p>
          <div className="mt-5 flex items-end gap-2">
            <span className={`text-6xl font-semibold leading-none tabular-nums tracking-tight ${overall == null ? "text-muted-foreground" : scoreTone(overall)}`}>
              {overall == null ? "—" : Math.round(overall)}
            </span>
            <span className="pb-1 text-sm text-muted-foreground">/ 100</span>
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">{overall == null ? "Awaiting score" : scoreLabel(overall)}</p>
        </div>
        <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-2"><Bug className="h-3.5 w-3.5 text-primary" />{review.total_findings} findings</span>
          <span className="flex items-center gap-2"><FileCode2 className="h-3.5 w-3.5 text-primary" />{review.files_analyzed} files</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {scores.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Icon className="h-4 w-4" strokeWidth={1.8} />
              <span className="truncate text-xs font-medium">{label}</span>
            </div>
            <p className={`mt-5 text-2xl font-semibold tabular-nums ${value == null ? "text-muted-foreground" : scoreTone(value)}`}>
              {value == null ? "—" : Math.round(value)}
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
