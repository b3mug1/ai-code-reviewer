"use client";

import { CheckCircle2, Clock, XCircle, Loader2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReviewProgress as ReviewProgressData, ReviewStatus } from "@/types";

const statusConfig: Record<
  ReviewStatus,
  {
    label: string;
    color: string;
    icon: React.ElementType;
    bgColor: string;
  }
> = {
  pending: {
    label: "Queued",
    color: "text-sky-500",
    icon: Clock,
    bgColor: "bg-sky-500/10",
  },
  running: {
    label: "Analyzing",
    color: "text-primary",
    icon: Loader2,
    bgColor: "bg-primary/10",
  },
  completed: {
    label: "Completed",
    color: "text-emerald-500",
    icon: CheckCircle2,
    bgColor: "bg-emerald-500/10",
  },
  failed: {
    label: "Failed",
    color: "text-red-500",
    icon: XCircle,
    bgColor: "bg-red-500/10",
  },
  cancelled: {
    label: "Cancelled",
    color: "text-muted-foreground",
    icon: AlertTriangle,
    bgColor: "bg-muted",
  },
};

interface ReviewProgressProps {
  progress: ReviewProgressData;
  compact?: boolean;
}

export function ReviewProgress({ progress, compact = false }: ReviewProgressProps) {
  const config = statusConfig[progress.status];
  const Icon = config.icon;
  const isRunning = progress.status === "running" || progress.status === "pending";

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <Icon
          className={cn(
            "h-4 w-4",
            config.color,
            progress.status === "running" && "animate-spin"
          )}
        />
        <span className={cn("text-sm font-medium", config.color)}>{config.label}</span>
        {isRunning && (
          <span className="font-mono text-xs text-muted-foreground">{progress.progress}%</span>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-5 flex items-center gap-4">
        <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl", config.bgColor)}>
          <Icon
            className={cn(
              "h-5 w-5",
              config.color,
              progress.status === "running" && "animate-spin"
            )}
          />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-base font-semibold text-foreground">
            Analysis {config.label}
          </h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {progress.progress_message || `${progress.progress}% complete`}
          </p>
        </div>
        <div className="text-right">
          <p className={cn("font-display text-2xl font-bold tabular-nums", config.color)}>
            {progress.progress}%
          </p>
        </div>
      </div>

      {/* Progress Track */}
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
          style={{ width: `${Math.max(0, Math.min(100, progress.progress))}%` }}
        />
      </div>

      <div className="mt-4 flex items-center justify-between font-mono text-xs text-muted-foreground">
        <span>{progress.files_analyzed} files analyzed</span>
        <span>{progress.total_findings} findings detected</span>
      </div>
    </div>
  );
}
