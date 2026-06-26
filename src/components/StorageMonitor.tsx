"use client";

import React from "react";
import { HardDrive, Cloud, Smartphone, AlertTriangle, Trash2 } from "lucide-react";
import { Progress } from "./ui/progress";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";
import { formatBytes } from "../lib/storage-manager";
import { useStore } from "../store/useStore";

export default function StorageMonitor() {
  const { storageUsage, setStorageUsage } = useStore();

  const b2Percent = Math.round(storageUsage.b2.percent * 100);
  const localPercent = Math.round(storageUsage.local.percent * 100);

  return (
    <div className="space-y-4 p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-zinc-100 dark:text-zinc-900">
          Storage Usage
        </h3>
        {storageUsage.critical && (
          <div className="flex items-center gap-1 text-xs text-red-400">
            <AlertTriangle className="h-3 w-3" />
            <span>Critical</span>
          </div>
        )}
        {storageUsage.warning && !storageUsage.critical && (
          <div className="flex items-center gap-1 text-xs text-amber-400">
            <AlertTriangle className="h-3 w-3" />
            <span>Warning</span>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-zinc-400">
              <Cloud className="h-3 w-3" />
              <span>Cloud (B2)</span>
            </div>
            <span className="text-zinc-500">
              {formatBytes(storageUsage.b2.used)} / {formatBytes(storageUsage.b2.limit)}
            </span>
          </div>
          <Progress
            value={b2Percent}
            className="h-1.5"
            indicatorClassName={cn(
              b2Percent > 90 ? "bg-red-500" : b2Percent > 75 ? "bg-amber-500" : "bg-zinc-400"
            )}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-zinc-400">
              <Smartphone className="h-3 w-3" />
              <span>Local</span>
            </div>
            <span className="text-zinc-500">
              {formatBytes(storageUsage.local.used)} / {formatBytes(storageUsage.local.limit)}
            </span>
          </div>
          <Progress
            value={localPercent}
            className="h-1.5"
            indicatorClassName={cn(
              localPercent > 95 ? "bg-red-500" : localPercent > 80 ? "bg-amber-500" : "bg-zinc-400"
            )}
          />
        </div>
      </div>

      {(storageUsage.warning || storageUsage.critical) && (
        <div className="pt-2 border-t border-zinc-800 dark:border-zinc-200">
          <p className="text-xs text-zinc-500 mb-2">
            {storageUsage.critical
              ? "Storage is critically full. Remove media to continue using the app."
              : "Storage is getting full. Consider removing expendable media."}
          </p>
          <Button variant="outline" size="sm" className="gap-1.5">
            <Trash2 className="h-3 w-3" />
            Review & Clean Up
          </Button>
        </div>
      )}
    </div>
  );
}
