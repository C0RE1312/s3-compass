import useSWR from "swr";
import type { HealthStatus } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useHealthStatuses() {
  const { data, error, mutate } = useSWR<Record<string, HealthStatus>>(
    "/api/connections/health",
    fetcher,
    { refreshInterval: 60000 }
  );
  return { statuses: data || {}, error, mutate };
}
