"use client";

import { useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, Info, Lock } from "lucide-react";
import { CosmicPoster } from "@/components/gpd-ui/CosmicPoster";
import { AboutGpdModal } from "@/components/gpd-ui/AboutGpdModal";
import { GpdLogo } from "@/components/gpd-ui/GpdLogo";
import {
  evaluateAdaptiveTier,
  subscribeNetworkChange,
  type AdaptiveLoomQuality,
} from "@/lib/adaptive-engine";

const TemporalLoom = dynamic(
  () => import("@/components/gpd-ui/TemporalLoom"),
  { ssr: false }
);

interface CosmicLoginShellProps {
  badgeLabel?: string;
  children: ReactNode;
}

export function CosmicLoginShell({
  badgeLabel = "Private workspace",
  children,
}: CosmicLoginShellProps) {
  const [mountLoom, setMountLoom] = useState(false);
  const [loomQuality, setLoomQuality] = useState<AdaptiveLoomQuality>("medium");
  const [posterAnimated, setPosterAnimated] = useState(true);
  const [loomReady, setLoomReady] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let idleId: number | null = null;
    let timerId: number | null = null;

    const clearPending = () => {
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
        idleId = null;
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const applyTier = () => {
      clearPending();
      const decision = evaluateAdaptiveTier();
      setPosterAnimated(decision.posterAnimated);

      if (!decision.shouldLoadLoom) {
        setMountLoom(false);
        setLoomReady(false);
        return;
      }

      setLoomQuality(decision.loomQuality);
      const activate = () => {
        if (!cancelled) setMountLoom(true);
      };
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(activate, {
          timeout: decision.idleDelayMs + 600,
        });
      } else {
        timerId = window.setTimeout(activate, decision.idleDelayMs);
      }
    };

    applyTier();
    const unsub = subscribeNetworkChange(applyTier);

    return () => {
      cancelled = true;
      clearPending();
      unsub();
    };
  }, []);

  return (
    <div
      data-gpd-scope=""
      data-theme="dark"
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-clip bg-[#030308] text-zinc-100"
    >
      {/* Adaptive Cosmic Backdrop (0KB instant poster + lazy Three.js TemporalLoom) */}
      <CosmicPoster dimmed={loomReady} animated={posterAnimated} />
      {mountLoom ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[1] transition-opacity duration-700 ${
            loomReady ? "opacity-100" : "opacity-0"
          }`}
        >
          <TemporalLoom
            quality={loomQuality}
            className="h-full w-full"
            onReady={() => setLoomReady(true)}
          />
        </div>
      ) : null}

      {/* Contrast scrim for crisp typography over the bright beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[2]"
        style={{
          background:
            "radial-gradient(52% 42% at 50% 50%, rgba(3, 3, 8, 0.72) 0%, rgba(3, 3, 8, 0.32) 60%, transparent 100%)",
        }}
      />

      {/* Top Bar */}
      <header className="relative z-10 flex w-full items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-5">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 group">
          <GpdLogo
            size={34}
            animated={false}
            className="transition-transform group-hover:scale-[1.04]"
          />
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-semibold tracking-tight text-white">
              <span className="sm:hidden">GPD Drive</span>
              <span className="hidden sm:inline">Gaurav Personal Drive</span>
            </div>
            <div className="truncate text-[11px] text-zinc-400">
              console · v0.1.0
            </div>
          </div>
        </Link>

        <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[10.5px] font-medium text-zinc-200 backdrop-blur-md sm:px-3 sm:py-1.5 sm:text-[11px]">
          <Lock className="h-3 w-3 shrink-0 text-zinc-300" />
          <span className="max-w-[116px] truncate sm:max-w-none">{badgeLabel}</span>
        </div>
      </header>

      {/* Center Content */}
      <section className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-[400px]">{children}</div>
      </section>

      {/* Bottom Footer */}
      <footer className="relative z-10 flex w-full flex-col items-center justify-between gap-2 bg-gradient-to-t from-[#030308]/85 via-[#030308]/45 to-transparent px-4 py-3 text-[11px] text-zinc-300 sm:flex-row sm:gap-3 sm:px-8 sm:py-4">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 sm:justify-start sm:gap-x-4">
          <Link
            href="/docs"
            className="inline-flex min-h-[36px] items-center px-1 transition-colors hover:text-white"
          >
            Docs
          </Link>
          <Link
            href="/policies"
            className="inline-flex min-h-[36px] items-center px-1 transition-colors hover:text-white"
          >
            Policies
          </Link>
          <Link
            href="/privacy"
            className="inline-flex min-h-[36px] items-center px-1 transition-colors hover:text-white"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="inline-flex min-h-[36px] items-center px-1 transition-colors hover:text-white"
          >
            Terms
          </Link>
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            className="inline-flex min-h-[36px] items-center gap-1 px-1 transition-colors hover:text-white cursor-pointer"
          >
            <Info className="h-3 w-3" />
            <span>About</span>
          </button>
        </div>

        <a
          href="https://gauravpatil.site"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[36px] items-center gap-1 px-1 text-zinc-300 transition-colors hover:text-white"
        >
          <span>gauravpatil.site</span>
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </footer>

      <AboutGpdModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}
