"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  LayoutGrid,
  List,
  Plus,
  Upload,
  Trash2,
  Wifi,
  WifiOff,
  HardDrive,
  Settings,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import MediaCard from "../../components/MediaCard";
import SearchBar from "../../components/SearchBar";
import OfflineIndicator from "../../components/OfflineIndicator";
import StorageMonitor from "../../components/StorageMonitor";
import { cn } from "../../lib/utils";
import {
  getAllMediaLocally,
  getUserMediaLocally,
  getLocalStorageUsage,
  saveMediaLocally,
  saveUserMediaLocally,
  addToSyncQueue,
} from "../../lib/local-store";
import { uploadMedia, deleteMedia, getStorageStatus } from "../../lib/storage-manager";
import { syncAll, startAutoSync, downloadForOffline } from "../../lib/sync-engine";
import { useStore } from "../../store/useStore";
import type { MediaItem, UserMedia } from "../../lib/types";

export default function LibraryPage() {
  const {
    media,
    setMedia,
    userMedia,
    setUserMedia,
    viewMode,
    setViewMode,
    selectedMedia,
    setSelectedMedia,
    searchQuery,
    filterType,
    filterStatus,
    sortBy,
    isUploading,
    setIsUploading,
    uploadProgress,
    setUploadProgress,
    storageUsage,
    setStorageUsage,
    setCurrentMedia,
  } = useStore();

  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [showStorage, setShowStorage] = useState(false);
  const [newMediaTitle, setNewMediaTitle] = useState("");
  const [newMediaTags, setNewMediaTags] = useState("");
  const [newMediaPriority, setNewMediaPriority] = useState<"critical" | "important" | "expendable">("important");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadMedia();
    startAutoSync(30000);
    loadStorageStatus();

    const handleOnline = () => syncAll();
    const handleOffline = () => {};

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const loadMedia = async () => {
    try {
      const [allMedia, localUsage] = await Promise.all([
        getAllMediaLocally(),
        getLocalStorageUsage(),
      ]);

      setMedia(allMedia);
      setStorageUsage({
        ...storageUsage,
        local: {
          ...storageUsage.local,
          used: localUsage,
        },
      });
    } catch (e) {
      console.error("Failed to load media:", e);
    } finally {
      setLoading(false);
    }
  };

  const loadStorageStatus = async () => {
    try {
      const status = await getStorageStatus();
      setStorageUsage(status);
    } catch (e) {
      console.error("Failed to load storage status:", e);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setShowUpload(false);

    try {
      const tags = newMediaTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const mediaItem = await uploadMedia(
        file,
        {
          title: newMediaTitle || file.name,
          priority: newMediaPriority,
          tags,
        },
        (progress) => setUploadProgress(progress)
      );

      setMedia([mediaItem, ...useStore.getState().media]);
      setNewMediaTitle("");
      setNewMediaTags("");
    } catch (e) {
      console.error("Upload failed:", e);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async () => {
    if (selectedMedia.length === 0) return;

    if (!confirm(`Delete ${selectedMedia.length} item(s)?`)) return;

    for (const id of selectedMedia) {
      await deleteMedia(id);
    }

    setMedia(useStore.getState().media.filter((m) => !selectedMedia.includes(m.id)));
    setSelectedMedia([]);
  };

  const handleDownloadOffline = async (mediaId: string) => {
    await downloadForOffline(mediaId);
  };

  const filteredMedia = media
    .filter((m) => {
      if (filterType !== "all" && m.type !== filterType) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          m.title.toLowerCase().includes(query) ||
          m.tags.some((t) => t.toLowerCase().includes(query)) ||
          m.metadata.author?.toLowerCase().includes(query)
        );
      }
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "title":
          return a.title.localeCompare(b.title);
        case "file_size":
          return b.file_size - a.file_size;
        case "updated_at":
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 border-r border-zinc-800 dark:border-zinc-200 p-4 hidden md:flex flex-col">
        <div className="flex items-center gap-2 mb-8">
          <div className="h-8 w-8 rounded-lg bg-zinc-800 dark:bg-zinc-200 flex items-center justify-center">
            <HardDrive className="h-4 w-4 text-zinc-400 dark:text-zinc-600" />
          </div>
          <span className="font-bold">Stash</span>
        </div>

        <nav className="flex-1 space-y-1">
          <a
            href="/library"
            className="flex items-center gap-3 px-3 py-2 rounded-lg bg-zinc-800 dark:bg-zinc-200 text-sm font-medium"
          >
            <LayoutGrid className="h-4 w-4" />
            Library
          </a>
          <a
            href="/tracker"
            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-zinc-800/50 dark:hover:bg-zinc-100 text-sm text-zinc-400 dark:text-zinc-600"
          >
            <List className="h-4 w-4" />
            Tracker
          </a>
          <a
            href="/admin"
            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-zinc-800/50 dark:hover:bg-zinc-100 text-sm text-zinc-400 dark:text-zinc-600"
          >
            <Settings className="h-4 w-4" />
            Admin
          </a>
        </nav>

        <div className="space-y-3">
          <OfflineIndicator />
          <Button
            variant="ghost"
            className="w-full justify-start gap-3"
            onClick={() => setShowStorage(!showStorage)}
          >
            <HardDrive className="h-4 w-4" />
            Storage
            <ChevronDown
              className={cn(
                "h-4 w-4 ml-auto transition-transform",
                showStorage && "rotate-180"
              )}
            />
          </Button>
          {showStorage && <StorageMonitor />}
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-h-screen">
        <header className="border-b border-zinc-800 dark:border-zinc-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3 md:hidden">
              <div className="h-8 w-8 rounded-lg bg-zinc-800 dark:bg-zinc-200 flex items-center justify-center">
                <HardDrive className="h-4 w-4 text-zinc-400 dark:text-zinc-600" />
              </div>
              <span className="font-bold">Stash</span>
            </div>

            <div className="flex items-center gap-2">
              <OfflineIndicator />

              <div className="flex items-center border border-zinc-800 dark:border-zinc-200 rounded-lg">
                <Button
                  variant={viewMode === "grid" ? "secondary" : "ghost"}
                  size="icon"
                  className="h-8 w-8 rounded-r-none"
                  onClick={() => setViewMode("grid")}
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "secondary" : "ghost"}
                  size="icon"
                  className="h-8 w-8 rounded-l-none"
                  onClick={() => setViewMode("list")}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="video/*,audio/*,.epub,.m4b,.aa,.aax"
                onChange={handleUpload}
              />

              {selectedMedia.length > 0 ? (
                <Button
                  variant="destructive"
                  size="sm"
                  className="gap-1.5"
                  onClick={handleDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete ({selectedMedia.length})
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setShowUpload(true)}
                >
                  <Plus className="h-4 w-4" />
                  Add Media
                </Button>
              )}
            </div>
          </div>

          <SearchBar />
        </header>

        <div className="flex-1 p-4 overflow-auto">
          {isUploading && (
            <div className="mb-4 p-3 rounded-lg bg-zinc-800/50 border border-zinc-700">
              <div className="flex items-center gap-3">
                <Upload className="h-4 w-4 text-zinc-400 animate-pulse" />
                <div className="flex-1">
                  <p className="text-sm text-zinc-300">Uploading...</p>
                  <div className="mt-1 h-1.5 rounded-full bg-zinc-700 overflow-hidden">
                    <div
                      className="h-full bg-zinc-400 transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs text-zinc-500">
                  {Math.round(uploadProgress)}%
                </span>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-zinc-500">Loading media...</div>
            </div>
          ) : filteredMedia.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="h-16 w-16 rounded-2xl bg-zinc-800 dark:bg-zinc-200 flex items-center justify-center mb-4">
                <Plus className="h-8 w-8 text-zinc-500 dark:text-zinc-400" />
              </div>
              <h3 className="text-lg font-medium text-zinc-300 dark:text-zinc-700 mb-1">
                No media yet
              </h3>
              <p className="text-sm text-zinc-500 mb-4">
                Add your first media file to get started
              </p>
              <Button onClick={() => setShowUpload(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Media
              </Button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {filteredMedia.map((item) => {
                const um = userMedia.find((u) => u.media_id === item.id);
                return (
                  <MediaCard
                    key={item.id}
                    media={item}
                    userMedia={um}
                    viewMode="grid"
                    isSelected={selectedMedia.includes(item.id)}
                    onSelect={(id) => {
                      setSelectedMedia(
                        selectedMedia.includes(id)
                          ? selectedMedia.filter((i) => i !== id)
                          : [...selectedMedia, id]
                      );
                    }}
                    onClick={() => {
                      setCurrentMedia(item);
                      window.location.href = `/library/${item.id}`;
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredMedia.map((item) => {
                const um = userMedia.find((u) => u.media_id === item.id);
                return (
                  <MediaCard
                    key={item.id}
                    media={item}
                    userMedia={um}
                    viewMode="list"
                    isSelected={selectedMedia.includes(item.id)}
                    onSelect={(id) => {
                      setSelectedMedia(
                        selectedMedia.includes(id)
                          ? selectedMedia.filter((i) => i !== id)
                          : [...selectedMedia, id]
                      );
                    }}
                    onClick={() => {
                      setCurrentMedia(item);
                      window.location.href = `/library/${item.id}`;
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {showUpload && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-zinc-900 dark:bg-white rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-semibold text-zinc-100 dark:text-zinc-900">
                Add Media
              </h2>

              <div className="space-y-3">
                <div>
                  <label className="text-sm text-zinc-400 dark:text-zinc-600 mb-1 block">
                    Title (optional)
                  </label>
                  <Input
                    placeholder="Media title"
                    value={newMediaTitle}
                    onChange={(e) => setNewMediaTitle(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-sm text-zinc-400 dark:text-zinc-600 mb-1 block">
                    Tags (comma separated)
                  </label>
                  <Input
                    placeholder="action, comedy, favorite"
                    value={newMediaTags}
                    onChange={(e) => setNewMediaTags(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-sm text-zinc-400 dark:text-zinc-600 mb-1 block">
                    Priority
                  </label>
                  <select
                    value={newMediaPriority}
                    onChange={(e) =>
                      setNewMediaPriority(
                        e.target.value as "critical" | "important" | "expendable"
                      )
                    }
                    className="w-full h-9 rounded-md border border-zinc-700 bg-transparent px-3 text-sm text-zinc-100 dark:border-zinc-300 dark:text-zinc-900"
                  >
                    <option value="critical">Critical</option>
                    <option value="important">Important</option>
                    <option value="expendable">Expendable</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="ghost"
                  className="flex-1"
                  onClick={() => setShowUpload(false)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose File
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
