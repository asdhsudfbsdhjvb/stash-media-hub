import { getSupabase } from "./supabase";
import {
  getAllMediaLocally,
  saveMediaLocally,
  deleteMediaLocally,
  getUserMediaLocally,
  saveUserMediaLocally,
  getSyncQueue,
  removeSyncQueueItem,
  addToSyncQueue,
  getFileLocally,
  saveFileLocally,
} from "./local-store";
import { getB2SignedUrl } from "./r2";
import type { MediaItem, UserMedia } from "./types";

export interface SyncStatus {
  online: boolean;
  syncing: boolean;
  lastSync: string | null;
  pendingItems: number;
  conflicts: SyncConflict[];
}

export interface SyncConflict {
  mediaId: string;
  cloudVersion: UserMedia | null;
  localVersion: UserMedia | null;
}

let syncInterval: ReturnType<typeof setInterval> | null = null;

export function startAutoSync(intervalMs = 30000): void {
  if (syncInterval) clearInterval(syncInterval);
  syncInterval = setInterval(async () => {
    if (navigator.onLine) {
      await syncAll();
    }
  }, intervalMs);
}

export function stopAutoSync(): void {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
}

export async function syncAll(): Promise<SyncStatus> {
  const online = navigator.onLine;
  if (!online) {
    return {
      online: false,
      syncing: false,
      lastSync: null,
      pendingItems: 0,
      conflicts: [],
    };
  }

  const supabase = getSupabase();
  const queue = await getSyncQueue();

  for (const item of queue) {
    try {
      if (item.action === "upload") {
        await syncMediaToCloud(item.mediaId);
      } else if (item.action === "download") {
        await syncMediaFromCloud(item.mediaId);
      } else if (item.action === "delete") {
        await syncDeleteToCloud(item.mediaId);
      }
      if (item.id) await removeSyncQueueItem(item.id);
    } catch (e) {
      console.error(`Sync failed for ${item.mediaId}:`, e);
    }
  }

  const cloudMedia = await fetchCloudMedia();
  const localMedia = await getAllMediaLocally();

  const conflicts: SyncConflict[] = [];

  for (const cloud of cloudMedia) {
    const local = localMedia.find((m) => m.id === cloud.id);
    if (!local) {
      await saveMediaLocally(cloud);
    } else if (
      new Date(cloud.updated_at).getTime() > new Date(local.updated_at).getTime()
    ) {
      await saveMediaLocally(cloud);
    }
  }

  const cloudIds = new Set(cloudMedia.map((m) => m.id));
  for (const local of localMedia) {
    if (!cloudIds.has(local.id)) {
      await addToSyncQueue("upload", local.id);
    }
  }

  return {
    online: true,
    syncing: false,
    lastSync: new Date().toISOString(),
    pendingItems: queue.length,
    conflicts,
  };
}

async function syncMediaToCloud(mediaId: string): Promise<void> {
  const supabase = getSupabase();
  const localMedia = await (await import("./local-store")).getMediaLocally(mediaId);
  if (!localMedia) return;

  const { error } = await supabase.from("media_items").upsert({
    id: localMedia.id,
    title: localMedia.title,
    type: localMedia.type,
    file_url: localMedia.file_url,
    file_size: localMedia.file_size,
    file_hash: localMedia.file_hash,
    metadata: localMedia.metadata,
    storage_tier: localMedia.storage_tier,
    priority: localMedia.priority,
    archive_locked: localMedia.archive_locked,
    tags: localMedia.tags,
  });

  if (error) throw error;
}

async function syncMediaFromCloud(mediaId: string): Promise<void> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from("media_items")
    .select("*")
    .eq("id", mediaId)
    .single();

  if (data) {
    await saveMediaLocally(data as MediaItem);
  }
}

async function syncDeleteToCloud(mediaId: string): Promise<void> {
  const supabase = getSupabase();
  await supabase.from("media_items").delete().eq("id", mediaId);
}

async function fetchCloudMedia(): Promise<MediaItem[]> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from("media_items")
    .select("*")
    .order("created_at", { ascending: false });
  return (data as MediaItem[]) || [];
}

export async function syncUserMedia(
  userId: string,
  mediaId: string,
  updates: Partial<UserMedia>
): Promise<void> {
  const supabase = getSupabase();

  const local = await (await import("./local-store")).getUserMediaForMediaLocally(userId, mediaId);

  const merged: UserMedia = {
    id: local?.id || crypto.randomUUID(),
    user_id: userId,
    media_id: mediaId,
    status: updates.status || local?.status || "want_to_finish",
    progress: updates.progress ?? local?.progress ?? 0,
    current_position: updates.current_position ?? local?.current_position ?? 0,
    rating: updates.rating ?? local?.rating,
    notes: updates.notes ?? local?.notes,
    started_at: updates.started_at || local?.started_at,
    finished_at: updates.finished_at || local?.finished_at,
    last_accessed: new Date().toISOString(),
    created_at: local?.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await saveUserMediaLocally(merged);

  if (navigator.onLine) {
    const { error } = await supabase.from("user_media").upsert({
      id: merged.id,
      user_id: userId,
      media_id: mediaId,
      status: merged.status,
      progress: merged.progress,
      current_position: merged.current_position,
      rating: merged.rating,
      notes: merged.notes,
      started_at: merged.started_at,
      finished_at: merged.finished_at,
    });

    if (error) {
      await addToSyncQueue("upload", mediaId);
    }
  } else {
    await addToSyncQueue("upload", mediaId);
  }
}

export async function downloadForOffline(mediaId: string): Promise<boolean> {
  try {
    const supabase = getSupabase();
    const { data: media } = await supabase
      .from("media_items")
      .select("*")
      .eq("id", mediaId)
      .single();

    if (!media) return false;

    const signedUrl = await getB2SignedUrl(media.file_url, 3600);
    const response = await fetch(signedUrl);
    const arrayBuffer = await response.arrayBuffer();

    await saveFileLocally(mediaId, arrayBuffer);
    await saveMediaLocally({ ...media, storage_tier: "local" } as MediaItem);

    return true;
  } catch (e) {
    console.error("Failed to download for offline:", e);
    return false;
  }
}
