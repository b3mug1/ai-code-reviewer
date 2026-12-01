"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Cpu, RefreshCw, XCircle } from "lucide-react";
import { aiApi } from "@/lib/api/ai";
import type { AIProviderStatus as AIProviderStatusData } from "@/types";
import { cn } from "@/lib/utils";

interface AIProviderStatusProps {
  compact?: boolean;
}

export function AIProviderStatus({ compact = false }: AIProviderStatusProps) {
  const [status, setStatus] = useState<AIProviderStatusData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      setStatus(await aiApi.getStatus());
    } catch {
      setStatus({
        available: false,
        provider: "Token Harbor",
        default_model: "",
        models: [],
        error: "Could not reach the AI provider.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
    const interval = setInterval(fetchStatus, 60000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "h-2 w-2 shrink-0 rounded-full",
            loading
              ? "bg-amber-400 animate-pulse"
              : status?.available
                ? "bg-emerald-400"
                : "bg-red-400"
          )}
        />
        <span className="truncate text-xs text-muted-foreground">
          {loading
            ? "Connecting..."
            : status?.available
              ? `${status.models.length} models ready`
              : "Provider offline"}
        </span>
        <button
          type="button"
          onClick={fetchStatus}
          aria-label="Refresh AI provider status"
          className="ml-auto rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
        >
          <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg",
            status?.available ? "bg-emerald-500/10" : "bg-red-500/10"
          )}
        >
          <Cpu
            className={cn(
              "h-4 w-4",
              status?.available ? "text-emerald-500" : "text-red-500"
            )}
          />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">Token Harbor</p>
          <p className="text-xs text-muted-foreground">OpenAI-compatible AI API</p>
        </div>
        {status?.available ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
        ) : (
          <XCircle className="h-4 w-4 text-red-500" />
        )}
      </div>
      {status?.available ? (
        <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
          {status.models.length} model{status.models.length === 1 ? "" : "s"} available to the configured API key
        </p>
      ) : (
        <p className="mt-3 border-t border-border pt-3 text-xs text-red-400">
          {status?.error || "Checking connection..."}
        </p>
      )}
    </div>
  );
}
