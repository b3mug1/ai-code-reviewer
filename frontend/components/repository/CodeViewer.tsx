"use client";

import { useEffect, useMemo, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { oneDark } from "@codemirror/theme-one-dark";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { java } from "@codemirror/lang-java";
import { rust } from "@codemirror/lang-rust";
import { cpp } from "@codemirror/lang-cpp";
import { php } from "@codemirror/lang-php";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { useTheme } from "next-themes";
import { EditorView } from "@codemirror/view";
import type { FileContent, Finding } from "@/types";
import { cn, getSeverityColor } from "@/lib/utils";
import { X, AlertTriangle } from "lucide-react";

interface CodeViewerProps {
  file: FileContent;
  findings?: Finding[];
}

function getLanguageExtension(language: string | null) {
  switch (language?.toLowerCase()) {
    case "python": return [python()];
    case "javascript": return [javascript()];
    case "typescript": return [javascript({ typescript: true })];
    case "java": return [java()];
    case "rust": return [rust()];
    case "cpp": case "c": return [cpp()];
    case "php": return [php()];
    case "css": case "scss": return [css()];
    case "html": return [html()];
    default: return [];
  }
}

export function CodeViewer({ file, findings = [] }: CodeViewerProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const isDark = mounted && resolvedTheme === "dark";
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  const extensions = useMemo(
    () => [
      ...getLanguageExtension(file.language),
      EditorView.lineWrapping,
      EditorView.editable.of(false),
      EditorView.theme({
        "&": { height: "100%", fontSize: "13px" },
        ".cm-gutters": {
          backgroundColor: isDark ? "#0d1017" : "#f8fafc",
          borderRight: `1px solid ${isDark ? "#1c2230" : "#e2e8f0"}`,
          minWidth: "48px",
        },
        ".cm-lineNumbers .cm-gutterElement": {
          color: isDark ? "#4b5563" : "#94a3b8",
          padding: "0 8px",
        },
      }),
    ],
    [file.language, isDark]
  );

  return (
    <div className="relative flex flex-col md:flex-row h-full min-h-0">
      {/* Code area */}
      <div className="flex-1 relative overflow-hidden min-h-[260px]">
        <CodeMirror
          value={file.content}
          height="100%"
          theme={isDark ? oneDark : undefined}
          extensions={extensions}
          basicSetup={{
            lineNumbers: true,
            foldGutter: true,
            highlightActiveLine: true,
          }}
        />
      </div>

      {/* Findings gutter / markers */}
      {findings.length > 0 && (
        <div className="w-full md:w-64 max-h-52 md:max-h-none border-t md:border-t-0 md:border-l border-border bg-card overflow-y-auto flex-shrink-0">
          <div className="p-3 border-b border-border">
            <p className="text-xs font-semibold text-foreground">
              {findings.length} issue{findings.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="p-2 space-y-1.5">
            {findings.map((f) => (
              <button
                type="button"
                key={f.id}
                onClick={() => setSelectedFinding(f === selectedFinding ? null : f)}
                className={cn(
                  "w-full text-left p-2.5 rounded-lg border text-xs transition-all",
                  f === selectedFinding
                    ? "border-primary/50 bg-primary/10"
                    : "border-border hover:border-primary/30 hover:bg-muted/50"
                )}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <AlertTriangle
                    className={cn("w-3 h-3 flex-shrink-0", getSeverityColor(f.severity))}
                  />
                  <span className={cn("font-semibold capitalize", getSeverityColor(f.severity))}>
                    {f.severity}
                  </span>
                  {f.line_start && (
                    <span className="text-muted-foreground ml-auto">L{f.line_start}</span>
                  )}
                </div>
                <p className="text-muted-foreground leading-snug line-clamp-2">
                  {f.title}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Selected finding detail overlay */}
      {selectedFinding && (
        <div
          className={cn(
            "absolute bottom-4 left-4 right-4 bg-card border border-border rounded-xl shadow-2xl p-4 max-h-48 overflow-y-auto z-10",
            findings.length > 0 && "md:right-72"
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <p className={cn("text-sm font-semibold", getSeverityColor(selectedFinding.severity))}>
                {selectedFinding.title}
              </p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                {selectedFinding.suggestion || selectedFinding.description}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close finding details"
              onClick={() => setSelectedFinding(null)}
              className="text-muted-foreground hover:text-foreground flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
