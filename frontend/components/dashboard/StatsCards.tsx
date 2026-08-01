"use client";

import { motion } from "framer-motion";
import { cn, getScoreColor, scoreLabel } from "@/lib/utils";
import {
  Shield, Zap, Building2, Wrench, GitMerge, BookOpen,
  Bug, FileCode2,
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
    started_at: string | null;
    completed_at: string | null;
  } | null;
}

// ── SVG Ring Chart ─────────────────────────────────────────────────
function RingChart({
  value,
  size = 72,
  stroke = 6,
  color,
  glowColor,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color: string;
  glowColor: string;
}) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = ((100 - value) / 100) * circ;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
      {/* Track */}
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={stroke} />
      {/* Progress */}
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.2, ease: "easeOut", delay: 0.1 }}
        style={{ filter: `drop-shadow(0 0 6px ${glowColor})` }}
      />
    </svg>
  );
}

function getScoreRingColor(s: number): { color: string; glow: string } {
  if (s >= 80) return { color: "#10b981", glow: "rgba(16,185,129,0.7)" };
  if (s >= 60) return { color: "#f59e0b", glow: "rgba(245,158,11,0.7)" };
  return { color: "#ef4444", glow: "rgba(239,68,68,0.7)" };
}

// ── Small Score Card ────────────────────────────────────────────────
function ScoreCard({
  title, score, icon: Icon, delay = 0,
}: {
  title: string;
  score: number | null;
  icon: React.ElementType;
  delay?: number;
}) {
  const s = score ?? 0;
  const { color, glow } = getScoreRingColor(s);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: "easeOut" }}
      className="neu-card p-5 flex items-center gap-4 cursor-default"
    >
      {/* Ring */}
      <div className="relative flex-shrink-0">
        <RingChart value={s} size={72} stroke={6} color={color} glowColor={glow} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-sm font-bold leading-none" style={{ color }}>
            {score !== null ? Math.round(s) : "—"}
          </span>
        </div>
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-1">
          <div
            className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0"
            style={{ background: "rgba(0,229,255,0.08)", color: "#00e5ff" }}
          >
            <Icon className="w-3 h-3" />
          </div>
          <p className="text-xs font-semibold text-foreground truncate">{title}</p>
        </div>
        <p className="text-[10px] font-medium" style={{ color }}>{scoreLabel(s)}</p>
      </div>
    </motion.div>
  );
}

// ── Main Export ─────────────────────────────────────────────────────
export function StatsCards({ review }: StatsCardsProps) {
  const scoreItems = [
    { title: "Security", score: review?.security_score ?? null, icon: Shield, delay: 0 },
    { title: "Performance", score: review?.performance_score ?? null, icon: Zap, delay: 0.07 },
    { title: "Architecture", score: review?.architecture_score ?? null, icon: Building2, delay: 0.14 },
    { title: "Maintainability", score: review?.maintainability_score ?? null, icon: Wrench, delay: 0.21 },
    { title: "Complexity", score: review?.complexity_score ?? null, icon: GitMerge, delay: 0.28 },
    { title: "Documentation", score: review?.documentation_score ?? null, icon: BookOpen, delay: 0.35 },
  ];

  const overall = review?.overall_score ?? null;

  return (
    <div className="space-y-6">
      {/* ── Overall Score Hero ── */}
      {overall !== null && overall !== undefined && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="gradient-border-card p-8 flex flex-col md:flex-row items-center gap-8"
          style={{ background: "rgba(0,229,255,0.03)" }}
        >
          {/* Big ring */}
          <div className="relative neu-circle w-40 h-40 flex-shrink-0 flex items-center justify-center">
            <RingChart
              value={overall}
              size={144}
              stroke={8}
              color={getScoreRingColor(overall).color}
              glowColor={getScoreRingColor(overall).glow}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <motion.span
                className="text-4xl font-black leading-none"
                style={{ color: getScoreRingColor(overall).color }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8, duration: 0.4 }}
              >
                {Math.round(overall)}
              </motion.span>
              <span className="text-[9px] uppercase tracking-[0.12em] mt-1" style={{ color: "rgba(255,255,255,0.3)" }}>
                /100
              </span>
            </div>
          </div>

          {/* Labels */}
          <div className="flex-1">
            <p
              className="text-xs uppercase tracking-[0.15em] font-semibold mb-2"
              style={{ color: "rgba(255,255,255,0.3)" }}
            >
              Overall Health Score
            </p>
            <p className="text-2xl font-bold mb-4" style={{ color: getScoreRingColor(overall).color }}>
              {scoreLabel(overall)}
            </p>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Bug className="w-4 h-4" style={{ color: "rgba(255,255,255,0.3)" }} />
                <span className="text-sm font-semibold text-foreground">{review?.total_findings}</span>
                <span className="text-xs text-muted-foreground">findings</span>
              </div>
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4" style={{ color: "rgba(255,255,255,0.3)" }} />
                <span className="text-sm font-semibold text-foreground">{review?.files_analyzed}</span>
                <span className="text-xs text-muted-foreground">files analysed</span>
              </div>
            </div>
          </div>

          {/* Decorative glow */}
          <div
            className="absolute top-0 right-0 w-64 h-64 rounded-full pointer-events-none"
            style={{
              background: `radial-gradient(circle, ${getScoreRingColor(overall).glow.replace("0.7", "0.06")} 0%, transparent 70%)`,
              filter: "blur(40px)",
            }}
          />
        </motion.div>
      )}

      {/* ── Score Grid ── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {scoreItems.map((item) => (
          <ScoreCard key={item.title} {...item} />
        ))}
      </div>
    </div>
  );
}
