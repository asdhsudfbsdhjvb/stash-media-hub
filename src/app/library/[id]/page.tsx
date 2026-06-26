"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Play,
  Pause,
  BookOpen,
  Music,
  Film,
  Headphones,
  Tag,
  Calendar,
  HardDrive,
  Download,
  Trash2,
  Lock,
  Unlock,
  Star,
  Edit,
  File,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import VideoPlayer from "../../../components/players/VideoPlayer";
import AudioPlayer from "../../../components/players/AudioPlayer";
import EpubReader from "../../../components/players/EpubReader";
import { cn, getStatusColor, getPriorityColor, formatDuration } from "../../../lib/utils";
import { formatBytes } from "../../../lib/storage-manager";
import { useSignedUrl } from "../../../lib/useSignedUrl";
import { getMediaLocally, getUserMediaForMediaLocally, saveMediaLocally, saveUserMediaLocally } from "../../../lib/local-store";
import { downloadForOffline } from "../../../lib/sync-engine";
import { useStore } from "../../../store/useStore";
import { MEDIA_STATUSES } from "../../../lib/constants";
import type { MediaItem, UserMedia, MediaPriority } from "../../../lib/types";

export default function MediaDetailPage() {
  const params = useParams();
  const router = useRouter();
  const mediaId = params.id as string;

  const [media, setMedia] = useState<MediaItem | null>(null);
  const [userMedia, setUserMediaState] = useState<UserMedia | null>(null);
  const [showPlayer, setShowPlayer] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newStatus, setNewStatus] = useState<UserMedia["status"]>("want_to_finish");
  const [newTags, setNewTags] = useState("");
  const [newPriority, setNewPriority] = useState<MediaPriority>("important");
  const [downloading, setDownloading] = useState(false);

  const { signedUrl, loading: urlLoading } = useSignedUrl(
    showPlayer && media ? media.file_url : null
  );

  useEffect(() => {
    loadMedia();
  }, [mediaId]);

  const loadMedia = async () => {
    const m = await getMediaLocally(mediaId);
    if (m) {
      setMedia(m);
      setNewTitle(m.title);
      setNewPriority(m.priority);
      setNewTags(m.tags.join(", "));

      const um = await getUserMediaForMediaLocally("user", mediaId);
      if (um) {
        setUserMediaState(um);
        setNewStatus(um.status);
      }
    }
  };

  const handleSaveTitle = async () => {
    if (!media || !newTitle.trim()) return;
    const updated = { ...media, title: newTitle.trim(), updated_at: new Date().toISOString() };
    setMedia(updated);
    await saveMediaLocally(updated);
    setEditingTitle(false);
  };

  const handleStatusChange = async (status: UserMedia["status"]) => {
    if (!media) return;
    setNewStatus(status);

    const um: UserMedia = {
      id: userMedia?.id || crypto.randomUUID(),
      user_id: "user",
      media_id: mediaId,
      status,
      progress: userMedia?.progress || 0,
      current_position: userMedia?.current_position || 0,
      rating: userMedia?.rating,
      notes: userMedia?.notes,
      started_at: status === "in_progress" ? new Date().toISOString() : userMedia?.started_at,
      finished_at: status === "finished" ? new Date().toISOString() : undefined,
      last_accessed: new Date().toISOString(),
      created_at: userMedia?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setUserMediaState(um);
    await saveUserMediaLocally(um);
  };

  const handleSavePriority = async () => {
    if (!media) return;
    const updated = { ...media, priority: newPriority, updated_at: new Date().toISOString() };
    setMedia(updated);
    await saveMediaLocally(updated);
  };

  const handleSaveTags = async () => {
    if (!media) return;
    const tags = newTags.split(",").map((t) => t.trim()).filter(Boolean);
    const updated = { ...media, tags, updated_at: new Date().toISOString() };
    setMedia(updated);
    await saveMediaLocally(updated);
  };

  const handleDownload = async () => {
    setDownloading(true);
    await downloadForOffline(mediaId);
    setDownloading(false);
    loadMedia();
  };

  const handleProgress = async (position: number, progress: number) => {
    if (!media || !userMedia) return;
    const updated = {
      ...userMedia,
      current_position: position,
      progress,
      last_accessed: new Date().toISOString(),
    };
    setUserMediaState(updated);
    await saveUserMediaLocally(updated);
  };

  if (!media) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-zinc-500">Loading...</p>
      </div>
    );
  }

  const isVideo = media.type === "video";
  const isAudio = media.type === "audio" || media.type === "audiobook";
  const isEpub = media.type === "epub";

  if (showPlayer) {
    if (urlLoading || !signedUrl) {
      return (
        <div className="min-h-screen bg-black flex items-center justify-center">
          <div className="text-zinc-400 flex items-center gap-3">
            <div className="h-5 w-5 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
            Loading media...
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-black">
        {isVideo && (
          <VideoPlayer
            src={signedUrl}
            title={media.title}
            onClose={() => setShowPlayer(false)}
            initialPosition={userMedia?.current_position || 0}
            onProgress={handleProgress}
          />
        )}
        {isAudio && (
          <div className="min-h-screen flex items-center justify-center p-4">
            <AudioPlayer
              src={signedUrl}
              title={media.title}
              coverUrl={media.cover_url}
              onClose={() => setShowPlayer(false)}
              initialPosition={userMedia?.current_position || 0}
              onProgress={handleProgress}
            />
          </div>
        )}
        {isEpub && (
          <EpubReader
            src={signedUrl}
            title={media.title}
            onClose={() => setShowPlayer(false)}
            initialPosition={userMedia?.current_position || 0}
            onProgress={handleProgress}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-zinc-800 dark:border-zinc-200 bg-zinc-950/80 backdrop-blur">
        <div className="flex items-center gap-3 p-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-medium truncate flex-1">{media.title}</h1>
          {media.archive_locked && <Lock className="h-4 w-4 text-zinc-500" />}
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-24 w-24 rounded-xl bg-zinc-800 dark:bg-zinc-200 flex items-center justify-center text-zinc-500 dark:text-zinc-400 flex-shrink-0">
            {media.type === "video" && <Film className="h-10 w-10" />}
            {media.type === "audio" && <Music className="h-10 w-10" />}
            {media.type === "epub" && <BookOpen className="h-10 w-10" />}
            {media.type === "audiobook" && <Headphones className="h-10 w-10" />}
            {media.type === "other" && <File className="h-10 w-10" />}
          </div>
          <div className="flex-1 min-w-0">
            {editingTitle ? (
              <div className="flex items-center gap-2">
                <Input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="flex-1"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && handleSaveTitle()}
                />
                <Button size="sm" onClick={handleSaveTitle}>
                  Save
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold truncate">{media.title}</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => setEditingTitle(true)}
                >
                  <Edit className="h-3 w-3" />
                </Button>
              </div>
            )}
            <div className="flex items-center gap-3 mt-1 text-sm text-zinc-500">
              <span className="capitalize">{media.type}</span>
              <span>{formatBytes(media.file_size)}</span>
              {media.metadata.duration && (
                <span>{formatDuration(media.metadata.duration)}</span>
              )}
            </div>
          </div>
        </div>

        <Button
          className="w-full"
          size="lg"
          onClick={() => setShowPlayer(true)}
          disabled={urlLoading && showPlayer}
        >
          <Play className="h-5 w-5 mr-2" />
          {urlLoading ? "Loading..." : "Play"}
        </Button>

        <div className="space-y-3">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600">
            Status
          </h3>
          <div className="flex flex-wrap gap-2">
            {MEDIA_STATUSES.map((s) => (
              <Button
                key={s.value}
                variant={newStatus === s.value ? "secondary" : "ghost"}
                size="sm"
                onClick={() => handleStatusChange(s.value)}
                className={cn(
                  newStatus === s.value && "ring-1 ring-zinc-500"
                )}
              >
                {s.label}
              </Button>
            ))}
          </div>
          {userMedia && (
            <p className="text-xs text-zinc-500">
              Progress: {Math.round(userMedia.progress)}%
            </p>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600">
            Priority
          </h3>
          <div className="flex gap-2">
            {(["critical", "important", "expendable"] as const).map((p) => (
              <Button
                key={p}
                variant={newPriority === p ? "secondary" : "ghost"}
                size="sm"
                onClick={() => {
                  setNewPriority(p);
                  handleSavePriority();
                }}
                className={cn(
                  newPriority === p && "ring-1 ring-zinc-500",
                  getPriorityColor(p)
                )}
              >
                {p}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600">
            Tags
          </h3>
          <div className="flex gap-2">
            <Input
              placeholder="Comma-separated tags"
              value={newTags}
              onChange={(e) => setNewTags(e.target.value)}
              onBlur={handleSaveTags}
            />
          </div>
          {media.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {media.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-2 py-1 rounded bg-zinc-800 dark:bg-zinc-200 text-zinc-400 dark:text-zinc-600"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-medium text-zinc-400 dark:text-zinc-600">
            Details
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500">File Type</span>
              <span>{media.type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">File Size</span>
              <span>{formatBytes(media.file_size)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Storage</span>
              <span className="capitalize">{media.storage_tier}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Hash</span>
              <span className="font-mono text-xs truncate max-w-[200px]">
                {media.file_hash}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Added</span>
              <span>{new Date(media.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-4 border-t border-zinc-800 dark:border-zinc-200">
          <Button
            variant="outline"
            className="flex-1 gap-2"
            onClick={handleDownload}
            disabled={downloading}
          >
            <Download className="h-4 w-4" />
            {downloading ? "Downloading..." : "Download for Offline"}
          </Button>
          <Button
            variant="destructive"
            className="gap-2"
            onClick={async () => {
              if (confirm("Delete this media?")) {
                const { deleteMedia } = await import("../../../lib/storage-manager");
                await deleteMedia(mediaId);
                router.back();
              }
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
