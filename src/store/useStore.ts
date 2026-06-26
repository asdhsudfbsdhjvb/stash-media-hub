"use client";

import { create } from "zustand";
import type {
  MediaItem,
  UserMedia,
  DeviceType,
  DeviceInfo,
  AppSettings,
  StoragePolicy,
  SyncConflict,
} from "../lib/types";
import type { SyncStatus } from "../lib/sync-engine";

interface AppState {
  user: { id: string; email: string } | null;
  isAuthenticated: boolean;
  isVerified: boolean;

  media: MediaItem[];
  userMedia: UserMedia[];
  selectedMedia: string[];
  viewMode: "grid" | "list";
  searchQuery: string;
  filterType: string;
  filterStatus: string;
  sortBy: "title" | "created_at" | "updated_at" | "file_size";

  currentMedia: MediaItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isFullscreen: boolean;

  device: DeviceInfo;
  settings: AppSettings;

  syncStatus: SyncStatus;
  conflicts: SyncConflict[];

  storageUsage: {
    b2: { used: number; limit: number; percent: number };
    local: { used: number; limit: number; percent: number };
    warning: boolean;
    critical: boolean;
  };

  isUploading: boolean;
  uploadProgress: number;
  isOffline: boolean;
  isLoading: boolean;

  setUser: (user: { id: string; email: string } | null) => void;
  setAuthenticated: (v: boolean) => void;
  setVerified: (v: boolean) => void;

  setMedia: (media: MediaItem[]) => void;
  addMedia: (media: MediaItem) => void;
  removeMedia: (id: string) => void;
  updateMedia: (id: string, updates: Partial<MediaItem>) => void;
  setUserMedia: (userMedia: UserMedia[]) => void;
  updateUserMedia: (mediaId: string, updates: Partial<UserMedia>) => void;
  setSelectedMedia: (ids: string[]) => void;
  toggleMediaSelection: (id: string) => void;
  setViewMode: (mode: "grid" | "list") => void;
  setSearchQuery: (q: string) => void;
  setFilterType: (t: string) => void;
  setFilterStatus: (s: string) => void;
  setSortBy: (sort: "title" | "created_at" | "updated_at" | "file_size") => void;

  setCurrentMedia: (media: MediaItem | null) => void;
  setIsPlaying: (v: boolean) => void;
  setCurrentTime: (t: number) => void;
  setDuration: (d: number) => void;
  setVolume: (v: number) => void;
  setIsMuted: (v: boolean) => void;
  setIsFullscreen: (v: boolean) => void;

  setDevice: (device: DeviceInfo) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;

  setSyncStatus: (status: SyncStatus) => void;
  setConflicts: (conflicts: SyncConflict[]) => void;
  setStorageUsage: (usage: AppState["storageUsage"]) => void;

  setIsUploading: (v: boolean) => void;
  setUploadProgress: (p: number) => void;
  setIsOffline: (v: boolean) => void;
  setIsLoading: (v: boolean) => void;
}

const defaultDevice: DeviceInfo = {
  type: "desktop",
  os: "unknown",
  browser: "unknown",
  screen_size: { width: 1920, height: 1080 },
  touch_capable: false,
  offline_capable: true,
};

const defaultSettings: AppSettings = {
  theme: "dark",
  offline_mode: true,
  auto_sync: true,
  storage_policy: {
    auto_cleanup_enabled: true,
    cleanup_priority: ["expendable", "important", "critical"],
    archive_before_delete: true,
    max_cloud_usage_percent: 85,
    compress_before_upload: false,
  },
};

export const useStore = create<AppState>((set) => ({
  user: null,
  isAuthenticated: false,
  isVerified: false,

  media: [],
  userMedia: [],
  selectedMedia: [],
  viewMode: "grid",
  searchQuery: "",
  filterType: "all",
  filterStatus: "all",
  sortBy: "created_at",

  currentMedia: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  isMuted: false,
  isFullscreen: false,

  device: defaultDevice,
  settings: defaultSettings,

  syncStatus: {
    online: true,
    syncing: false,
    lastSync: null,
    pendingItems: 0,
    conflicts: [],
  },
  conflicts: [],

  storageUsage: {
    b2: { used: 0, limit: 10 * 1024 * 1024 * 1024, percent: 0 },
    local: { used: 0, limit: 50 * 1024 * 1024 * 1024, percent: 0 },
    warning: false,
    critical: false,
  },

  isUploading: false,
  uploadProgress: 0,
  isOffline: false,
  isLoading: false,

  setUser: (user) => set({ user }),
  setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),
  setVerified: (isVerified) => set({ isVerified }),

  setMedia: (media) => set({ media }),
  addMedia: (media) => set((s) => ({ media: [...s.media, media] })),
  removeMedia: (id) => set((s) => ({ media: s.media.filter((m) => m.id !== id) })),
  updateMedia: (id, updates) =>
    set((s) => ({
      media: s.media.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    })),
  setUserMedia: (userMedia) => set({ userMedia }),
  updateUserMedia: (mediaId, updates) =>
    set((s) => ({
      userMedia: s.userMedia.map((um) =>
        um.media_id === mediaId ? { ...um, ...updates } : um
      ),
    })),
  setSelectedMedia: (selectedMedia) => set({ selectedMedia }),
  toggleMediaSelection: (id) =>
    set((s) => ({
      selectedMedia: s.selectedMedia.includes(id)
        ? s.selectedMedia.filter((i) => i !== id)
        : [...s.selectedMedia, id],
    })),
  setViewMode: (viewMode) => set({ viewMode }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setFilterType: (filterType) => set({ filterType }),
  setFilterStatus: (filterStatus) => set({ filterStatus }),
  setSortBy: (sortBy) => set({ sortBy }),

  setCurrentMedia: (currentMedia) => set({ currentMedia }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setCurrentTime: (currentTime) => set({ currentTime }),
  setDuration: (duration) => set({ duration }),
  setVolume: (volume) => set({ volume }),
  setIsMuted: (isMuted) => set({ isMuted }),
  setIsFullscreen: (isFullscreen) => set({ isFullscreen }),

  setDevice: (device) => set({ device }),
  updateSettings: (updates) =>
    set((s) => ({ settings: { ...s.settings, ...updates } })),

  setSyncStatus: (syncStatus) => set({ syncStatus }),
  setConflicts: (conflicts) => set({ conflicts }),
  setStorageUsage: (storageUsage) => set({ storageUsage }),

  setIsUploading: (isUploading) => set({ isUploading }),
  setUploadProgress: (uploadProgress) => set({ uploadProgress }),
  setIsOffline: (isOffline) => set({ isOffline }),
  setIsLoading: (isLoading) => set({ isLoading }),
}));
