"use client";

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  Legend,
} from "recharts";
import type { FindingStats, Review } from "@/types";

interface ScoreChartProps {
  review?: Review | null;
  findingStats?: FindingStats | null;
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#10b981",
  info: "#38bdf8",
};

export function ScoreChart({ review, findingStats }: ScoreChartProps) {
  if (!review) return null;

  const radarData = [
    { subject: "Security", score: review.security_score ?? 0 },
    { subject: "Performance", score: review.performance_score ?? 0 },
    { subject: "Architecture", score: review.architecture_score ?? 0 },
    { subject: "Maintainability", score: review.maintainability_score ?? 0 },
    { subject: "Complexity", score: review.complexity_score ?? 0 },
    { subject: "Documentation", score: review.documentation_score ?? 0 },
  ];

  const pieData = findingStats
    ? Object.entries(findingStats.by_severity)
        .filter(([, v]) => v > 0)
        .map(([name, value]) => ({ name, value }))
    : [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Radar chart */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-foreground">
            Quality profile
          </h3>
          <span className="font-mono text-[11px] text-muted-foreground">6 dimensions</span>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <RadarChart data={radarData}>
            <PolarGrid stroke="hsl(var(--border))" />
            <PolarAngleAxis
              dataKey="subject"
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            />
            <Radar
              name="Score"
              dataKey="score"
              stroke="hsl(var(--primary))"
              fill="hsl(var(--primary))"
              fillOpacity={0.18}
              strokeWidth={2}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Severity breakdown */}
      {pieData.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-foreground">
              Findings by severity
            </h3>
            <span className="font-mono text-[11px] text-muted-foreground">
              {findingStats?.total ?? 0} total
            </span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={86}
                paddingAngle={3}
                dataKey="value"
              >
                {pieData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={SEVERITY_COLORS[entry.name] || "#64748b"}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "hsl(var(--foreground))",
                }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: "12px" }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
