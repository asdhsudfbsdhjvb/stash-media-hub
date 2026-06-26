import { openDB, type IDBPDatabase } from "idb";
import { encrypt, decrypt, hash } from "./crypto";
import type { MediaItem, UserMedia } from "./types";

const DB_NAME = "stash-local";
const DB_VERSION = 1;

interface StashDB {
  media: {
    key: string;
    value: MediaItem & { encrypted?: boolean };
    indexes: { "by-type": string; "by-priority": string; "by-created": string };
  };
  userMedia: {
    key: string;
    value: UserMedia;
    indexes: { "by-status": string; "by-media": string; "by-accessed": string };
  };
  files: {
    key: string;
    value: {
      id: string;
      mediaId: string;
      data: ArrayBuffer;
      iv: Uint8Array;
      salt: Uint8Array;
      hash: string;
      size: number;
    };
  };
  settings: {
    key: string;
    value: { key: string; value: unknown };
  };
  syncQueue: {
    key: number;
    value: {
      id?: number;
      action: "upload" | "download" | "delete";
      mediaId: string;
      timestamp: string;
      retryCount: number;
    };
  };
}

let dbInstance: IDBPDatabase<StashDB> | null = null;

async function getDB(): Promise<IDBPDatabase<StashDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<StashDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      const mediaStore = db.createObjectStore("media", { keyPath: "id" });
      mediaStore.createIndex("by-type", "type");
      mediaStore.createIndex("by-priority", "priority");
      mediaStore.createIndex("by-created", "created_at");

      const userMediaStore = db.createObjectStore("userMedia", { keyPath: "id" });
      userMediaStore.createIndex("by-status", "status");
      userMediaStore.createIndex("by-media", "media_id");
      userMediaStore.createIndex("by-accessed", "last_accessed");

      db.createObjectStore("files", { keyPath: "id" });
      db.createObjectStore("settings", { keyPath: "key" });
      db.createObjectStore("syncQueue", {
        keyPath: "id",
        autoIncrement: true,
      });
    },
  });

  return dbInstance;
}

export async function saveMediaLocally(media: MediaItem): Promise<void> {
  const db = await getDB();
  await db.put("media", media);
}

export async function getMediaLocally(id: string): Promise<MediaItem | undefined> {
  const db = await getDB();
  return db.get("media", id);
}

export async function getAllMediaLocally(): Promise<MediaItem[]> {
  const db = await getDB();
  return db.getAll("media");
}

export async function deleteMediaLocally(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("media", id);
}

export async function saveFileLocally(
  mediaId: string,
  data: ArrayBuffer
): Promise<{ hash: string; size: number }> {
  const db = await getDB();
  const fileHash = await hash(data);
  const { encrypted, iv, salt } = await encrypt(data);

  await db.put("files", {
    id: mediaId,
    mediaId,
    data: encrypted,
    iv,
    salt,
    hash: fileHash,
    size: data.byteLength,
  });

  return { hash: fileHash, size: data.byteLength };
}

export async function getFileLocally(mediaId: string): Promise<ArrayBuffer | null> {
  const db = await getDB();
  const record = await db.get("files", mediaId);
  if (!record) return null;

  try {
    const decrypted = await decrypt(record.data, record.iv, record.salt);
    const fileHash = await hash(decrypted);
    if (fileHash !== record.hash) {
      console.error(`File integrity check failed for ${mediaId}`);
      return null;
    }
    return decrypted;
  } catch {
    console.error(`Failed to decrypt file ${mediaId}`);
    return null;
  }
}

export async function deleteFileLocally(mediaId: string): Promise<void> {
  const db = await getDB();
  await db.delete("files", mediaId);
}

export async function getLocalStorageUsage(): Promise<number> {
  if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
    const estimate = await navigator.storage.estimate();
    return estimate.usage || 0;
  }
  return 0;
}

export async function saveUserMediaLocally(userMedia: UserMedia): Promise<void> {
  const db = await getDB();
  await db.put("userMedia", userMedia);
}

export async function getUserMediaLocally(
  userId: string
): Promise<UserMedia[]> {
  const db = await getDB();
  const all = await db.getAll("userMedia");
  return all.filter((um) => um.user_id === userId);
}

export async function getUserMediaForMediaLocally(
  userId: string,
  mediaId: string
): Promise<UserMedia | undefined> {
  const db = await getDB();
  const all = await db.getAll("userMedia");
  return all.find((um) => um.user_id === userId && um.media_id === mediaId);
}

export async function deleteUserMediaLocally(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("userMedia", id);
}

export async function addToSyncQueue(
  action: "upload" | "download" | "delete",
  mediaId: string
): Promise<void> {
  const db = await getDB();
  await db.add("syncQueue", {
    action,
    mediaId,
    timestamp: new Date().toISOString(),
    retryCount: 0,
  });
}

export async function getSyncQueue(): Promise<
  { id?: number; action: string; mediaId: string; timestamp: string; retryCount: number }[]
> {
  const db = await getDB();
  return db.getAll("syncQueue");
}

export async function removeSyncQueueItem(id: number): Promise<void> {
  const db = await getDB();
  await db.delete("syncQueue", id);
}

export async function getSetting<T>(key: string): Promise<T | null> {
  const db = await getDB();
  const record = await db.get("settings", key);
  return (record?.value as T) ?? null;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  const db = await getDB();
  await db.put("settings", { key, value });
}
