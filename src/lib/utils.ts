import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function detectDevice() {
  if (typeof window === "undefined") {
    return { type: "desktop" as const, os: "unknown", browser: "unknown", screen_size: { width: 1920, height: 1080 }, touch_capable: false, offline_capable: true };
  }

  const ua = navigator.userAgent;
  let type: "mobile" | "tablet" | "desktop" = "desktop";
  let os = "unknown";
  let browser = "unknown";

  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    type = /iPad|Tablet/i.test(ua) ? "tablet" : "mobile";
  }

  if (/Windows/i.test(ua)) os = "Windows";
  else if (/Mac/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";

  if (/Chrome/i.test(ua)) browser = "Chrome";
  else if (/Firefox/i.test(ua)) browser = "Firefox";
  else if (/Safari/i.test(ua)) browser = "Safari";
  else if (/Edge/i.test(ua)) browser = "Edge";

  return {
    type,
    os,
    browser,
    screen_size: { width: window.screen.width, height: window.screen.height },
    touch_capable: "ontouchstart" in window || navigator.maxTouchPoints > 0,
    offline_capable: "serviceWorker" in navigator,
  };
}

export function getMediaIcon(type: string): string {
  switch (type) {
    case "video": return "Film";
    case "audio": return "Music";
    case "epub": return "BookOpen";
    case "audiobook": return "Headphones";
    default: return "File";
  }
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "finished": return "text-green-400";
    case "in_progress": return "text-yellow-400";
    case "want_to_finish": return "text-blue-400";
    case "dropped": return "text-red-400";
    case "on_hold": return "text-gray-400";
    default: return "text-gray-400";
  }
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case "critical": return "text-red-400 bg-red-400/10";
    case "important": return "text-yellow-400 bg-yellow-400/10";
    case "expendable": return "text-gray-400 bg-gray-400/10";
    default: return "text-gray-400 bg-gray-400/10";
  }
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}
