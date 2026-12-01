"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight, ChevronDown, Folder, FolderOpen, File
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getLanguageColor } from "@/lib/utils";
import type { FileTreeNode } from "@/types";

interface FileTreeProps {
  nodes: FileTreeNode[];
  selectedId?: string;
  onFileSelect?: (node: FileTreeNode) => void;
  depth?: number;
}

const LANGUAGE_ICONS: Record<string, string> = {
  python: "🐍", javascript: "JS", typescript: "TS",
  java: "☕", go: "🐹", csharp: "C#", cpp: "C++",
  php: "🐘", rust: "🦀", kotlin: "K", ruby: "💎",
  swift: "🦅", html: "🌐", css: "🎨", json: "{}",
  yaml: "⚙️", markdown: "📝", sql: "🗄️", bash: "💻",
};

function FileNode({
  node,
  depth,
  selectedId,
  onFileSelect,
}: {
  node: FileTreeNode;
  depth: number;
  selectedId?: string;
  onFileSelect?: (node: FileTreeNode) => void;
}) {
  const [open, setOpen] = useState(depth < 2);
  const isFolder = node.type === "folder";
  const isSelected = node.id === selectedId;
  const langIcon = node.language ? LANGUAGE_ICONS[node.language] : null;

  return (
    <div>
      <motion.div
        role="button"
        tabIndex={0}
        aria-expanded={isFolder ? open : undefined}
        whileHover={{ x: 2 }}
        onClick={() => {
          if (isFolder) setOpen(!open);
          else onFileSelect?.(node);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (isFolder) setOpen((prev) => !prev);
            else onFileSelect?.(node);
          }
        }}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        className={cn(
          "flex items-center gap-1.5 py-1 pr-3 rounded-md cursor-pointer text-sm select-none transition-colors",
          isSelected
            ? "bg-primary/15 text-primary"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
      >
        {/* Toggle arrow */}
        {isFolder ? (
          <span className="w-3.5 h-3.5 flex-shrink-0 text-muted-foreground">
            {open ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </span>
        ) : (
          <span className="w-3.5" />
        )}

        {/* Icon */}
        {isFolder ? (
          open ? (
            <FolderOpen className="w-4 h-4 text-yellow-400 flex-shrink-0" />
          ) : (
            <Folder className="w-4 h-4 text-yellow-400 flex-shrink-0" />
          )
        ) : langIcon ? (
          <span className="text-xs font-mono w-4 flex-shrink-0 text-center leading-none" style={{
            color: node.language ? getLanguageColor(node.language) : undefined
          }}>
            {langIcon}
          </span>
        ) : (
          <File className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        )}

        {/* Name */}
        <span className="truncate text-xs">{node.name}</span>

        {/* Size indicator */}
        {!isFolder && node.size_bytes && (
          <span className="ml-auto text-[10px] text-muted-foreground/60 flex-shrink-0">
            {node.line_count}L
          </span>
        )}
      </motion.div>

      {/* Children */}
      {isFolder && open && node.children && (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.15 }}
          >
            <FileTree
              nodes={node.children}
              selectedId={selectedId}
              onFileSelect={onFileSelect}
              depth={depth + 1}
            />
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

export function FileTree({ nodes, selectedId, onFileSelect, depth = 0 }: FileTreeProps) {
  return (
    <div>
      {nodes.map((node) => (
        <FileNode
          key={node.id}
          node={node}
          depth={depth}
          selectedId={selectedId}
          onFileSelect={onFileSelect}
        />
      ))}
    </div>
  );
}
