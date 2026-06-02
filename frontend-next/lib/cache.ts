"use client";

import { useState, useEffect, useCallback, useRef } from "react";

type CacheEntry<T> = {
  data: T;
  timestamp: number;
  staleAt: number;
  expiresAt: number;
};

type InFlightRequest = {
  promise: Promise<any>;
  timestamp: number;
};

const store = new Map<string, CacheEntry<any>>();
const inFlight = new Map<string, InFlightRequest>();
let globalCacheTime = 30_000;
let globalStaleTime = 15_000;

export function configureCache(opts: { staleTime?: number; cacheTime?: number }) {
  if (opts.staleTime !== undefined) globalStaleTime = opts.staleTime;
  if (opts.cacheTime !== undefined) globalCacheTime = opts.cacheTime;
}

export function getCached<T>(key: string): { data: T; stale: boolean } | null {
  const entry = store.get(key);
  if (!entry) return null;
  const now = Date.now();
  if (now > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return { data: entry.data as T, stale: now > entry.staleAt };
}

export function setCache<T>(key: string, data: T, opts?: { staleTime?: number; cacheTime?: number }): void {
  const now = Date.now();
  store.set(key, {
    data,
    timestamp: now,
    staleAt: now + (opts?.staleTime ?? globalStaleTime),
    expiresAt: now + (opts?.cacheTime ?? globalCacheTime),
  });
}

export function invalidateCache(key: string): void {
  store.delete(key);
}

function makeCacheKey(url: string, params?: any): string {
  if (!params) return url;
  return `${url}::${JSON.stringify(params)}`;
}

async function deduplicatedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  opts?: { staleTime?: number; cacheTime?: number }
): Promise<T> {
  const cached = getCached<T>(key);
  if (cached && !cached.stale) {
    return cached.data;
  }

  const existing = inFlight.get(key);
  if (existing && Date.now() - existing.timestamp < 5000) {
    return existing.promise as Promise<T>;
  }

  const promise = fetcher().then((data) => {
    setCache(key, data, opts);
    inFlight.delete(key);
    return data;
  }).catch((err) => {
    if (cached) return cached.data;
    inFlight.delete(key);
    throw err;
  });

  inFlight.set(key, { promise, timestamp: Date.now() });
  return promise;
}

export function createCachedService<T>(
  fetcher: () => Promise<T>,
  opts?: { key: string; staleTime?: number; cacheTime?: number }
): {
  get: (forceRefresh?: boolean) => Promise<T>;
  invalidate: () => void;
} {
  const cacheKey = opts?.key || fetcher.toString();
  return {
    get: (forceRefresh?: boolean) => {
      if (forceRefresh) invalidateCache(cacheKey);
      return deduplicatedFetch(cacheKey, fetcher, opts);
    },
    invalidate: () => invalidateCache(cacheKey),
  };
}

export function deduplicateRequest<T>(
  url: string,
  params: any | undefined,
  fetcher: () => Promise<T>,
  opts?: { staleTime?: number; cacheTime?: number }
): Promise<T> {
  const key = makeCacheKey(url, params);
  return deduplicatedFetch(key, fetcher, opts);
}

export function useCachedQuery<T>(
  key: string,
  fetcher: () => Promise<T>,
  opts?: { staleTime?: number; cacheTime?: number; enabled?: boolean; refetchInterval?: number; initialData?: T }
) {
  const enabled = opts?.enabled ?? true;
  const refetchInterval = opts?.refetchInterval ?? 0;
  const staleTime = opts?.staleTime;
  const cacheTime = opts?.cacheTime;
  const initialData = opts?.initialData;
  const fetchOpts = useRef({ staleTime, cacheTime });
  fetchOpts.current = { staleTime, cacheTime };

  const cached = getCached<T>(key);
  const [data, setData] = useState<T | null>(cached?.data ?? initialData ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  const execute = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    let aborted = false;
    const timer = setTimeout(() => {
      aborted = true;
      if (mountedRef.current) {
        setLoading(false);
      }
    }, 15000);
    try {
      const result = await deduplicatedFetch(key, fetcher, fetchOpts.current);
      clearTimeout(timer);
      if (aborted) return;
      if (mountedRef.current) {
        setData(result);
        if (result) setError(null);
        setLoading(false);
      }
    } catch (e: any) {
      clearTimeout(timer);
      if (aborted) return;
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [key, enabled]);

  useEffect(() => {
    mountedRef.current = true;

    const c = getCached<T>(key);
    if (!c && initialData) {
      setCache(key, initialData, fetchOpts.current);
    }

    if (c && !c.stale) {
      setLoading(false);
    } else {
      execute();
    }

    if (refetchInterval > 0) {
      intervalRef.current = setInterval(() => {
        invalidateCache(key);
        execute();
      }, refetchInterval);
    }

    return () => {
      mountedRef.current = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [execute, key, refetchInterval]);

  const refetch = useCallback(() => {
    invalidateCache(key);
    execute();
  }, [key, execute]);

  return { data, loading, error, refetch };
}
