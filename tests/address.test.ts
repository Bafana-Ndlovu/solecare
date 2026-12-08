// Address suggestions (lib/address.ts): Photon results -> street + area, repeats removed, suburb match
import { matchSuburb, photonUrl, searchAddresses, toSuggestion, uniqueSuggestions } from '@/lib/address';

describe('toSuggestion', () => {
  test('house number + street, with district and city as the area', () => {
    expect(
      toSuggestion({ type: 'house', housenumber: '12', street: 'Jacaranda Road', district: 'Glenwood', city: 'Durban', countrycode: 'ZA' }),
    ).toEqual({ street: '12 Jacaranda Road', area: 'Glenwood, Durban', places: ['Glenwood', 'Durban'] });
  });

  test('a street result without a number uses its name', () => {
    expect(toSuggestion({ type: 'street', name: 'Kangela Street', locality: 'Berea', countrycode: 'za' })?.street).toBe('Kangela Street');
  });

  test('results outside South Africa or without a street are skipped', () => {
    expect(toSuggestion({ type: 'house', street: 'Main Road', countrycode: 'NA' })).toBeNull();
    expect(toSuggestion({ type: 'city', name: 'Durban', countrycode: 'ZA' })).toBeNull();
  });

  test('municipal ward names are left out of the area (e.g. "eThekwini Ward 33")', () => {
    const s = toSuggestion({ type: 'street', name: 'Helen Joseph Road', district: 'eThekwini Ward 33', locality: 'Bulwer', city: 'Durban', countrycode: 'ZA' });
    expect(s).toEqual({ street: 'Helen Joseph Road', area: 'Bulwer, Durban', places: ['Bulwer', 'Durban'] });
  });

  test('the street is cut to the 80-character field limit', () => {
    expect(toSuggestion({ street: 'A'.repeat(100), countrycode: 'ZA' })!.street).toHaveLength(80);
  });
});

test('repeated suggestions are removed', () => {
  const s = { street: 'Kangela Street', area: 'Berea, Durban', places: ['Berea'] };
  expect(uniqueSuggestions([s, { ...s }, { ...s, area: 'Glenwood, Durban' }])).toHaveLength(2);
});

test('the request is limited to South Africa and biased towards Durban', () => {
  const url = new URL(photonUrl(' 1023 kangela '));
  expect(url.origin + url.pathname).toBe('https://photon.komoot.io/api/');
  expect(url.searchParams.get('q')).toBe('1023 kangela');
  expect(url.searchParams.get('bbox')).toBe('16.3,-35.0,33.0,-22.0');
  expect(url.searchParams.get('lat')).toBe('-29.85');
});

describe('matchSuburb', () => {
  const suburbs = [
    { id: 'g', name: 'Glenwood', is_active: true },
    { id: 'b', name: 'Berea', is_active: true },
    { id: 'm', name: 'Morningside', is_active: false },
  ];
  test('matches the most specific place name, ignoring case', () => {
    expect(matchSuburb(['berea', 'Durban'], suburbs)?.id).toBe('b');
  });
  test('inactive suburbs and unknown places do not match (BR13)', () => {
    expect(matchSuburb(['Morningside', 'Durban'], suburbs)).toBeNull();
    expect(matchSuburb(['Daveyton'], suburbs)).toBeNull();
  });
});

describe('searchAddresses', () => {
  afterEach(() => jest.restoreAllMocks());

  test('needs at least 4 characters before asking Photon', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    expect(await searchAddresses('12 ')).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('returns at most 5 suggestions', async () => {
    const features = Array.from({ length: 8 }, (_, i) => ({ properties: { housenumber: String(i + 1), street: 'Musgrave Road', countrycode: 'ZA' } }));
    jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ features }) } as Response);
    expect(await searchAddresses('Musgrave')).toHaveLength(5);
  });

  test('returns [] when Photon fails, so typing is never blocked', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));
    expect(await searchAddresses('Musgrave Road')).toEqual([]);
  });
});
