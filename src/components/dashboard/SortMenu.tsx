"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type SortField = "date" | "name" | "size" | "type";
export type SortDirection = "asc" | "desc";

export interface SortConfig {
  field: SortField;
  direction: SortDirection;
}

export const DEFAULT_SORT: SortConfig = {
  field: "date",
  direction: "desc",
};

const SORT_OPTIONS: Array<{
  field: SortField;
  label: string;
  defaultDirection: SortDirection;
  ascLabel: string;
  descLabel: string;
}> = [
  {
    field: "date",
    label: "Date",
    defaultDirection: "desc",
    ascLabel: "Oldest first",
    descLabel: "Newest first",
  },
  {
    field: "name",
    label: "Name",
    defaultDirection: "asc",
    ascLabel: "A to Z",
    descLabel: "Z to A",
  },
  {
    field: "size",
    label: "Size",
    defaultDirection: "desc",
    ascLabel: "Smallest first",
    descLabel: "Largest first",
  },
  {
    field: "type",
    label: "Type",
    defaultDirection: "asc",
    ascLabel: "A to Z",
    descLabel: "Z to A",
  },
];

export function getTimestampMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === "number") return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === "object") {
    const ts = value as { toMillis?: () => number; seconds?: number };
    if (typeof ts.toMillis === "function") return ts.toMillis();
    if (typeof ts.seconds === "number") return ts.seconds * 1000;
  }
  return 0;
}

interface SortMenuProps {
  sort: SortConfig;
  onChange: (next: SortConfig) => void;
  className?: string;
}

export function SortMenu({ sort, onChange, className = "" }: SortMenuProps) {
  const activeOption =
    SORT_OPTIONS.find((opt) => opt.field === sort.field) ?? SORT_OPTIONS[0];

  const handleFieldClick = (field: SortField, defaultDir: SortDirection) => {
    if (sort.field === field) {
      onChange({
        field,
        direction: sort.direction === "asc" ? "desc" : "asc",
      });
    } else {
      onChange({ field, direction: defaultDir });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Sort by ${activeOption.label} (${
            sort.direction === "asc" ? activeOption.ascLabel : activeOption.descLabel
          })`}
          title={`Sort: ${activeOption.label} (${
            sort.direction === "asc" ? activeOption.ascLabel : activeOption.descLabel
          })`}
          className={`inline-flex h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer ${className}`}
        >
          <ArrowUpDown className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">{activeOption.label}</span>
          {sort.direction === "asc" ? (
            <ArrowUp className="hidden h-3 w-3 shrink-0 opacity-70 md:inline" />
          ) : (
            <ArrowDown className="hidden h-3 w-3 shrink-0 opacity-70 md:inline" />
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="z-[100] w-48 rounded-xl border border-zinc-200/90 bg-white p-1.5 text-zinc-900 shadow-xl dark:border-zinc-800 dark:bg-[#18181b] dark:text-zinc-100"
      >
        <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          Sort by
        </DropdownMenuLabel>
        {SORT_OPTIONS.map((opt) => {
          const isActive = sort.field === opt.field;
          return (
            <DropdownMenuItem
              key={opt.field}
              onClick={() => handleFieldClick(opt.field, opt.defaultDirection)}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors focus:bg-zinc-100 dark:focus:bg-zinc-800 ${
                isActive ? "bg-zinc-100/80 font-medium dark:bg-zinc-800/70" : ""
              }`}
            >
              <span>{opt.label}</span>
              {isActive ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                  {sort.direction === "asc" ? (
                    <ArrowUp className="h-3 w-3" />
                  ) : (
                    <ArrowDown className="h-3 w-3" />
                  )}
                  <Check className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100" />
                </span>
              ) : null}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator className="my-1.5 bg-zinc-200/80 dark:bg-zinc-800" />

        <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          Order
        </DropdownMenuLabel>
        <DropdownMenuItem
          onClick={() => onChange({ field: sort.field, direction: "asc" })}
          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors focus:bg-zinc-100 dark:focus:bg-zinc-800 ${
            sort.direction === "asc" ? "bg-zinc-100/80 font-medium dark:bg-zinc-800/70" : ""
          }`}
        >
          <span>{activeOption.ascLabel}</span>
          {sort.direction === "asc" ? (
            <Check className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100" />
          ) : null}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onChange({ field: sort.field, direction: "desc" })}
          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors focus:bg-zinc-100 dark:focus:bg-zinc-800 ${
            sort.direction === "desc" ? "bg-zinc-100/80 font-medium dark:bg-zinc-800/70" : ""
          }`}
        >
          <span>{activeOption.descLabel}</span>
          {sort.direction === "desc" ? (
            <Check className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100" />
          ) : null}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
