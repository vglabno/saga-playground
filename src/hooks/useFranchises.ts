import { useQuery } from "@tanstack/react-query";
import { useAPIEnvironment } from "@/context/api-environment";
import { fetchFranchises } from "@/utils/api";

// All franchises, most popular first. Only loaded once `enabled` is true,
// since it takes one request per 50 franchises.
export function useFranchises(enabled: boolean) {
  const { baseUrl } = useAPIEnvironment();

  return useQuery({
    queryKey: ["franchises", baseUrl],
    queryFn: () => fetchFranchises(baseUrl),
    enabled: enabled && Boolean(baseUrl),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}
