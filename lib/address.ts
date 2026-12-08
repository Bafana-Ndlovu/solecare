// Street address suggestions (S2 Sign up, S8 Profile) from Photon, a free OpenStreetMap search
// service (https://photon.komoot.io). No API key. Results are limited to South Africa and biased
// towards Durban. If Photon is slow or offline the field still works as a normal text box.
// Data © OpenStreetMap contributors (ODbL): the app shows this credit under the suggestions.

export const PHOTON_URL = 'https://photon.komoot.io/api/';

// South Africa (lon/lat box) and Durban, so nearby addresses come first
const SA_BBOX = '16.3,-35.0,33.0,-22.0';
const DURBAN = { lat: -29.85, lon: 31.0 };

export const MIN_QUERY = 4;
const STREET_MAX = 80; // same limit as the Street address field

export interface AddressSuggestion {
  /** What goes in the Street address field, e.g. "1023 Kangela Street" */
  street: string;
  /** Second line shown under the suggestion, e.g. "Glenwood, Durban" */
  area: string;
  /** Place names to match against SoleCare suburbs (district, locality, city), most specific first */
  places: string[];
}

interface PhotonProperties {
  type?: string;
  name?: string;
  housenumber?: string;
  street?: string;
  district?: string;
  locality?: string;
  city?: string;
  county?: string;
  state?: string;
  countrycode?: string;
}

/** Turns one Photon result into a suggestion, or null when it has no usable street. */
export function toSuggestion(props: PhotonProperties): AddressSuggestion | null {
  if (props.countrycode && props.countrycode.toUpperCase() !== 'ZA') return null;
  const streetName = props.street ?? (props.type === 'street' ? props.name : undefined);
  if (!streetName) return null;
  const street = (props.housenumber ? `${props.housenumber} ${streetName}` : streetName).slice(0, STREET_MAX);
  // Durban districts are often municipal wards ("eThekwini Ward 33"), which mean nothing to customers
  const places = [props.district, props.locality, props.city].filter((p): p is string => !!p && !/\bward \d+\b/i.test(p));
  const area = [...new Set([...places, props.state].filter(Boolean))].slice(0, 2).join(', ');
  return { street, area, places };
}

/** Removes repeats (Photon often returns the same street several times). */
export function uniqueSuggestions(list: AddressSuggestion[]): AddressSuggestion[] {
  const seen = new Set<string>();
  return list.filter((s) => {
    const key = `${s.street}|${s.area}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Builds the Photon request URL for what the user typed. */
export function photonUrl(query: string): string {
  const params = new URLSearchParams({
    q: query.trim(),
    limit: '8',
    lang: 'en',
    lat: String(DURBAN.lat),
    lon: String(DURBAN.lon),
    bbox: SA_BBOX,
  });
  return `${PHOTON_URL}?${params.toString()}`;
}

/** Fetches up to 5 address suggestions. Returns [] on any error so typing is never blocked. */
export async function searchAddresses(query: string, signal?: AbortSignal): Promise<AddressSuggestion[]> {
  if (query.trim().length < MIN_QUERY) return [];
  try {
    const res = await fetch(photonUrl(query), { signal });
    if (!res.ok) return [];
    const json = (await res.json()) as { features?: { properties?: PhotonProperties }[] };
    const list = (json.features ?? [])
      .map((f) => (f.properties ? toSuggestion(f.properties) : null))
      .filter((s): s is AddressSuggestion => s !== null);
    return uniqueSuggestions(list).slice(0, 5);
  } catch {
    return [];
  }
}

/** Finds the active SoleCare suburb that one of the suggestion's place names matches (case-insensitive). */
export function matchSuburb<T extends { id: string; name: string; is_active: boolean }>(places: string[], suburbs: T[]): T | null {
  for (const place of places) {
    const hit = suburbs.find((s) => s.is_active && s.name.trim().toLowerCase() === place.trim().toLowerCase());
    if (hit) return hit;
  }
  return null;
}
