"use client";

import { useTheme } from "next-themes";
import { Moon, Sun, Monitor, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface TopBarProps {
  title?: string;
  breadcrumbs?: { label: string; href?: string }[];
}

export function TopBar({ title, breadcrumbs }: TopBarProps) {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [searchFocused, setSearchFocused] = useState(false);

  const themes = [
    { value: "light", icon: Sun },
    { value: "dark", icon: Moon },
    { value: "system", icon: Monitor },
  ];

  return (
    <header
      className="h-14 flex items-center px-6 gap-4 sticky top-0 z-30"
      style={{
        background: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
        boxShadow: "0 1px 0 0 rgba(0, 229, 255, 0.04)",
      }}
    >
      {/* Gradient accent line */}
      <div
        className="absolute bottom-0 left-0 right-0 h-px pointer-events-none"
        style={{
          background: "linear-gradient(90deg, transparent 0%, rgba(0,229,255,0.3) 30%, rgba(124,58,237,0.3) 70%, transparent 100%)",
          opacity: 0.6,
        }}
      />

      {/* Breadcrumbs / Title */}
      <div className="flex-1">
        {breadcrumbs ? (
          <nav className="flex items-center gap-1.5 text-sm">
            {breadcrumbs.map((crumb, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <span style={{ color: "rgba(255,255,255,0.2)" }}>/</span>}
                {crumb.href ? (
                  <button
                    onClick={() => router.push(crumb.href!)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span className="font-semibold text-foreground">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        ) : (
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        )}
      </div>

      {/* Search button */}
      <button
        onClick={() => router.push("/search")}
        onFocus={() => setSearchFocused(true)}
        onBlur={() => setSearchFocused(false)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-xl border transition-all duration-200"
        style={{
          background: "rgba(255,255,255,0.03)",
          borderColor: searchFocused ? "rgba(0,229,255,0.4)" : "rgba(255,255,255,0.07)",
          color: "rgba(255,255,255,0.45)",
          boxShadow: searchFocused ? "0 0 12px rgba(0,229,255,0.1)" : "none",
        }}
      >
        <Search className="w-3.5 h-3.5" />
        <span className="hidden md:inline text-xs">Search...</span>
        <kbd
          className="hidden md:inline text-[10px] px-1.5 py-0.5 rounded font-mono"
          style={{
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.08)",
            color: "rgba(255,255,255,0.35)",
          }}
        >
          ⌘K
        </kbd>
      </button>

      {/* Theme toggle */}
      <div
        className="flex items-center rounded-xl p-1 gap-0.5"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        {themes.map(({ value, icon: Icon }) => (
          <button
            key={value}
            onClick={() => setTheme(value)}
            className="p-1.5 rounded-lg transition-all duration-200"
            style={
              theme === value
                ? {
                    background: "rgba(0,229,255,0.1)",
                    color: "#00e5ff",
                    boxShadow: "0 0 8px rgba(0,229,255,0.2)",
                  }
                : { color: "rgba(255,255,255,0.3)" }
            }
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}
      </div>
    </header>
  );
}
