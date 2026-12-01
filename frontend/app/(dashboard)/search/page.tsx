"use client";

import { Suspense, useCallback, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { FolderGit2, Bug, FileCode } from "lucide-react";
import { searchApi } from "@/lib/api/ai";
import { SearchBar } from "@/components/common/SearchBar";
import type { SearchResult } from "@/types";
import toast from "react-hot-toast";

const SEARCH_SCOPE = ["repositories", "findings", "files"];

function getResultHref(res: SearchResult): string | null {
  if (res.type === "repository") return `/repositories/${res.id}`;
  if (res.type === "finding" && res.meta?.review_id) return `/reviews/${String(res.meta.review_id)}`;
  if (res.type === "file" && res.meta?.repository_id) return `/repositories/${String(res.meta.repository_id)}`;
  return null;
}

function SearchPageContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const performSearch = useCallback(async (searchTerm: string) => {
    if (!searchTerm.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const data = await searchApi.search({
        q: searchTerm,
        scope: SEARCH_SCOPE,
        size: 50,
      });
      setResults(data.results);
    } catch {
      toast.error("Search failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setQuery(initialQ);
    void performSearch(initialQ);
  }, [initialQ, performSearch]);

  const handleSearch = (q: string) => {
    setQuery(q);
    void performSearch(q);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-foreground">Global Search</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Search across repositories, findings, and indexed source files
        </p>
      </div>

      {/* Search Input */}
      <SearchBar initialQuery={query} onSearch={handleSearch} />

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">{results.length} results found</p>
          {results.map((res) => {
            const href = getResultHref(res);
            const cardContent = (
              <>
                <div className="flex items-center gap-2 mb-1">
                  {res.type === "repository" && <FolderGit2 className="w-4 h-4 text-blue-400" />}
                  {res.type === "finding" && <Bug className="w-4 h-4 text-red-400" />}
                  {res.type === "file" && <FileCode className="w-4 h-4 text-green-400" />}
                  <span className="text-xs font-mono uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-semibold">
                    {res.type}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-foreground">{res.title}</h4>
                {res.description && (
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {res.description}
                  </p>
                )}
              </>
            );
            return href ? (
              <Link
                key={`${res.type}-${res.id}`}
                href={href}
                className="block bg-card border border-border rounded-xl p-4 hover:border-primary/40 transition-colors"
              >
                {cardContent}
              </Link>
            ) : (
              <div
                key={`${res.type}-${res.id}`}
                className="bg-card border border-border rounded-xl p-4"
              >
                {cardContent}
              </div>
            );
          })}
        </div>
      ) : query ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center text-muted-foreground">
          No matches found for &quot;{query}&quot;.
        </div>
      ) : null}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
