"use client";

import { useState } from "react";
import { FileText, FileCode, FileJson, Loader2 } from "lucide-react";
import { reviewsApi } from "@/lib/api/reviews";
import toast from "react-hot-toast";

interface ReportExporterProps {
  reviewId: string;
}

export function ReportExporter({ reviewId }: ReportExporterProps) {
  const [downloading, setDownloading] = useState<string | null>(null);

  const handleDownload = async (format: "pdf" | "markdown" | "json") => {
    setDownloading(format);
    try {
      const blob = await reviewsApi.downloadReport(reviewId, format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const ext =
        format === "pdf" && blob.type.includes("markdown")
          ? "md"
          : format === "markdown"
            ? "md"
            : format;
      link.setAttribute("download", `report_${reviewId}.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Exported report as ${ext.toUpperCase()}`);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()} report`);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => handleDownload("pdf")}
        disabled={!!downloading}
        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors disabled:opacity-50"
      >
        {downloading === "pdf" ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <FileText className="w-3.5 h-3.5 text-red-400" />
        )}
        PDF
      </button>

      <button
        onClick={() => handleDownload("markdown")}
        disabled={!!downloading}
        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors disabled:opacity-50"
      >
        {downloading === "markdown" ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <FileCode className="w-3.5 h-3.5 text-blue-400" />
        )}
        Markdown
      </button>

      <button
        onClick={() => handleDownload("json")}
        disabled={!!downloading}
        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors disabled:opacity-50"
      >
        {downloading === "json" ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <FileJson className="w-3.5 h-3.5 text-yellow-400" />
        )}
        JSON
      </button>
    </div>
  );
}
