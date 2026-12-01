"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FolderGit2, Plus, Trash2, Calendar } from "lucide-react";
import { projectsApi } from "@/lib/api/projects";
import type { Project } from "@/types";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProjects = useCallback(async () => {
    try {
      const res = await projectsApi.list();
      setProjects(res.items);
    } catch {
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirm("Are you sure you want to delete this project and all its repositories?")) return;
    try {
      await projectsApi.delete(id);
      toast.success("Project deleted");
      loadProjects();
    } catch {
      toast.error("Failed to delete project");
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
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Projects</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Group and organize source code repositories
          </p>
        </div>
        <Link
          href="/projects/new"
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          Create Project
        </Link>
      </div>

      {projects.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <FolderGit2 className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-base font-semibold text-foreground">No Projects Yet</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            Create a project to start analyzing repositories using Token Harbor models.
          </p>
          <Link
            href="/projects/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-xl hover:bg-primary/90 transition-all mt-4"
          >
            <Plus className="w-4 h-4" />
            Create First Project
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((proj) => (
            <div
              key={proj.id}
              className="bg-card border border-border rounded-xl p-5 hover:border-primary/40 hover:shadow-lg transition-all duration-200 group flex flex-col justify-between h-full"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <Link
                    href={`/projects/${proj.id}`}
                    className="text-base font-semibold text-foreground group-hover:text-primary transition-colors flex-1 truncate"
                  >
                    {proj.name}
                  </Link>
                  <button
                    type="button"
                    aria-label={`Delete project ${proj.name}`}
                    onClick={(e) => handleDelete(proj.id, e)}
                    className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors opacity-60 group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <Link href={`/projects/${proj.id}`} className="block">
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-4">
                    {proj.description || "No description provided."}
                  </p>
                </Link>
              </div>

              <Link
                href={`/projects/${proj.id}`}
                className="flex items-center justify-between pt-4 border-t border-border/50 text-xs text-muted-foreground"
              >
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDate(proj.created_at)}
                </span>
                <span className="font-medium text-foreground bg-muted px-2 py-0.5 rounded-md">
                  {proj.repository_count} repo{proj.repository_count !== 1 ? "s" : ""}
                </span>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
