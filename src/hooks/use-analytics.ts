import { useState, useEffect, useCallback } from "react";
import useSWR from "swr";
import type { BucketAnalytics, AnalyticsScanProgress, AnalyticsSnapshot } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useAnalytics(connectionId: string, bucket: string) {
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState<AnalyticsScanProgress>({
    status: "idle",
    scannedObjects: 0,
    totalSize: 0,
  });
  const [results, setResults] = useState<BucketAnalytics | null>(null);

  const { data: history, mutate: mutateHistory } = useSWR<AnalyticsSnapshot[]>(
    `/api/s3/${connectionId}/analytics/history?bucket=${encodeURIComponent(bucket)}`,
    fetcher
  );

  const startScan = useCallback(async () => {
    setScanning(true);
    setResults(null);
    setProgress({ status: "scanning", scannedObjects: 0, totalSize: 0 });

    await fetch(`/api/s3/${connectionId}/analytics/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bucket }),
    });
  }, [connectionId, bucket]);

  // Poll progress while scanning
  useEffect(() => {
    if (!scanning) return;

    const interval = setInterval(async () => {
      const res = await fetch(
        `/api/s3/${connectionId}/analytics/progress?bucket=${encodeURIComponent(bucket)}`
      );
      const data: AnalyticsScanProgress = await res.json();
      setProgress(data);

      if (data.status === "complete") {
        setScanning(false);
        clearInterval(interval);
        // Fetch results
        const resResults = await fetch(
          `/api/s3/${connectionId}/analytics/results?bucket=${encodeURIComponent(bucket)}`
        );
        if (resResults.ok) {
          setResults(await resResults.json());
        }
        mutateHistory();
      } else if (data.status === "error") {
        setScanning(false);
        clearInterval(interval);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [scanning, connectionId, bucket, mutateHistory]);

  return {
    progress,
    results,
    history: history || [],
    scanning,
    startScan,
  };
}
