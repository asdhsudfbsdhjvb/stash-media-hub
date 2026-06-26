"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Type,
  Sun,
  Moon,
  Bookmark,
} from "lucide-react";
import { Button } from "../ui/button";
import { cn } from "../../lib/utils";

interface EpubReaderProps {
  src: string;
  title: string;
  onClose: () => void;
  initialPosition?: number;
  onProgress?: (position: number, progress: number) => void;
}

export default function EpubReader({
  src,
  title,
  onClose,
  initialPosition = 0,
  onProgress,
}: EpubReaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [content, setContent] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [fontSize, setFontSize] = useState(16);
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    loadEpub();
  }, [src]);

  const loadEpub = async () => {
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();

      const zip = await import("jszip").then((m) => m.default.loadAsync(arrayBuffer));

      const opfPath = await findOpfPath(zip);
      if (!opfPath) {
        setContent("<p>Unable to load EPUB file.</p>");
        return;
      }

      const opfContent = await zip.file(opfPath)?.async("text");
      if (!opfContent) {
        setContent("<p>Unable to read EPUB content.</p>");
        return;
      }

      const parser = new DOMParser();
      const opfDoc = parser.parseFromString(opfContent, "application/xml");

      const manifest = opfDoc.querySelector("manifest");
      const spine = opfDoc.querySelector("spine");

      if (!manifest || !spine) {
        setContent("<p>Invalid EPUB structure.</p>");
        return;
      }

      const itemMap = new Map<string, string>();
      manifest.querySelectorAll("item").forEach((item) => {
        const id = item.getAttribute("id");
        const href = item.getAttribute("href");
        if (id && href) itemMap.set(id, href);
      });

      const htmlParts: string[] = [];
      const items = spine.querySelectorAll("itemref");
      const basePath = opfPath.substring(0, opfPath.lastIndexOf("/") + 1);

      for (const item of items) {
        const idref = item.getAttribute("idref");
        if (!idref) continue;
        const href = itemMap.get(idref);
        if (!href) continue;

        const filePath = basePath + href;
        const file = zip.file(filePath);
        if (file) {
          const html = await file.async("text");
          htmlParts.push(html);
        }
      }

      const fullHtml = htmlParts.join("<hr/>");
      setContent(fullHtml);
      setTotalPages(htmlParts.length);

      if (initialPosition > 0) {
        setCurrentPage(Math.floor(initialPosition));
      }
    } catch (e) {
      console.error("Failed to load EPUB:", e);
      setContent("<p>Failed to load EPUB file.</p>");
    }
  };

  const findOpfPath = async (zip: any): Promise<string | null> => {
    const containerFile = zip.file("META-INF/container.xml");
    if (containerFile) {
      const containerXml = await containerFile.async("text");
      const parser = new DOMParser();
      const doc = parser.parseFromString(containerXml, "application/xml");
      const rootfile = doc.querySelector("rootfile");
      if (rootfile) {
        return rootfile.getAttribute("full-path") || null;
      }
    }

    for (const name of Object.keys(zip.files)) {
      if (name.endsWith(".opf")) return name;
    }
    return null;
  };

  const nextPage = useCallback(() => {
    if (currentPage < totalPages - 1) {
      setCurrentPage((p) => p + 1);
      onProgress?.(currentPage + 1, ((currentPage + 1) / totalPages) * 100);
    }
  }, [currentPage, totalPages, onProgress]);

  const prevPage = useCallback(() => {
    if (currentPage > 0) {
      setCurrentPage((p) => p - 1);
      onProgress?.(currentPage - 1, ((currentPage - 1) / totalPages) * 100);
    }
  }, [currentPage, totalPages, onProgress]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;

      switch (e.key) {
        case "ArrowRight":
        case "PageDown":
          e.preventDefault();
          nextPage();
          break;
        case "ArrowLeft":
        case "PageUp":
          e.preventDefault();
          prevPage();
          break;
        case "Escape":
          e.preventDefault();
          onClose();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextPage, prevPage, onClose]);

  return (
    <div
      className={cn(
        "w-full h-full flex flex-col",
        darkMode ? "bg-zinc-950 text-zinc-100" : "bg-white text-zinc-900"
      )}
    >
      <div className="flex items-center justify-between p-4 border-b border-zinc-800 dark:border-zinc-200">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onClose}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-sm font-medium truncate">{title}</h2>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setFontSize((s) => Math.max(12, s - 2))}
          >
            <Type className="h-4 w-4" />
          </Button>
          <span className="text-xs text-zinc-500">{fontSize}px</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setFontSize((s) => Math.min(24, s + 2))}
          >
            <Type className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDarkMode(!darkMode)}>
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-auto p-8 max-w-3xl mx-auto"
        style={{ fontSize: `${fontSize}px`, lineHeight: 1.8 }}
        dangerouslySetInnerHTML={{ __html: content }}
      />

      <div className="flex items-center justify-between p-4 border-t border-zinc-800 dark:border-zinc-200">
        <Button variant="ghost" size="icon" onClick={prevPage} disabled={currentPage === 0}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <span className="text-xs text-zinc-500">
          Page {currentPage + 1} of {totalPages}
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={nextPage}
          disabled={currentPage >= totalPages - 1}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
