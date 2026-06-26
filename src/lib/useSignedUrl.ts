"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { getB2SignedUrl } from "../lib/r2";

const REFRESH_INTERVAL_MS = 50 * 60 * 1000; // 50 minutes (URL valid for 60)
const BUFFER_MS = 5 * 60 * 1000; // 5 minute buffer before expiry

export function useSignedUrl(b2Key: string | null) {
  const [signedUrl, setSignedUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number>(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchUrl = useCallback(async () => {
    if (!b2Key) return;
    setLoading(true);
    setError(null);
    try {
      const url = await getB2SignedUrl(b2Key, 3600);
      setSignedUrl(url);
      setExpiresAt(Date.now() + 3600 * 1000);
    } catch (e) {
      setError("Failed to load media URL");
    } finally {
      setLoading(false);
    }
  }, [b2Key]);

  // Initial fetch
  useEffect(() => {
    if (b2Key) {
      fetchUrl();
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [b2Key, fetchUrl]);

  // Auto-refresh before expiry
  useEffect(() => {
    if (!signedUrl || !expiresAt) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    const refreshAt = expiresAt - BUFFER_MS;
    const delay = refreshAt - Date.now();

    if (delay <= 0) {
      fetchUrl();
      return;
    }

    timerRef.current = setTimeout(() => {
      fetchUrl();
    }, delay);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [signedUrl, expiresAt, fetchUrl]);

  // Periodic refresh as safety net
  useEffect(() => {
    if (!b2Key) return;

    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(() => {
      fetchUrl();
    }, REFRESH_INTERVAL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [b2Key, fetchUrl]);

  return { signedUrl, loading, error, refresh: fetchUrl };
}
