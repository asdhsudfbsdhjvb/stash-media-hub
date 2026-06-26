export const APP_NAME = "Stash";
export const APP_DESCRIPTION = "Your Media, Your Rules";

export const ACCESS_PASSWORD = process.env.ACCESS_PASSWORD || "Kingcake2242012!";
export const ENCRYPTION_PASSWORD =
  process.env.ENCRYPTION_PASSWORD || "Kingcake2242012!";

export const MAX_PASSWORD_ATTEMPTS = 3;
export const BAN_DURATION_MS = -1; // Permanent until admin unbans

export const STORAGE_LIMITS = {
  supabase: { free: 1024 * 1024 * 1024, warning: 0.75, critical: 0.9 },
  r2: { free: 10 * 1024 * 1024 * 1024, warning: 0.75, critical: 0.9 },
  local: { free: 50 * 1024 * 1024 * 1024, warning: 0.8, critical: 0.95 },
} as const;

export const MEDIA_TYPES: { value: MediaType; label: string; icon: string }[] =
  [
    { value: "video", label: "Video", icon: "Film" },
    { value: "audio", label: "Audio", icon: "Music" },
    { value: "epub", label: "E-Book", icon: "BookOpen" },
    { value: "audiobook", label: "Audiobook", icon: "Headphones" },
    { value: "other", label: "Other", icon: "File" },
  ];

export const MEDIA_STATUSES: { value: MediaStatus; label: string; color: string }[] =
  [
    { value: "want_to_finish", label: "Want to Watch", color: "blue" },
    { value: "in_progress", label: "In Progress", color: "yellow" },
    { value: "finished", label: "Finished", color: "green" },
    { value: "dropped", label: "Dropped", color: "red" },
    { value: "on_hold", label: "On Hold", color: "gray" },
  ];

export const PRIORITY_LEVELS: { value: MediaPriority; label: string; color: string }[] =
  [
    { value: "critical", label: "Critical", color: "red" },
    { value: "important", label: "Important", color: "yellow" },
    { value: "expendable", label: "Expendable", color: "gray" },
  ];

export const KEYBOARD_SHORTCUTS = {
  play_pause: "Space",
  seek_forward: "ArrowRight",
  seek_backward: "ArrowLeft",
  volume_up: "ArrowUp",
  volume_down: "ArrowDown",
  fullscreen: "f",
  mute: "m",
  skip_next: "l",
  skip_previous: "j",
} as const;

import type { MediaType, MediaStatus, MediaPriority } from "./types";
