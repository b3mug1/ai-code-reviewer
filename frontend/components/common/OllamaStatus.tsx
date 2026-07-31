"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Cpu, CheckCircle2, XCircle, ChevronDown, RefreshCw } from "lucide-react";
import { ollamaApi } from "@/lib/api/ollama";
import type { OllamaStatus } from "@/types";
import { cn } from "@/lib/utils";

interface OllamaStatusProps {
  compact?: boolean;
}

export function OllamaStatus({ compact = false }: OllamaStatusProps) {
  const [status, setStatus] = useState<OllamaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const data = await ollamaApi.getStatus();
      setStatus(data);
    } catch {
      setStatus({
        available: false,
        base_url: "http://localhost:11434",
        models: [],
        error: "Ollama is not installed.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  if (compact) {
    return (
      <div
        className="flex items-center gap-2 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div
          className={cn(
            "w-2 h-2 rounded-full",
            loading ? "bg-yellow-400 animate-pulse" :
            status?.available ? "bg-green-400" : "bg-red-400"
          )}
        />
        <span className="text-xs text-muted-foreground">
          {loading ? "Connecting..." :
           status?.available
             ? `Ollama • ${status.models.length} model${status.models.length !== 1 ? "s" : ""}`
             : "Ollama offline"}
        </span>
        <button
          onClick={(e) => { e.stopPropagation(); fetchStatus(); }}
          className="ml-auto text-muted-foreground hover:text-foreground"
        >
          <RefreshCw className={cn("w-3 h-3", loading && "animate-spin")} />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <div className={cn(
          "w-9 h-9 rounded-lg flex items-center justify-center",
          status?.available ? "bg-green-500/10" : "bg-red-500/10"
        )}>
          <Cpu className={cn(
            "w-5 h-5",
            status?.available ? "text-green-500" : "text-red-500"
          )} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">Ollama AI</p>
          <p className="text-xs text-muted-foreground">{status?.base_url}</p>
        </div>
        {status?.available ? (
          <CheckCircle2 className="w-5 h-5 text-green-500" />
        ) : (
          <XCircle className="w-5 h-5 text-red-500" />
        )}
      </div>

      {status?.available && status.models.length > 0 && (
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground mb-2">
            {status.models.length} installed model{status.models.length !== 1 ? "s" : ""}
          </p>
          <div className="space-y-1">
            {status.models.slice(0, 3).map((m) => (
              <div key={m.name} className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span className="text-xs font-mono text-foreground">{m.name}</span>
              </div>
            ))}
            {status.models.length > 3 && (
              <p className="text-xs text-muted-foreground">
                +{status.models.length - 3} more
              </p>
            )}
          </div>
        </div>
      )}

      {!status?.available && status?.error && (
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-xs text-red-400">{status.error}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Install Ollama from{" "}
            <a href="https://ollama.ai" target="_blank" rel="noreferrer" className="text-primary hover:underline">
              ollama.ai
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
