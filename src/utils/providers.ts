import { Provider, Streamable } from "@/types/api";

const byOrder = (a: Provider, b: Provider) =>
  (a.order ?? Infinity) - (b.order ?? Infinity) || a.name.localeCompare(b.name, "nb");

// A title has one streamable per offer (subscription, rent, buy, …), so the
// same provider can appear several times. Keep one per provider, in API order.
export function uniqueProviders(streamables: { provider?: Provider }[] = []): Provider[] {
  const bySlug = new Map<string, Provider>();
  for (const { provider } of streamables) {
    if (provider && !bySlug.has(provider.slug)) bySlug.set(provider.slug, provider);
  }
  return [...bySlug.values()].sort(byOrder);
}

export interface ProviderOffers {
  provider: Provider;
  // Offer type -> lowest price (null when free or unknown)
  offers: Map<string, number | null>;
}

const OFFER_ORDER = ["flatrate", "free", "ads", "rent", "buy"];

// Streamables grouped per provider, each offer type once with its lowest price.
export function offersByProvider(streamables: Streamable[] = []): ProviderOffers[] {
  const groups = new Map<string, ProviderOffers>();

  for (const { provider, type, price } of streamables) {
    if (!provider) continue;
    const group = groups.get(provider.slug) ?? { provider, offers: new Map() };
    const current = group.offers.get(type);
    if (current === undefined || (price != null && (current == null || price < current))) {
      group.offers.set(type, price ?? current ?? null);
    }
    groups.set(provider.slug, group);
  }

  for (const group of groups.values()) {
    group.offers = new Map(
      [...group.offers].sort(([a], [b]) => {
        const ia = OFFER_ORDER.indexOf(a), ib = OFFER_ORDER.indexOf(b);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      })
    );
  }

  return [...groups.values()].sort((a, b) => byOrder(a.provider, b.provider));
}
