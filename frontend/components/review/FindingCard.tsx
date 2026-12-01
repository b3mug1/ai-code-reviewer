"use client";

import { motion } from "framer-motion";
import { cn, getCategoryIcon, truncate } from "@/lib/utils";
import type { Finding } from "@/types";
import { ChevronDown, ChevronUp, FileCode2 } from "lucide-react";
import { useState } from "react";

interface FindingCardProps {
  finding: Finding;
  index?: number;
}

export function SeverityBadge({ severity }: { severity: string }) {
  const colors: Record<string, string> = {
    critical: "bg-red-500/15 text-red-400 border-red-500/30",
    high: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    medium: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
    low: "bg-green-500/15 text-green-400 border-green-500/30",
    info: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border uppercase tracking-wide",
        colors[severity] || "bg-muted text-muted-foreground"
      )}
    >
      {severity}
    </span>
  );
}

export function CategoryBadge({ category }: { category: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-muted-foreground">
      <span>{getCategoryIcon(category)}</span>
      {category.replace(/_/g, " ")}
    </span>
  );
}

export function FindingCard({ finding, index = 0 }: FindingCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.3 }}
      className={cn(
        "rounded-xl border p-4 transition-all duration-200 hover:shadow-md",
        `finding-${finding.severity}`
      )}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        className="flex items-start gap-3 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((prev) => !prev);
          }
        }}
      >
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <SeverityBadge severity={finding.severity} />
            <CategoryBadge category={finding.category} />
            <span className="text-xs text-muted-foreground ml-auto">
              {Math.round(finding.confidence * 100)}% confidence
            </span>
          </div>

          {/* Title */}
          <h4 className="text-sm font-semibold text-foreground">{finding.title}</h4>

          {/* File + line */}
          {finding.file_path && (
            <div className="flex items-center gap-1.5 mt-1">
              <FileCode2 className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
              <span className="text-xs text-muted-foreground font-mono truncate">
                {finding.file_path}
              </span>
              {finding.line_start && (
                <span className="text-xs text-muted-foreground flex-shrink-0">
                  :{finding.line_start}
                  {finding.line_end && finding.line_end !== finding.line_start
                    ? `-${finding.line_end}`
                    : ""}
                </span>
              )}
            </div>
          )}

          {/* Short description */}
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            {expanded ? finding.description : truncate(finding.description, 200)}
          </p>
        </div>

        {/* Expand toggle */}
        <button
          type="button"
          aria-label={expanded ? "Collapse finding details" : "Expand finding details"}
          aria-expanded={expanded}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((prev) => !prev);
          }}
          className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
        >
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Expanded details */}
      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="mt-4 pt-4 border-t border-border/50 space-y-4"
        >
          {finding.why_problem && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                Why it&apos;s a problem
              </p>
              <p className="text-sm text-foreground leading-relaxed">{finding.why_problem}</p>
            </div>
          )}

          {finding.suggestion && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                Suggestion
              </p>
              <p className="text-sm text-foreground leading-relaxed">{finding.suggestion}</p>
            </div>
          )}

          {finding.code_example && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                Code Example
              </p>
              <pre className="text-xs bg-muted/50 dark:bg-muted/20 rounded-lg p-3 overflow-x-auto font-mono leading-relaxed border border-border">
                <code>{finding.code_example}</code>
              </pre>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
