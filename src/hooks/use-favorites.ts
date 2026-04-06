import useSWR from "swr";
import type { Favorite } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useFavorites() {
  const { data, error, isLoading, mutate } = useSWR<Favorite[]>(
    "/api/favorites",
    fetcher
  );
  return { favorites: data || [], error, isLoading, mutate };
}
