"use client";

import React, { useState, useCallback } from "react";
import { Search, X, SlidersHorizontal } from "lucide-react";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";
import { MEDIA_TYPES, MEDIA_STATUSES } from "../lib/constants";
import { useStore } from "../store/useStore";

export default function SearchBar() {
  const {
    searchQuery,
    setSearchQuery,
    filterType,
    setFilterType,
    filterStatus,
    setFilterStatus,
    sortBy,
    setSortBy,
  } = useStore();

  const [showFilters, setShowFilters] = useState(false);

  const handleClear = useCallback(() => {
    setSearchQuery("");
    setFilterType("all");
    setFilterStatus("all");
    setSortBy("created_at");
  }, [setSearchQuery, setFilterType, setFilterStatus, setSortBy]);

  const hasActiveFilters =
    filterType !== "all" || filterStatus !== "all" || sortBy !== "created_at";

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="Search media..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Button
          variant={showFilters ? "secondary" : "ghost"}
          size="icon"
          onClick={() => setShowFilters(!showFilters)}
          className={cn(hasActiveFilters && "text-zinc-300")}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </Button>
      </div>

      {showFilters && (
        <div className="flex flex-wrap gap-3 p-3 rounded-lg border border-zinc-800 dark:border-zinc-200">
          <div className="space-y-1">
            <label className="text-xs text-zinc-500">Type</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="h-8 rounded-md border border-zinc-700 bg-transparent px-2 text-sm text-zinc-100 dark:border-zinc-300 dark:text-zinc-900"
            >
              <option value="all">All Types</option>
              {MEDIA_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-zinc-500">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-8 rounded-md border border-zinc-700 bg-transparent px-2 text-sm text-zinc-100 dark:border-zinc-300 dark:text-zinc-900"
            >
              <option value="all">All Status</option>
              {MEDIA_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-zinc-500">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "title" | "created_at" | "updated_at" | "file_size")
              }
              className="h-8 rounded-md border border-zinc-700 bg-transparent px-2 text-sm text-zinc-100 dark:border-zinc-300 dark:text-zinc-900"
            >
              <option value="created_at">Date Added</option>
              <option value="updated_at">Last Updated</option>
              <option value="title">Title</option>
              <option value="file_size">File Size</option>
            </select>
          </div>

          {hasActiveFilters && (
            <div className="flex items-end">
              <Button variant="ghost" size="sm" onClick={handleClear}>
                Clear Filters
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
