"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Play, ArrowLeft, FileCode2, RefreshCw } from "lucide-react";
import { repositoriesApi } from "@/lib/api/repositories";
import { reviewsApi } from "@/lib/api/reviews";
import { FileTree } from "@/components/repository/FileTree";
import { CodeViewer } from "@/components/repository/CodeViewer";
import type { Repository, FileTreeNode, FileContent, Finding } from "@/types";
import toast from "react-hot-toast";

function findFirstFileNode(nodes: FileTreeNode[]): FileTreeNode | null {
  for (const node of nodes) {
    if (node.type === "file") return node;
    if (node.children) {
      const found = findFirstFileNode(node.children);
      if (found) return found;
    }
  }
  return null;
}

export default function RepositoryExplorerPage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.id as string;

  const [repository, setRepository] = useState<Repository | null>(null);
  const [treeNodes, setTreeNodes] = useState<FileTreeNode[]>([]);
  const [selectedFile, setSelectedFile] = useState<FileContent | null>(null);
  const [fileFindings, setFileFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingFile, setLoadingFile] = useState(false);

  const handleSelectFile = useCallback(async (node: FileTreeNode) => {
    setLoadingFile(true);
    setFileFindings([]);
    try {
      const content = await repositoriesApi.getFileContent(repoId, node.id);
      setSelectedFile(content);

      const reviews = await reviewsApi.list({ repository_id: repoId, size: 1 });
      if (reviews.length > 0 && reviews[0].status === "completed") {
        const findingsData = await reviewsApi.getFindings(reviews[0].id, {
          file_path: node.path,
          size: 100,
        });
        setFileFindings(findingsData.items);
      }
    } catch {
      toast.error(`Failed to load content for ${node.name}`);
    } finally {
      setLoadingFile(false);
    }
  }, [repoId]);

  useEffect(() => {
    const loadRepo = async () => {
      try {
        const [repo, tree] = await Promise.all([
          repositoriesApi.get(repoId),
          repositoriesApi.getFileTree(repoId),
        ]);
        setRepository(repo);
        setTreeNodes(tree);

        // Auto-select first file if available
        const firstFile = findFirstFileNode(tree);
        if (firstFile) {
          void handleSelectFile(firstFile);
        }
      } catch {
        toast.error("Failed to load repository data");
      } finally {
        setLoading(false);
      }
    };
    if (repoId) void loadRepo();
  }, [repoId, handleSelectFile]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!repository) return null;

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col space-y-3 -m-6 p-6 overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push(`/projects/${repository.project_id}`)}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base font-bold text-foreground flex items-center gap-2">
              {repository.name}
              <span className="text-xs font-mono font-normal uppercase px-2 py-0.5 rounded bg-muted text-muted-foreground">
                {repository.source_type}
              </span>
            </h1>
            <p className="text-xs text-muted-foreground">
              {repository.total_files} files • {selectedFile?.path || "Select a file to view"}
            </p>
          </div>
        </div>

        <Link
          href={`/repositories/${repoId}/review`}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          Run AI Review
        </Link>
      </div>

      {/* VSCode Split Pane Container */}
      <div className="flex-1 flex border border-border rounded-xl bg-card overflow-hidden">
        {/* Left File Tree Sidebar */}
        <div className="w-64 border-r border-border bg-card/50 overflow-y-auto flex-shrink-0">
          <div className="p-3 border-b border-border bg-muted/20">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Explorer
            </span>
          </div>
          <div className="p-2">
            <FileTree
              nodes={treeNodes}
              selectedId={selectedFile?.id}
              onFileSelect={handleSelectFile}
            />
          </div>
        </div>

        {/* Right Code Viewer */}
        <div className="flex-1 flex flex-col min-w-0 bg-background">
          {loadingFile ? (
            <div className="flex-1 flex items-center justify-center">
              <RefreshCw className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : selectedFile ? (
            <CodeViewer file={selectedFile} findings={fileFindings} />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <FileCode2 className="w-12 h-12 mb-2 stroke-[1.5]" />
              <p className="text-sm">Select a file from the explorer to view code</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
