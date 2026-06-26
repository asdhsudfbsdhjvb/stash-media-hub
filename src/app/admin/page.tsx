"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  Shield,
  Ban,
  CheckCircle,
  XCircle,
  Users,
  AlertTriangle,
  Key,
  Download,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Progress } from "../../components/ui/progress";
import { cn } from "../../lib/utils";
import {
  getViolations,
  getActiveBans,
  adminUnban,
} from "../../lib/security";
import { getStorageStatus, suggestCleanup, formatBytes } from "../../lib/storage-manager";
import { useStore } from "../../store/useStore";
import type { Violation } from "../../lib/types";

export default function AdminPage() {
  const [violations, setViolations] = useState<Violation[]>([]);
  const [activeBans, setActiveBans] = useState<Violation[]>([]);
  const [adminPassword, setAdminPassword] = useState("");
  const [unbanTarget, setUnbanTarget] = useState("");
  const [unbanMessage, setUnbanMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [storageStatus, setStorageStatus] = useState<any>(null);
  const [cleanupSuggestions, setCleanupSuggestions] = useState<any[]>([]);

  const { storageUsage, setStorageUsage } = useStore();

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    try {
      const [v, b, s] = await Promise.all([
        getViolations(),
        getActiveBans(),
        getStorageStatus(),
      ]);
      setViolations(v);
      setActiveBans(b);
      setStorageStatus(s);
      setStorageUsage(s);

      const cleanup = await suggestCleanup();
      setCleanupSuggestions(cleanup.items);
    } catch (e) {
      console.error("Failed to load admin data:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleUnban = async () => {
    if (!adminPassword) return;

    const result = await adminUnban(adminPassword, unbanTarget || undefined);
    setUnbanMessage(result.message);

    if (result.success) {
      setAdminPassword("");
      setUnbanTarget("");
      loadAdminData();
    }
  };

  const handleExportBackup = async () => {
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();

    const media = await (await import("../../lib/local-store")).getAllMediaLocally();
    const userMedia = await (await import("../../lib/local-store")).getUserMediaLocally("user");

    zip.file("media.json", JSON.stringify(media, null, 2));
    zip.file("user-media.json", JSON.stringify(userMedia, null, 2));
    zip.file("violations.json", JSON.stringify(violations, null, 2));
    zip.file("export-date.json", JSON.stringify(new Date().toISOString()));

    const content = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(content);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stash-backup-${new Date().toISOString().split("T")[0]}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-zinc-800 dark:border-zinc-200 bg-zinc-950/80 backdrop-blur">
        <div className="flex items-center gap-3 p-4">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-medium">Admin Panel</h1>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
            <div className="flex items-center gap-2 text-zinc-400 dark:text-zinc-600 mb-2">
              <Shield className="h-4 w-4" />
              <span className="text-xs">Active Bans</span>
            </div>
            <p className="text-2xl font-bold">{activeBans.length}</p>
          </div>

          <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
            <div className="flex items-center gap-2 text-amber-400 mb-2">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-xs">Total Violations</span>
            </div>
            <p className="text-2xl font-bold">{violations.length}</p>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600">
            Ban Management
          </h3>

          <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200 space-y-4">
            <div>
              <label className="text-sm text-zinc-400 dark:text-zinc-600 mb-1 block">
                Admin Password
              </label>
              <Input
                type="password"
                placeholder="Enter admin password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm text-zinc-400 dark:text-zinc-600 mb-1 block">
                Target IP or Fingerprint (optional)
              </label>
              <Input
                placeholder="Leave empty to unban all"
                value={unbanTarget}
                onChange={(e) => setUnbanTarget(e.target.value)}
              />
            </div>

            {unbanMessage && (
              <p
                className={cn(
                  "text-sm",
                  unbanMessage.includes("success")
                    ? "text-green-400"
                    : "text-red-400"
                )}
              >
                {unbanMessage}
              </p>
            )}

            <Button
              onClick={handleUnban}
              disabled={!adminPassword}
              className="gap-2"
            >
              <Key className="h-4 w-4" />
              Unban Device
            </Button>
          </div>

          {activeBans.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-zinc-500">
                Currently Banned Devices
              </h4>
              {activeBans.map((ban) => (
                <div
                  key={ban.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-red-500/10 border border-red-500/20"
                >
                  <div>
                    <p className="text-sm text-red-400">{ban.type}</p>
                    <p className="text-xs text-red-400/70 font-mono">
                      IP: {ban.ip} | Fingerprint: {ban.fingerprint?.slice(0, 20)}...
                    </p>
                    <p className="text-xs text-red-400/50">
                      {new Date(ban.created_at).toLocaleString()}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      const result = await adminUnban(
                        adminPassword || prompt("Enter admin password:") || "",
                        ban.ip,
                        ban.fingerprint || undefined
                      );
                      if (result.success) loadAdminData();
                    }}
                  >
                    <CheckCircle className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600">
            Storage Management
          </h3>

          {storageStatus && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
                <h4 className="text-sm font-medium mb-3">Cloud (B2)</h4>
                <Progress
                  value={storageStatus.b2.percent * 100}
                  className="h-2 mb-2"
                  indicatorClassName={cn(
                    storageStatus.b2.percent > 0.9
                      ? "bg-red-500"
                      : storageStatus.b2.percent > 0.75
                      ? "bg-amber-500"
                      : "bg-zinc-400"
                  )}
                />
                <p className="text-xs text-zinc-500">
                  {formatBytes(storageStatus.b2.used)} / {formatBytes(storageStatus.b2.limit)}
                </p>
              </div>

              <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
                <h4 className="text-sm font-medium mb-3">Local</h4>
                <Progress
                  value={storageStatus.local.percent * 100}
                  className="h-2 mb-2"
                  indicatorClassName={cn(
                    storageStatus.local.percent > 0.95
                      ? "bg-red-500"
                      : storageStatus.local.percent > 0.8
                      ? "bg-amber-500"
                      : "bg-zinc-400"
                  )}
                />
                <p className="text-xs text-zinc-500">
                  {formatBytes(storageStatus.local.used)} / {formatBytes(storageStatus.local.limit)}
                </p>
              </div>
            </div>
          )}

          {cleanupSuggestions.length > 0 && (
            <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
              <h4 className="text-sm font-medium mb-3">Cleanup Suggestions</h4>
              <div className="space-y-2">
                {cleanupSuggestions.slice(0, 5).map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-zinc-400">{item.media.title}</span>
                    <span className="text-xs text-zinc-500">
                      {formatBytes(item.estimatedSpace)} - {item.reason}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600">
            Data Export
          </h3>

          <Button variant="outline" className="gap-2" onClick={handleExportBackup}>
            <Download className="h-4 w-4" />
            Export Backup (.zip)
          </Button>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600">
            Recent Violations
          </h3>

          {violations.length === 0 ? (
            <p className="text-sm text-zinc-500">No violations recorded.</p>
          ) : (
            <div className="space-y-2">
              {violations.slice(0, 20).map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50 dark:bg-zinc-100"
                >
                  <div>
                    <p className="text-sm">
                      <span
                        className={cn(
                          "font-medium",
                          v.type === "wrong_password" ? "text-amber-400" : "text-red-400"
                        )}
                      >
                        {v.type}
                      </span>
                    </p>
                    <p className="text-xs text-zinc-500 font-mono">
                      IP: {v.ip} | {new Date(v.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {v.is_banned && (
                      <Ban className="h-4 w-4 text-red-400" />
                    )}
                    {v.resolved_at && (
                      <CheckCircle className="h-4 w-4 text-green-400" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
