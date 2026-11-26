import { useState } from "react";
import { Calendar, Clock, ExternalLink, Film, Loader2, MonitorPlay, Star, TrendingUp, Tv } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BackendImage } from "@/components/BackendImage";
import { ProviderLogo } from "@/components/ProviderLogo";
import { useSelectedTitle } from "@/hooks/useSelectedTitle";
import { useTitle } from "@/hooks/useTitle";
import { offersByProvider } from "@/utils/providers";
import { NotFoundError, PRODUCTION_SITE_HOST, siteHostFromApiUrl } from "@/utils/api";
import { useAPIEnvironment } from "@/context/api-environment";
import { Credit, Episode, TitleDetails, TitleReview } from "@/types/api";
import { cn } from "@/lib/utils";

const OFFER_LABELS: Record<string, string> = {
  flatrate: "Subscription",
  free: "Free",
  ads: "With ads",
  rent: "Rent",
  buy: "Buy",
};

const TYPE_LABELS: Record<string, string> = {
  movie: "Movie",
  series: "Series",
  sportsTitle: "Sports",
};

const formatDate = (value?: string | null, withTime = false) =>
  value
    ? new Date(value).toLocaleString("no-NO", {
        year: "numeric",
        month: "short",
        day: "numeric",
        ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
      })
    : null;

const formatRuntime = (minutes?: number | null) => {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} h ${m ? `${m} min` : ""}`.trim() : `${m} min`;
};

const languageName = (code?: string | null) => {
  if (!code) return null;
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code.toLowerCase()) ?? code;
  } catch {
    return code;
  }
};

const formatNumber = (value: number) => value.toLocaleString("no-NO");

// Same paths as getTitleHref in the tvguide frontend (components/Links/TitleLink.js).
// Its pages look titles up by slug, so the slug is used rather than the ID.
const tvguideUrl = ({ type, slug }: TitleDetails, host = PRODUCTION_SITE_HOST) => {
  const folder = type === "movie" ? "film" : type === "sportsTitle" ? "sport" : "program";
  return `${host}/${folder}/${slug}`;
};

const ROLE_LABELS: Record<string, string> = {
  actor: "Actor",
  director: "Director",
  writer: "Writer",
  producer: "Producer",
  creator: "Creator",
  host: "Host",
};

const roleLabel = (role: string) => ROLE_LABELS[role] ?? role.charAt(0).toUpperCase() + role.slice(1);

// Dialog with the full details of the title in the `title` URL param.
export function TitleDetailsDialog() {
  const { slug, close } = useSelectedTitle();
  const title = useTitle(slug);

  return (
    <Dialog open={Boolean(slug)} onOpenChange={(open) => !open && close()}>
      <DialogContent className="block max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        {title.data ? (
          <TitleDetailsContent title={title.data} />
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
            {title.isError ? (
              <>
                <DialogTitle>{title.error instanceof NotFoundError ? "Title not found" : "Could not load title"}</DialogTitle>
                <DialogDescription>
                  {title.error instanceof NotFoundError
                    ? `The API has no title with the slug "${slug}".`
                    : "The API request failed."}
                </DialogDescription>
                {!(title.error instanceof NotFoundError) && (
                  <Button variant="outline" size="sm" onClick={() => title.refetch()}>
                    Try again
                  </Button>
                )}
              </>
            ) : (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <DialogTitle className="sr-only">Loading title</DialogTitle>
                <DialogDescription>Loading…</DialogDescription>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// The backend stores TMDB IDs as "movie/<id>" or "tv/<id>" (series can have
// more after the number). A bare number is combined with the title type.
const tmdbUrl = ({ tmdbId, type }: TitleDetails) => {
  if (tmdbId == null || tmdbId === "") return null;
  const match = String(tmdbId).match(/^(movie|tv)\/(\d+)/);
  if (match) return `https://www.themoviedb.org/${match[1]}/${match[2]}`;
  if (/^\d+$/.test(String(tmdbId)) && (type === "movie" || type === "series")) {
    return `https://www.themoviedb.org/${type === "movie" ? "movie" : "tv"}/${tmdbId}`;
  }
  return null;
};

function TitleDetailsContent({ title }: { title: TitleDetails }) {
  const { baseUrl } = useAPIEnvironment();
  // Site matching the selected API (e.g. beta), when it isn't production
  const siteHost = siteHostFromApiUrl(baseUrl);
  const otherSiteHost = siteHost && siteHost !== PRODUCTION_SITE_HOST ? siteHost : null;
  const tmdb = tmdbUrl(title);
  const year = title.releasedAt ? new Date(title.releasedAt).getFullYear() : null;
  const reviews = title.reviews ?? [];
  const scores = reviews.map((r) => r.normalised_score).filter((s): s is number => s != null);
  const reviewAverage = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const providers = offersByProvider(title.streamables);
  const TypeIcon = title.type === "series" ? Tv : Film;

  const facts = [
    title.imdbRating != null && {
      icon: Star,
      label: "IMDb",
      value: `${title.imdbRating.toFixed(1)}/10`,
      detail: title.imdbVotes ? `${formatNumber(title.imdbVotes)} votes` : undefined,
    },
    reviewAverage != null && {
      icon: Star,
      label: "Reviews",
      value: `${reviewAverage.toFixed(1)}/10`,
      detail: `${reviews.length} review${reviews.length === 1 ? "" : "s"}`,
    },
    title.justwatchRank != null && { icon: TrendingUp, label: "JustWatch rank", value: `#${title.justwatchRank}` },
    title.releasedAt && { icon: Calendar, label: "Released", value: formatDate(title.releasedAt) },
    title.vodDate && { icon: MonitorPlay, label: "Streaming since", value: formatDate(title.vodDate) },
  ].filter(Boolean) as { icon: typeof Star; label: string; value: string; detail?: string }[];

  return (
    <>
      {/* Backdrop */}
      <div className="relative h-48 w-full overflow-hidden bg-muted sm:h-72 sm:rounded-t-lg">
        <BackendImage source={title.backdrop ?? undefined} width="1200" alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/30 to-transparent" />
      </div>

      <div className="relative space-y-8 px-6 pb-6 pt-4">
        {/* Heading: only the poster overlaps the backdrop, so text stays readable */}
        <div className="flex gap-5">
          <div className="-mt-24 hidden w-32 shrink-0 self-start overflow-hidden rounded-md border bg-muted shadow-lg sm:block">
            <BackendImage source={title.poster ?? undefined} width="300" alt="" className="aspect-2/3 w-full object-cover" />
          </div>
          <div className="min-w-0 space-y-2">
            <DialogTitle className="text-2xl font-bold leading-tight">{title.title}</DialogTitle>
            {title.originalTitle && title.originalTitle !== title.title && (
              <p className="text-sm text-muted-foreground">{title.originalTitle}</p>
            )}
            <DialogDescription asChild>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <TypeIcon className="h-4 w-4" />
                  {TYPE_LABELS[title.type] ?? title.type}
                </span>
                {year && <span>{year}</span>}
                {formatRuntime(title.runtime) && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {formatRuntime(title.runtime)}
                  </span>
                )}
                {languageName(title.originalLanguage) && <span>{languageName(title.originalLanguage)}</span>}
              </div>
            </DialogDescription>
            <div className="flex flex-wrap gap-1.5">
              {title.genres?.map((genre) => (
                <span key={genre.slug} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
                  {genre.name}
                </span>
              ))}
              {title.franchises?.map((franchise) => (
                <span key={franchise.slug} className="rounded-full border px-2.5 py-0.5 text-xs">
                  {franchise.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Key facts */}
        {facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {facts.map(({ icon: Icon, label, value, detail }) => (
              <div key={label} className="rounded-lg border bg-card p-3">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </dt>
                <dd className="mt-1 font-semibold">{value}</dd>
                {detail && <dd className="text-xs text-muted-foreground">{detail}</dd>}
              </div>
            ))}
          </dl>
        )}

        {title.overview && <p className="leading-relaxed">{title.overview}</p>}

        {providers.length > 0 && (
          <Section title="Available on">
            <ul className="divide-y rounded-lg border">
              {providers.map(({ provider, offers }) => (
                <li key={provider.slug} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
                  <ProviderLogo slug={provider.slug} name={provider.name} className="h-6 w-6" />
                  <span className="flex-1 font-medium">{provider.name}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {[...offers].map(([type, price]) => (
                      <span key={type} className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                        {OFFER_LABELS[type] ?? type}
                        {price != null && price > 0 && ` · ${formatNumber(price)} kr`}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {(title.credits?.length ?? 0) > 0 && <Cast credits={title.credits!} />}

        {reviews.length > 0 && <Reviews reviews={reviews} />}

        {(title.episodes?.length ?? 0) > 0 && <Episodes episodes={title.episodes!} />}

        {(title.upcomingListings?.length ?? 0) > 0 && (
          <Section title="Upcoming on TV">
            <ul className="divide-y rounded-lg border text-sm">
              {title.upcomingListings!.map((listing) => (
                <li key={listing.id} className="flex flex-wrap justify-between gap-2 px-3 py-2">
                  <span className="font-medium">{listing.channel?.name ?? "Unknown channel"}</span>
                  <span className="text-muted-foreground">
                    {listing.episode?.name && `${listing.episode.name} · `}
                    {formatDate(listing.startsAt, true)}
                    {listing.isLive && " · Live"}
                    {listing.isRerun && " · Rerun"}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {/* Links */}
        <div className="flex flex-wrap gap-2 border-t pt-4">
          <Button asChild size="sm">
            <a href={`https://saga.vg.no/show/${title.slug}`} target="_blank" rel="noreferrer">
              Open in Saga <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
            </a>
          </Button>
          <Button asChild size="sm" variant="outline">
            <a href={tvguideUrl(title)} target="_blank" rel="noreferrer">
              Open in TVGuiden <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
            </a>
          </Button>
          {otherSiteHost && (
            <Button asChild size="sm" variant="outline">
              <a href={tvguideUrl(title, otherSiteHost)} target="_blank" rel="noreferrer" title={otherSiteHost}>
                Open on {new URL(otherSiteHost).host} <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </Button>
          )}
          {title.imdbId && (
            <Button asChild size="sm" variant="outline">
              <a href={`https://www.imdb.com/title/${title.imdbId}/`} target="_blank" rel="noreferrer">
                IMDb <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </Button>
          )}
          {tmdb && (
            <Button asChild size="sm" variant="outline">
              <a href={tmdb} target="_blank" rel="noreferrer">
                TMDB <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </Button>
          )}
          <span className="ml-auto self-center text-xs text-muted-foreground">ID {title.id}</span>
        </div>
      </div>
    </>
  );
}

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function ShowAllButton({ shown, total, onClick }: { shown: boolean; total: number; onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick}>
      {shown ? "Show fewer" : `Show all ${total}`}
    </Button>
  );
}

const CAST_LIMIT = 8;

function Cast({ credits }: { credits: Credit[] }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? credits : credits.slice(0, CAST_LIMIT);

  return (
    <Section
      title="Cast"
      action={credits.length > CAST_LIMIT && <ShowAllButton shown={showAll} total={credits.length} onClick={() => setShowAll(!showAll)} />}
    >
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {shown.map((credit) => (
          <li key={credit.id} className="flex items-center gap-3">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-muted">
              {credit.person.picture ? (
                <BackendImage source={{ ...credit.person.picture }} width="120" alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-sm font-semibold text-muted-foreground">
                  {credit.person.name.charAt(0)}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium">{credit.person.name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {credit.character || (credit.role !== "actor" ? roleLabel(credit.role) : "")}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

const REVIEW_LIMIT = 4;

function Reviews({ reviews }: { reviews: TitleReview[] }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? reviews : reviews.slice(0, REVIEW_LIMIT);

  return (
    <Section
      title={`Reviews (${reviews.length})`}
      action={reviews.length > REVIEW_LIMIT && <ShowAllButton shown={showAll} total={reviews.length} onClick={() => setShowAll(!showAll)} />}
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {shown.map((review, i) => (
          <li key={`${review.source}-${i}`} className="flex flex-col gap-2 rounded-lg border bg-card p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{review.source}</p>
                <p className="text-xs text-muted-foreground">
                  {[review.language, formatDate(review.published_at)].filter(Boolean).join(" · ")}
                </p>
              </div>
              {review.normalised_score != null && (
                <span
                  className="shrink-0 rounded-md bg-primary px-2 py-0.5 text-sm font-semibold text-primary-foreground"
                  title={review.score != null ? `Original score: ${review.score}` : undefined}
                >
                  {Number(review.normalised_score.toFixed(1))}/10
                </span>
              )}
            </div>
            {review.quote && <p className="text-sm italic text-muted-foreground">“{review.quote}”</p>}
            {review.url && (
              <a
                href={review.url}
                target="_blank"
                rel="noreferrer"
                className="mt-auto inline-flex items-center gap-1 text-xs font-medium underline-offset-4 hover:underline"
              >
                Read review <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Episodes({ episodes }: { episodes: Episode[] }) {
  const seasons = new Map<number | null, Episode[]>();
  for (const episode of episodes) {
    const list = seasons.get(episode.seasonNumber) ?? [];
    list.push(episode);
    seasons.set(episode.seasonNumber, list);
  }
  const sorted = [...seasons].sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity));

  return (
    <Section title={`Episodes (${episodes.length})`}>
      <div className="divide-y rounded-lg border">
        {sorted.map(([season, list]) => (
          <details key={season ?? "unknown"} className="group px-3 py-2">
            <summary className="cursor-pointer select-none text-sm font-medium">
              {season != null ? `Season ${season}` : "Other"}
              <span className="ml-2 font-normal text-muted-foreground">{list.length} episodes</span>
            </summary>
            <ol className="mt-2 space-y-1 text-sm">
              {[...list]
                .sort((a, b) => (a.episodeNumber ?? 0) - (b.episodeNumber ?? 0))
                .map((episode) => (
                  <li key={episode.id} className={cn("flex gap-3", !episode.name && "text-muted-foreground")}>
                    <span className="w-8 shrink-0 tabular-nums text-muted-foreground">
                      {episode.episodeNumber != null ? `E${episode.episodeNumber}` : "–"}
                    </span>
                    <span className="flex-1 truncate">{episode.name || "Untitled"}</span>
                    <span className="shrink-0 text-muted-foreground">{formatDate(episode.airsAt)}</span>
                  </li>
                ))}
            </ol>
          </details>
        ))}
      </div>
    </Section>
  );
}
