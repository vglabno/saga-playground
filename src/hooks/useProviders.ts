import { useQuery } from "@tanstack/react-query";
import { useAPIEnvironment } from "@/context/api-environment";
import { FilterOption } from "@/features/search/types";
import { Provider } from "@/types/api";
import { fetchProviders } from "@/utils/api";

// Sort by the API's `order`, then by name for providers sharing the same order
function toOptions(providers: Provider[]): FilterOption[] {
  return [...providers]
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, "nb"))
    .map((p) => ({ value: p.slug, label: p.name }));
}

export function useProviders() {
  const { baseUrl } = useAPIEnvironment();

  return useQuery({
    queryKey: ["providers", baseUrl],
    queryFn: () => fetchProviders(baseUrl),
    select: toOptions,
    enabled: Boolean(baseUrl),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}
