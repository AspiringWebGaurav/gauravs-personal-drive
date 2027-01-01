"use client";

import React, { useEffect, useState } from "react";
import { usageService } from "@/services/usageService";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Database,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format } from "date-fns";
import { ConsoleShell } from "@/components/gpd-ui/ConsoleShell";
import { GpdLogo } from "@/components/gpd-ui/GpdLogo";

export default function CostDashboard() {
  const [stats, setStats] = useState<any[]>([]);
  const [globalStorage, setGlobalStorage] = useState(0);
  const [loading, setLoading] = useState(true);

  const STORAGE_COST_PER_GB = 0.026;
  const DOWNLOAD_COST_PER_GB = 0.12;
  const OPS_COST_PER_100K = 0.18;

  const loadData = async () => {
    setLoading(true);
    try {
      const [usageData, totalStorage] = await Promise.all([
        usageService.getUsageStats(30),
        usageService.getGlobalStorage(),
      ]);
      setStats(usageData);
      setGlobalStorage(totalStorage);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const formatBytes = (bytes: number | undefined) => {
    if (bytes === undefined || bytes === 0) return "0 B";
    const k = 1024;
    const size = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${size[i]}`;
  };

  const calculateEstimatedCost = () => {
    const totalStorageGB = globalStorage / (1024 * 1024 * 1024);
    const storageCost = totalStorageGB * STORAGE_COST_PER_GB;

    let totalBandwidth = 0;
    let totalOps = 0;
    stats.forEach((d) => {
      totalBandwidth += d.bandwidthBytes || 0;
      totalOps += (d.reads || 0) + (d.writes || 0);
    });

    const bandwidthGB = totalBandwidth / (1024 * 1024 * 1024);
    const bandwidthCost = bandwidthGB * DOWNLOAD_COST_PER_GB;
    const opsCost = (totalOps / 100000) * OPS_COST_PER_100K;

    return {
      total: (storageCost + bandwidthCost + opsCost).toFixed(4),
      bandwidthGB: bandwidthGB.toFixed(2),
      totalOps,
      breakdown: {
        storage: storageCost.toFixed(4),
        bandwidth: bandwidthCost.toFixed(4),
        ops: opsCost.toFixed(4),
      },
    };
  };

  const cost = calculateEstimatedCost();

  return (
    <ConsoleShell>
      <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg)] text-[var(--fg)]">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <BarChart3 className="h-4 w-4 shrink-0 text-[var(--fg-muted)]" />
            <h1 className="truncate text-sm font-semibold tracking-tight text-[var(--fg)]">
              Cost &amp; Usage
            </h1>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-5">
          {loading ? (
            <div className="flex min-h-[360px] items-center justify-center">
              <GpdLogo variant="loader" label="Loading usage metrics..." />
            </div>
          ) : (
            <div className="mx-auto max-w-6xl space-y-4 sm:space-y-5">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
                {[
                  {
                    label: "Est. Monthly Cost",
                    value: `$${cost.total}`,
                    icon: TrendingUp,
                  },
                  {
                    label: "Global Storage",
                    value: formatBytes(globalStorage),
                    icon: Database,
                  },
                  {
                    label: "30d Bandwidth",
                    value: `${cost.bandwidthGB} GB`,
                    icon: Activity,
                  },
                  {
                    label: "Total Operations",
                    value: cost.totalOps.toLocaleString(),
                    icon: AlertTriangle,
                  },
                ].map(({ label, value, icon: Icon }) => (
                  <div
                    key={label}
                    className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3 sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-[11px] text-[var(--fg-muted)]">
                      <span className="truncate">{label}</span>
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--fg-subtle)]" />
                    </div>
                    <div className="mt-1.5 truncate text-lg font-semibold tracking-tight text-[var(--fg)] sm:mt-2 sm:text-xl tabular-nums">
                      {value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 sm:p-4">
                  <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                    Bandwidth (30 days)
                  </h2>
                  <div className="h-[220px] w-full min-w-0 sm:h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={stats}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 10, fill: "var(--fg-subtle)" }}
                          tickFormatter={(val) => {
                            try {
                              return format(new Date(val), "MMM d");
                            } catch {
                              return val;
                            }
                          }}
                        />
                        <YAxis
                          tick={{ fontSize: 10, fill: "var(--fg-subtle)" }}
                          tickFormatter={(val) => formatBytes(val)}
                        />
                        <Tooltip
                          formatter={(val: any) => formatBytes(Number(val))}
                          contentStyle={{
                            backgroundColor: "var(--surface-elevated)",
                            borderColor: "var(--border)",
                            fontSize: "12px",
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="bandwidthBytes"
                          stroke="#0fb9b1"
                          strokeWidth={2}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 sm:p-4">
                  <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                    Reads &amp; Writes (30 days)
                  </h2>
                  <div className="h-[220px] w-full min-w-0 sm:h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 10, fill: "var(--fg-subtle)" }}
                          tickFormatter={(val) => {
                            try {
                              return format(new Date(val), "MMM d");
                            } catch {
                              return val;
                            }
                          }}
                        />
                        <YAxis tick={{ fontSize: 10, fill: "var(--fg-subtle)" }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--surface-elevated)",
                            borderColor: "var(--border)",
                            fontSize: "12px",
                          }}
                        />
                        <Bar dataKey="reads" fill="#38bdf8" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="writes" fill="#818cf8" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      </div>
    </ConsoleShell>
  );
}
