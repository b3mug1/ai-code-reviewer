"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Play, ArrowLeft, Cpu, AlertTriangle } from "lucide-react";
import { repositoriesApi } from "@/lib/api/repositories";
import { reviewsApi } from "@/lib/api/reviews";
import { settingsApi } from "@/lib/api/ai";
import { aiApi } from "@/lib/api/ai";
import type { Repository, AIModel } from "@/types";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/api/client";

export default function StartReviewPage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.id as string;

  const [repository, setRepository] = useState<Repository | null>(null);
  const [models, setModels] = useState<AIModel[]>([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [scope, setScope] = useState<"full" | "folder" | "file">("full");
  const [targetPath, setTargetPath] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [providerError, setProviderError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const [repo, aiStatus, userSettings] = await Promise.all([
          repositoriesApi.get(repoId),
          aiApi.getStatus(),
          settingsApi.get(),
        ]);
        setRepository(repo);

        if (!aiStatus.available) {
          setProviderError(aiStatus.error || "Token Harbor is unavailable. Check the API key on the server.");
        } else if (aiStatus.models.length === 0) {
          setProviderError("No Token Harbor models are available for this API key.");
        } else {
          setModels(aiStatus.models);
          const preferredModel = userSettings.default_model || aiStatus.default_model;
          setSelectedModel(aiStatus.models.some((model) => model.name === preferredModel)
            ? preferredModel
            : aiStatus.models[0].name);
        }
      } catch {
        toast.error("Failed to initialize review form");
      } finally {
        setLoading(false);
      }
    };
    if (repoId) init();
  }, [repoId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModel) return;
    setSubmitting(true);

    try {
      const review = await reviewsApi.create({
        repository_id: repoId,
        model: selectedModel,
        scope,
        target_path: scope !== "full" ? targetPath.trim() : undefined,
      });
      toast.success("AI Analysis started!");
      router.push(`/reviews/${review.id}`);
    } catch (err: unknown) {
      toast.error(apiErrorMessage(err, "Failed to start review"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back
      </button>

      <div className="bg-card border border-border rounded-2xl p-8 space-y-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <Play className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">Run AI Code Review</h1>
            <p className="text-xs text-muted-foreground">
              Repository: <span className="text-foreground font-semibold">{repository?.name}</span>
            </p>
          </div>
        </div>

        {providerError ? (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 space-y-2">
            <div className="flex items-center gap-2 text-red-400 text-sm font-semibold">
              <AlertTriangle className="w-4 h-4" />
              Token Harbor is unavailable.
            </div>
            <p className="text-xs text-muted-foreground">{providerError}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Model Selection */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                Select Token Harbor Model *
              </label>
              <div className="relative">
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full px-4 py-2.5 bg-muted/30 border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all appearance-none cursor-pointer"
                >
                  {models.map((m) => (
                    <option key={m.name} value={m.name} className="bg-card text-foreground">
                      {m.name}
                    </option>
                  ))}
                </select>
                <Cpu className="absolute right-3.5 top-3 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            {/* Scope Selection */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                Review Scope
              </label>
              <div className="grid grid-cols-3 gap-3">
                {([
                  { value: "full", label: "Full Repository", desc: "Analyze all files" },
                  { value: "folder", label: "Specific Folder", desc: "Target subfolder" },
                  { value: "file", label: "Single File", desc: "Target specific file" },
                ] as const).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setScope(item.value)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      scope === item.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-primary/30 text-muted-foreground"
                    }`}
                  >
                    <p className="text-xs font-semibold text-foreground">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Target Path */}
            {scope !== "full" && (
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                  Target Path (relative to repo root) *
                </label>
                <input
                  type="text"
                  required
                  value={targetPath}
                  onChange={(e) => setTargetPath(e.target.value)}
                  placeholder={scope === "folder" ? "src/controllers" : "src/index.ts"}
                  className="w-full px-4 py-2.5 bg-muted/30 border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-mono"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !selectedModel}
              className="w-full py-3 bg-primary text-primary-foreground text-sm font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Queueing Analysis...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  Start AI Review
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
