"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAuthStore } from "@/lib/stores/auth";
import { AuthShell } from "@/components/layout/AuthShell";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/api/client";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { register: registerUser, isLoading } = useAuthStore();
  const router = useRouter();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await registerUser(email, password, fullName);
      toast.success("Account created successfully!");
      router.push("/");
    } catch (error: unknown) {
      toast.error(apiErrorMessage(error, "Registration failed"));
    }
  };

  return (
    <AuthShell eyebrow="Get started" title="Create your workspace" description="One place to review repositories and follow code quality."
      footer={<>Already have an account? <Link href="/login" className="font-semibold text-primary hover:underline">Sign in</Link></>}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="fullName" className="mb-2 block text-xs font-semibold text-foreground">Full name</label>
          <input id="fullName" type="text" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)}
            placeholder="Your name" className="h-12 w-full rounded-lg border border-input bg-card px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/10" />
        </div>
        <div>
          <label htmlFor="email" className="mb-2 block text-xs font-semibold text-foreground">Email address</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com" className="h-12 w-full rounded-lg border border-input bg-card px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/10" />
        </div>
        <div>
          <label htmlFor="password" className="mb-2 block text-xs font-semibold text-foreground">Password</label>
          <input id="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters" className="h-12 w-full rounded-lg border border-input bg-card px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/10" />
        </div>
        <button type="submit" disabled={isLoading} className="btn-gradient mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold disabled:opacity-50">
          {isLoading ? "Creating account..." : <>Create account <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>
    </AuthShell>
  );
}
