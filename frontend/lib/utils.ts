import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNow, format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

export function formatRelativeTime(date: string): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatDate(date: string): string {
  return format(new Date(date), "MMM d, yyyy");
}

export function formatDateTime(date: string): string {
  return format(new Date(date), "MMM d, yyyy HH:mm");
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-green-500";
  if (score >= 60) return "text-yellow-500";
  if (score >= 40) return "text-orange-500";
  return "text-red-500";
}

export function getScoreBg(score: number): string {
  if (score >= 80) return "bg-green-500";
  if (score >= 60) return "bg-yellow-500";
  if (score >= 40) return "bg-orange-500";
  return "bg-red-500";
}

export function getSeverityColor(severity: string): string {
  const map: Record<string, string> = {
    critical: "text-red-500",
    high: "text-orange-500",
    medium: "text-yellow-500",
    low: "text-green-500",
    info: "text-blue-500",
  };
  return map[severity] || "text-muted-foreground";
}

export function getSeverityBg(severity: string): string {
  const map: Record<string, string> = {
    critical: "bg-red-500/10 border-red-500/30",
    high: "bg-orange-500/10 border-orange-500/30",
    medium: "bg-yellow-500/10 border-yellow-500/30",
    low: "bg-green-500/10 border-green-500/30",
    info: "bg-blue-500/10 border-blue-500/30",
  };
  return map[severity] || "bg-muted";
}

export function getCategoryIcon(category: string): string {
  const map: Record<string, string> = {
    bug: "🐛",
    performance: "⚡",
    security: "🔒",
    architecture: "🏗️",
    readability: "📖",
    testing: "🧪",
    documentation: "📝",
    refactoring: "🔧",
    code_smell: "💨",
    duplicate: "📋",
    naming: "🏷️",
    solid: "🧱",
    complexity: "🔀",
    best_practice: "✨",
  };
  return map[category] || "💡";
}

export function getLanguageColor(language: string): string {
  const map: Record<string, string> = {
    python: "#3572A5",
    javascript: "#F7DF1E",
    typescript: "#2B7489",
    java: "#B07219",
    go: "#00ADD8",
    csharp: "#178600",
    cpp: "#F34B7D",
    php: "#4F5D95",
    rust: "#DEA584",
    kotlin: "#A97BFF",
    ruby: "#701516",
    swift: "#F05138",
    scala: "#DC322F",
    bash: "#89E051",
  };
  return map[language.toLowerCase()] || "#8B8B8B";
}

export function truncate(str: string, length: number): string {
  return str.length > length ? str.substring(0, length) + "..." : str;
}

export function scoreLabel(score: number): string {
  if (score >= 90) return "Excellent";
  if (score >= 75) return "Good";
  if (score >= 60) return "Fair";
  if (score >= 40) return "Poor";
  return "Critical";
}
