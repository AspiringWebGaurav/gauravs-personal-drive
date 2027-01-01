"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CosmicLoginShell } from "@/components/gpd-ui/CosmicLoginShell";

export default function LoggedOutPage() {
  return (
    <CosmicLoginShell badgeLabel="Signed out">
      <div className="space-y-5 text-left">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            You&apos;re signed out
          </h1>
          <p className="text-xs leading-relaxed text-zinc-300">
            Your session has been cleared safely. Sign back in whenever you need
            access to your drive.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Link
            href="/"
            className="inline-flex h-11 min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-zinc-100 sm:w-auto sm:flex-1"
          >
            <span>Sign in again</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/docs"
            className="inline-flex h-11 min-h-[44px] w-full shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 sm:w-auto"
          >
            Docs
          </Link>
        </div>
      </div>
    </CosmicLoginShell>
  );
}
