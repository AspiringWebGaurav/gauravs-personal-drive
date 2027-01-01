"use client";

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { useRequireAuth } from "@/components/providers/AuthProvider";
import { useSwipeGesture } from "@/hooks/useSwipeGesture";
import { DocumentData } from "firebase/firestore";
import { firestoreService } from "@/services/firestoreService";
import { useFolderData } from "@/hooks/useFolderData";
import { UploadArea } from "@/components/dashboard/UploadArea";
import { FileList } from "@/components/dashboard/FileList";
import { FolderBreadcrumb } from "@/components/dashboard/FolderBreadcrumb";
import { UsageBar } from "@/components/dashboard/UsageBar";
import { ViewToggle } from "@/components/dashboard/ViewToggle";
import {
  DEFAULT_SORT,
  SortMenu,
  getTimestampMs,
  type SortConfig,
} from "@/components/dashboard/SortMenu";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { LoadingSkeleton } from "@/components/dashboard/LoadingSkeleton";
import { CreateFolderDialog } from "@/components/dashboard/CreateFolderDialog";
import { MobileStorageIndicator } from "@/components/dashboard/MobileStorageIndicator";
import { ConsoleShell } from "@/components/gpd-ui/ConsoleShell";
import { GpdLogo } from "@/components/gpd-ui/GpdLogo";
import {
  FolderPlus,
  ChevronLeft,
  ChevronRight,
  Home,
  Upload,
  HardDrive,
} from "lucide-react";
import { useNotification } from "@/components/providers/NotificationProvider";

interface FileData extends DocumentData {
  id: string;
  filename: string;
  contentType: string;
  size: number;
  downloadURL: string;
  storagePath: string;
  userId: string;
  folderId: string | null;
  createdAt: any;
  updatedAt?: any;
}
interface FolderData extends DocumentData {
  id: string;
  name: string;
  userId: string;
  parentId: string | null;
  createdAt: any;
  updatedAt?: any;
}
type ViewMode = "grid" | "table";

export default function DashboardPage() {
  const { user, loading: authLoading, isTokenReady } = useRequireAuth();
  const { showSuccess } = useNotification();

  const [currentFolder, setCurrentFolder] = useState<FolderData | null>(null);
  const [folderHierarchy, setFolderHierarchy] = useState<FolderData[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [sortOverride, setSortOverride] = useState<SortConfig | null>(null);

  const storedSortRaw = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return window.localStorage.getItem("gpd_sort_pref");
      } catch {
        return null;
      }
    },
    () => null
  );

  const sort = useMemo<SortConfig>(() => {
    if (sortOverride) return sortOverride;
    if (storedSortRaw) {
      try {
        const parsed = JSON.parse(storedSortRaw) as Partial<SortConfig>;
        if (
          (parsed.field === "date" ||
            parsed.field === "name" ||
            parsed.field === "size" ||
            parsed.field === "type") &&
          (parsed.direction === "asc" || parsed.direction === "desc")
        ) {
          return { field: parsed.field, direction: parsed.direction };
        }
      } catch {}
    }
    return DEFAULT_SORT;
  }, [sortOverride, storedSortRaw]);

  const handleSortChange = useCallback((next: SortConfig) => {
    setSortOverride(next);
    try {
      window.localStorage.setItem("gpd_sort_pref", JSON.stringify(next));
    } catch {}
  }, []);

  const uploadAreaTriggerRef = useRef<(() => void) | null>(null);
  const canvasScrollRef = useRef<HTMLDivElement | null>(null);

  const {
    files,
    folders,
    loading: dataLoading,
    loadingMore: loadingFiles,
    hasMore: hasMoreFiles,
    loadMore: loadMoreFiles,
    refresh,
  } = useFolderData(user?.uid, currentFolder?.id || null);

  const [backStack, setBackStack] = useState<(FolderData | null)[]>([]);
  const [forwardStack, setForwardStack] = useState<(FolderData | null)[]>([]);
  const canGoBack = backStack.length > 0;
  const canGoForward = forwardStack.length > 0;
  const canGoHome = currentFolder !== null;

  useEffect(() => {
    if (!user || !isTokenReady) return;
    const loadBreadcrumbs = async () => {
      const path = await firestoreService.getFolderPath(
        currentFolder?.id || null
      );
      setFolderHierarchy(path);
    };
    loadBreadcrumbs();
  }, [currentFolder, user, isTokenReady]);

  const handleFolderNavigate = useCallback(
    (folder: FolderData | null, opts?: { fromHistory?: boolean }) => {
      setCurrentFolder((prev) => {
        if (!opts?.fromHistory) {
          setBackStack((s) => [...s, prev ?? null]);
          setForwardStack([]);
        }
        return folder;
      });
    },
    []
  );

  const navigateToParent = useCallback(() => {
    if (folderHierarchy.length > 1) {
      handleFolderNavigate(folderHierarchy[folderHierarchy.length - 2]);
    } else {
      handleFolderNavigate(null);
    }
  }, [folderHierarchy, handleFolderNavigate]);

  const goBack = useCallback(() => {
    if (!canGoBack) return;
    setBackStack((prev) => {
      const dest = prev[prev.length - 1] ?? null;
      setForwardStack((f) => [...f, currentFolder ?? null]);
      setCurrentFolder(dest);
      return prev.slice(0, -1);
    });
  }, [canGoBack, currentFolder]);

  const goForward = useCallback(() => {
    if (!canGoForward) return;
    setForwardStack((prev) => {
      const dest = prev[prev.length - 1] ?? null;
      setBackStack((b) => [...b, currentFolder ?? null]);
      setCurrentFolder(dest);
      return prev.slice(0, -1);
    });
  }, [canGoForward, currentFolder]);

  const goHome = useCallback(() => {
    if (!canGoHome) return;
    setBackStack((s) => [...s, currentFolder]);
    setForwardStack([]);
    setCurrentFolder(null);
  }, [canGoHome, currentFolder]);

  const { elementRef: swipeRef } = useSwipeGesture({
    onSwipeRight: () => currentFolder && navigateToParent(),
    threshold: 100,
    enabled: true,
  });

  const handleUploadComplete = () => refresh();
  const handleUploadTrigger = useCallback(
    () => uploadAreaTriggerRef.current?.(),
    []
  );
  const handleRegisterTrigger = useCallback((triggerFn: () => void) => {
    uploadAreaTriggerRef.current = triggerFn;
  }, []);
  const handleCreateFolderSuccess = useCallback(() => refresh(), [refresh]);

  useEffect(() => {
    if (!user || !isTokenReady) return;
    const migrationKey = `migration_v1_${user.uid}`;
    if (localStorage.getItem(migrationKey)) return;

    const runMigration = async () => {
      try {
        const count = await firestoreService.fixLegacyData(user.uid);
        if (count > 0) {
          showSuccess(
            `Fixed ${count} legacy items`,
            "Your old files are now visible."
          );
        }
        localStorage.setItem(migrationKey, "true");
      } catch (e) {
        console.error("Auto-migration failed", e);
      }
    };

    runMigration();
  }, [user, isTokenReady, showSuccess]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName))
        return;
      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        goBack();
        return;
      }
      if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        goForward();
        return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goBack, goForward]);

  const sortedFolders = useMemo(() => {
    const dir = sort.direction === "asc" ? 1 : -1;
    const list = [...(folders as unknown as FolderData[])];
    list.sort((a, b) => {
      if (sort.field === "name" || sort.field === "type") {
        return (
          (a.name || "").localeCompare(b.name || "", undefined, {
            numeric: true,
            sensitivity: "base",
          }) * dir
        );
      }
      const aTime = getTimestampMs(a.updatedAt ?? a.createdAt);
      const bTime = getTimestampMs(b.updatedAt ?? b.createdAt);
      if (aTime !== bTime) return (aTime - bTime) * dir;
      return (a.name || "").localeCompare(b.name || "", undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });
    return list;
  }, [folders, sort]);

  const sortedFiles = useMemo(() => {
    const dir = sort.direction === "asc" ? 1 : -1;
    const list = [...(files as unknown as FileData[])];
    list.sort((a, b) => {
      if (sort.field === "name") {
        return (
          (a.filename || "").localeCompare(b.filename || "", undefined, {
            numeric: true,
            sensitivity: "base",
          }) * dir
        );
      }
      if (sort.field === "size") {
        const diff = (Number(a.size) || 0) - (Number(b.size) || 0);
        if (diff !== 0) return diff * dir;
      }
      if (sort.field === "type") {
        const aType = (
          a.contentType ||
          a.filename?.split(".").pop() ||
          ""
        ).toLowerCase();
        const bType = (
          b.contentType ||
          b.filename?.split(".").pop() ||
          ""
        ).toLowerCase();
        const typeDiff = aType.localeCompare(bType, undefined, {
          numeric: true,
          sensitivity: "base",
        });
        if (typeDiff !== 0) return typeDiff * dir;
      }
      const aTime = getTimestampMs(a.updatedAt ?? a.createdAt);
      const bTime = getTimestampMs(b.updatedAt ?? b.createdAt);
      if (aTime !== bTime) return (aTime - bTime) * dir;
      return (a.filename || "").localeCompare(b.filename || "", undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });
    return list;
  }, [files, sort]);

  if (authLoading || !isTokenReady) {
    return (
      <GpdLogo
        variant="fullscreen"
        label={authLoading ? "Authenticating..." : "Preparing drive..."}
      />
    );
  }

  const hasItems = sortedFolders.length > 0 || sortedFiles.length > 0;
  const totalItems = sortedFolders.length + sortedFiles.length;

  return (
    <ConsoleShell
      sidebarExtra={
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5">
          <UsageBar />
        </div>
      }
    >
      <div
        ref={swipeRef as any}
        className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg)] text-[var(--fg)]"
      >
        {/* Console Top Bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2">
            <HardDrive className="hidden h-4 w-4 shrink-0 text-[var(--fg-muted)] sm:block" />
            <h1 className="truncate text-sm font-semibold tracking-tight text-[var(--fg)]">
              Drive
            </h1>
            <span className="hidden items-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg-muted)] sm:inline-flex">
              {totalItems} item{totalItems === 1 ? "" : "s"}
            </span>

            <div className="ml-2 hidden items-center gap-1 md:flex">
              <button
                type="button"
                aria-label="Home"
                onClick={goHome}
                disabled={!canGoHome}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <Home className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Back"
                onClick={goBack}
                disabled={!canGoBack}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Forward"
                onClick={goForward}
                disabled={!canGoForward}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <MobileStorageIndicator />

            <SortMenu sort={sort} onChange={handleSortChange} />

            <ViewToggle viewMode={viewMode} onViewModeChange={setViewMode} />

            <CreateFolderDialog
              currentFolder={currentFolder}
              onSuccess={handleCreateFolderSuccess}
            >
              <button
                type="button"
                className="hidden min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] sm:inline-flex cursor-pointer"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>New Folder</span>
              </button>
            </CreateFolderDialog>

            <button
              type="button"
              onClick={handleUploadTrigger}
              className="hidden min-h-[34px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90 sm:inline-flex cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload</span>
            </button>
          </div>
        </div>

        {/* Main Workspace Grid — Full-width GPN Console Canvas */}
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden p-3 pb-20 sm:p-4 sm:pb-4">
          {/* Hidden/slim dropzone trigger bar on desktop (compact, zero wasted vertical space) */}
          <div className="hidden shrink-0 lg:block">
            <UploadArea
              currentFolder={currentFolder}
              onUploadComplete={handleUploadComplete}
              onRegisterTrigger={handleRegisterTrigger}
            />
          </div>

          {/* File Canvas */}
          <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
            <div className="flex h-11 min-h-[44px] shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4">
              <div className="min-w-0 flex-1 overflow-hidden">
                <FolderBreadcrumb
                  currentFolder={currentFolder}
                  folderHierarchy={folderHierarchy}
                  onNavigate={handleFolderNavigate}
                  onNavigateToParent={navigateToParent}
                />
              </div>
              <div className="shrink-0 whitespace-nowrap font-mono text-[11px] text-[var(--fg-subtle)]">
                {totalItems} item{totalItems === 1 ? "" : "s"}
              </div>
            </div>

            <div
              ref={canvasScrollRef}
              className="flex min-h-0 w-full flex-1 flex-col overflow-hidden"
            >
              {dataLoading ? (
                <LoadingSkeleton viewMode={viewMode} />
              ) : hasItems ? (
                <FileList
                  files={sortedFiles}
                  folders={sortedFolders}
                  viewMode={viewMode}
                  onFolderOpen={(folder) => handleFolderNavigate(folder)}
                  currentFolder={currentFolder}
                  onLoadMore={loadMoreFiles}
                  hasMore={hasMoreFiles}
                  isLoadingMore={loadingFiles}
                  onRefresh={refresh}
                />
              ) : (
                <div className="h-full w-full">
                  <EmptyState
                    currentFolder={currentFolder}
                    onUploadTrigger={handleUploadTrigger}
                    folderHierarchy={folderHierarchy}
                    onNavigateHome={() => handleFolderNavigate(null)}
                    onNavigateToParent={navigateToParent}
                    onNavigateToFolder={(f) => handleFolderNavigate(f)}
                    enableSwipeNavigation
                  />
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Mobile Bottom Action Dock */}
        <div
          className="fixed left-0 right-0 z-40 px-3 sm:hidden"
          style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
        >
          <div className="mx-auto flex max-w-md items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/95 p-2 shadow-lg backdrop-blur-md">
            <button
              type="button"
              onClick={handleUploadTrigger}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-xs font-medium text-[var(--accent-fg)] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload</span>
            </button>
            <CreateFolderDialog
              currentFolder={currentFolder}
              onSuccess={handleCreateFolderSuccess}
            >
              <button
                type="button"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--fg)] cursor-pointer"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>New Folder</span>
              </button>
            </CreateFolderDialog>
          </div>
        </div>

      </div>
    </ConsoleShell>
  );
}
