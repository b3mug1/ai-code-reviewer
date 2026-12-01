import Link from "next/link";
import { Terminal, ShieldAlert, CheckCircle2, Sparkles } from "lucide-react";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[minmax(440px,48%)_1fr]">
      {/* Left showcase: grounded in AI code review */}
      <aside className="relative hidden min-h-screen flex-col justify-between overflow-hidden border-r border-white/10 bg-[#090B10] p-10 text-[#EDF0F7] lg:flex xl:p-14">
        {/* Subtle architectural dot grid & radial glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage: "radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-[#3B82F6]/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-[#14B8A6]/10 blur-3xl"
        />

        <Link href="/" className="relative z-10 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#3B82F6] text-white shadow-lg shadow-[#3B82F6]/25">
            <Terminal className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">TokenHarbor</span>
        </Link>

        <div className="relative z-10 my-auto max-w-lg space-y-8">
          <div>
            <h2 className="font-display text-3xl font-semibold leading-[1.15] tracking-tight xl:text-4xl">
              Static rigor meets AI reasoning across every commit.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#94A3B8]">
              Inspect security vulnerabilities, architectural hotspots, and complexity regressions in a single focused workspace.
            </p>
          </div>

          {/* Authentic Code-Inspection Preview */}
          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#10131C]/90 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs text-[#94A3B8]">
              <span className="font-mono">src/repositories/finding_repo.py</span>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#14B8A6]/15 px-2 py-0.5 font-mono text-[11px] text-[#2DD4BF]">
                <Sparkles className="h-3 w-3" />
                Analyzed
              </span>
            </div>
            <div className="space-y-1 p-4 font-mono text-xs leading-relaxed">
              <div className="flex gap-4 text-[#64748B]">
                <span>12</span>
                <span className="text-[#CBD5E1]">def search_findings(self, query: str):</span>
              </div>
              <div className="flex gap-4 rounded bg-red-500/10 px-1 text-[#64748B]">
                <span className="text-red-400">13</span>
                <span className="text-red-200">
                  &nbsp;&nbsp;return stmt.where(Finding.title.ilike(f&quot;%&#123;query&#125;%&quot;))
                </span>
              </div>
              <div className="mt-3 rounded-lg border border-red-500/25 bg-red-500/[0.07] p-3 font-sans">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-red-400">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Unescaped ILIKE wildcard
                  </span>
                  <span className="font-mono text-[11px] text-[#94A3B8]">96% confidence</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                  Escape <code className="font-mono text-red-300">%</code> and{" "}
                  <code className="font-mono text-red-300">_</code> before interpolating user input into pattern queries.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#2DD4BF]" />
            OpenAI-compatible Token Harbor runtime
          </span>
          <span className="font-mono">v2.0</span>
        </div>
      </aside>

      {/* Right form surface */}
      <main className="flex min-h-screen flex-col px-6 py-8 sm:px-10 lg:px-14">
        <Link
          href="/"
          className="mb-12 flex items-center gap-2 text-sm font-semibold text-foreground lg:hidden"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Terminal className="h-4 w-4" />
          </span>
          <span className="font-display">TokenHarbor</span>
        </Link>

        <div className="mx-auto my-auto w-full max-w-[400px] py-8">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-7 border-t border-border pt-6 text-sm text-muted-foreground">
            {footer}
          </div>
        </div>

        <p className="pt-8 text-center text-xs text-muted-foreground">
          TokenHarbor Code Intelligence
        </p>
      </main>
    </div>
  );
}
