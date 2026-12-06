/*
 * Public metadata catalog client (iTunes Search/Lookup + MusicBrainz).
 * Uses fetch with automatic JSONP fallback for iTunes so searches work
 * reliably on GitHub Pages, iOS Safari, and desktop browsers without a backend.
 */
import type { Album, Artist, Track } from '../types/models';

interface ItunesResultItem {
  wrapperType?: string;
  kind?: string;
  trackId?: number;
  collectionId?: number;
  artistId?: number;
  trackName?: string;
  collectionName?: string;
  artistName?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  trackExplicitness?: string;
  primaryGenreName?: string;
  releaseDate?: string;
  trackCount?: number;
  copyright?: string;
}

interface ItunesResponse {
  resultCount: number;
  results: ItunesResultItem[];
}

function hiResArt(url?: string, size = 600): string {
  if (!url) return '';
  return url.replace(/\/\d+x\d+bb\./, `/${size}x${size}bb.`);
}

let jsonpSeq = 0;

function fetchJsonp<T>(url: string, timeoutMs = 8000): Promise<T> {
  return new Promise((resolve, reject) => {
    const cb = `__orpheon_jsonp_${Date.now()}_${++jsonpSeq}`;
    const sep = url.includes('?') ? '&' : '?';
    const script = document.createElement('script');
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('Catalog request timed out'));
    }, timeoutMs);

    const cleanup = () => {
      window.clearTimeout(timer);
      delete (window as unknown as Record<string, unknown>)[cb];
      if (script.parentNode) script.parentNode.removeChild(script);
    };

    (window as unknown as Record<string, unknown>)[cb] = (data: T) => {
      cleanup();
      resolve(data);
    };

    script.src = `${url}${sep}callback=${cb}`;
    script.async = true;
    script.onerror = () => {
      cleanup();
      reject(new Error('Catalog JSONP failed'));
    };
    document.head.appendChild(script);
  });
}

async function itunesRequest(pathAndQuery: string): Promise<ItunesResponse> {
  const url = `https://itunes.apple.com/${pathAndQuery}`;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      return (await res.json()) as ItunesResponse;
    }
  } catch {
    // Fall through to JSONP (works everywhere including strict CORS environments)
  }
  return fetchJsonp<ItunesResponse>(url);
}

function mapTrack(item: ItunesResultItem): Track | null {
  if (!item.trackId || !item.trackName) return null;
  return {
    id: `itunes:track:${item.trackId}`,
    uri: `itunes:track:${item.trackId}`,
    name: item.trackName,
    artists: [{ id: String(item.artistId || item.artistName || ''), name: item.artistName || 'Unknown Artist' }],
    albumId: item.collectionId ? String(item.collectionId) : undefined,
    albumName: item.collectionName || 'Single',
    artworkUrl: hiResArt(item.artworkUrl100 || item.artworkUrl60, 600),
    durationMs: item.trackTimeMillis || 30000,
    streamUrl: item.previewUrl,
    explicit: item.trackExplicitness === 'explicit',
    source: 'catalog',
    provider: 'iTunes Catalog',
    codec: 'AAC',
    bitrateKbps: 256,
    genre: item.primaryGenreName,
    releaseDate: item.releaseDate?.slice(0, 10),
  };
}

function mapAlbum(item: ItunesResultItem): Album | null {
  if (!item.collectionId || !item.collectionName) return null;
  return {
    id: String(item.collectionId),
    uri: `itunes:album:${item.collectionId}`,
    name: item.collectionName,
    artists: [{ id: String(item.artistId || ''), name: item.artistName || 'Unknown Artist' }],
    artworkUrl: hiResArt(item.artworkUrl100 || item.artworkUrl60, 600),
    releaseDate: item.releaseDate?.slice(0, 10),
    trackCount: item.trackCount || 0,
    genre: item.primaryGenreName,
    copyright: item.copyright,
    provider: 'iTunes Catalog',
  };
}

export interface CatalogSearchResults {
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
}

export async function searchCatalog(query: string): Promise<CatalogSearchResults> {
  const q = query.trim();
  if (!q) return { tracks: [], albums: [], artists: [] };

  const [songData, albumData] = await Promise.all([
    itunesRequest(`search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=25`),
    itunesRequest(`search?term=${encodeURIComponent(q)}&media=music&entity=album&limit=12`),
  ]);

  const tracks = songData.results.map(mapTrack).filter((t): t is Track => t !== null);
  const albums = albumData.results.map(mapAlbum).filter((a): a is Album => a !== null);

  // Derive deduplicated artists with best available artwork from songs & albums
  const artistMap = new Map<string, Artist>();
  for (const t of tracks) {
    const a = t.artists[0];
    if (a && a.id && !artistMap.has(a.id)) {
      artistMap.set(a.id, {
        id: a.id,
        uri: `itunes:artist:${a.id}`,
        name: a.name,
        artworkUrl: t.artworkUrl,
        genre: t.genre,
        provider: 'iTunes Catalog',
      });
    }
  }
  for (const al of albums) {
    const a = al.artists[0];
    if (a && a.id && !artistMap.has(a.id)) {
      artistMap.set(a.id, {
        id: a.id,
        uri: `itunes:artist:${a.id}`,
        name: a.name,
        artworkUrl: al.artworkUrl,
        genre: al.genre,
        provider: 'iTunes Catalog',
      });
    }
  }

  return {
    tracks,
    albums,
    artists: Array.from(artistMap.values()).slice(0, 10),
  };
}

export async function lookupAlbum(albumId: string): Promise<{ album: Album | null; tracks: Track[] }> {
  const data = await itunesRequest(`lookup?id=${encodeURIComponent(albumId)}&entity=song&limit=100`);
  let album: Album | null = null;
  const tracks: Track[] = [];
  for (const item of data.results) {
    if (item.wrapperType === 'collection') {
      album = mapAlbum(item);
    } else if (item.wrapperType === 'track') {
      const t = mapTrack(item);
      if (t) tracks.push(t);
    }
  }
  return { album, tracks };
}

export async function lookupArtist(
  artistId: string,
  artistName: string
): Promise<{ artist: Artist; topTracks: Track[]; albums: Album[] }> {
  const numeric = /^\d+$/.test(artistId);
  let tracks: Track[] = [];
  let albums: Album[] = [];
  let resolvedName = artistName;
  let genre: string | undefined;

  if (numeric) {
    const [songData, albumData] = await Promise.all([
      itunesRequest(`lookup?id=${artistId}&entity=song&limit=20`),
      itunesRequest(`lookup?id=${artistId}&entity=album&limit=16`),
    ]);
    for (const item of songData.results) {
      if (item.wrapperType === 'artist' && item.artistName) {
        resolvedName = item.artistName;
        genre = item.primaryGenreName;
      } else if (item.wrapperType === 'track') {
        const t = mapTrack(item);
        if (t) tracks.push(t);
      }
    }
    for (const item of albumData.results) {
      if (item.wrapperType === 'collection') {
        const al = mapAlbum(item);
        if (al) albums.push(al);
      }
    }
  } else {
    const search = await searchCatalog(artistName);
    tracks = search.tracks.slice(0, 15);
    albums = search.albums.slice(0, 12);
  }

  const art = albums[0]?.artworkUrl || tracks[0]?.artworkUrl || '';
  return {
    artist: {
      id: artistId,
      uri: `itunes:artist:${artistId}`,
      name: resolvedName,
      artworkUrl: art,
      genre: genre || tracks[0]?.genre,
      provider: 'iTunes Catalog',
    },
    topTracks: tracks,
    albums,
  };
}

export interface DiscoverBundle {
  featuredTracks: Track[];
  featuredAlbums: Album[];
  chillTracks: Track[];
}

const DISCOVER_CACHE_KEY = 'orpheon_discover_v1';

export async function loadDiscoverFeed(): Promise<DiscoverBundle> {
  try {
    const cachedRaw = sessionStorage.getItem(DISCOVER_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as { at: number; data: DiscoverBundle };
      if (Date.now() - parsed.at < 15 * 60 * 1000 && parsed.data.featuredTracks.length > 0) {
        return parsed.data;
      }
    }
  } catch {
    // Ignore sessionStorage errors
  }

  const [pop, indie, albumsRes] = await Promise.all([
    itunesRequest('search?term=daft+punk+weeknd+tame+impala&media=music&entity=song&limit=12'),
    itunesRequest('search?term=lofi+ambient+electronic+chill&media=music&entity=song&limit=12'),
    itunesRequest('search?term=greatest+essential+album&media=music&entity=album&limit=10'),
  ]);

  const data: DiscoverBundle = {
    featuredTracks: pop.results.map(mapTrack).filter((t): t is Track => t !== null),
    chillTracks: indie.results.map(mapTrack).filter((t): t is Track => t !== null),
    featuredAlbums: albumsRes.results.map(mapAlbum).filter((a): a is Album => a !== null),
  };

  try {
    sessionStorage.setItem(DISCOVER_CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // Ignore quota errors
  }

  return data;
}

export async function searchMusicBrainzArtistBio(artistName: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://musicbrainz.org/ws/2/artist/?query=artist:${encodeURIComponent(artistName)}&fmt=json&limit=1`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      artists?: Array<{
        country?: string;
        type?: string;
        disambiguation?: string;
        'life-span'?: { begin?: string };
        tags?: Array<{ name: string }>;
      }>;
    };
    const first = json.artists?.[0];
    if (!first) return null;
    const parts: string[] = [];
    if (first.type) parts.push(first.type);
    if (first.country) parts.push(`from ${first.country}`);
    if (first['life-span']?.begin) parts.push(`active since ${first['life-span'].begin.slice(0, 4)}`);
    if (first.disambiguation) parts.push(first.disambiguation);
    if (first.tags?.length) {
      parts.push(`Known for ${first.tags.slice(0, 4).map((t) => t.name).join(', ')}.`);
    }
    return parts.length ? parts.join(' · ') : null;
  } catch {
    return null;
  }
}

export const BROWSE_CATEGORIES = [
  { id: 'electronic', title: 'Electronic', query: 'electronic synthwave house', tint: '#1E293B' },
  { id: 'indie', title: 'Indie & Alternative', query: 'indie alternative rock', tint: '#2D1B2E' },
  { id: 'jazz', title: 'Jazz & Acoustic', query: 'modern jazz acoustic', tint: '#1E2A24' },
  { id: 'hiphop', title: 'Hip-Hop & R&B', query: 'hip hop soul rnb', tint: '#2B1F1B' },
  { id: 'classical', title: 'Classical & Film', query: 'classical piano soundtrack', tint: '#1C2230' },
  { id: 'ambient', title: 'Focus & Ambient', query: 'ambient study instrumental', tint: '#19262B' },
] as const;
