"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, FolderGit2, Search, Settings,
  GitBranch, Activity, LogOut, Anchor, ArrowUpRight, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/stores/auth";
import { AIProviderStatus } from "@/components/common/AIProviderStatus";

const navItems = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderGit2 },
  { href: "/repositories", label: "Repositories", icon: GitBranch },
  { href: "/reviews", label: "Reviews", icon: Activity },
  { href: "/search", label: "Search", icon: Search },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ open = false, onClose }: { open?: boolean; onClose?: () => void }) {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    onClose?.();
    router.push("/login");
  };

  return (
    <>
      {open && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#172a2b] text-[#edf0e8] transition-transform duration-200 lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <Link href="/" onClick={onClose} className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#92ceb8] text-[#17332f]">
              <Anchor className="h-5 w-5" strokeWidth={2.3} />
            </span>
            <span className="leading-tight">
              <strong className="block text-[17px] font-semibold tracking-tight">TokenHarbor</strong>
              <span className="block text-[10px] uppercase tracking-[.22em] text-[#9fb5ad]">Code intelligence</span>
            </span>
          </Link>
          <button aria-label="Close navigation" onClick={onClose} className="rounded-lg p-2 text-[#9fb5ad] hover:bg-white/10 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 pt-7">
          <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[.2em] text-[#78938b]">Workspace</p>
          <nav className="space-y-1">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link key={href} href={href} onClick={onClose} className={cn("nav-link", active && "active")} aria-current={active ? "page" : undefined}>
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  <span>{label}</span>
                  {active && <ArrowUpRight className="ml-auto h-3.5 w-3.5 opacity-60" />}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto space-y-4 px-4 pb-5">
          <div className="rounded-xl border border-white/10 bg-white/[.045] p-3.5">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-[#89a89d]">AI connection</p>
            <AIProviderStatus compact />
          </div>
          <div className="border-t border-white/10 pt-4">
            <div className="flex items-center gap-3 px-1">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#31504a] text-sm font-semibold text-[#d4efe1]">
                {user?.email?.[0]?.toUpperCase() || "U"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user?.full_name || user?.email || "User"}</p>
                <p className="truncate text-[11px] text-[#9fb5ad]">{user?.email}</p>
              </div>
              <button onClick={handleLogout} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-[#9fb5ad] transition-colors hover:bg-white/10 hover:text-white">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
