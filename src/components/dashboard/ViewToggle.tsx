"use client";

import { Grid3X3, List } from "lucide-react";
import { useCallback } from "react";

interface ViewToggleProps {
  viewMode: "grid" | "table";
  onViewModeChange: (mode: "grid" | "table") => void;
  disabled?: boolean;
  className?: string;
}

export function ViewToggle({
  viewMode,
  onViewModeChange,
  disabled = false,
  className = "",
}: ViewToggleProps) {
  const handleGridClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!disabled && viewMode !== "grid") onViewModeChange("grid");
    },
    [viewMode, onViewModeChange, disabled]
  );

  const handleTableClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!disabled && viewMode !== "table") onViewModeChange("table");
    },
    [viewMode, onViewModeChange, disabled]
  );

  return (
    <div
      className={`inline-flex h-[34px] items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 ${className}`}
      role="group"
      aria-label="View toggle"
    >
      <button
        onClick={handleGridClick}
        disabled={disabled}
        className={`inline-flex h-[28px] w-[30px] items-center justify-center rounded-md transition-colors cursor-pointer disabled:opacity-40 ${
          viewMode === "grid"
            ? "bg-[var(--accent)] text-[var(--accent-fg)]"
            : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
        }`}
        title="Grid view"
        type="button"
        aria-pressed={viewMode === "grid"}
        aria-label="Switch to grid view"
      >
        <Grid3X3 className="h-3.5 w-3.5" />
        <span className="sr-only">Grid view</span>
      </button>

      <button
        onClick={handleTableClick}
        disabled={disabled}
        className={`inline-flex h-[28px] w-[30px] items-center justify-center rounded-md transition-colors cursor-pointer disabled:opacity-40 ${
          viewMode === "table"
            ? "bg-[var(--accent)] text-[var(--accent-fg)]"
            : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
        }`}
        title="List view"
        type="button"
        aria-pressed={viewMode === "table"}
        aria-label="Switch to list view"
      >
        <List className="h-3.5 w-3.5" />
        <span className="sr-only">List view</span>
      </button>
    </div>
  );
}
