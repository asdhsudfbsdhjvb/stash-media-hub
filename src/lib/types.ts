export type MediaPriority = "critical" | "important" | "expendable";

export type MediaStatus =
  | "want_to_finish"
  | "in_progress"
  | "finished"
  | "dropped"
  | "on_hold";

export type MediaType = "video" | "audio" | "epub" | "audiobook" | "other";

export type StorageTier = "cloud" | "local" | "both";

export type ViolationType =
  | "wrong_password"
  | "unauthorized_access"
  | "rate_limit"
  | "tampering";

export interface MediaItem {
  id: string;
  title: string;
  type: MediaType;
  file_url: string;
  file_path?: string;
  cover_url?: string;
  file_size: number;
  file_hash: string;
  metadata: MediaMetadata;
  storage_tier: StorageTier;
  priority: MediaPriority;
  archive_locked: boolean;
  local_path?: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface MediaMetadata {
  duration?: number;
  author?: string;
  description?: string;
  genre?: string[];
  year?: number;
  format?: string;
  resolution?: string;
  bitrate?: number;
  chapters?: { title: string; start: number }[];
}

export interface UserMedia {
  id: string;
  user_id: string;
  media_id: string;
  status: MediaStatus;
  progress: number;
  current_position: number;
  rating?: number;
  notes?: string;
  started_at?: string;
  finished_at?: string;
  last_accessed: string;
  created_at: string;
  updated_at: string;
  media?: MediaItem;
}

export interface Violation {
  id: string;
  user_id?: string;
  ip: string;
  fingerprint?: string;
  type: ViolationType;
  details?: string;
  created_at: string;
  resolved_at?: string;
  resolved_by?: string;
  is_banned: boolean;
}

export interface StorageUsage {
  tier: "supabase" | "r2" | "local";
  used_bytes: number;
  limit_bytes: number;
  last_checked_at: string;
}

export interface BackupRecord {
  id: string;
  type: "auto" | "manual" | "export";
  file_count: number;
  total_bytes: number;
  backup_path: string;
  integrity_hash: string;
  created_at: string;
}

export interface AppSettings {
  theme: "dark" | "light" | "system";
  offline_mode: boolean;
  auto_sync: boolean;
  storage_policy: StoragePolicy;
  device_fingerprint?: string;
}

export interface StoragePolicy {
  auto_cleanup_enabled: boolean;
  cleanup_priority: MediaPriority[];
  archive_before_delete: boolean;
  max_cloud_usage_percent: number;
  compress_before_upload: boolean;
}

export interface SyncConflict {
  media_id: string;
  cloud_version: UserMedia;
  local_version: UserMedia;
  resolved: boolean;
  resolution?: "cloud" | "local" | "merge";
}

export type DeviceType = "mobile" | "tablet" | "desktop";

export interface DeviceInfo {
  type: DeviceType;
  os: string;
  browser: string;
  screen_size: { width: number; height: number };
  touch_capable: boolean;
  offline_capable: boolean;
}
