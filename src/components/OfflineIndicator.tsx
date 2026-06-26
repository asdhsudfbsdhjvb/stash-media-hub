"use client";

import React from "react";
import { Wifi, WifiOff } from "lucide-react";
import { cn } from "../lib/utils";
import { useStore } from "../store/useStore";

export default function OfflineIndicator() {
  const { isOffline, syncStatus } = useStore();

  const isOnline = syncStatus.online && !isOffline;

  return (
    <div
      className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
        isOnline
          ? "bg-green-500/10 text-green-400 dark:bg-green-500/10 dark:text-green-600"
          : "bg-amber-500/10 text-amber-400 dark:bg-amber-500/10 dark:text-amber-600"
      )}
    >
      {isOnline ? (
        <>
          <Wifi className="h-3 w-3" />
          <span>Online</span>
          {syncStatus.pendingItems > 0 && (
            <span className="ml-1 text-zinc-500">
              ({syncStatus.pendingItems} pending)
            </span>
          )}
        </>
      ) : (
        <>
          <WifiOff className="h-3 w-3" />
          <span>Offline</span>
        </>
      )}
    </div>
  );
}
