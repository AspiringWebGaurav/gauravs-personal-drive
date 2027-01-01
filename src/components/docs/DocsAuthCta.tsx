"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

export function DocsAuthCta() {
  const { user, loading } = useAuth();
  const isSignedIn = Boolean(user);

  return (
    <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-sm font-semibold text-[var(--fg)]">
          {isSignedIn ? "You're already signed in" : "Ready to open your drive?"}
        </h2>
        <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
          {isSignedIn
            ? "Jump straight back into your files and folders."
            : "Sign in with your verified Google account to continue."}
        </p>
      </div>
      <Link
        href={isSignedIn ? "/dashboard" : "/login"}
        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-5 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90"
        aria-busy={loading}
      >
        <span>{isSignedIn ? "Open Drive" : "Open Sign In"}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
