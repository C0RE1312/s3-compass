"use client";

import { useState, useCallback, useEffect } from "react";
import useSWR from "swr";
import type { ListObjectsResponse, S3Object } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useObjects(
  connectionId: string | null,
  bucket: string | null,
  prefix: string = ""
) {
  const [allObjects, setAllObjects] = useState<S3Object[]>([]);
  const [continuationToken, setContinuationToken] = useState<string | undefined>();
  const [isTruncated, setIsTruncated] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const url =
    connectionId && bucket
      ? `/api/s3/${connectionId}/objects?bucket=${encodeURIComponent(bucket)}&prefix=${encodeURIComponent(prefix)}`
      : null;

  const { data, error, isLoading, mutate } = useSWR<ListObjectsResponse>(
    url,
    fetcher
  );

  // Reset accumulated objects when first page loads or prefix changes
  useEffect(() => {
    if (data) {
      setAllObjects(data.objects);
      setContinuationToken(data.nextContinuationToken);
      setIsTruncated(data.isTruncated);
    }
  }, [data]);

  const loadMore = useCallback(async () => {
    if (!connectionId || !bucket || !continuationToken || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/s3/${connectionId}/objects?bucket=${encodeURIComponent(bucket)}&prefix=${encodeURIComponent(prefix)}&continuationToken=${encodeURIComponent(continuationToken)}`
      );
      const page: ListObjectsResponse = await res.json();
      setAllObjects((prev) => [...prev, ...page.objects]);
      setContinuationToken(page.nextContinuationToken);
      setIsTruncated(page.isTruncated);
    } catch {
      // silently fail, user can retry
    } finally {
      setLoadingMore(false);
    }
  }, [connectionId, bucket, prefix, continuationToken, loadingMore]);

  const refresh = useCallback(() => {
    setContinuationToken(undefined);
    setIsTruncated(false);
    return mutate();
  }, [mutate]);

  return {
    objects: allObjects,
    isTruncated,
    loadingMore,
    loadMore,
    error,
    isLoading,
    mutate: refresh,
  };
}
