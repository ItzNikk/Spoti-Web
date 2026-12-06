/*
 * Web port of Orpheon's RadioBrowserApi.kt (https://github.com/kota-zo/myspoti)
 * Talks directly to community radio-browser.info mirrors (HTTPS streams only).
 */
import type { RadioStation, RadioTag, Track } from '../types/models';

const MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
];

let activeMirrorIdx = 0;

/**
 * Curated public-broadcaster & community HTTPS stations (exact Orpheon curated list + reliable HTTPS streams).
 */
export const CURATED_RADIO_STATIONS: RadioStation[] = [
  {
    stationUuid: 'curated-de-bayern3',
    name: 'Bayern 3',
    streamUrl: 'https://dispatcher.rndfnk.com/br/br3/live/mp3/128/stream.mp3',
    homepage: 'https://www.br.de/radio/bayern-3/',
    favicon: '',
    tags: ['pop', 'hits'],
    country: 'Germany',
    countryCode: 'DE',
    language: 'german',
    codec: 'MP3',
    bitrateKbps: 128,
    votes: 1420,
  },
  {
    stationUuid: 'curated-de-wdr2',
    name: 'WDR 2',
    streamUrl: 'https://wdr-wdr2-rheinland.icecastssl.wdr.de/wdr/wdr2/rheinland/mp3/128/stream.mp3',
    homepage: 'https://www1.wdr.de/radio/wdr2/',
    favicon: '',
    tags: ['pop', 'rock'],
    country: 'Germany',
    countryCode: 'DE',
    language: 'german',
    codec: 'MP3',
    bitrateKbps: 128,
    votes: 1180,
  },
  {
    stationUuid: 'curated-de-ndr2',
    name: 'NDR 2',
    streamUrl: 'https://ndr-ndr2-niedersachsen.cast.addradio.de/ndr/ndr2/niedersachsen/mp3/128/stream.mp3',
    homepage: 'https://www.ndr.de/ndr2/',
    favicon: '',
    tags: ['pop'],
    country: 'Germany',
    countryCode: 'DE',
    language: 'german',
    codec: 'MP3',
    bitrateKbps: 128,
    votes: 980,
  },
  {
    stationUuid: 'curated-nl-radio2',
    name: 'NPO Radio 2',
    streamUrl: 'https://icecast.omroep.nl/radio2-bb-mp3',
    homepage: 'https://www.nporadio2.nl/',
    favicon: '',
    tags: ['pop', 'classics'],
    country: 'Netherlands',
    countryCode: 'NL',
    language: 'dutch',
    codec: 'MP3',
    bitrateKbps: 192,
    votes: 1540,
  },
  {
    stationUuid: 'curated-nl-3fm',
    name: 'NPO 3FM',
    streamUrl: 'https://icecast.omroep.nl/3fm-bb-mp3',
    homepage: 'https://www.3fm.nl/',
    favicon: '',
    tags: ['alternative', 'indie'],
    country: 'Netherlands',
    countryCode: 'NL',
    language: 'dutch',
    codec: 'MP3',
    bitrateKbps: 192,
    votes: 890,
  },
  {
    stationUuid: 'curated-nl-radio1',
    name: 'NPO Radio 1',
    streamUrl: 'https://icecast.omroep.nl/radio1-bb-mp3',
    homepage: 'https://www.nporadio1.nl/',
    favicon: '',
    tags: ['news', 'talk'],
    country: 'Netherlands',
    countryCode: 'NL',
    language: 'dutch',
    codec: 'MP3',
    bitrateKbps: 192,
    votes: 760,
  },
  {
    stationUuid: 'curated-us-somafm-groove',
    name: 'SomaFM Groove Salad',
    streamUrl: 'https://ice4.somafm.com/groovesalad-128-mp3',
    homepage: 'https://somafm.com/groovesalad/',
    favicon: '',
    tags: ['ambient', 'downtempo', 'chill'],
    country: 'United States',
    countryCode: 'US',
    language: 'english',
    codec: 'MP3',
    bitrateKbps: 128,
    votes: 2450,
  },
  {
    stationUuid: 'curated-us-somafm-lush',
    name: 'SomaFM Lush',
    streamUrl: 'https://ice4.somafm.com/lush-128-mp3',
    homepage: 'https://somafm.com/lush/',
    favicon: '',
    tags: ['electronic', 'vocal', 'ambient'],
    country: 'United States',
    countryCode: 'US',
    language: 'english',
    codec: 'MP3',
    bitrateKbps: 128,
    votes: 1870,
  },
  {
    stationUuid: 'curated-fr-fip',
    name: 'FIP Radio',
    streamUrl: 'https://icecast.radiofrance.fr/fip-midfi.mp3',
    homepage: 'https://www.radiofrance.fr/fip',
    favicon: '',
    tags: ['eclectic', 'jazz', 'soul'],
    country: 'France',
    countryCode: 'FR',
    language: 'french',
    codec: 'MP3',
    bitrateKbps: 128,
    votes: 2120,
  },
];

interface RawRadioStation {
  stationuuid?: string;
  name?: string;
  url_resolved?: string;
  url?: string;
  homepage?: string;
  favicon?: string;
  tags?: string;
  country?: string;
  countrycode?: string;
  language?: string;
  codec?: string;
  bitrate?: number;
  votes?: number;
  hls?: number;
}

function isPlayableHttps(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

async function radioGet<T>(path: string): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < MIRRORS.length; attempt++) {
    const mirror = MIRRORS[(activeMirrorIdx + attempt) % MIRRORS.length];
    try {
      const ctrl = new AbortController();
      const timeout = window.setTimeout(() => ctrl.abort(), 9000);
      const res = await fetch(`${mirror}${path}`, {
        headers: { Accept: 'application/json' },
        signal: ctrl.signal,
      });
      window.clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      activeMirrorIdx = (activeMirrorIdx + attempt) % MIRRORS.length;
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Radio Browser unreachable');
}

function parseStations(raw: RawRadioStation[], limit: number): RadioStation[] {
  const out: RadioStation[] = [];
  for (const item of raw) {
    const streamUrl = (item.url_resolved || item.url || '').trim();
    if (!isPlayableHttps(streamUrl)) continue;
    // Skip HLS-only playlists on non-Safari browsers if not mp3/aac, keep mp3/aac/ogg
    const hls = item.hls === 1 || streamUrl.toLowerCase().includes('.m3u8');
    out.push({
      stationUuid: item.stationuuid || streamUrl,
      name: (item.name || 'Live Station').trim(),
      streamUrl,
      homepage: item.homepage || '',
      favicon: item.favicon && item.favicon.startsWith('https://') ? item.favicon : '',
      tags: (item.tags || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 4),
      country: item.country || '',
      countryCode: item.countrycode || '',
      language: item.language || '',
      codec: (item.codec || 'MP3').toUpperCase(),
      bitrateKbps: Number(item.bitrate) || 128,
      votes: Number(item.votes) || 0,
      hls,
    });
    if (out.length >= limit) break;
  }
  return out;
}

export async function searchRadioStations(
  query = '',
  tag = '',
  limit = 32
): Promise<RadioStation[]> {
  const params = new URLSearchParams({
    hidebroken: 'true',
    limit: String(limit * 2),
    order: 'votes',
    reverse: 'true',
  });
  if (query.trim()) params.set('name', query.trim());
  if (tag.trim()) params.set('tag', tag.trim());
  const raw = await radioGet<RawRadioStation[]>(`/json/stations/search?${params.toString()}`);
  return parseStations(raw, limit);
}

export async function fetchRadioTags(limit = 24): Promise<RadioTag[]> {
  const raw = await radioGet<Array<{ name?: string; stationcount?: number }>>(
    `/json/tags?order=stationcount&reverse=true&limit=${limit}`
  );
  return raw
    .filter((t) => t.name && t.name.trim().length > 1)
    .map((t) => ({ name: t.name!.trim(), stationCount: Number(t.stationcount) || 0 }));
}

export function radioStationToTrack(station: RadioStation, fallbackArt: string): Track {
  return {
    id: `radio:${station.stationUuid}`,
    uri: `orpheon:radio:${station.stationUuid}`,
    name: station.name,
    artists: [{ id: `radio-country:${station.countryCode}`, name: station.country || 'Live Radio' }],
    albumName: station.tags.slice(0, 2).join(' · ') || 'Live Broadcast',
    artworkUrl: station.favicon || fallbackArt,
    durationMs: 0,
    streamUrl: station.streamUrl,
    source: 'radio',
    provider: 'Radio Browser',
    codec: station.codec || 'MP3',
    bitrateKbps: station.bitrateKbps || 128,
    isLive: true,
    genre: station.tags[0],
  };
}
