"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GitBranch, Calendar, FileCode, Play } from "lucide-react";
import { repositoriesApi } from "@/lib/api/repositories";
import { projectsApi } from "@/lib/api/projects";
import type { Repository, Project } from "@/types";
import { formatDate, formatBytes } from "@/lib/utils";
import toast from "react-hot-toast";

export default function RepositoriesPage() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadRepos = async () => {
      try {
        const projRes = await projectsApi.list(1, 100);
        if (projRes.items.length > 0) {
          const allRepos = await Promise.all(
            projRes.items.map((p) => repositoriesApi.list(p.id))
          );
          setRepositories(allRepos.flat());
        }
      } catch {
        toast.error("Failed to load repositories");
      } finally {
        setLoading(false);
      }
    };
    loadRepos();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-foreground">Repositories</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          All indexed source code repositories across your projects
        </p>
      </div>

      {repositories.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <GitBranch className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-base font-semibold text-foreground">No Repositories Found</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            Go to a project and upload a ZIP archive or connect a GitHub repository.
          </p>
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-xl hover:bg-primary/90 transition-all mt-4"
          >
            View Projects
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {repositories.map((repo) => (
            <div
              key={repo.id}
              className="bg-card border border-border rounded-xl p-5 hover:border-primary/40 hover:shadow-lg transition-all duration-200 group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                    {repo.name}
                  </h3>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-muted text-muted-foreground font-semibold">
                    {repo.source_type}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
                  <span>{repo.total_files} files</span>
                  <span>•</span>
                  <span>{formatBytes(repo.total_size_bytes)}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-border/50 flex items-center justify-between">
                <Link
                  href={`/repositories/${repo.id}`}
                  className="text-xs font-semibold text-foreground hover:text-primary transition-colors flex items-center gap-1"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  Code Viewer
                </Link>

                <Link
                  href={`/repositories/${repo.id}/review`}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 text-xs font-semibold rounded-lg transition-colors"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Run AI Review
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
