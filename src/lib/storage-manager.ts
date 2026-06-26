import { getSupabase } from "./supabase";
import {
  getLocalStorageUsage,
  getAllMediaLocally,
  saveMediaLocally,
  deleteMediaLocally,
  saveFileLocally,
  deleteFileLocally,
} from "./local-store";
import { uploadToB2, deleteFromB2, generateMediaKey } from "./r2";
import { hashFile } from "./crypto";
import type { MediaItem, MediaPriority } from "./types";

const STORAGE_LIMITS = {
  b2: 10 * 1024 * 1024 * 1024, // 10GB free
  local: 50 * 1024 * 1024 * 1024, // ~50GB
};

export interface StorageStatus {
  b2: { used: number; limit: number; percent: number };
  local: { used: number; limit: number; percent: number };
  warning: boolean;
  critical: boolean;
}

export async function getStorageStatus(): Promise<StorageStatus> {
  const supabase = getSupabase();

  const { data: usage } = await supabase
    .from("storage_usage")
    .select("*")
    .eq("tier", "b2")
    .single();

  const localUsed = await getLocalStorageUsage();

  const b2Used = usage?.used_bytes || 0;
  const b2Percent = b2Used / STORAGE_LIMITS.b2;
  const localPercent = localUsed / STORAGE_LIMITS.local;

  return {
    b2: {
      used: b2Used,
      limit: STORAGE_LIMITS.b2,
      percent: b2Percent,
    },
    local: {
      used: localUsed,
      limit: STORAGE_LIMITS.local,
      percent: localPercent,
    },
    warning: b2Percent > 0.75 || localPercent > 0.8,
    critical: b2Percent > 0.9 || localPercent > 0.95,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export function getStorageRecommendations(status: StorageStatus): string[] {
  const recommendations: string[] = [];

  if (status.critical) {
    recommendations.push(
      "CRITICAL: Storage is over 90%. Immediate cleanup required."
    );
  } else if (status.warning) {
    recommendations.push(
      "WARNING: Storage is over 75%. Consider cleaning up soon."
    );
  }

  if (status.b2.percent > 0.9) {
    recommendations.push(
      "B2 cloud storage is almost full. Remove expendable media or archive to local."
    );
  }

  if (status.local.percent > 0.95) {
    recommendations.push(
      "Local storage is almost full. Clear cached files or export backups."
    );
  }

  return recommendations;
}

export async function suggestCleanup(): Promise<{
  items: { media: MediaItem; reason: string; estimatedSpace: number }[];
  totalSpace: number;
}> {
  const media = await getAllMediaLocally();
  const items: { media: MediaItem; reason: string; estimatedSpace: number }[] =
    [];

  const expendable = media
    .filter((m) => m.priority === "expendable" && !m.archive_locked)
    .sort((a, b) => new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime());

  for (const m of expendable) {
    items.push({
      media: m,
      reason: "Expendable priority, oldest first",
      estimatedSpace: m.file_size,
    });
  }

  const oldDropped = media
    .filter((m) => !m.archive_locked && m.priority !== "critical")
    .sort((a, b) => new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime())
    .slice(0, 5);

  for (const m of oldDropped) {
    if (!items.find((i) => i.media.id === m.id)) {
      items.push({
        media: m,
        reason: "Oldest recently updated non-critical item",
        estimatedSpace: m.file_size,
      });
    }
  }

  const totalSpace = items.reduce((sum, i) => sum + i.estimatedSpace, 0);

  return { items, totalSpace };
}

export async function uploadMedia(
  file: File,
  metadata: Partial<MediaItem>,
  onProgress?: (percent: number) => void
): Promise<MediaItem> {
  const supabase = getSupabase();
  const mediaId = crypto.randomUUID();
  const fileHash = await hashFile(file);

  onProgress?.(10);

  const arrayBuffer = await file.arrayBuffer();
  const { size } = await saveFileLocally(mediaId, arrayBuffer);

  onProgress?.(40);

  const key = generateMediaKey(mediaId, file.name);
  const b2Key = await uploadToB2(key, arrayBuffer, file.type);

  onProgress?.(70);

  const mediaItem: MediaItem = {
    id: mediaId,
    title: metadata.title || file.name,
    type: getMediaType(file.name),
    file_url: b2Key,
    file_size: file.size,
    file_hash: fileHash,
    metadata: metadata.metadata || {},
    storage_tier: "both",
    priority: metadata.priority || "important",
    archive_locked: false,
    tags: metadata.tags || [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...metadata,
  };

  await saveMediaLocally(mediaItem);

  onProgress?.(85);

  const { error } = await supabase.from("media_items").upsert({
    id: mediaId,
    title: mediaItem.title,
    type: mediaItem.type,
    file_url: b2Key,
    file_size: mediaItem.file_size,
    file_hash: fileHash,
    metadata: mediaItem.metadata,
    storage_tier: mediaItem.storage_tier,
    priority: mediaItem.priority,
    archive_locked: false,
    tags: mediaItem.tags,
  });

  if (error) {
    console.error("Failed to sync to cloud:", error);
  }

  onProgress?.(100);

  return mediaItem;
}

export async function deleteMedia(mediaId: string): Promise<void> {
  const supabase = getSupabase();

  const { data: media } = await supabase
    .from("media_items")
    .select("file_url")
    .eq("id", mediaId)
    .single();

  await deleteFileLocally(mediaId);
  await deleteMediaLocally(mediaId);

  if (media?.file_url) {
    try {
      await deleteFromB2(media.file_url);
    } catch (e) {
      console.error("Failed to delete from B2:", e);
    }
  }

  await supabase.from("media_items").delete().eq("id", mediaId);
  await supabase.from("user_media").delete().eq("media_id", mediaId);
}

function getMediaType(filename: string): MediaItem["type"] {
  const ext = filename.split(".").pop()?.toLowerCase();
  if (["mp4", "mkv", "avi", "mov", "webm", "m4v"].includes(ext || ""))
    return "video";
  if (["mp3", "wav", "flac", "ogg", "aac", "m4a"].includes(ext || ""))
    return "audio";
  if (ext === "epub") return "epub";
  if (["m4b", "aa", "aax"].includes(ext || "")) return "audiobook";
  return "other";
}
