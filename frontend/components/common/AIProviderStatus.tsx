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
      setStatus({ available: false, provider: "Token Harbor", default_model: "", models: [], error: "Could not reach the AI provider." });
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
        <div className={cn("w-2 h-2 rounded-full", loading ? "bg-yellow-400 animate-pulse" : status?.available ? "bg-green-400" : "bg-red-400")} />
        <span className="text-xs text-muted-foreground">
          {loading ? "Checking AI provider..." : status?.available ? `Token Harbor · ${status.models.length} models` : "Token Harbor unavailable"}
        </span>
        <button onClick={fetchStatus} aria-label="Refresh AI provider status" className="ml-auto text-muted-foreground hover:text-foreground">
          <RefreshCw className={cn("w-3 h-3", loading && "animate-spin")} />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center", status?.available ? "bg-green-500/10" : "bg-red-500/10")}>
          <Cpu className={cn("w-5 h-5", status?.available ? "text-green-500" : "text-red-500")} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">Token Harbor</p>
          <p className="text-xs text-muted-foreground">OpenAI-compatible AI API</p>
        </div>
        {status?.available ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <XCircle className="w-5 h-5 text-red-500" />}
      </div>
      {status?.available ? (
        <p className="mt-3 pt-3 border-t border-border text-xs text-muted-foreground">
          {status.models.length} model{status.models.length === 1 ? "" : "s"} available to the configured API key
        </p>
      ) : (
        <p className="mt-3 pt-3 border-t border-border text-xs text-red-400">{status?.error || "Checking connection..."}</p>
      )}
    </div>
  );
}
