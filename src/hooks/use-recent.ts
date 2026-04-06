import useSWR from "swr";
import type { RecentFile } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useRecentFiles() {
  const { data, error, isLoading, mutate } = useSWR<RecentFile[]>(
    "/api/recent",
    fetcher
  );
  return { recentFiles: data || [], error, isLoading, mutate };
}
