"use client";

import { Cloud, FolderPlus, Upload } from "lucide-react";
import { CreateFolderDialog } from "./CreateFolderDialog";
import { useSwipeGesture } from "@/hooks/useSwipeGesture";

interface FolderData {
  id: string;
  name: string;
  userId: string;
  parentId: string | null;
  createdAt: any;
  updatedAt?: any;
}

interface EmptyStateProps {
  currentFolder: FolderData | null;
  onUploadTrigger: () => void;
  folderHierarchy?: FolderData[];
  onNavigateHome?: () => void;
  onNavigateToParent?: () => void;
  onNavigateToFolder?: (folder: FolderData | null) => void;
  enableSwipeNavigation?: boolean;
}

export function EmptyState({
  currentFolder,
  onUploadTrigger,
  onNavigateToParent,
  enableSwipeNavigation = true,
}: EmptyStateProps) {
  const isRootFolder = !currentFolder;

  const { elementRef: swipeRef } = useSwipeGesture({
    onSwipeRight: () => {
      if (currentFolder && onNavigateToParent) {
        onNavigateToParent();
      }
    },
    threshold: 100,
    enabled: enableSwipeNavigation && !isRootFolder,
  });

  return (
    <div
      ref={swipeRef as any}
      className="flex h-full min-h-0 w-full flex-col items-center justify-center overflow-hidden p-4 text-center sm:p-6"
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]">
          <Cloud className="h-5 w-5" />
        </div>

        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-[var(--fg)] sm:text-lg">
            {isRootFolder ? "Welcome to your drive" : "This folder is empty"}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
            {isRootFolder
              ? "Upload your first file or create a folder to get started."
              : "Drop files here or create a subfolder to organize this space."}
          </p>
        </div>

        <div className="mt-1 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onUploadTrigger}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90 sm:w-auto cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Files</span>
          </button>

          <CreateFolderDialog
            currentFolder={currentFolder}
            onSuccess={() => {
              window.dispatchEvent(new CustomEvent("quota:update"));
            }}
          >
            <button
              type="button"
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--border-strong)] sm:w-auto cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>Create Folder</span>
            </button>
          </CreateFolderDialog>
        </div>
      </div>
    </div>
  );
}
