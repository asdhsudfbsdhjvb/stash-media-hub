"use client";

import React from "react";
import { Film, Music, BookOpen, Headphones, File, Star, Lock, Check } from "lucide-react";
import { cn, formatDuration, getStatusColor, getPriorityColor } from "../lib/utils";
import type { MediaItem, UserMedia, MediaType } from "../lib/types";

interface MediaCardProps {
  media: MediaItem;
  userMedia?: UserMedia;
  viewMode: "grid" | "list";
  isSelected?: boolean;
  onSelect?: (id: string) => void;
  onClick?: () => void;
}

function getMediaIcon(type: MediaType) {
  switch (type) {
    case "video": return <Film className="h-8 w-8" />;
    case "audio": return <Music className="h-8 w-8" />;
    case "epub": return <BookOpen className="h-8 w-8" />;
    case "audiobook": return <Headphones className="h-8 w-8" />;
    default: return <File className="h-8 w-8" />;
  }
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export default function MediaCard({
  media,
  userMedia,
  viewMode,
  isSelected = false,
  onSelect,
  onClick,
}: MediaCardProps) {
  const status = userMedia?.status;
  const progress = userMedia?.progress || 0;

  if (viewMode === "list") {
    return (
      <div
        onClick={onClick}
        className={cn(
          "flex items-center gap-4 p-3 rounded-lg border transition-colors cursor-pointer",
          "border-zinc-800 hover:border-zinc-600 hover:bg-zinc-800/50",
          "dark:border-zinc-200 dark:hover:border-zinc-400 dark:hover:bg-zinc-100",
          isSelected && "border-zinc-500 bg-zinc-800/50"
        )}
      >
        {onSelect && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelect(media.id);
            }}
            className={cn(
              "h-5 w-5 rounded border flex-shrink-0 flex items-center justify-center",
              isSelected
                ? "bg-zinc-400 border-zinc-400 text-zinc-900"
                : "border-zinc-600 dark:border-zinc-400"
            )}
          >
            {isSelected && <Check className="h-3 w-3" />}
          </button>
        )}

        <div className="h-12 w-12 rounded bg-zinc-800 dark:bg-zinc-200 flex items-center justify-center text-zinc-400 dark:text-zinc-600 flex-shrink-0">
          {getMediaIcon(media.type)}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium text-zinc-100 dark:text-zinc-900 truncate">
              {media.title}
            </h3>
            {media.archive_locked && <Lock className="h-3 w-3 text-zinc-500" />}
            {status && (
              <span className={cn("text-xs", getStatusColor(status))}>
                {status.replace("_", " ")}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-zinc-500">
            <span>{media.type}</span>
            <span>{formatFileSize(media.file_size)}</span>
            {media.metadata.duration && (
              <span>{formatDuration(media.metadata.duration)}</span>
            )}
            <span className={cn("px-1.5 py-0.5 rounded", getPriorityColor(media.priority))}>
              {media.priority}
            </span>
          </div>
        </div>

        {progress > 0 && (
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="h-1.5 w-20 rounded-full bg-zinc-800 dark:bg-zinc-200 overflow-hidden">
              <div
                className="h-full bg-zinc-400 dark:bg-zinc-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-xs text-zinc-500">{Math.round(progress)}%</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={cn(
        "group relative rounded-lg border overflow-hidden transition-all cursor-pointer",
        "border-zinc-800 hover:border-zinc-600 hover:shadow-lg hover:shadow-zinc-900/20",
        "dark:border-zinc-200 dark:hover:border-zinc-400",
        isSelected && "border-zinc-500 ring-1 ring-zinc-500"
      )}
    >
      {onSelect && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(media.id);
          }}
          className={cn(
            "absolute top-2 left-2 z-10 h-5 w-5 rounded border flex items-center justify-center",
            isSelected
              ? "bg-zinc-400 border-zinc-400 text-zinc-900"
              : "border-zinc-600 bg-zinc-900/50 dark:border-zinc-400 dark:bg-white/50 opacity-0 group-hover:opacity-100"
          )}
        >
          {isSelected && <Check className="h-3 w-3" />}
        </button>
      )}

      <div className="aspect-[2/3] bg-zinc-800 dark:bg-zinc-200 flex items-center justify-center text-zinc-500 dark:text-zinc-400">
        {getMediaIcon(media.type)}
      </div>

      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-medium text-zinc-100 dark:text-zinc-900 truncate flex-1">
            {media.title}
          </h3>
          {media.archive_locked && <Lock className="h-3 w-3 text-zinc-500 flex-shrink-0" />}
        </div>

        <div className="flex items-center gap-2 mt-1.5 text-xs text-zinc-500">
          <span>{media.type}</span>
          <span>{formatFileSize(media.file_size)}</span>
          {media.metadata.duration && (
            <span>{formatDuration(media.metadata.duration)}</span>
          )}
        </div>

        <div className="flex items-center gap-2 mt-2">
          {status && (
            <span className={cn("text-xs", getStatusColor(status))}>
              {status.replace("_", " ")}
            </span>
          )}
          <span className={cn("text-xs px-1.5 py-0.5 rounded", getPriorityColor(media.priority))}>
            {media.priority}
          </span>
        </div>

        {progress > 0 && (
          <div className="mt-2">
            <div className="h-1 rounded-full bg-zinc-800 dark:bg-zinc-200 overflow-hidden">
              <div
                className="h-full bg-zinc-400 dark:bg-zinc-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {media.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {media.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 dark:bg-zinc-200 dark:text-zinc-600"
              >
                {tag}
              </span>
            ))}
            {media.tags.length > 3 && (
              <span className="text-[10px] text-zinc-500">+{media.tags.length - 3}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
