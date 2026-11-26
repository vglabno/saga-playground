import { useQuery } from "@tanstack/react-query";
import { useAPIEnvironment } from "@/context/api-environment";
import { fetchTitle, NotFoundError } from "@/utils/api";

export function useTitle(slug: string | undefined) {
  const { baseUrl } = useAPIEnvironment();

  return useQuery({
    queryKey: ["title", slug, baseUrl],
    queryFn: () => fetchTitle(baseUrl, slug!),
    enabled: Boolean(slug && baseUrl),
    retry: (count, error) => !(error instanceof NotFoundError) && count < 2,
  });
}
