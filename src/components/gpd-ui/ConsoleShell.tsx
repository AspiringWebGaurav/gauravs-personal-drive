"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  HardDrive,
  LogOut,
  Menu,
  Moon,
  ScrollText,
  Settings,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { GpdLogo } from "@/components/gpd-ui/GpdLogo";
import {
  useConsoleTheme,
  type ConsoleThemeMode,
} from "@/components/gpd-ui/useConsoleTheme";

interface NavItem {
  id: string;
  label: string;
  href?: string;
  onClick?: () => void;
  icon: typeof HardDrive;
  matchPrefix?: boolean;
}

interface ConsoleShellProps {
  children: ReactNode;
  sidebarExtra?: ReactNode;
}

function SidebarContent({
  pathname,
  userEmail,
  userName,
  theme,
  onThemeChange,
  onSignOut,
  onClose,
  sidebarExtra,
}: {
  pathname: string | null;
  userEmail?: string | null;
  userName?: string | null;
  theme: ConsoleThemeMode;
  onThemeChange: (
    mode: ConsoleThemeMode,
    origin?: { x: number; y: number } | null
  ) => void;
  onSignOut: () => void;
  onClose?: () => void;
  sidebarExtra?: ReactNode;
}) {
  const themes: { id: ConsoleThemeMode; label: string; icon: typeof Sun }[] = [
    { id: "paper", label: "Paper", icon: ScrollText },
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
  ];

  const navItems: NavItem[] = [
    {
      id: "drive",
      label: "Drive",
      href: "/dashboard",
      icon: HardDrive,
      matchPrefix: false,
    },
    {
      id: "trash",
      label: "Recycle Bin",
      href: "/dashboard/trash",
      icon: Trash2,
      matchPrefix: true,
    },
    {
      id: "cost",
      label: "Cost & Usage",
      href: "/admin/cost",
      icon: BarChart3,
      matchPrefix: true,
    },
    {
      id: "settings",
      label: "Settings",
      href: "/settings",
      icon: Settings,
      matchPrefix: true,
    },
  ];

  return (
    <div className="flex h-full flex-col justify-between bg-[var(--surface)] p-4">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar">
        {/* Brand Header */}
        <div className="mb-6 flex items-center justify-between gap-2">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="flex min-w-0 items-center gap-2.5 group"
          >
            <GpdLogo
              size={34}
              animated={false}
              className="transition-transform group-hover:scale-[1.04]"
            />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-[var(--fg)]">
                Gaurav Personal Drive
              </div>
              <div className="truncate font-mono text-[11px] text-[var(--fg-subtle)]">
                console · v0.1.0
              </div>
            </div>
          </Link>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] lg:hidden cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Section Label */}
        <div className="mb-2 px-2 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]">
          Console
        </div>

        {/* Navigation Links */}
        <nav aria-label="Console navigation" className="space-y-1">
          {navItems.map(({ id, label, href, onClick, icon: Icon, matchPrefix }) => {
            const active = href
              ? matchPrefix
                ? Boolean(pathname?.startsWith(href))
                : pathname === href
              : false;

            const baseClass = `flex w-full min-h-[44px] lg:min-h-[38px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              active
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
            }`;

            if (href) {
              return (
                <Link
                  key={id}
                  href={href}
                  onClick={onClose}
                  className={baseClass}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </Link>
              );
            }

            return (
              <button
                key={id}
                type="button"
                onClick={onClick}
                className={baseClass}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Optional contextual rail (e.g., UsageBar) */}
        {sidebarExtra ? <div className="mt-5">{sidebarExtra}</div> : null}
      </div>

      {/* Bottom Controls: Theme Switcher + Profile + Sign Out */}
      <div className="mt-4 space-y-3 border-t border-[var(--border)] pt-3">
        <div
          role="group"
          aria-label="Theme mode"
          className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1"
        >
          {themes.map(({ id, label, icon: Icon }) => {
            const active = theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  onThemeChange(id, {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2,
                  });
                }}
                aria-pressed={active}
                className={`inline-flex min-h-[38px] lg:min-h-[30px] items-center justify-center gap-1 rounded-md px-1.5 text-[10px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <div className="truncate text-[11px] font-medium text-[var(--fg)]">
              {userName || "Drive User"}
            </div>
            <div className="truncate text-[10px] text-[var(--fg-subtle)]">
              {userEmail || "Signed in"}
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex h-10 w-10 lg:h-8 lg:w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-red-500 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConsoleShell({
  children,
  sidebarExtra,
}: ConsoleShellProps) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useConsoleTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div
      data-gpd-scope=""
      data-gpd-private-dashboard=""
      data-theme={theme}
      className="flex h-dvh w-full overflow-x-clip overflow-y-hidden bg-[var(--bg)] text-[var(--fg)]"
    >
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden h-full w-[250px] shrink-0 border-r border-[var(--border)] lg:block">
        <SidebarContent
          pathname={pathname}
          userEmail={user?.email}
          userName={user?.displayName}
          theme={theme}
          onThemeChange={setTheme}
          onSignOut={signOut}
          sidebarExtra={sidebarExtra}
        />
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-[80] flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="relative z-10 h-full w-[270px] max-w-[82vw] border-r border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            >
              <SidebarContent
                pathname={pathname}
                userEmail={user?.email}
                userName={user?.displayName}
                theme={theme}
                onThemeChange={setTheme}
                onSignOut={signOut}
                onClose={() => setMobileOpen(false)}
                sidebarExtra={sidebarExtra}
              />
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden gd-dashboard-enter">
        {/* Compact Mobile Top Bar */}
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-2.5 sm:px-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg)] cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <Link
            href="/dashboard"
            className="flex min-w-0 items-center gap-2"
          >
            <GpdLogo size={24} animated={false} />
            <span className="truncate text-xs font-semibold tracking-tight text-[var(--fg)]">
              GPD Console
            </span>
          </Link>

          <div className="w-10 shrink-0" />
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
}
