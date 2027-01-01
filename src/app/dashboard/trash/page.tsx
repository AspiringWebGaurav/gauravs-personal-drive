"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  FileText,
  Folder,
  Loader2,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useRequireAuth } from "@/components/providers/AuthProvider";
import { firestoreService } from "@/services/firestoreService";
import { useNotification } from "@/components/providers/NotificationProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ConsoleShell } from "@/components/gpd-ui/ConsoleShell";
import { ConsolePagination } from "@/components/gpd-ui/ConsolePagination";
import { GpdLogo } from "@/components/gpd-ui/GpdLogo";

const PAGE_SIZE = 8;

interface TrashedItem {
  id: string;
  name?: string;
  filename?: string;
  storagePath?: string;
  trashedAt?: { seconds?: number; toDate?: () => Date };
  type: "file" | "folder";
}

export default function TrashPage() {
  const { user, loading: authLoading, isTokenReady } = useRequireAuth();
  const { showSuccess, showError } = useNotification();

  const [items, setItems] = useState<TrashedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cleanupLoading, setCleanupLoading] = useState(false);
  const [restoringIds, setRestoringIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    type: "delete" | "empty";
    title: string;
    description: string;
    itemName: string;
    onConfirm: () => void;
  }>({
    open: false,
    type: "delete",
    title: "",
    description: "",
    itemName: "",
    onConfirm: () => {},
  });

  const loadItems = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [files, folders] = await Promise.all([
        firestoreService.getTrashedFiles(user.uid),
        firestoreService.getTrashedFolders(user.uid),
      ]);

      const allItems: TrashedItem[] = [
        ...folders.map((f: any) => ({ ...f, type: "folder" as const })),
        ...files.map((f: any) => ({ ...f, type: "file" as const })),
      ].sort(
        (a, b) => (b.trashedAt?.seconds ?? 0) - (a.trashedAt?.seconds ?? 0)
      );

      setItems(allItems);
    } catch (error) {
      console.error("Failed to load recycle bin", error);
      showError("Failed to load trashed items");
    } finally {
      setLoading(false);
    }
  }, [user?.uid, showError]);

  useEffect(() => {
    if (!user?.uid || !isTokenReady) return;
    loadItems();
    firestoreService.cleanupExpiredTrash(user.uid).then((count) => {
      if (count > 0) {
        showSuccess(`Auto-cleaned ${count} expired items`);
        loadItems();
      }
    });
  }, [user?.uid, isTokenReady, loadItems, showSuccess]);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return items.slice(start, start + PAGE_SIZE);
  }, [items, safePage]);

  const handleRestore = async (item: TrashedItem) => {
    if (restoringIds.has(item.id)) return;
    setRestoringIds((prev) => new Set(prev).add(item.id));
    try {
      if (item.type === "folder") {
        await firestoreService.restoreFolder(item.id);
      } else {
        await firestoreService.restoreFile(item.id);
      }
      showSuccess("Item restored");
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      window.dispatchEvent(new CustomEvent("quota:update"));
    } catch (error) {
      showError("Failed to restore item");
      console.error(error);
    } finally {
      setRestoringIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const performPermanentDelete = async (item: TrashedItem) => {
    if (!user?.uid) return;
    setCleanupLoading(true);
    try {
      if (item.type === "folder") {
        await firestoreService.deleteFolderRecursively(item.id, user.uid);
      } else {
        if (item.storagePath) {
          const { storageService } = await import("@/services/storageService");
          await storageService
            .deleteFile(item.storagePath)
            .catch((err: unknown) => console.warn(err));
        }
        await firestoreService.deleteFile(item.id);
      }
      showSuccess("Item permanently deleted");
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      window.dispatchEvent(new CustomEvent("quota:update"));
      setConfirmState((prev) => ({ ...prev, open: false }));
    } catch {
      showError("Failed to delete item");
    } finally {
      setCleanupLoading(false);
    }
  };

  const performEmptyBin = async () => {
    setCleanupLoading(true);
    try {
      const deletePromises: Promise<any>[] = [];
      const { storageService } = await import("@/services/storageService");

      for (const item of items) {
        if (item.type === "folder") {
          deletePromises.push(firestoreService.deleteFolder(item.id));
        } else {
          if (item.storagePath) {
            deletePromises.push(
              storageService.deleteFile(item.storagePath).catch(() => {})
            );
          }
          deletePromises.push(firestoreService.deleteFile(item.id));
        }
      }

      await Promise.all(deletePromises);
      setItems([]);
      setPage(1);
      showSuccess("Recycle Bin emptied");
      window.dispatchEvent(new CustomEvent("quota:update"));
      setConfirmState((prev) => ({ ...prev, open: false }));
    } catch {
      showError("Failed to empty Recycle Bin");
    } finally {
      setCleanupLoading(false);
    }
  };

  if (authLoading || !isTokenReady) {
    return (
      <GpdLogo variant="fullscreen" label="Loading recycle bin..." />
    );
  }

  return (
    <ConsoleShell>
      <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg)] text-[var(--fg)]">
        {/* Top Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Trash2 className="h-4 w-4 shrink-0 text-[var(--fg-muted)]" />
            <h1 className="truncate text-sm font-semibold tracking-tight text-[var(--fg)]">
              Recycle Bin
            </h1>
            <span className="hidden items-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg-muted)] sm:inline-flex">
              {items.length} item{items.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={loadItems}
              disabled={loading}
              aria-label="Refresh recycle bin"
              className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {items.length > 0 ? (
              <button
                type="button"
                onClick={() =>
                  setConfirmState({
                    open: true,
                    type: "empty",
                    title: "Empty Recycle Bin?",
                    description:
                      "Permanently delete all items in the Recycle Bin? This action cannot be undone.",
                    itemName: "all trashed items",
                    onConfirm: performEmptyBin,
                  })
                }
                disabled={cleanupLoading}
                className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 text-xs font-medium text-red-600 transition-colors hover:bg-red-500/15 dark:text-red-400 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Empty Bin</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Subtitle strip */}
        <div className="shrink-0 border-b border-[var(--border)] bg-[var(--surface)]/60 px-3 py-2 text-[11px] text-[var(--fg-subtle)] sm:px-5">
          Items in the Recycle Bin are automatically deleted after 5 days.
        </div>

        {/* Inline Console Body */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {loading ? (
            <div className="flex flex-1 items-center justify-center">
              <GpdLogo variant="loader" label="Loading trashed items..." />
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-subtle)]">
                <Trash2 className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-[var(--fg)]">
                Recycle Bin is empty
              </p>
              <p className="max-w-xs text-xs text-[var(--fg-subtle)]">
                Deleted files and folders appear here for 5 days before being
                removed permanently.
              </p>
            </div>
          ) : (
            <>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
                <div className="space-y-2">
                  {paginatedItems.map((item) => {
                    const label = item.name || item.filename || "Untitled";
                    const isRestoring = restoringIds.has(item.id);
                    const trashedWhen = item.trashedAt?.toDate
                      ? formatDistanceToNow(item.trashedAt.toDate(), {
                          addSuffix: true,
                        })
                      : "recently";

                    return (
                      <div
                        key={item.id}
                        className="flex flex-col gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]">
                            {item.type === "folder" ? (
                              <Folder className="h-4 w-4" />
                            ) : (
                              <FileText className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-[var(--fg)]">
                              {label}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-[var(--fg-subtle)]">
                              <span className="capitalize">{item.type}</span>
                              <span className="opacity-40">·</span>
                              <span className="truncate">
                                Deleted {trashedWhen}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                          <button
                            type="button"
                            onClick={() => handleRestore(item)}
                            disabled={isRestoring || cleanupLoading}
                            className="inline-flex min-h-[44px] sm:min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50 sm:flex-none cursor-pointer"
                          >
                            {isRestoring ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" />
                            )}
                            <span>Restore</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                open: true,
                                type: "delete",
                                title: "Permanently Delete?",
                                description: `Permanently delete "${label}"? This action cannot be undone.`,
                                itemName: label,
                                onConfirm: () => performPermanentDelete(item),
                              })
                            }
                            disabled={cleanupLoading}
                            className="inline-flex min-h-[44px] sm:min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 text-xs font-medium text-red-600 transition-colors hover:bg-red-500/15 disabled:opacity-50 dark:text-red-400 sm:flex-none cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <ConsolePagination
                page={safePage}
                totalPages={totalPages}
                onPageChange={setPage}
                totalItems={items.length}
                label="trashed"
              />
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmState.open}
        onOpenChange={(open: boolean) =>
          setConfirmState((prev) => ({ ...prev, open }))
        }
        type={confirmState.type === "empty" ? "deleteFolder" : "deleteFile"}
        title={confirmState.title}
        description={confirmState.description}
        itemName={confirmState.itemName}
        onConfirm={confirmState.onConfirm}
        isLoading={cleanupLoading}
        className=""
      />
    </ConsoleShell>
  );
}
