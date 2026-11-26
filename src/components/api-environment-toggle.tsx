import { useState, type FormEvent } from "react";
import { Check, ChevronDown, Globe, Server, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAPIEnvironment } from "@/context/api-environment";
import { API_URLS, type APIEnvironment } from "@/config/api";
import { cn } from "@/lib/utils";

const OPTIONS: { value: APIEnvironment; label: string; Icon: typeof Server }[] = [
  { value: "production", label: "Production", Icon: Server },
  { value: "beta", label: "Beta", Icon: Settings },
  { value: "custom", label: "Custom", Icon: Globe },
];

// Returns a normalized http(s) URL without trailing slash, or null if invalid.
function normalizeUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export function APIEnvironmentToggle() {
  const { environment, setEnvironment, customUrl, setCustomUrl, baseUrl } = useAPIEnvironment();
  const [open, setOpen] = useState(false);
  const [showCustom, setShowCustom] = useState(environment === "custom");
  const [draftUrl, setDraftUrl] = useState(customUrl);
  const [error, setError] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (next) {
      // Reset the form to the current state each time the popover opens
      setShowCustom(environment === "custom");
      setDraftUrl(customUrl);
      setError(null);
    }
    setOpen(next);
  };

  const selectOption = (value: APIEnvironment) => {
    if (value === "custom") {
      // Only switch once a valid URL is saved
      setShowCustom(true);
      return;
    }
    setShowCustom(false);
    setEnvironment(value);
    setOpen(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const url = normalizeUrl(draftUrl);
    if (!url) {
      setError("Enter a valid http(s) URL, e.g. https://api.example.com");
      return;
    }
    setCustomUrl(url);
    setOpen(false);
  };

  const current = OPTIONS.find((o) => o.value === environment) ?? OPTIONS[0];
  const triggerLabel =
    environment === "custom" ? (customUrl ? hostOf(customUrl) : "Custom (no URL)") : current.label;
  const activeOption = showCustom ? "custom" : environment;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="max-w-56 gap-2"
          title={`API: ${baseUrl || "not set"}`}
        >
          <current.Icon className="h-4 w-4 shrink-0" />
          <span className="truncate">{triggerLabel}</span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3">
        <div className="space-y-1">
          <p className="text-sm font-medium">API environment</p>
          <p className="text-xs text-muted-foreground">Saved in the page URL, so shared links use the same API.</p>
        </div>

        <div role="radiogroup" aria-label="API environment" className="space-y-1">
          {OPTIONS.map(({ value, label, Icon }) => {
            const selected = activeOption === value;
            const detail = value === "custom" ? (customUrl ? hostOf(customUrl) : "Your own URL") : hostOf(API_URLS[value]);
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => selectOption(value)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-accent",
                  selected && "bg-accent"
                )}
              >
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 min-w-0">
                  <span className="block font-medium">{label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{detail}</span>
                </span>
                {environment === value && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>

        {showCustom && (
          <form onSubmit={handleSubmit} className="space-y-2 border-t pt-3" noValidate>
            <Label htmlFor="custom-api-url" className="text-xs">
              Custom API URL
            </Label>
            <div className="flex gap-2">
              <Input
                id="custom-api-url"
                autoFocus
                type="url"
                inputMode="url"
                value={draftUrl}
                onChange={(e) => {
                  setDraftUrl(e.target.value);
                  setError(null);
                }}
                placeholder="https://api.example.com"
                aria-invalid={!!error}
                aria-describedby={error ? "custom-api-url-error" : undefined}
                className={cn("h-9", error && "border-destructive focus-visible:ring-destructive")}
              />
              <Button type="submit" size="sm" className="h-9" disabled={!draftUrl.trim()}>
                Save
              </Button>
            </div>
            {error && (
              <p id="custom-api-url-error" className="text-xs text-destructive">
                {error}
              </p>
            )}
          </form>
        )}
      </PopoverContent>
    </Popover>
  );
}
