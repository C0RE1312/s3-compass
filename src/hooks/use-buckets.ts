import useSWR from "swr";
import type { S3Bucket } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useBuckets(connectionId: string | null) {
  const { data, error, isLoading, mutate } = useSWR<S3Bucket[]>(
    connectionId ? `/api/s3/${connectionId}/buckets` : null,
    fetcher
  );
  return { buckets: data || [], error, isLoading, mutate };
}
