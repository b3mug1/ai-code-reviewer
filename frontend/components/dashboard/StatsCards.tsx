"use client";

import { motion } from "framer-motion";
import { cn, getScoreColor, getScoreBg, scoreLabel } from "@/lib/utils";
import {
  Shield, Zap, Building2, Wrench, GitMerge, BookOpen,
  Bug, AlertTriangle, TrendingUp, Clock, FileCode2, Target
} from "lucide-react";

interface StatCard {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  trend?: { value: number; label: string };
}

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
    started_at: string | null;
    completed_at: string | null;
  } | null;
}

function ScoreCard({
  title,
  score,
  icon: Icon,
  delay = 0,
}: {
  title: string;
  score: number | null;
  icon: React.ElementType;
  delay?: number;
}) {
  const s = score ?? 0;
  const color = getScoreColor(s);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="bg-card rounded-xl border border-border p-5 hover:shadow-lg transition-all duration-300 hover:border-primary/30 group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center bg-primary/10 group-hover:bg-primary/20 transition-colors")}>
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <div className="text-right">
          <div className={cn("text-2xl font-bold", color)}>
            {score !== null ? `${Math.round(s)}` : "—"}
          </div>
          <div className="text-xs text-muted-foreground">/100</div>
        </div>
      </div>

      {/* Score bar */}
      <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-3">
        <motion.div
          className={cn("h-full rounded-full", getScoreBg(s))}
          initial={{ width: 0 }}
          animate={{ width: `${s}%` }}
          transition={{ delay: delay + 0.2, duration: 0.6, ease: "easeOut" }}
        />
      </div>

      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className={cn("text-xs mt-0.5", color)}>{scoreLabel(s)}</p>
    </motion.div>
  );
}

export function StatsCards({ review }: StatsCardsProps) {
  const scoreItems = [
    { title: "Security", score: review?.security_score ?? null, icon: Shield, delay: 0 },
    { title: "Performance", score: review?.performance_score ?? null, icon: Zap, delay: 0.05 },
    { title: "Architecture", score: review?.architecture_score ?? null, icon: Building2, delay: 0.1 },
    { title: "Maintainability", score: review?.maintainability_score ?? null, icon: Wrench, delay: 0.15 },
    { title: "Complexity", score: review?.complexity_score ?? null, icon: GitMerge, delay: 0.2 },
    { title: "Documentation", score: review?.documentation_score ?? null, icon: BookOpen, delay: 0.25 },
  ];

  return (
    <div className="space-y-6">
      {/* Overall score hero */}
      {review?.overall_score !== null && review?.overall_score !== undefined && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl border border-primary/20 p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Overall Score</p>
              <div className="flex items-end gap-2">
                <span className={cn("text-5xl font-bold", getScoreColor(review.overall_score))}>
                  {Math.round(review.overall_score)}
                </span>
                <span className="text-2xl text-muted-foreground mb-1">/100</span>
              </div>
              <p className={cn("text-sm font-medium mt-1", getScoreColor(review.overall_score))}>
                {scoreLabel(review.overall_score)}
              </p>
            </div>
            <div className="text-right space-y-3">
              <div className="flex items-center gap-2 justify-end">
                <Bug className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-foreground font-medium">{review.total_findings} findings</span>
              </div>
              <div className="flex items-center gap-2 justify-end">
                <FileCode2 className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-foreground font-medium">{review.files_analyzed} files</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Score grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {scoreItems.map((item) => (
          <ScoreCard key={item.title} {...item} />
        ))}
      </div>
    </div>
  );
}
