"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAuthStore } from "@/lib/stores/auth";
import { AuthShell } from "@/components/layout/AuthShell";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/api/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, isLoading } = useAuthStore();
  const router = useRouter();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await login(email, password);
      toast.success("Welcome back!");
      router.push("/");
    } catch (error: unknown) {
      toast.error(apiErrorMessage(error, "Login failed"));
    }
  };

  return (
    <AuthShell eyebrow="Welcome back" title="Sign in to your workspace" description="Pick up where your last review left off."
      footer={<>New to TokenHarbor? <Link href="/register" className="font-semibold text-primary hover:underline">Create an account</Link></>}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="email" className="mb-2 block text-xs font-semibold text-foreground">Email address</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com" className="h-12 w-full rounded-lg border border-input bg-card px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/10" />
        </div>
        <div>
          <label htmlFor="password" className="mb-2 block text-xs font-semibold text-foreground">Password</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password" className="h-12 w-full rounded-lg border border-input bg-card px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/10" />
        </div>
        <button type="submit" disabled={isLoading} className="btn-gradient mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold disabled:opacity-50">
          {isLoading ? "Signing in..." : <>Sign in <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>
    </AuthShell>
  );
}
