"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Lock, X } from "lucide-react";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export function AboutGpdModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const reduced = useReducedMotion() ?? false;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center p-3 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gpd-about-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/72 backdrop-blur-md"
          />

          <motion.div
            initial={
              reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={{
              duration: reduced ? 0 : 0.26,
              ease: EASE_OUT_EXPO,
            }}
            className="relative z-10 w-full max-w-lg max-h-[88dvh] overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#0a0a10]/94 p-4 text-left text-zinc-200 shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-2.5 border-b border-white/10 pb-3 sm:gap-3 sm:pb-4">
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[11px] font-semibold text-[#09090b] shadow-sm sm:h-9 sm:w-9">
                  GPD
                </div>
                <div className="min-w-0">
                  <h2
                    id="gpd-about-title"
                    className="text-sm font-semibold tracking-tight text-white sm:text-base"
                  >
                    About GPD Console
                  </h2>
                  <p className="text-[10.5px] text-zinc-400 sm:text-[11px]">
                    Gaurav Personal Drive · v0.1.0
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="-mr-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:h-9 sm:w-9 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-white/10 text-xs leading-relaxed">
              <section className="py-3 sm:py-4">
                <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                  01 · The problem
                </div>
                <p className="mt-1.5 text-zinc-200/90">
                  Managing personal files, folders, and media across bloated cloud
                  dashboards often means cluttered interfaces, noisy prompts, and
                  unpredictable quota usage.
                </p>
              </section>

              <section className="py-3 sm:py-4">
                <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                  02 · The solution
                </div>
                <p className="mt-1.5 text-zinc-200/90">
                  GPD is a quiet, fast personal file console crafted by Gaurav
                  Patil. Organize folders, preview media, manage trash, and track
                  storage usage from a clean, zero-distraction interface.
                </p>
              </section>

              <section className="py-3 sm:py-4">
                <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                  <Lock className="h-3 w-3" />
                  <span>03 · Private &amp; quota-safe</span>
                </div>
                <p className="mt-1.5 text-zinc-200/90">
                  Sign in with your Google account to access your private drive
                  with zero ads, zero trackers, and Vercel Hobby edge optimization.
                </p>
              </section>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 sm:pt-4">
              <a
                href="https://gauravpatil.site"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-xs text-zinc-300 transition-colors hover:text-white"
              >
                <span>Portfolio</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-white px-4 text-xs font-semibold text-[#09090b] transition-opacity hover:opacity-90 cursor-pointer"
              >
                Got it
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
