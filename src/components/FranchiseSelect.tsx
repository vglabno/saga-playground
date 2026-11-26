import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFranchises } from "@/hooks/useFranchises";
import { cn } from "@/lib/utils";

const MAX_RESULTS = 100;

interface FranchiseSelectProps {
  value?: string;
  onChange: (slug: string | undefined) => void;
}

// Searchable single-select over all franchises, most popular first.
export function FranchiseSelect({ value, onChange }: FranchiseSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  // Load when opened, or right away if a franchise is set (to show its name)
  const franchises = useFranchises(open || Boolean(value));

  const selected = franchises.data?.find((f) => f.slug === value);

  const results = useMemo(() => {
    const all = franchises.data ?? [];
    const term = search.trim().toLowerCase();
    const matches = term ? all.filter((f) => f.name.toLowerCase().includes(term)) : all;
    return matches.slice(0, MAX_RESULTS);
  }, [franchises.data, search]);

  const handleOpenChange = (next: boolean) => {
    if (!next) setSearch("");
    setOpen(next);
  };

  const select = (slug: string | undefined) => {
    onChange(slug);
    handleOpenChange(false);
  };

  const emptyMessage = franchises.isLoading
    ? "Loading franchises…"
    : franchises.isError
      ? "Could not load franchises from the API."
      : "No franchises found.";

  return (
    <div className="flex gap-2">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button variant="outline" role="combobox" aria-expanded={open} className="flex-1 min-w-0 justify-between">
            <span className={cn("truncate", !value && "text-muted-foreground")}>
              {selected?.name ?? value ?? "Select franchise"}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-2" align="start">
          <Input
            autoFocus
            placeholder="Search franchises…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mb-2"
          />
          <div className="max-h-60 overflow-auto">
            {results.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">{emptyMessage}</div>
            ) : (
              results.map((franchise) => (
                <button
                  key={franchise.slug}
                  type="button"
                  onClick={() => select(franchise.slug)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground",
                    franchise.slug === value && "bg-accent"
                  )}
                >
                  <Check className={cn("h-4 w-4 shrink-0", franchise.slug !== value && "invisible")} />
                  <span className="flex-1 truncate">{franchise.name}</span>
                  {franchise.titles_count !== undefined && (
                    <span className="text-xs text-muted-foreground">{franchise.titles_count}</span>
                  )}
                </button>
              ))
            )}
          </div>
          {franchises.data && franchises.data.length > results.length && results.length === MAX_RESULTS && (
            <p className="px-2 pt-2 text-xs text-muted-foreground">Showing the first {MAX_RESULTS}. Type to narrow down.</p>
          )}
        </PopoverContent>
      </Popover>
      {value && (
        <Button variant="outline" size="icon" className="shrink-0" onClick={() => select(undefined)} aria-label="Clear franchise">
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
