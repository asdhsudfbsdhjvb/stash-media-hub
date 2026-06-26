"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  BarChart3,
  Clock,
  CheckCircle2,
  AlertCircle,
  PauseCircle,
  XCircle,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import MediaCard from "../../components/MediaCard";
import { cn, getStatusColor } from "../../lib/utils";
import { getAllMediaLocally, getUserMediaLocally } from "../../lib/local-store";
import { useStore } from "../../store/useStore";
import { MEDIA_STATUSES } from "../../lib/constants";
import type { MediaItem, UserMedia } from "../../lib/types";

export default function TrackerPage() {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [userMedia, setUserMedia] = useState<UserMedia[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [allMedia, allUserMedia] = await Promise.all([
        getAllMediaLocally(),
        getUserMediaLocally("user"),
      ]);
      setMedia(allMedia);
      setUserMedia(allUserMedia);
    } catch (e) {
      console.error("Failed to load tracker data:", e);
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    total: media.length,
    finished: userMedia.filter((um) => um.status === "finished").length,
    in_progress: userMedia.filter((um) => um.status === "in_progress").length,
    want_to_finish: userMedia.filter((um) => um.status === "want_to_finish").length,
    on_hold: userMedia.filter((um) => um.status === "on_hold").length,
    dropped: userMedia.filter((um) => um.status === "dropped").length,
    total_progress: userMedia.reduce((sum, um) => sum + um.progress, 0),
    avg_progress:
      userMedia.length > 0
        ? userMedia.reduce((sum, um) => sum + um.progress, 0) / userMedia.length
        : 0,
  };

  const filteredUserMedia =
    filter === "all"
      ? userMedia
      : userMedia.filter((um) => um.status === filter);

  const filteredMedia = filteredUserMedia
    .map((um) => ({
      userMedia: um,
      media: media.find((m) => m.id === um.media_id),
    }))
    .filter((item) => item.media)
    .sort(
      (a, b) =>
        new Date(b.userMedia.last_accessed).getTime() -
        new Date(a.userMedia.last_accessed).getTime()
    );

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-zinc-800 dark:border-zinc-200 bg-zinc-950/80 backdrop-blur">
        <div className="flex items-center gap-3 p-4">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-medium">Media Tracker</h1>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
            <div className="flex items-center gap-2 text-zinc-400 dark:text-zinc-600 mb-2">
              <BarChart3 className="h-4 w-4" />
              <span className="text-xs">Total</span>
            </div>
            <p className="text-2xl font-bold">{stats.total}</p>
          </div>

          <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
            <div className="flex items-center gap-2 text-green-400 mb-2">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-xs">Finished</span>
            </div>
            <p className="text-2xl font-bold">{stats.finished}</p>
          </div>

          <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
            <div className="flex items-center gap-2 text-yellow-400 mb-2">
              <Clock className="h-4 w-4" />
              <span className="text-xs">In Progress</span>
            </div>
            <p className="text-2xl font-bold">{stats.in_progress}</p>
          </div>

          <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
            <div className="flex items-center gap-2 text-blue-400 mb-2">
              <AlertCircle className="h-4 w-4" />
              <span className="text-xs">Want to Watch</span>
            </div>
            <p className="text-2xl font-bold">{stats.want_to_finish}</p>
          </div>
        </div>

        <div className="p-4 rounded-lg border border-zinc-800 dark:border-zinc-200">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600 mb-3">
            Completion Rate
          </h3>
          <div className="relative h-3 rounded-full bg-zinc-800 dark:bg-zinc-200 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-green-500 transition-all"
              style={{
                width: `${stats.total > 0 ? (stats.finished / stats.total) * 100 : 0}%`,
              }}
            />
          </div>
          <p className="text-xs text-zinc-500 mt-2">
            {stats.total > 0
              ? `${Math.round((stats.finished / stats.total) * 100)}% completed`
              : "No media tracked yet"}
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600">
            Filter by Status
          </h3>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={filter === "all" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setFilter("all")}
            >
              All ({userMedia.length})
            </Button>
            {MEDIA_STATUSES.map((s) => {
              const count = userMedia.filter((um) => um.status === s.value).length;
              return (
                <Button
                  key={s.value}
                  variant={filter === s.value ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setFilter(s.value)}
                >
                  {s.label} ({count})
                </Button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600">
            Recently Accessed
          </h3>

          {loading ? (
            <p className="text-zinc-500 text-sm">Loading...</p>
          ) : filteredMedia.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-zinc-500">
                {filter === "all"
                  ? "No media tracked yet. Visit the library to start tracking."
                  : `No media with status "${filter}"`}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredMedia.map(({ userMedia: um, media: m }) => (
                <MediaCard
                  key={m!.id}
                  media={m!}
                  userMedia={um}
                  viewMode="list"
                  onClick={() => {
                    window.location.href = `/library/${m!.id}`;
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
