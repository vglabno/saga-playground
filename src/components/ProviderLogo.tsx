import { useQuery } from "@tanstack/react-query";
import { fetchProviderLogo } from "@/utils/api";
import { cn } from "@/lib/utils";
import { useAPIEnvironment } from "@/context/api-environment";

interface ProviderLogoProps {
  slug: string;
  name: string;
  className?: string;
}

// Provider logo, with the provider's first letter as a fallback while loading
// or when no logo exists.
export function ProviderLogo({ slug, name, className }: ProviderLogoProps) {
  const { baseUrl } = useAPIEnvironment();
  const { data: src } = useQuery({
    queryKey: ["provider-logo", slug, baseUrl],
    queryFn: () => fetchProviderLogo(slug, baseUrl),
    staleTime: Infinity,
    retry: false,
  });

  const base = cn("h-5 w-5 shrink-0 rounded-sm", className);

  if (!src) {
    return (
      <span
        aria-hidden
        className={cn(base, "flex items-center justify-center bg-muted text-[10px] font-semibold uppercase text-muted-foreground")}
      >
        {name.charAt(0)}
      </span>
    );
  }

  // Rendered as <img>, so any script inside the SVG cannot run
  return <img src={src} alt="" aria-hidden loading="lazy" className={cn(base, "object-contain dark:bg-white dark:p-px")} />;
}
