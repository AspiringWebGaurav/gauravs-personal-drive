"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Database,
  Loader2,
  Moon,
  ScrollText,
  Settings as SettingsIcon,
  Sun,
} from "lucide-react";
import { firestoreService } from "@/services/firestoreService";
import { useAuth } from "@/components/providers/AuthProvider";
import { useNotification } from "@/components/providers/NotificationProvider";
import { ConsoleShell } from "@/components/gpd-ui/ConsoleShell";
import {
  useConsoleTheme,
  type ConsoleThemeMode,
} from "@/components/gpd-ui/useConsoleTheme";

export default function SettingsPage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useNotification();
  const { theme, setTheme } = useConsoleTheme();
  const [migrating, setMigrating] = useState(false);

  const handleMigration = async () => {
    if (!user) return;
    setMigrating(true);
    try {
      const count = await firestoreService.fixLegacyData(user.uid);
      showSuccess(`Fixed ${count} legacy items`);
    } catch (error) {
      console.error(error);
      showError("Migration failed");
    } finally {
      setMigrating(false);
    }
  };

  const themes: {
    id: ConsoleThemeMode;
    label: string;
    desc: string;
    icon: typeof Sun;
  }[] = [
    { id: "paper", label: "Paper", desc: "Warm archival tone", icon: ScrollText },
    { id: "light", label: "Light", desc: "Crisp neutral zinc", icon: Sun },
    { id: "dark", label: "Dark", desc: "Deep obsidian surface", icon: Moon },
  ];

  return (
    <ConsoleShell>
      <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg)] text-[var(--fg)]">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <SettingsIcon className="h-4 w-4 shrink-0 text-[var(--fg-muted)]" />
            <h1 className="truncate text-sm font-semibold tracking-tight text-[var(--fg)]">
              Settings
            </h1>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] sm:min-h-[34px] items-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
          >
            Back to Drive
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-5">
          <div className="mx-auto max-w-3xl space-y-5">
            {/* Appearance */}
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 sm:p-5">
              <div className="mb-3">
                <h2 className="text-sm font-semibold text-[var(--fg)]">
                  Appearance
                </h2>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                  Switch between Paper, Light, and Dark console themes.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {themes.map(({ id, label, desc, icon: Icon }) => {
                  const active = theme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setTheme(id, {
                          x: rect.left + rect.width / 2,
                          y: rect.top + rect.height / 2,
                        });
                      }}
                      className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                      }`}
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--fg)]">
                          {label}
                        </div>
                        <div className="text-[11px] text-[var(--fg-subtle)]">
                          {desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Data Management */}
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--fg)]">
                    <Database className="h-4 w-4 text-[var(--fg-muted)]" />
                    <span>Data Management</span>
                  </div>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Repair missing metadata on older files and folders so they
                    appear cleanly in Drive.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleMigration}
                  disabled={migrating || !user}
                  className="inline-flex min-h-[44px] sm:min-h-[38px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {migrating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  <span>{migrating ? "Fixing..." : "Fix Legacy Items"}</span>
                </button>
              </div>
            </section>

            {/* Documentation & Legal */}
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 sm:p-5">
              <h2 className="mb-3 text-sm font-semibold text-[var(--fg)]">
                Documentation &amp; Legal
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Documentation", href: "/docs" },
                  { label: "Policies Center", href: "/policies" },
                  { label: "Privacy Policy", href: "/privacy" },
                  { label: "Terms of Service", href: "/terms" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex min-h-[44px] sm:min-h-[40px] items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--border-strong)]"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--fg-subtle)]" />
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </ConsoleShell>
  );
}
