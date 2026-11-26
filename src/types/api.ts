export interface SearchParams {
  sort: string;
  review_score: number;
  review_count: number;
  relevant: number;
  type?: "filmer" | "serier";
  genres?: string;
  original_language?: string;
  review_languages?: string;
  person?: string;
  franchise?: string;
  justwatch_rank?: number;
  exclude?: string;
  released_after?: string;
  released_before?: string;
  released_after_days_ago?: number;
  released_before_days_ago?: number;
  reviewed_after?: string;
  reviewed_before?: string;
  reviewed_after_days_ago?: number;
  reviewed_before_days_ago?: number;
  vod_date_after?: string;
  vod_date_before?: string;
  vod_date_after_days_ago?: number;
  vod_date_before_days_ago?: number;
  page?: number;
}

export interface TVGuide {
  meta?: {
    current_page: number;
    last_page: number;
  };
  data: Array<{
    id: string;
    title: string;
    // Add other movie/show properties as needed
  }>;
}

export interface Provider {
  id: number;
  name: string;
  slug: string;
  order: number;
}

export interface Franchise {
  id: number;
  name: string;
  slug: string;
  titles_count?: number;
}

export interface ImageRef {
  source: string;
  image: string;
}

export interface Streamable {
  id: number;
  type: string; // flatrate | rent | buy | free | ads
  price: number | null;
  provider: Provider;
}

export interface Credit {
  id: number;
  role: string;
  character: string | null;
  person: {
    id: number;
    name: string;
    slug: string;
    picture?: ImageRef | null;
  };
}

export interface TitleReview {
  source: string;
  score: string | number | null;
  normalised_score: number | null;
  language: string | null;
  url: string | null;
  quote: string | null;
  published_at: string | null;
}

export interface Episode {
  id: number;
  seasonNumber: number | null;
  episodeNumber: number | null;
  name: string | null;
  airsAt: string | null;
}

export interface Listing {
  id: number;
  channel?: { name?: string } | null;
  episode?: Episode | null;
  startsAt?: string;
  endsAt?: string;
  isLive?: boolean;
  isRerun?: boolean;
}

// Response of /titles/{slug}. Streaming links (links, justWatchObject,
// streamable deeplinks) are also returned but not used.
export interface TitleDetails {
  id: number;
  type: string; // movie | series | sportsTitle
  slug: string;
  imdbId: string | null;
  // Not returned by the API yet. Stored by the backend as "movie/<id>" or "tv/<id>"
  tmdbId?: string | number | null;
  title: string;
  originalTitle: string | null;
  originalLanguage: string | null;
  overview: string | null;
  runtime: number | null;
  releasedAt: string | null;
  imdbRating: number | null;
  imdbVotes: number | null;
  poster?: ImageRef | null;
  backdrop?: ImageRef | null;
  genres?: { id: number; name: string; slug: string }[];
  franchises?: Franchise[];
  streamables?: Streamable[];
  credits?: Credit[];
  episodes?: Episode[];
  upcomingListings?: Listing[];
  reviews?: TitleReview[];
  vodDate?: string | null;
  justwatchRank?: number | null;
}
