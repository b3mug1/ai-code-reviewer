"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Menu, Moon, Search, Sun, Plus } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";

interface TopBarProps {
  title?: string;
  breadcrumbs?: { label: string; href?: string }[];
  onMenu?: () => void;
}

function sectionName(pathname: string) {
  if (pathname === "/") return "Overview";
  const section = pathname.split("/").filter(Boolean)[0] || "Overview";
  return section.charAt(0).toUpperCase() + section.slice(1);
}

export function TopBar({ title, breadcrumbs, onMenu }: TopBarProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 !rounded-none !border-x-0 !border-t-0 px-5 sm:px-8">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open navigation"
        className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        {breadcrumbs ? (
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 overflow-hidden text-sm">
            {breadcrumbs.map((crumb, index) => (
              <span key={index} className="flex min-w-0 items-center gap-2">
                {index > 0 && <span className="text-muted-foreground/60">/</span>}
                {crumb.href ? (
                  <button
                    type="button"
                    onClick={() => router.push(crumb.href!)}
                    className="truncate text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span className="truncate font-medium text-foreground">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        ) : (
          <span className="truncate font-display text-sm font-semibold text-foreground">
            {title || sectionName(pathname)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => router.push("/search")}
          className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search</span>
        </button>

        <Link
          href="/projects/new"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
        >
          <Plus className="h-3.5 w-3.5" />
          New project
        </Link>

        <button
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
          className="rounded-lg border border-border bg-card p-2 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
