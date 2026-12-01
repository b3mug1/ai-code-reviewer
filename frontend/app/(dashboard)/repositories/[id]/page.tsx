"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  const [mobilePane, setMobilePane] = useState<"files" | "code">("files");
  const fileReqRef = useRef(0);
  const latestCompletedReviewIdRef = useRef<string | null>(null);

  const handleSelectFile = useCallback(async (node: FileTreeNode) => {
    const reqId = ++fileReqRef.current;
    setMobilePane("code");
    setLoadingFile(true);
    setFileFindings([]);
    try {
      const content = await repositoriesApi.getFileContent(repoId, node.id);
      if (reqId !== fileReqRef.current) return;
      setSelectedFile(content);

      let completedReviewId = latestCompletedReviewIdRef.current;
      if (completedReviewId === null) {
        const reviews = await reviewsApi.list({ repository_id: repoId, size: 1 });
        if (reqId !== fileReqRef.current) return;
        completedReviewId =
          reviews.length > 0 && reviews[0].status === "completed" ? reviews[0].id : "";
        latestCompletedReviewIdRef.current = completedReviewId;
      }

      if (completedReviewId) {
        const findingsData = await reviewsApi.getFindings(completedReviewId, {
          file_path: node.path,
          size: 100,
        });
        if (reqId !== fileReqRef.current) return;
        setFileFindings(findingsData.items);
      }
    } catch {
      if (reqId === fileReqRef.current) {
        toast.error(`Failed to load content for ${node.name}`);
      }
    } finally {
      if (reqId === fileReqRef.current) {
        setLoadingFile(false);
      }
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

  if (!repository) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <p className="text-sm text-muted-foreground">Repository not found or failed to load.</p>
        <button
          type="button"
          onClick={() => router.push("/repositories")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Repositories
        </button>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col space-y-3 -mx-5 -my-7 px-5 py-7 sm:-mx-8 sm:-my-9 sm:px-8 sm:py-9 overflow-hidden">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label="Back to project"
            onClick={() => router.push(`/projects/${repository.project_id}`)}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-foreground flex items-center gap-2 truncate">
              <span className="truncate">{repository.name}</span>
              <span className="text-xs font-mono font-normal uppercase px-2 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
                {repository.source_type}
              </span>
            </h1>
            <p className="text-xs text-muted-foreground truncate">
              {repository.total_files} files • {selectedFile?.path || "Select a file to view"}
            </p>
          </div>
        </div>

        <Link
          href={`/repositories/${repoId}/review`}
          className="btn-gradient flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg shrink-0"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          Run AI Review
        </Link>
      </div>

      {/* Mobile Pane Switcher */}
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted/40 p-1 md:hidden flex-shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane("files")}
          className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
            mobilePane === "files"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Files
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("code")}
          className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
            mobilePane === "code"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Code
        </button>
      </div>

      {/* Split Pane Container */}
      <div className="flex-1 flex flex-col md:flex-row border border-border rounded-xl bg-card overflow-hidden min-h-0">
        {/* Left File Tree Sidebar */}
        <div
          className={`${
            mobilePane === "files" ? "flex" : "hidden"
          } md:flex flex-col w-full md:w-64 flex-1 md:flex-initial border-b md:border-b-0 md:border-r border-border bg-card/50 overflow-y-auto flex-shrink-0`}
        >
          <div className="p-3 border-b border-border bg-muted/20">
            <span className="text-xs font-semibold text-muted-foreground">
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
        <div
          className={`${
            mobilePane === "code" ? "flex" : "hidden"
          } md:flex flex-1 flex-col min-w-0 min-h-0 bg-background`}
        >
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
