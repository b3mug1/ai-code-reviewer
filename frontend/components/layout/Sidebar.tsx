"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard, FolderGit2, Search, Settings,
  Code2, GitBranch, Activity, LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/stores/auth";
import { useRouter } from "next/navigation";
import { OllamaStatus } from "@/components/common/OllamaStatus";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderGit2 },
  { href: "/repositories", label: "Repositories", icon: GitBranch },
  { href: "/reviews", label: "Reviews", icon: Activity },
  { href: "/search", label: "Search", icon: Search },
  { href: "/settings", label: "Settings", icon: Settings },
];

// SVG dot-grid background
const DOT_GRID_BG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Ccircle cx='1.5' cy='1.5' r='1' fill='rgba(255,255,255,0.05)'/%3E%3C/svg%3E")`;

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <aside
      className="flex flex-col w-64 h-screen fixed left-0 top-0 z-40 overflow-hidden"
      style={{
        background: "rgba(0, 0, 0, 0.97)",
        borderRight: "1px solid rgba(255, 255, 255, 0.06)",
        backgroundImage: DOT_GRID_BG,
      }}
    >
      {/* Ambient top glow */}
      <div
        className="absolute -top-32 -left-16 w-80 h-80 rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(0,229,255,0.06) 0%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />
      {/* Ambient bottom glow */}
      <div
        className="absolute -bottom-20 -right-10 w-56 h-56 rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(124,58,237,0.07) 0%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />

      {/* ── Logo ── */}
      <div
        className="relative flex items-center gap-3 px-5 py-[18px]"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}
      >
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            background: "linear-gradient(135deg, rgba(0,229,255,0.15), rgba(124,58,237,0.15))",
            border: "1px solid rgba(0,229,255,0.35)",
            boxShadow: "0 0 16px rgba(0,229,255,0.2), inset 0 1px 0 rgba(255,255,255,0.1)",
          }}
        >
          <Code2 className="w-4.5 h-4.5" style={{ color: "#00e5ff" }} />
        </div>
        <div>
          <h1 className="text-sm font-bold gradient-text tracking-wide">AI Reviewer</h1>
          <p className="text-[9px] tracking-[0.15em] uppercase" style={{ color: "rgba(255,255,255,0.3)" }}>
            Code Analysis
          </p>
        </div>
      </div>

      {/* ── Ollama status ── */}
      <div className="px-4 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
        <OllamaStatus compact />
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.97 }}
                className={cn("nav-link", isActive && "active")}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="font-medium">{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="nav-active-dot"
                    className="ml-auto w-1.5 h-1.5 rounded-full"
                    style={{
                      background: "#00e5ff",
                      boxShadow: "0 0 8px #00e5ff, 0 0 16px rgba(0,229,255,0.5)",
                    }}
                  />
                )}
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* ── User section ── */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }} className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{
              background: "linear-gradient(135deg, rgba(0,229,255,0.2), rgba(124,58,237,0.2))",
              border: "1px solid rgba(0,229,255,0.25)",
              color: "#00e5ff",
            }}
          >
            {user?.email?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">
              {user?.full_name || user?.email || "User"}
            </p>
            <p className="text-[10px] truncate" style={{ color: "rgba(255,255,255,0.3)" }}>
              {user?.email}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-xl transition-all duration-200 group"
          style={{ color: "rgba(255,255,255,0.35)", background: "rgba(255,255,255,0.02)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = "#ef4444";
            e.currentTarget.style.background = "rgba(239,68,68,0.07)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = "rgba(255,255,255,0.35)";
            e.currentTarget.style.background = "rgba(255,255,255,0.02)";
          }}
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
