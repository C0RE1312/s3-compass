import useSWR from "swr";
import type { S3ConnectionMasked } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useConnections() {
  const { data, error, isLoading, mutate } = useSWR<S3ConnectionMasked[]>(
    "/api/connections",
    fetcher
  );
  return { connections: data || [], error, isLoading, mutate };
}

export function useConnection(id: string | null) {
  const { data, error, isLoading, mutate } = useSWR<S3ConnectionMasked>(
    id ? `/api/connections/${id}` : null,
    fetcher
  );
  return { connection: data, error, isLoading, mutate };
}
