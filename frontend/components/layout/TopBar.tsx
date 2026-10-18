"use client";

import { useTheme } from "next-themes";
import { Menu, Moon, Search, Sun } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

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
  const pathname = usePathname();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center gap-4 border-b border-border bg-background/95 px-5 backdrop-blur-md sm:px-8">
      <button onClick={onMenu} aria-label="Open navigation" className="rounded-lg p-2 text-foreground hover:bg-muted lg:hidden">
        <Menu className="h-5 w-5" />
      </button>
      <div className="min-w-0 flex-1">
        {breadcrumbs ? (
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 overflow-hidden text-sm">
            {breadcrumbs.map((crumb, index) => (
              <span key={index} className="flex min-w-0 items-center gap-2">
                {index > 0 && <span className="text-muted-foreground">/</span>}
                {crumb.href ? (
                  <button onClick={() => router.push(crumb.href!)} className="truncate text-muted-foreground hover:text-primary">{crumb.label}</button>
                ) : (
                  <span className="truncate font-semibold text-foreground">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        ) : (
          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] font-semibold uppercase tracking-[.18em] text-muted-foreground sm:inline">Workspace</span>
            <span className="hidden h-4 w-px bg-border sm:inline" />
            <span className="truncate text-sm font-semibold text-foreground">{title || sectionName(pathname)}</span>
          </div>
        )}
      </div>
      <button onClick={() => router.push("/search")} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground">
        <Search className="h-4 w-4" />
        <span className="hidden sm:inline">Search workspace</span>
      </button>
      <button
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        aria-label={resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        className="rounded-lg border border-border bg-card p-2 text-muted-foreground transition-colors hover:text-foreground"
      >
        {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    </header>
  );
}
