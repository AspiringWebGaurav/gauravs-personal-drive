import Link from "next/link";
import {
  ArrowLeft,
  FolderPlus,
  HardDrive,
  Keyboard,
  Shield,
  Trash2,
  Upload,
} from "lucide-react";
import { buildMetadata } from "@/services/seo";
import { GpdLogo } from "@/components/gpd-ui/GpdLogo";
import { DocsAuthCta } from "@/components/docs/DocsAuthCta";

export const metadata = buildMetadata({
  path: "/docs",
  title: "Docs & Policies",
  description:
    "Guides, privacy policy, terms of service, and storage documentation for Gaurav Personal Drive.",
});

export default function DocsPage() {
  const sections = [
    {
      icon: Upload,
      title: "Fast Uploads",
      body: "Drag and drop files directly onto the slim upload bar on desktop or tap Upload on mobile. Files store securely in your private cloud bucket with automatic metadata indexing.",
    },
    {
      icon: FolderPlus,
      title: "Folder Hierarchy & Breadcrumbs",
      body: "Create nested folders anywhere in your drive. Use the inline breadcrumb bar or swipe right on mobile to step back to the parent folder effortlessly.",
    },
    {
      icon: Trash2,
      title: "Inline Recycle Bin",
      body: "Deleted items move straight into the in-console Recycle Bin (/dashboard/trash) so you can restore accidental removals or permanently clear storage within 5 days.",
    },
    {
      icon: Shield,
      title: "Private by Default",
      body: "Access is gated behind verified Google Sign-In and server-validated session cookies. Zero ads, zero trackers, and clean edge caching keep performance snappy.",
    },
    {
      icon: Keyboard,
      title: "Keyboard Shortcuts",
      body: "Press Alt + Left Arrow to navigate back in folder history and Alt + Right Arrow to move forward. Theme preference syncs across every open tab automatically.",
    },
    {
      icon: HardDrive,
      title: "Paper / Light / Dark Console",
      body: "Switch seamlessly between Paper (warm archival), Light (crisp zinc), and Dark (deep obsidian) themes with a radial View Transition from the sidebar or Settings.",
    },
  ];

  const navTabs = [
    { label: "Docs", href: "/docs", active: true },
    { label: "All Policies", href: "/policies", active: false },
    { label: "Privacy", href: "/privacy", active: false },
    { label: "Terms", href: "/terms", active: false },
  ];

  return (
    <div
      data-gpd-scope=""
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
                GPD Console · v0.1.0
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

        {/* Mobile single-row tab strip */}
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
      <main className="w-full flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="border-b border-[var(--border)] pb-6">
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]">
            Console Guide
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--fg)] sm:text-3xl">
            How Gaurav Personal Drive works
          </h1>
          <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[var(--fg-muted)] sm:text-sm">
            A quick reference for storing files, navigating folders, managing
            the in-console Recycle Bin, monitoring storage quota, and reviewing
            privacy and terms.
          </p>
        </div>

        <div className="mt-6 grid w-full grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map(({ icon: Icon, title, body }) => (
            <section
              key={title}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5"
            >
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]">
                <Icon className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-[var(--fg)]">{title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
                {body}
              </p>
            </section>
          ))}
        </div>

        <DocsAuthCta />
      </main>
    </div>
  );
}
