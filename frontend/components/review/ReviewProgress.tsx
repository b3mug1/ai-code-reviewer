"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Clock, XCircle, Loader2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReviewProgress, ReviewStatus } from "@/types";

const statusConfig: Record<ReviewStatus, {
  label: string;
  color: string;
  icon: React.ElementType;
  bgColor: string;
}> = {
  pending: {
    label: "Queued",
    color: "text-blue-400",
    icon: Clock,
    bgColor: "bg-blue-500/10",
  },
  running: {
    label: "Analyzing",
    color: "text-yellow-400",
    icon: Loader2,
    bgColor: "bg-yellow-500/10",
  },
  completed: {
    label: "Completed",
    color: "text-green-400",
    icon: CheckCircle2,
    bgColor: "bg-green-500/10",
  },
  failed: {
    label: "Failed",
    color: "text-red-400",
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
  progress: ReviewProgress;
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
          className={cn("w-4 h-4", config.color, progress.status === "running" && "animate-spin")}
        />
        <span className={cn("text-sm font-medium", config.color)}>{config.label}</span>
        {isRunning && (
          <span className="text-xs text-muted-foreground">{progress.progress}%</span>
        )}
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-4 mb-5">
        <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", config.bgColor)}>
          <Icon
            className={cn("w-6 h-6", config.color, progress.status === "running" && "animate-spin")}
          />
        </div>
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Analysis {config.label}
          </h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            {progress.progress_message || `${progress.progress}% complete`}
          </p>
        </div>
        <div className="ml-auto text-right">
          <p className={cn("text-2xl font-bold", config.color)}>{progress.progress}%</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2.5 bg-muted rounded-full overflow-hidden">
        <motion.div
          className={cn(
            "h-full rounded-full transition-all",
            progress.status === "completed" ? "bg-green-500" :
            progress.status === "failed" ? "bg-red-500" :
            progress.status === "cancelled" ? "bg-muted-foreground" :
            "bg-primary"
          )}
          initial={{ width: 0 }}
          animate={{ width: `${progress.progress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mt-5">
        <div className="bg-muted/30 rounded-lg p-3 text-center">
          <p className="text-xl font-bold text-foreground">{progress.files_analyzed}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Files analyzed</p>
        </div>
        <div className="bg-muted/30 rounded-lg p-3 text-center">
          <p className="text-xl font-bold text-foreground">{progress.total_findings}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Issues found</p>
        </div>
      </div>
    </div>
  );
}
