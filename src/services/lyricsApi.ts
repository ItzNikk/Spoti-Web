/*
 * Web port of Orpheon's LyricsApi.kt (LRCLIB synced & plain lyrics + word-sweep timing).
 */
import type { LyricLine, LyricWord, LyricsData, Track } from '../types/models';

const LRCLIB_BASE = 'https://lrclib.net/api';
const lyricsCache = new Map<string, LyricsData | null>();

interface LrcLibResponse {
  id?: number;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

function cleanTitle(title: string): string {
  return title
    .replace(/\s*\((feat\.?|ft\.?|with|remaster(?:ed)?|radio edit|deluxe|bonus track)[^)]*\)/gi, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/\s*-\s*(remaster(?:ed)?|single version|radio edit|live).*$/i, '')
    .trim();
}

/** Parses standard LRC `[mm:ss.xx] line` timestamps and builds smooth word-by-word sweep spans. */
export function parseLrc(rawLrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const timeRe = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const row of rawLrc.split(/\r?\n/)) {
    const matches = Array.from(row.matchAll(timeRe));
    if (matches.length === 0) continue;
    const text = row.replace(timeRe, '').trim();
    if (!text) continue;

    for (const m of matches) {
      const min = parseInt(m[1], 10);
      const sec = parseInt(m[2], 10);
      const fracStr = m[3] || '0';
      const ms = parseInt(fracStr.padEnd(3, '0').slice(0, 3), 10);
      const timeMs = min * 60_000 + sec * 1_000 + ms;
      lines.push({ timeMs, text });
    }
  }

  lines.sort((a, b) => a.timeMs - b.timeMs);

  // Build proportional word-level spans between consecutive lines for Orpheon's swept lyric mode
  return lines.map((line, i) => {
    const nextStart = i + 1 < lines.length ? lines[i + 1].timeMs : line.timeMs + 3800;
    const lineDuration = Math.max(900, Math.min(nextStart - line.timeMs, 7500));
    const tokens = line.text.split(/\s+/).filter(Boolean);
    const totalChars = tokens.reduce((acc, t) => acc + t.length, 0) || 1;
    let cursor = line.timeMs;
    const words: LyricWord[] = tokens.map((token) => {
      const dur = Math.max(120, Math.round((token.length / totalChars) * lineDuration));
      const word: LyricWord = { startMs: cursor, endMs: cursor + dur, text: token };
      cursor += dur;
      return word;
    });
    return { ...line, words };
  });
}

function buildLyricsFromResponse(item: LrcLibResponse): LyricsData | null {
  if (item.instrumental) {
    return {
      lines: [{ timeMs: 0, text: 'Instrumental track' }],
      synced: false,
      provider: 'LRCLIB',
      instrumental: true,
    };
  }
  if (item.syncedLyrics && item.syncedLyrics.trim()) {
    const parsed = parseLrc(item.syncedLyrics);
    if (parsed.length > 0) {
      return { lines: parsed, synced: true, provider: 'LRCLIB' };
    }
  }
  if (item.plainLyrics && item.plainLyrics.trim()) {
    const lines = item.plainLyrics
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((text) => ({ timeMs: 0, text }));
    if (lines.length > 0) {
      return { lines, synced: false, provider: 'LRCLIB' };
    }
  }
  return null;
}

export async function fetchLyricsForTrack(track: Track): Promise<LyricsData | null> {
  if (track.isLive) return null;
  const key = `${track.name.toLowerCase()}|${track.artists[0]?.name.toLowerCase() || ''}`;
  if (lyricsCache.has(key)) {
    return lyricsCache.get(key) ?? null;
  }

  const title = cleanTitle(track.name);
  const artist = track.artists[0]?.name.split(',')[0].trim() || '';
  const durationSec = Math.round((track.durationMs || 0) / 1000);

  try {
    // 1. Exact LRCLIB lookup
    const params = new URLSearchParams({
      track_name: title,
      artist_name: artist,
    });
    if (track.albumName && track.albumName !== 'Single' && track.albumName !== 'Local Files') {
      params.set('album_name', track.albumName);
    }
    if (durationSec > 45) {
      params.set('duration', String(durationSec));
    }

    const exactRes = await fetch(`${LRCLIB_BASE}/get?${params.toString()}`);
    if (exactRes.ok) {
      const json = (await exactRes.json()) as LrcLibResponse;
      const parsed = buildLyricsFromResponse(json);
      if (parsed) {
        lyricsCache.set(key, parsed);
        return parsed;
      }
    }
  } catch {
    // Fall through to search
  }

  try {
    // 2. Fuzzy LRCLIB search
    const searchParams = new URLSearchParams({
      track_name: title,
      artist_name: artist,
    });
    const searchRes = await fetch(`${LRCLIB_BASE}/search?${searchParams.toString()}`);
    if (searchRes.ok) {
      const list = (await searchRes.json()) as LrcLibResponse[];
      const syncedFirst = list.find((item) => Boolean(item.syncedLyrics)) || list[0];
      if (syncedFirst) {
        const parsed = buildLyricsFromResponse(syncedFirst);
        if (parsed) {
          lyricsCache.set(key, parsed);
          return parsed;
        }
      }
    }
  } catch {
    // No lyrics reachable
  }

  lyricsCache.set(key, null);
  return null;
}

export function setCustomLyrics(track: Track, rawText: string): LyricsData {
  const key = `${track.name.toLowerCase()}|${track.artists[0]?.name.toLowerCase() || ''}`;
  const isLrc = /\[\d{1,2}:\d{2}/.test(rawText);
  const data: LyricsData = isLrc
    ? { lines: parseLrc(rawText), synced: true, provider: 'Custom LRC' }
    : {
        lines: rawText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .map((text) => ({ timeMs: 0, text })),
        synced: false,
        provider: 'Custom Text',
      };
  lyricsCache.set(key, data);
  return data;
}
