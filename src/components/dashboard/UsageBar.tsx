"use client";

import useSWR from "swr";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { HardDrive, AlertTriangle, RefreshCw, Loader2, Cloud, Zap, Sparkles } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface UsageBarProps {
  projectId?: string;
  pollMs?: number;
}

interface QuotaData {
  projectId: string;
  monthKey: string;
  usedBytes: number;
  limitBytes: number;
  usedPhysicalBytes: number;
  deletedBytesAccrued: number;
  resetAt: string;
  calculationMethod?: string;
  timestamp?: string;
  usagePercentage?: number;
  usageFormatted?: {
    usedMB: number;
    limitMB: number;
    physicalMB: number;
    deletedMB: number;
  };
  debug?: any;
}

import { useBurnControl } from "@/components/providers/BurnControlProvider";

export function UsageBar({
  projectId = "default",
  pollMs = 0,
}: UsageBarProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [lastUploadTime, setLastUploadTime] = useState<number>(0);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const [open, setOpen] = useState(false);
  const [animatedProgress, setAnimatedProgress] = useState(0);

  const { syncStatus } = useBurnControl();

  // Adaptive polling: only poll while actively uploading or recently uploaded; otherwise rely on events
  const activePollMs = useMemo(() => {
    if (syncStatus === 'suspended' || syncStatus === 'passive') return 0; // Pause polling

    const dt = Date.now() - lastUploadTime;
    if (isUploading) return 5000;
    if (dt < 30000 && lastUploadTime > 0) return 15000;
    return pollMs;
  }, [isUploading, lastUploadTime, pollMs, syncStatus]);

  const { data, mutate, error, isValidating } = useSWR<QuotaData>(
    `/api/quota?projectId=${projectId}&realtime=true`,
    fetcher,
    {
      refreshInterval: activePollMs,
      dedupingInterval: 2000,
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      errorRetryCount: 3,
      errorRetryInterval: 2000,
      onError: (e) => console.error("📊 UsageBar SWR error:", e),
    }
  );

  const handleManualRefresh = async () => {
    if (isManualRefreshing) return;
    setIsManualRefreshing(true);

    // Ensure animation runs for at least 800ms for better UX
    const minDelay = new Promise(resolve => setTimeout(resolve, 800));

    try {
      const refreshPromise = async () => {
        await mutate();
      };

      await Promise.all([refreshPromise(), minDelay]);

    } catch (e) {
      console.error("❌ Manual refresh failed:", e);
    } finally {
      setIsManualRefreshing(false);
    }
  };

  // Upload/file events
  useEffect(() => {
    const onUploadStart = () => {
      setIsUploading(true);
      setLastUploadTime(Date.now());
    };
    const onUploadComplete = () => {
      setIsUploading(false);
      setLastUploadTime(Date.now());
      mutate();
    };
    const onFileOp = () => {
      setLastUploadTime(Date.now());
      setTimeout(() => mutate(), 500);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === "quota:update") mutate();
    };
    const onQuotaUpdate = () => mutate();

    window.addEventListener("upload:start", onUploadStart);
    window.addEventListener("upload:complete", onUploadComplete);
    window.addEventListener("file:operation", onFileOp);
    window.addEventListener("storage", onStorage);
    window.addEventListener("quota:update", onQuotaUpdate);

    return () => {
      window.removeEventListener("upload:start", onUploadStart);
      window.removeEventListener("upload:complete", onUploadComplete);
      window.removeEventListener("file:operation", onFileOp);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("quota:update", onQuotaUpdate);
    };
  }, [mutate]);

  // Data
  const usedBytes = data?.usedBytes ?? 0;
  const limitBytes = data?.limitBytes ?? 5 * 1024 * 1024 * 1024;
  const resetAt = data?.resetAt;
  const usedPhysicalBytes = data?.usedPhysicalBytes ?? 0;
  const deletedBytesAccrued = data?.deletedBytesAccrued ?? 0;

  const isDataValid =
    data &&
    typeof data.usedBytes === "number" &&
    data.usedBytes >= 0 &&
    limitBytes > 0;

  const pct =
    data?.usagePercentage ??
    (isDataValid
      ? Math.min(100, Math.max(0, (usedBytes / Math.max(1, limitBytes)) * 100))
      : 0);

  // Animation effect
  useEffect(() => {
    const timer = setTimeout(() => setAnimatedProgress(pct), 100);
    return () => clearTimeout(timer);
  }, [pct]);

  const isNear = pct >= 90 && pct < 100;
  const isAt = pct >= 100;

  const formatBytes = (bytes: number) => {
    if (!bytes) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500 shadow-red-500/50';
    if (percentage >= 75) return 'bg-amber-500 shadow-amber-500/50';
    return 'bg-gradient-to-r from-blue-500 to-purple-500 shadow-blue-500/50';
  };

  const getUsageStatusText = (percentage: number) => {
    if (percentage >= 90) return 'Critical Storage';
    if (percentage >= 75) return 'Running Low';
    return 'Storage Available';
  };

  return (
    <div className="w-full space-y-2">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-w-0 items-center gap-1.5 text-left text-[11px] font-medium text-[var(--fg)] transition-opacity hover:opacity-80 cursor-pointer"
          title="View storage details"
        >
          <HardDrive className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)]" />
          <span className="truncate">Storage</span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="font-mono text-[10px] font-medium tabular-nums text-[var(--fg-muted)]">
            {formatBytes(usedBytes).replace(" Bytes", " B")} /{" "}
            {formatBytes(limitBytes).replace(" Bytes", " B")}
          </span>
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isManualRefreshing}
            aria-label="Refresh storage quota"
            title="Refresh quota"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`h-3 w-3 ${isManualRefreshing ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Crisp Flat Progress Track */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block w-full cursor-pointer text-left"
        aria-label={`Storage used: ${pct.toFixed(1)}%`}
      >
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
          <motion.div
            className={`h-full rounded-full ${
              pct >= 90
                ? "bg-red-500"
                : pct >= 75
                  ? "bg-amber-500"
                  : "bg-[var(--accent)]"
            }`}
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, Math.max(0, animatedProgress))}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--fg-subtle)]">
          <span className={pct >= 90 ? "text-red-500 font-medium" : ""}>
            {isUploading ? "Uploading..." : getUsageStatusText(pct)}
          </span>
          <span className="font-mono tabular-nums">{pct.toFixed(0)}%</span>
        </div>
      </button>

      {/* Details dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md glass-card">
          <DialogHeader>
            <DialogTitle>Free plan quota</DialogTitle>
            <DialogDescription>
              Deletions still count toward this month&apos;s billable usage. Quotas
              reset monthly.
            </DialogDescription>
          </DialogHeader>
          <div className="text-sm space-y-2">
            <div className="flex justify-between tabular-nums">
              <span>Physical storage</span>
              <span>{formatBytes(usedPhysicalBytes)}</span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span>Deleted (this month)</span>
              <span>{formatBytes(deletedBytesAccrued)}</span>
            </div>
            <hr className="my-2 border-white/10" />
            <div className="flex justify-between font-medium tabular-nums">
              <span>Billable usage</span>
              <span>{formatBytes(usedBytes)}</span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span>Limit</span>
              <span>{formatBytes(limitBytes)}</span>
            </div>
            <div className="flex justify-between">
              <span>Resets</span>
              <span>
                {resetAt ? new Date(resetAt).toLocaleString() : "—"}
              </span>
            </div>

            {/* Debug Info */}
            {process.env.NODE_ENV === "development" && (
              <>
                {data?.debug && (
                  <div className="mt-2 text-[11px] opacity-70 font-mono bg-black/10 p-2 rounded">
                    Files: {data.debug.validFiles}/{data.debug.totalFiles}
                    {data.debug.invalidFiles > 0 && (
                      <span className="text-red-500">
                        {" "}
                        ({data.debug.invalidFiles} invalid)
                      </span>
                    )}
                  </div>
                )}
                {error && (
                  <div className="text-red-500 text-[11px]">
                    Error: {error.message}
                  </div>
                )}
              </>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="secondary"
              size="default"
              asChild
            >
              <a
                href="https://firebase.google.com/pricing"
                target="_blank"
                rel="noopener noreferrer"
              >
                Pricing
              </a>
            </Button>
            <Button
              variant="default"
              size="default"
              onClick={() => setOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
