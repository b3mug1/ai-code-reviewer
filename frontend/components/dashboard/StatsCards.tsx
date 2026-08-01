"use client";

import { motion } from "framer-motion";
import { cn, getScoreColor, getScoreBg, scoreLabel } from "@/lib/utils";
import {
  Shield, Zap, Building2, Wrench, GitMerge, BookOpen,
  Bug, AlertTriangle, TrendingUp, Clock, FileCode2, Target
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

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
      className="neu-card p-5 hover:-translate-y-1 transition-all duration-300 group flex items-center gap-4"
    >
      <div className="relative w-16 h-16 flex-shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={[
                { value: s },
                { value: 100 - s }
              ]}
              cx="50%"
              cy="50%"
              innerRadius="70%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              dataKey="value"
              stroke="none"
            >
              <Cell fill={s > 80 ? "#22c55e" : s > 60 ? "#eab308" : "#ef4444"} />
              <Cell fill="var(--muted)" opacity={0.2} />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center flex-col">
          <span className="text-sm font-bold text-foreground">{score !== null ? Math.round(s) : "-"}</span>
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-6 h-6 rounded-md flex items-center justify-center bg-primary/10 text-primary">
            <Icon className="w-3.5 h-3.5" />
          </div>
          <p className="text-sm font-semibold text-foreground truncate">{title}</p>
        </div>
        <p className={cn("text-xs font-medium", color)}>{scoreLabel(s)}</p>
      </div>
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
          className="neu-card p-8 flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div className="flex items-center gap-8">
            <div className="relative w-32 h-32 neu-circle p-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { value: review.overall_score },
                      { value: 100 - review.overall_score }
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius="75%"
                    outerRadius="100%"
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    stroke="none"
                  >
                    <Cell fill={review.overall_score > 80 ? "#22c55e" : review.overall_score > 60 ? "#eab308" : "#ef4444"} />
                    <Cell fill="var(--muted)" opacity={0.2} />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={cn("text-3xl font-bold", getScoreColor(review.overall_score))}>
                  {Math.round(review.overall_score)}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Score</span>
              </div>
            </div>

            <div>
              <p className="text-sm text-muted-foreground mb-1 font-medium uppercase tracking-wider">Overall Health</p>
              <p className={cn("text-lg font-bold mt-1", getScoreColor(review.overall_score))}>
                {scoreLabel(review.overall_score)}
              </p>
            </div>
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
