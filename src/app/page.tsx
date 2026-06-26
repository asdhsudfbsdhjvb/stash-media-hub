"use client";

import React, { useState, useEffect } from "react";
import { Lock, Eye, EyeOff, Shield, AlertTriangle } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { cn } from "../lib/utils";
import { checkPassword, selfUnban } from "../lib/security";
import { detectDevice } from "../lib/utils";
import { useStore } from "../store/useStore";

export default function HomePage() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [banned, setBanned] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [showSelfUnban, setShowSelfUnban] = useState(false);
  const [unbanPassword, setUnbanPassword] = useState("");
  const [unbanResult, setUnbanResult] = useState("");

  const { setVerified, setDevice } = useStore();

  useEffect(() => {
    const device = detectDevice();
    setDevice(device);
  }, [setDevice]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await checkPassword(password);

      if (result.success) {
        setVerified(true);
        window.location.href = "/library";
      } else {
        setError(result.reason || "Wrong password");
        setAttempts((a) => a + 1);
        if (result.banned) {
          setBanned(true);
        }
      }
    } catch {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelfUnban = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setUnbanResult("");

    try {
      const result = await selfUnban(unbanPassword);
      setUnbanResult(result.message);
      if (result.success) {
        setBanned(false);
        setAttempts(0);
        setError("");
      }
    } catch {
      setUnbanResult("An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <div className="h-16 w-16 rounded-2xl bg-zinc-800 dark:bg-zinc-200 flex items-center justify-center">
              <Lock className="h-8 w-8 text-zinc-400 dark:text-zinc-600" />
            </div>
          </div>
          <h1 className="text-2xl font-bold">Stash</h1>
          <p className="text-sm text-zinc-500">Your Media, Your Rules</p>
        </div>

        {banned ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-red-400 mt-0.5" />
                <div>
                  <h3 className="text-sm font-medium text-red-400">
                    Device Permanently Banned
                  </h3>
                  <p className="text-xs text-red-400/70 mt-1">
                    Too many failed password attempts. This device has been locked.
                    Use the self-unban option below if you know the master password.
                  </p>
                </div>
              </div>
            </div>

            {!showSelfUnban ? (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setShowSelfUnban(true)}
              >
                Self-Unban (Requires Password)
              </Button>
            ) : (
              <form onSubmit={handleSelfUnban} className="space-y-3">
                <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700">
                  <p className="text-xs text-zinc-400 mb-3">
                    Enter the master password to unban this device.
                  </p>
                  <Input
                    type="password"
                    placeholder="Master password"
                    value={unbanPassword}
                    onChange={(e) => setUnbanPassword(e.target.value)}
                  />
                </div>

                {unbanResult && (
                  <p
                    className={cn(
                      "text-xs",
                      unbanResult.includes("success")
                        ? "text-green-400"
                        : "text-red-400"
                    )}
                  >
                    {unbanResult}
                  </p>
                )}

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    className="flex-1"
                    onClick={() => setShowSelfUnban(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="default"
                    className="flex-1"
                    disabled={loading || !unbanPassword}
                  >
                    {loading ? "Processing..." : "Unban"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter access password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              {error && (
                <div className="flex items-center gap-2 text-xs text-red-400">
                  <AlertTriangle className="h-3 w-3" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loading || !password}
            >
              {loading ? "Verifying..." : "Enter Stash"}
            </Button>

            {attempts > 0 && !banned && (
              <p className="text-center text-xs text-zinc-500">
                {3 - attempts} attempt{3 - attempts !== 1 ? "s" : ""} remaining
                before permanent ban
              </p>
            )}
          </form>
        )}

        <p className="text-center text-xs text-zinc-600">
          Personal media tracker with offline support
        </p>
      </div>
    </div>
  );
}
