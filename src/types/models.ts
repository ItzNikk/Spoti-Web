/*
 * Orpheon Web — derived from Myspoti / Orpheon (https://github.com/kota-zo/myspoti)
 * Licensed under GNU General Public License v3.0 (GPL-3.0).
 */

export type LookMode = 'immersive' | 'classic';
export type RepeatMode = 'off' | 'context' | 'track';
export type TrackSource = 'catalog' | 'local' | 'radio' | 'extension';

export interface ArtistRef {
  id: string;
  name: string;
}

export interface Track {
  id: string;
  uri: string;
  name: string;
  artists: ArtistRef[];
  albumId?: string;
  albumName: string;
  artworkUrl: string;
  durationMs: number;
  streamUrl?: string;
  explicit?: boolean;
  source: TrackSource;
  provider?: string;
  codec?: string;
  bitrateKbps?: number;
  addedAt?: string;
  isLive?: boolean;
  genre?: string;
  releaseDate?: string;
  localFileId?: string;
}

export interface Album {
  id: string;
  uri: string;
  name: string;
  artists: ArtistRef[];
  artworkUrl: string;
  releaseDate?: string;
  trackCount: number;
  genre?: string;
  copyright?: string;
  provider?: string;
}

export interface Artist {
  id: string;
  uri: string;
  name: string;
  artworkUrl: string;
  genre?: string;
  provider?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  artworkUrl?: string;
  tracks: Track[];
  createdAt: string;
  updatedAt: string;
}

export interface RadioStation {
  stationUuid: string;
  name: string;
  streamUrl: string;
  homepage: string;
  favicon: string;
  tags: string[];
  country: string;
  countryCode: string;
  language: string;
  codec: string;
  bitrateKbps: number;
  votes: number;
  hls?: boolean;
}

export interface RadioTag {
  name: string;
  stationCount: number;
}

export interface LyricWord {
  startMs: number;
  endMs: number;
  text: string;
}

export interface LyricLine {
  timeMs: number;
  text: string;
  words?: LyricWord[];
}

export interface LyricsData {
  lines: LyricLine[];
  synced: boolean;
  provider: string;
  instrumental?: boolean;
}

export type EqPresetId =
  | 'FLAT'
  | 'BASS_BOOST'
  | 'BASS_CUT'
  | 'TREBLE_BOOST'
  | 'TREBLE_CUT'
  | 'VOCAL'
  | 'ROCK'
  | 'POP'
  | 'JAZZ'
  | 'CLASSICAL'
  | 'ELECTRONIC'
  | 'HIP_HOP'
  | 'ACOUSTIC'
  | 'SPOKEN_WORD'
  | 'CUSTOM';

export interface EqPreset {
  id: EqPresetId;
  label: string;
  gains: number[];
  preamp: number;
}

export const EQ_FREQUENCIES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export const EQ_BAND_LABELS = ['31', '62', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'] as const;

/** Exact 10-band curves ported from Orpheon's EqualizerPref.kt */
export const EQ_PRESETS: EqPreset[] = [
  { id: 'FLAT', label: 'Flat', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], preamp: 0 },
  { id: 'BASS_BOOST', label: 'Bass Boost', gains: [6, 5, 4, 2, 0, 0, 0, 0, 0, 0], preamp: -5 },
  { id: 'BASS_CUT', label: 'Bass Cut', gains: [-6, -5, -4, -2, 0, 0, 0, 0, 0, 0], preamp: 0 },
  { id: 'TREBLE_BOOST', label: 'Treble Boost', gains: [0, 0, 0, 0, 0, 1, 2, 4, 5, 6], preamp: -5 },
  { id: 'TREBLE_CUT', label: 'Treble Cut', gains: [0, 0, 0, 0, 0, -1, -2, -4, -5, -6], preamp: 0 },
  { id: 'VOCAL', label: 'Vocal', gains: [-2, -2, -1, 0, 2, 4, 4, 2, 0, -1], preamp: -3 },
  { id: 'ROCK', label: 'Rock', gains: [5, 4, 2, -1, -2, -1, 1, 3, 4, 5], preamp: -4 },
  { id: 'POP', label: 'Pop', gains: [-1, 1, 3, 4, 3, 0, -1, -1, 1, 2], preamp: -3 },
  { id: 'JAZZ', label: 'Jazz', gains: [3, 2, 1, 2, -1, -1, 0, 1, 2, 3], preamp: -2 },
  { id: 'CLASSICAL', label: 'Classical', gains: [3, 2, 1, 0, 0, 0, -1, -1, 1, 2], preamp: -2 },
  { id: 'ELECTRONIC', label: 'Electronic', gains: [5, 4, 1, 0, -2, 1, 0, 1, 4, 5], preamp: -4 },
  { id: 'HIP_HOP', label: 'Hip-Hop', gains: [5, 4, 2, 3, -1, -1, 1, -1, 2, 3], preamp: -4 },
  { id: 'ACOUSTIC', label: 'Acoustic', gains: [4, 4, 3, 1, 2, 1, 3, 3, 3, 2], preamp: -4 },
  { id: 'SPOKEN_WORD', label: 'Spoken Word', gains: [-4, -3, 0, 1, 3, 4, 4, 3, 1, -2], preamp: -3 },
  { id: 'CUSTOM', label: 'Custom', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], preamp: 0 },
];

export interface EqSettings {
  enabled: boolean;
  preset: EqPresetId;
  customGains: number[];
  customPreamp: number;
  speed: number;
  spatial: boolean;
  spatialWidth: number;
}

export interface ExtensionItem {
  id: string;
  name: string;
  author: string;
  version: string;
  kind: 'catalog' | 'lyrics' | 'audio' | 'radio';
  description: string;
  enabled: boolean;
  builtIn?: boolean;
  permissions: string[];
  endpoint?: string;
  customTracks?: Track[];
}

export interface AccentOption {
  id: string;
  name: string;
  hex: string;
}

export const ACCENT_OPTIONS: AccentOption[] = [
  { id: 'pink', name: 'Orpheon Rose', hex: '#FF4F7B' },
  { id: 'green', name: 'Classic Green', hex: '#1DB954' },
  { id: 'cobalt', name: 'Cobalt Blue', hex: '#3B82F6' },
  { id: 'amber', name: 'Warm Amber', hex: '#F59E0B' },
  { id: 'violet', name: 'Studio Violet', hex: '#A855F7' },
  { id: 'crimson', name: 'Crimson', hex: '#EF4444' },
];

export interface AppSettings {
  look: LookMode;
  amoledBlack: boolean;
  accentHex: string;
  wordSyncLyrics: boolean;
  crossfadeSec: number;
  liveRadioEnabled: boolean;
  catalogOrder: ('itunes' | 'musicbrainz')[];
  dataSaver: boolean;
}

export interface ListenHistoryEntry {
  track: Track;
  playedAt: number;
  listenedSec: number;
}

export interface PlayerStats {
  sourceLabel: string;
  codec: string;
  sampleRateHz: number | null;
  eqActive: boolean;
  webAudioRouted: boolean;
  speed: number;
  streamHost: string;
}

export type AppRoute =
  | { view: 'home' }
  | { view: 'search'; initialQuery?: string }
  | { view: 'radio' }
  | { view: 'library' }
  | { view: 'album'; albumId: string; album?: Album }
  | { view: 'artist'; artistId: string; artistName: string; artist?: Artist }
  | { view: 'playlist'; playlistId: string }
  | { view: 'liked' }
  | { view: 'localfiles' }
  | { view: 'equalizer' }
  | { view: 'extensions' }
  | { view: 'recap' }
  | { view: 'settings' };
