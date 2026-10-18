import Link from "next/link";
import { Anchor, Check, ArrowUpRight } from "lucide-react";

export function AuthShell({
  eyebrow, title, description, children, footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[minmax(380px,45%)_1fr]">
      <aside className="relative hidden min-h-screen flex-col overflow-hidden bg-[#172a2b] p-10 text-[#edf0e8] lg:flex xl:p-14">
        <Link href="/" className="relative z-10 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#92ceb8] text-[#17332f]"><Anchor className="h-5 w-5" strokeWidth={2.3} /></span>
          <span className="text-lg font-semibold tracking-tight">TokenHarbor</span>
        </Link>
        <div className="relative z-10 my-auto max-w-lg">
          <p className="mb-6 text-xs font-semibold uppercase tracking-[.22em] text-[#92ceb8]">Code intelligence platform</p>
          <h2 className="text-4xl font-semibold leading-[1.12] tracking-tight xl:text-5xl">
            Better code starts with a clearer view.
          </h2>
          <p className="mt-6 max-w-md text-base leading-7 text-[#b5c7bf]">
            Bring your repositories together. Understand quality, security, and the next best step in one focused workspace.
          </p>
          <div className="mt-10 space-y-4 border-t border-white/15 pt-8 text-sm text-[#d3dfd6]">
            {["Review code with AI", "Prioritize findings", "Track project health"].map((item) => (
              <div key={item} className="flex items-center gap-3"><Check className="h-4 w-4 text-[#92ceb8]" />{item}</div>
            ))}
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-2 text-xs text-[#90aaa0]">
          Powered by Token Harbor <ArrowUpRight className="h-3.5 w-3.5" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -bottom-56 -right-36 h-[650px] w-[650px] rounded-full border border-white/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-20 h-[500px] w-[500px] rounded-full border border-white/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 right-0 h-[350px] w-[350px] rounded-full border border-white/10" />
      </aside>
      <main className="flex min-h-screen flex-col px-6 py-8 sm:px-10 lg:px-14">
        <Link href="/" className="mb-14 flex items-center gap-2 text-sm font-semibold text-foreground lg:hidden">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Anchor className="h-4 w-4" /></span>
          TokenHarbor
        </Link>
        <div className="mx-auto my-auto w-full max-w-[430px] py-8">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[.2em] text-primary">{eyebrow}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{title}</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
          <div className="mt-9">{children}</div>
          <div className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">{footer}</div>
        </div>
        <p className="pt-10 text-center text-[11px] text-muted-foreground">Secure workspace for code review</p>
      </main>
    </div>
  );
}
