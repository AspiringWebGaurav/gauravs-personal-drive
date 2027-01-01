"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface ConsolePaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  totalItems?: number;
  label?: string;
}

export function ConsolePagination({
  page,
  totalPages,
  onPageChange,
  totalItems,
  label,
}: ConsolePaginationProps) {
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);

  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[11px] text-[var(--fg-muted)]">
      <span className="truncate font-mono text-[10px] text-[var(--fg-subtle)]">
        {typeof totalItems === "number"
          ? `${totalItems} ${label || "items"}`
          : `Page ${safePage} of ${totalPages}`}
      </span>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className="inline-flex h-10 w-10 sm:h-7 sm:w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <span className="min-w-[3.2rem] text-center font-mono text-[10px] font-medium tabular-nums text-[var(--fg)]">
          {safePage} / {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Next page"
          className="inline-flex h-10 w-10 sm:h-7 sm:w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
