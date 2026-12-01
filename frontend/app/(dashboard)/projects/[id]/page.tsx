"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { GitBranch, Upload, Github, Trash2, ArrowLeft
} from "lucide-react";
import { projectsApi } from "@/lib/api/projects";
import { repositoriesApi } from "@/lib/api/repositories";
import { UploadZip } from "@/components/repository/UploadZip";
import type { Project, Repository } from "@/types";
import { formatDate, formatBytes } from "@/lib/utils";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/api/client";

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"repos" | "upload" | "github">("repos");

  // GitHub form state
  const [ghUrl, setGhUrl] = useState("");
  const [ghBranch, setGhBranch] = useState("main");
  const [ghName, setGhName] = useState("");
  const [ghLoading, setGhLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [proj, repos] = await Promise.all([
        projectsApi.get(id),
        repositoriesApi.list(id),
      ]);
      setProject(proj);
      setRepositories(repos);
    } catch {
      toast.error("Failed to load project details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) void loadData();
  }, [id, loadData]);

  const handleConnectGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ghUrl.trim() || !ghName.trim()) return;
    setGhLoading(true);

    try {
      await repositoriesApi.connectGithub({
        project_id: id,
        name: ghName.trim(),
        github_url: ghUrl.trim(),
        github_branch: ghBranch.trim() || "main",
      });
      toast.success("GitHub repository connected and indexed!");
      setGhUrl("");
      setGhName("");
      setActiveTab("repos");
      loadData();
    } catch (err: unknown) {
      toast.error(apiErrorMessage(err, "Failed to connect GitHub repository"));
    } finally {
      setGhLoading(false);
    }
  };

  const handleDeleteRepo = async (repoId: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirm("Are you sure you want to delete this repository?")) return;
    try {
      await repositoriesApi.delete(repoId);
      toast.success("Repository deleted");
      loadData();
    } catch {
      toast.error("Failed to delete repository");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <p className="text-sm text-muted-foreground">Project not found or failed to load.</p>
        <button
          type="button"
          onClick={() => router.push("/projects")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <button
        onClick={() => router.push("/projects")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Projects
      </button>

      {/* Header */}
      <div className="bg-card border border-border rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-foreground">{project.name}</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {project.description || "No description provided."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("upload")}
            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-card hover:bg-muted text-foreground transition-all"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload ZIP
          </button>
          <button
            onClick={() => setActiveTab("github")}
            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-card hover:bg-muted text-foreground transition-all"
          >
            <Github className="w-3.5 h-3.5" />
            Connect GitHub
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-border text-sm">
        <button
          onClick={() => setActiveTab("repos")}
          className={`px-4 py-2.5 font-medium border-b-2 transition-colors ${
            activeTab === "repos"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Repositories ({repositories.length})
        </button>
        <button
          onClick={() => setActiveTab("upload")}
          className={`px-4 py-2.5 font-medium border-b-2 transition-colors ${
            activeTab === "upload"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Upload ZIP Archive
        </button>
        <button
          onClick={() => setActiveTab("github")}
          className={`px-4 py-2.5 font-medium border-b-2 transition-colors ${
            activeTab === "github"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Connect GitHub Repo
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === "repos" && (
        <div>
          {repositories.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-12 text-center">
              <GitBranch className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="text-base font-semibold text-foreground">No Repositories</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Upload a ZIP archive or connect a GitHub repository to begin AI analysis.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {repositories.map((repo) => (
                <div
                  key={repo.id}
                  className="bg-card border border-border rounded-xl p-5 hover:border-primary/40 hover:shadow-lg transition-all duration-200 group flex flex-col justify-between h-full relative"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <Link
                        href={`/repositories/${repo.id}`}
                        className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate flex-1"
                      >
                        {repo.name}
                      </Link>
                      <button
                        type="button"
                        aria-label={`Delete repository ${repo.name}`}
                        onClick={(e) => handleDeleteRepo(repo.id, e)}
                        className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors opacity-60 group-hover:opacity-100 focus:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                        <span className="uppercase font-mono text-[10px] px-1.5 py-0.5 rounded bg-muted">
                          {repo.source_type}
                        </span>
                        <span>{repo.total_files} files</span>
                        <span>•</span>
                        <span>{formatBytes(repo.total_size_bytes)}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {formatDate(repo.created_at)}
                      </span>
                      <Link
                        href={`/repositories/${repo.id}`}
                        className="text-primary font-medium flex items-center gap-1 group-hover:translate-x-0.5 transition-transform hover:underline"
                      >
                        Explore & Review →
                      </Link>
                    </div>
                  </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "upload" && (
        <div className="bg-card border border-border rounded-2xl p-6 max-w-xl mx-auto">
          <h3 className="text-base font-semibold text-foreground mb-4">Upload ZIP Archive</h3>
          <UploadZip
            projectId={id}
            onSuccess={() => {
              setActiveTab("repos");
              loadData();
            }}
          />
        </div>
      )}

      {activeTab === "github" && (
        <div className="bg-card border border-border rounded-2xl p-6 max-w-xl mx-auto">
          <h3 className="text-base font-semibold text-foreground mb-4">Connect GitHub Repository</h3>
          <form onSubmit={handleConnectGithub} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                Repository Display Name *
              </label>
              <input
                type="text"
                required
                value={ghName}
                onChange={(e) => setGhName(e.target.value)}
                placeholder="My Open Source Repo"
                className="w-full px-4 py-2.5 bg-muted/30 border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                GitHub Repository URL *
              </label>
              <input
                type="url"
                required
                value={ghUrl}
                onChange={(e) => setGhUrl(e.target.value)}
                placeholder="https://github.com/owner/repository"
                className="w-full px-4 py-2.5 bg-muted/30 border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                Branch (optional)
              </label>
              <input
                type="text"
                value={ghBranch}
                onChange={(e) => setGhBranch(e.target.value)}
                placeholder="main"
                className="w-full px-4 py-2.5 bg-muted/30 border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={ghLoading || !ghUrl.trim() || !ghName.trim()}
              className="w-full py-2.5 bg-primary text-primary-foreground text-sm font-semibold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {ghLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Downloading & Indexing...
                </>
              ) : (
                <>
                  <Github className="w-4 h-4" />
                  Connect & Index
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
