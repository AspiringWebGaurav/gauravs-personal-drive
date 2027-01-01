"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  ORDERED_POLICY_IDS,
  POLICIES_EFFECTIVE_DATE,
  POLICIES_LAST_UPDATED,
  gpdPolicies,
  type PolicyId,
} from "@/lib/constants/gpdPolicies";
import { GpdLogo } from "@/components/gpd-ui/GpdLogo";
import { useConsoleTheme } from "@/components/gpd-ui/useConsoleTheme";

interface PoliciesViewProps {
  activeId?: PolicyId;
  showAll?: boolean;
}

export function PoliciesView({ activeId, showAll = false }: PoliciesViewProps) {
  const { theme } = useConsoleTheme();
  const visibleIds = showAll
    ? ORDERED_POLICY_IDS
    : activeId
      ? [activeId]
      : ORDERED_POLICY_IDS;

  const navTabs = [
    { label: "Docs", href: "/docs", active: false },
    { label: "All Policies", href: "/policies", active: showAll },
    { label: "Privacy", href: "/privacy", active: !showAll && activeId === "privacy" },
    { label: "Terms", href: "/terms", active: !showAll && activeId === "terms" },
  ];

  return (
    <div
      data-gpd-scope=""
      data-theme={theme}
      className="flex min-h-dvh w-full flex-col bg-[var(--bg)] text-[var(--fg)]"
    >
      {/* Single Edge-to-Edge Header */}
      <header className="sticky top-0 z-30 w-full border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
        <div className="flex h-14 w-full items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/dashboard"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
              aria-label="Back to Drive"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <GpdLogo size={26} animated={false} />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[var(--fg)]">
                Docs &amp; Policies
              </div>
              <div className="truncate text-[10px] text-[var(--fg-subtle)]">
                Updated {POLICIES_LAST_UPDATED}
              </div>
            </div>
          </div>

          <nav
            aria-label="Documentation and policies navigation"
            className="hidden items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 sm:flex"
          >
            {navTabs.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                className={`inline-flex h-7 items-center rounded-md px-3 text-[11px] font-medium transition-colors ${
                  tab.active
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        </div>

        <nav
          aria-label="Documentation and policies navigation"
          className="flex items-center gap-1.5 overflow-x-auto border-t border-[var(--border)] px-4 py-2 no-scrollbar sm:hidden"
        >
          {navTabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex min-h-[32px] shrink-0 items-center rounded-md px-3 text-[11px] font-medium transition-colors ${
                tab.active
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)]"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </header>

      {/* Edge-to-Edge Main Body */}
      <main className="w-full flex-1 space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="border-b border-[var(--border)] pb-6">
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]">
            Effective {POLICIES_EFFECTIVE_DATE}
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--fg)] sm:text-3xl">
            {showAll
              ? "Policies & Legal Documentation"
              : activeId
                ? gpdPolicies[activeId].title
                : "Policies"}
          </h1>
          <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[var(--fg-muted)] sm:text-sm">
            Plain-language rules explaining how Gaurav Personal Drive handles
            your account, files, privacy, and cloud quota.
          </p>
        </div>

        {visibleIds.map((id) => {
          const policy = gpdPolicies[id];
          return (
            <article
              key={id}
              id={id}
              className="scroll-mt-24 space-y-4 border-b border-[var(--border)] pb-8 last:border-b-0"
            >
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-[var(--fg)] sm:text-xl">
                  {policy.title}
                </h2>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">
                  {policy.summary}
                </p>
              </div>

              <div className="grid w-full grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                {policy.sections.map((section) => (
                  <section
                    key={section.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 sm:p-5"
                  >
                    <h3 className="text-sm font-semibold text-[var(--fg)]">
                      {section.heading}
                    </h3>
                    <div className="mt-2 space-y-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                      {section.body.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </article>
          );
        })}
      </main>
    </div>
  );
}
