import { DataEntity, Provider } from "../types/api";
import { Star, Clock, Calendar, MessageSquare } from "lucide-react";
import { BackendImage } from "./BackendImage";
import { ProviderLogo } from "./ProviderLogo";

// A title has one streamable per offer (subscription, rent, buy, …), so the
// same provider can appear several times. Keep one per provider, in API order.
function uniqueProviders(streamables: { provider?: Provider }[] = []): Provider[] {
  const bySlug = new Map<string, Provider>();
  for (const { provider } of streamables) {
    if (provider && !bySlug.has(provider.slug)) bySlug.set(provider.slug, provider);
  }
  return [...bySlug.values()].sort(
    (a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.name.localeCompare(b.name, "nb")
  );
}

interface MovieCardProps {
  movie: DataEntity;
}

export default function MovieCard({ movie }: MovieCardProps) {
  const handleClick = () => {
    window.open(`https://saga.vg.no/show/${movie.slug}`, "_blank");
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("no-NO", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const providers = uniqueProviders(movie.streamables);

  return (
    <div
      className="bg-card border rounded-lg shadow-md overflow-hidden cursor-pointer transition-transform hover:scale-[1.02]"
      onClick={handleClick}
    >
      <div className="aspect-2/3 relative">
        <BackendImage
          source={movie.poster}
          alt={movie.title}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="p-4 space-y-4">
        <h3 className="text-lg font-semibold text-card-foreground">
          {movie.title}
        </h3>

        <div className="space-y-2 text-sm text-muted-foreground">
          {/* Release Date */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            <span>Released: {formatDate(movie.releasedAt)}</span>
          </div>

          {/* Review Date */}
          {movie.reviewedAt && (
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              <span>Reviewed: {formatDate(movie.reviewedAt)}</span>
            </div>
          )}

          {/* VOD/Streaming Date */}
          {movie.vodDate && (
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span>Streaming: {formatDate(movie.vodDate)}</span>
            </div>
          )}

          {/* Rating */}
          {movie.imdbRating && (
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4" />
              <span>{movie.imdbRating.toFixed(1)}/10</span>
            </div>
          )}

          {/* Language */}
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-1 bg-primary/10 text-primary rounded-full">
              {movie.originalLanguage.toUpperCase()}
            </span>
          </div>

          {/* Streaming Platforms */}
          {providers.length > 0 && (
            <div className="pt-2 border-t border-border">
              <p className="text-xs mb-1">Available on:</p>
              <div className="flex flex-wrap gap-2">
                {providers.map((provider) => (
                  <span
                    key={provider.slug}
                    className="inline-flex items-center gap-1.5 px-2 py-1 bg-primary/10 text-primary text-xs rounded-full"
                  >
                    <ProviderLogo
                      slug={provider.slug}
                      name={provider.name}
                      className="h-4 w-4"
                    />
                    {provider.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
