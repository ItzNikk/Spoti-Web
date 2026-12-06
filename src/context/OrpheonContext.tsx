/*
 * Central state & playback store for Orpheon Web (GPL-3.0).
 * Origin: Myspoti / Orpheon (https://github.com/kota-zo/myspoti)
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  type Album,
  type AppRoute,
  type AppSettings,
  type Artist,
  type EqPresetId,
  type EqSettings,
  type ExtensionItem,
  type ListenHistoryEntry,
  type PlayerStats,
  type Playlist,
  type RadioStation,
  type RepeatMode,
  type Track,
} from '../types/models';
import { OrpheonAudioEngine } from '../services/audioEngine';
import { deleteLocalTrack, importLocalAudioFiles, loadStoredLocalTracks } from '../services/localAudioStore';
import { MEDIA } from '../assets/media';

const STORAGE_KEYS = {
  settings: 'orpheon_settings_v1',
  eq: 'orpheon_eq_v1',
  liked: 'orpheon_liked_v1',
  albums: 'orpheon_saved_albums_v1',
  artists: 'orpheon_followed_artists_v1',
  radios: 'orpheon_fav_radios_v1',
  playlists: 'orpheon_playlists_v1',
  history: 'orpheon_history_v1',
  extensions: 'orpheon_extensions_v1',
};

const DEFAULT_SETTINGS: AppSettings = {
  look: 'immersive',
  amoledBlack: true,
  accentHex: '#FF4F7B',
  wordSyncLyrics: true,
  crossfadeSec: 0,
  liveRadioEnabled: true,
  catalogOrder: ['itunes', 'musicbrainz'],
  dataSaver: false,
};

const DEFAULT_EQ: EqSettings = {
  enabled: false,
  preset: 'FLAT',
  customGains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  customPreamp: 0,
  speed: 1,
  spatial: false,
  spatialWidth: 1,
};

const DEFAULT_EXTENSIONS: ExtensionItem[] = [
  {
    id: 'builtin-itunes-catalog',
    name: 'iTunes Public Catalog',
    author: 'Orpheon Core',
    version: '1.0.0',
    kind: 'catalog',
    description: 'Searches tracks, albums, artists, artwork, and 256 kbps AAC previews from the public iTunes directory.',
    enabled: true,
    builtIn: true,
    permissions: ['Read public metadata from itunes.apple.com'],
    endpoint: 'https://itunes.apple.com',
  },
  {
    id: 'builtin-musicbrainz',
    name: 'MusicBrainz Metadata',
    author: 'Orpheon Core',
    version: '1.0.0',
    kind: 'catalog',
    description: 'Enriches artist pages with open encyclopedic origin, active years, and genre tags from MusicBrainz.',
    enabled: true,
    builtIn: true,
    permissions: ['Read public artist entries from musicbrainz.org'],
    endpoint: 'https://musicbrainz.org',
  },
  {
    id: 'builtin-lrclib',
    name: 'LRCLIB Synced Lyrics',
    author: 'Orpheon Core',
    version: '1.0.0',
    kind: 'lyrics',
    description: 'Fetches time-synced LRC and plain lyrics from the community LRCLIB directory with word-sweep interpolation.',
    enabled: true,
    builtIn: true,
    permissions: ['Query lrclib.net/api with track title and artist'],
    endpoint: 'https://lrclib.net/api',
  },
  {
    id: 'builtin-radiobrowser',
    name: 'Radio Browser Directory',
    author: 'Orpheon Core',
    version: '1.0.0',
    kind: 'radio',
    description: 'Discovers thousands of free HTTPS internet radio broadcasts worldwide via community mirrors.',
    enabled: true,
    builtIn: true,
    permissions: ['Query radio-browser.info mirrors', 'Stream HTTPS audio from station servers'],
    endpoint: 'https://de1.api.radio-browser.info',
  },
];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage full errors
  }
}

interface OrpheonContextValue {
  // Navigation
  route: AppRoute;
  canGoBack: boolean;
  navigate: (next: AppRoute) => void;
  goBack: () => void;

  // Player
  currentTrack: Track | null;
  queue: Track[];
  queueIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  positionMs: number;
  durationMs: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  sleepTimerEndsAt: number | null;
  playbackError: string | null;
  playerExpanded: boolean;
  playerTab: 'player' | 'lyrics' | 'queue';
  setPlayerExpanded: (open: boolean) => void;
  setPlayerTab: (tab: 'player' | 'lyrics' | 'queue') => void;
  playTrack: (track: Track, newQueue?: Track[]) => void;
  togglePlayPause: () => void;
  playNext: () => void;
  playPrev: () => void;
  seekMs: (ms: number) => void;
  setVolume: (vol: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (track: Track) => void;
  playNextInQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (from: number, to: number) => void;
  clearUpcomingQueue: () => void;
  setSleepTimerMinutes: (minutes: number | null) => void;
  clearPlaybackError: () => void;
  getPlayerStats: () => PlayerStats;

  // Library
  likedTracks: Track[];
  isTrackLiked: (trackId: string) => boolean;
  toggleLikeTrack: (track: Track) => void;
  savedAlbums: Album[];
  isAlbumSaved: (albumId: string) => boolean;
  toggleSaveAlbum: (album: Album) => void;
  followedArtists: Artist[];
  isArtistFollowed: (artistId: string) => boolean;
  toggleFollowArtist: (artist: Artist) => void;
  favoriteRadios: RadioStation[];
  isRadioFavorite: (uuid: string) => boolean;
  toggleFavoriteRadio: (station: RadioStation) => void;
  playlists: Playlist[];
  createPlaylist: (name: string, description?: string) => Playlist;
  deletePlaylist: (id: string) => void;
  renamePlaylist: (id: string, name: string, description?: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  playlistModalTrack: Track | null;
  openPlaylistModal: (track: Track | null) => void;

  // Local Audio Files
  localTracks: Track[];
  importFiles: (files: FileList | File[]) => Promise<number>;
  removeLocalFile: (localFileId: string) => Promise<void>;

  // History & Recap
  history: ListenHistoryEntry[];

  // Equalizer
  eq: EqSettings;
  setEqEnabled: (on: boolean) => void;
  setEqPreset: (preset: EqPresetId) => void;
  setEqBandGain: (bandIdx: number, db: number) => void;
  setEqPreamp: (db: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  setSpatialEnabled: (on: boolean) => void;
  setSpatialWidth: (width: number) => void;

  // Extensions
  extensions: ExtensionItem[];
  toggleExtension: (id: string) => void;
  addCustomStreamExtension: (name: string, streamUrl: string, artist: string, kind: 'audio' | 'radio') => void;
  removeExtension: (id: string) => void;

  // Settings
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetAllData: () => void;

  // Toast notifications
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const OrpheonContext = createContext<OrpheonContextValue | null>(null);

export const OrpheonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [routeStack, setRouteStack] = useState<AppRoute[]>([{ view: 'home' }]);
  const route = routeStack[routeStack.length - 1];

  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [eq, setEq] = useState<EqSettings>(() => ({
    ...DEFAULT_EQ,
    ...readJson<Partial<EqSettings>>(STORAGE_KEYS.eq, {}),
  }));

  const [likedTracks, setLikedTracks] = useState<Track[]>(() => readJson(STORAGE_KEYS.liked, []));
  const [savedAlbums, setSavedAlbums] = useState<Album[]>(() => readJson(STORAGE_KEYS.albums, []));
  const [followedArtists, setFollowedArtists] = useState<Artist[]>(() => readJson(STORAGE_KEYS.artists, []));
  const [favoriteRadios, setFavoriteRadios] = useState<RadioStation[]>(() => readJson(STORAGE_KEYS.radios, []));
  const [playlists, setPlaylists] = useState<Playlist[]>(() => readJson(STORAGE_KEYS.playlists, []));
  const [history, setHistory] = useState<ListenHistoryEntry[]>(() => readJson(STORAGE_KEYS.history, []));
  const [extensions, setExtensions] = useState<ExtensionItem[]>(() => {
    const stored = readJson<ExtensionItem[]>(STORAGE_KEYS.extensions, []);
    if (stored.length === 0) return DEFAULT_EXTENSIONS;
    const ids = new Set(stored.map((e) => e.id));
    const missingBuiltins = DEFAULT_EXTENSIONS.filter((b) => !ids.has(b.id));
    return [...missingBuiltins, ...stored];
  });
  const [localTracks, setLocalTracks] = useState<Track[]>([]);

  // Player state
  const [queue, setQueue] = useState<Track[]>([]);
  const [queueIndex, setQueueIndex] = useState<number>(-1);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [volume, setVolumeState] = useState(1);
  const [sleepTimerEndsAt, setSleepTimerEndsAt] = useState<number | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [playerExpanded, setPlayerExpanded] = useState(false);
  const [playerTab, setPlayerTab] = useState<'player' | 'lyrics' | 'queue'>('player');
  const [playlistModalTrack, setPlaylistModalTrack] = useState<Track | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const engineRef = useRef<OrpheonAudioEngine | null>(null);
  const playedShuffleSetRef = useRef<Set<string>>(new Set());
  const stateRef = useRef({ queue, queueIndex, shuffle, repeat, currentTrack });
  stateRef.current = { queue, queueIndex, shuffle, repeat, currentTrack };

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Apply look/theme CSS tokens
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--orpheon-accent', settings.accentHex);
    const bg = settings.amoledBlack
      ? '#000000'
      : settings.look === 'immersive'
        ? '#08080A'
        : '#121212';
    const surface = settings.look === 'immersive' ? '#141418' : '#181818';
    const raised = settings.look === 'immersive' ? '#1E1E24' : '#242424';
    root.style.setProperty('--orpheon-bg', bg);
    root.style.setProperty('--orpheon-surface', surface);
    root.style.setProperty('--orpheon-surface-raised', raised);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', bg);

    writeJson(STORAGE_KEYS.settings, settings);
  }, [settings]);

  useEffect(() => writeJson(STORAGE_KEYS.eq, eq), [eq]);
  useEffect(() => writeJson(STORAGE_KEYS.liked, likedTracks), [likedTracks]);
  useEffect(() => writeJson(STORAGE_KEYS.albums, savedAlbums), [savedAlbums]);
  useEffect(() => writeJson(STORAGE_KEYS.artists, followedArtists), [followedArtists]);
  useEffect(() => writeJson(STORAGE_KEYS.radios, favoriteRadios), [favoriteRadios]);
  useEffect(() => writeJson(STORAGE_KEYS.playlists, playlists), [playlists]);
  useEffect(() => writeJson(STORAGE_KEYS.history, history), [history]);
  useEffect(() => writeJson(STORAGE_KEYS.extensions, extensions), [extensions]);

  // Load IndexedDB local audio tracks on boot
  useEffect(() => {
    loadStoredLocalTracks(MEDIA.localFiles).then(setLocalTracks).catch(() => {});
  }, []);

  const recordListen = useCallback((track: Track) => {
    setHistory((prev) => {
      const entry: ListenHistoryEntry = {
        track,
        playedAt: Date.now(),
        listenedSec: track.isLive ? 60 : Math.max(25, Math.round((track.durationMs || 30000) / 1000)),
      };
      return [entry, ...prev].slice(0, 200);
    });
  }, []);

  const startTrackInternal = useCallback(
    (track: Track) => {
      setCurrentTrack(track);
      setPositionMs(0);
      setDurationMs(track.durationMs || 0);
      setPlaybackError(null);
      playedShuffleSetRef.current.add(track.id);
      recordListen(track);
      engineRef.current?.playTrack(track);
    },
    [recordListen]
  );

  const playNext = useCallback(() => {
    const { queue: q, queueIndex: idx, shuffle: isShuf, repeat: rep, currentTrack: cur } = stateRef.current;
    if (q.length === 0) return;

    if (rep === 'track' && cur) {
      startTrackInternal(cur);
      return;
    }

    if (isShuf && q.length > 1) {
      // Orpheon's shuffle: plays every song once before repeating
      const unplayed = q
        .map((t, i) => ({ t, i }))
        .filter(({ t, i }) => i !== idx && !playedShuffleSetRef.current.has(t.id));
      let pool = unplayed;
      if (pool.length === 0) {
        playedShuffleSetRef.current.clear();
        pool = q.map((t, i) => ({ t, i })).filter(({ i }) => i !== idx);
      }
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      if (chosen) {
        setQueueIndex(chosen.i);
        startTrackInternal(chosen.t);
        return;
      }
    }

    const nextIdx = idx + 1;
    if (nextIdx < q.length) {
      setQueueIndex(nextIdx);
      startTrackInternal(q[nextIdx]);
    } else if (rep === 'context') {
      setQueueIndex(0);
      startTrackInternal(q[0]);
    } else {
      engineRef.current?.pause();
      setIsPlaying(false);
    }
  }, [startTrackInternal]);

  const playPrev = useCallback(() => {
    const { queue: q, queueIndex: idx, currentTrack: cur } = stateRef.current;
    if (positionMs > 3000 && cur && !cur.isLive) {
      engineRef.current?.seekMs(0);
      setPositionMs(0);
      return;
    }
    if (q.length === 0) return;
    const prevIdx = idx > 0 ? idx - 1 : q.length - 1;
    setQueueIndex(prevIdx);
    startTrackInternal(q[prevIdx]);
  }, [positionMs, startTrackInternal]);

  // Instantiate audio engine once
  useEffect(() => {
    const engine = new OrpheonAudioEngine(eq, {
      onTimeUpdate: (pos, dur) => {
        setPositionMs(pos);
        if (dur > 0) setDurationMs(dur);
      },
      onStateChange: (playing, buffering) => {
        setIsPlaying(playing);
        setIsBuffering(buffering);
      },
      onEnded: () => {
        playNext();
      },
      onError: (msg) => {
        setPlaybackError(msg);
      },
      onRemoteNext: () => playNext(),
      onRemotePrev: () => playPrev(),
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateEq(eq);
  }, [eq]);

  // Sleep timer countdown
  useEffect(() => {
    if (!sleepTimerEndsAt) return;
    const interval = window.setInterval(() => {
      if (Date.now() >= sleepTimerEndsAt) {
        engineRef.current?.pause();
        setSleepTimerEndsAt(null);
        showToast('Sleep timer ended playback');
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sleepTimerEndsAt, showToast]);

  const playTrack = useCallback(
    (track: Track, newQueue?: Track[]) => {
      if (newQueue && newQueue.length > 0) {
        const idx = newQueue.findIndex((t) => t.id === track.id);
        const finalQueue = idx >= 0 ? newQueue : [track, ...newQueue];
        const finalIdx = idx >= 0 ? idx : 0;
        playedShuffleSetRef.current.clear();
        setQueue(finalQueue);
        setQueueIndex(finalIdx);
      } else {
        setQueue((prev) => {
          const existing = prev.findIndex((t) => t.id === track.id);
          if (existing >= 0) {
            setQueueIndex(existing);
            return prev;
          }
          const updated = [...prev, track];
          setQueueIndex(updated.length - 1);
          return updated;
        });
      }
      startTrackInternal(track);
    },
    [startTrackInternal]
  );

  const togglePlayPause = useCallback(() => {
    if (!currentTrack) return;
    engineRef.current?.togglePlayPause();
  }, [currentTrack]);

  const seekMs = useCallback((ms: number) => {
    setPositionMs(ms);
    engineRef.current?.seekMs(ms);
  }, []);

  const setVolume = useCallback((vol: number) => {
    setVolumeState(vol);
    engineRef.current?.setVolume(vol);
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === 'off' ? 'context' : prev === 'context' ? 'track' : 'off'));
  }, []);

  const addToQueue = useCallback(
    (track: Track) => {
      setQueue((prev) => [...prev, track]);
      showToast(`Added "${track.name}" to queue`);
    },
    [showToast]
  );

  const playNextInQueue = useCallback(
    (track: Track) => {
      setQueue((prev) => {
        if (prev.length === 0) return [track];
        const insertAt = Math.max(0, queueIndex + 1);
        return [...prev.slice(0, insertAt), track, ...prev.slice(insertAt)];
      });
      showToast(`"${track.name}" will play next`);
    },
    [queueIndex, showToast]
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      setQueue((prev) => prev.filter((_, i) => i !== index));
      setQueueIndex((cur) => (index < cur ? cur - 1 : cur));
    },
    []
  );

  const moveQueueItem = useCallback((from: number, to: number) => {
    setQueue((prev) => {
      if (to < 0 || to >= prev.length || from === to) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
    setQueueIndex((cur) => {
      if (cur === from) return to;
      if (from < cur && to >= cur) return cur - 1;
      if (from > cur && to <= cur) return cur + 1;
      return cur;
    });
  }, []);

  const clearUpcomingQueue = useCallback(() => {
    setQueue((prev) => (queueIndex >= 0 && prev[queueIndex] ? [prev[queueIndex]] : []));
    setQueueIndex((cur) => (cur >= 0 ? 0 : -1));
    showToast('Cleared upcoming queue');
  }, [queueIndex, showToast]);

  const setSleepTimerMinutes = useCallback(
    (minutes: number | null) => {
      if (minutes === null) {
        setSleepTimerEndsAt(null);
        showToast('Sleep timer turned off');
      } else {
        setSleepTimerEndsAt(Date.now() + minutes * 60_000);
        showToast(`Sleep timer set for ${minutes} min`);
      }
    },
    [showToast]
  );

  // Navigation
  const navigate = useCallback((next: AppRoute) => {
    setRouteStack((prev) => {
      const rootViews = new Set(['home', 'search', 'radio', 'library']);
      if (rootViews.has(next.view)) {
        return [next];
      }
      return [...prev.slice(-12), next];
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const goBack = useCallback(() => {
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ view: 'home' }]));
  }, []);

  // Library actions
  const isTrackLiked = useCallback(
    (trackId: string) => likedTracks.some((t) => t.id === trackId),
    [likedTracks]
  );

  const toggleLikeTrack = useCallback(
    (track: Track) => {
      setLikedTracks((prev) => {
        const exists = prev.some((t) => t.id === track.id);
        if (exists) {
          showToast('Removed from Liked Songs');
          return prev.filter((t) => t.id !== track.id);
        }
        showToast('Saved to Liked Songs');
        return [{ ...track, addedAt: new Date().toISOString() }, ...prev];
      });
    },
    [showToast]
  );

  const isAlbumSaved = useCallback(
    (albumId: string) => savedAlbums.some((a) => a.id === albumId),
    [savedAlbums]
  );

  const toggleSaveAlbum = useCallback(
    (album: Album) => {
      setSavedAlbums((prev) => {
        const exists = prev.some((a) => a.id === album.id);
        if (exists) {
          showToast('Removed album from Library');
          return prev.filter((a) => a.id !== album.id);
        }
        showToast('Saved album to Library');
        return [album, ...prev];
      });
    },
    [showToast]
  );

  const isArtistFollowed = useCallback(
    (artistId: string) => followedArtists.some((a) => a.id === artistId),
    [followedArtists]
  );

  const toggleFollowArtist = useCallback(
    (artist: Artist) => {
      setFollowedArtists((prev) => {
        const exists = prev.some((a) => a.id === artist.id);
        if (exists) {
          showToast(`Unfollowed ${artist.name}`);
          return prev.filter((a) => a.id !== artist.id);
        }
        showToast(`Following ${artist.name}`);
        return [artist, ...prev];
      });
    },
    [showToast]
  );

  const isRadioFavorite = useCallback(
    (uuid: string) => favoriteRadios.some((r) => r.stationUuid === uuid),
    [favoriteRadios]
  );

  const toggleFavoriteRadio = useCallback(
    (station: RadioStation) => {
      setFavoriteRadios((prev) => {
        const exists = prev.some((r) => r.stationUuid === station.stationUuid);
        if (exists) {
          showToast('Removed station from favorites');
          return prev.filter((r) => r.stationUuid !== station.stationUuid);
        }
        showToast(`Saved ${station.name}`);
        return [station, ...prev];
      });
    },
    [showToast]
  );

  // Playlists
  const createPlaylist = useCallback(
    (name: string, description = ''): Playlist => {
      const now = new Date().toISOString();
      const pl: Playlist = {
        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || 'Untitled Playlist',
        description: description.trim(),
        tracks: [],
        createdAt: now,
        updatedAt: now,
      };
      setPlaylists((prev) => [pl, ...prev]);
      showToast(`Created "${pl.name}"`);
      return pl;
    },
    [showToast]
  );

  const deletePlaylist = useCallback(
    (id: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== id));
      showToast('Playlist deleted');
    },
    [showToast]
  );

  const renamePlaylist = useCallback((id: string, name: string, description?: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              name: name.trim() || p.name,
              description: description !== undefined ? description : p.description,
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
  }, []);

  const addTrackToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          if (p.tracks.some((t) => t.id === track.id)) return p;
          const nextTracks = [...p.tracks, { ...track, addedAt: new Date().toISOString() }];
          return {
            ...p,
            tracks: nextTracks,
            artworkUrl: p.artworkUrl || track.artworkUrl,
            updatedAt: new Date().toISOString(),
          };
        })
      );
      showToast('Added to playlist');
    },
    [showToast]
  );

  const removeTrackFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId
          ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId), updatedAt: new Date().toISOString() }
          : p
      )
    );
  }, []);

  // Local audio files
  const importFiles = useCallback(
    async (files: FileList | File[]) => {
      const added = await importLocalAudioFiles(files, MEDIA.localFiles);
      if (added.length > 0) {
        setLocalTracks((prev) => [...added, ...prev]);
        showToast(`Imported ${added.length} audio ${added.length === 1 ? 'file' : 'files'}`);
      }
      return added.length;
    },
    [showToast]
  );

  const removeLocalFile = useCallback(
    async (localFileId: string) => {
      await deleteLocalTrack(localFileId);
      setLocalTracks((prev) => prev.filter((t) => t.localFileId !== localFileId));
      showToast('Removed local audio file');
    },
    [showToast]
  );

  // Equalizer actions
  const setEqEnabled = useCallback((enabled: boolean) => setEq((p) => ({ ...p, enabled })), []);
  const setEqPreset = useCallback((preset: EqPresetId) => setEq((p) => ({ ...p, preset })), []);
  const setEqBandGain = useCallback((bandIdx: number, db: number) => {
    setEq((p) => {
      const base =
        p.preset === 'CUSTOM'
          ? [...p.customGains]
          : [...(p.customGains.length === 10 ? p.customGains : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0])];
      base[bandIdx] = Math.max(-12, Math.min(12, db));
      return { ...p, preset: 'CUSTOM', customGains: base };
    });
  }, []);
  const setEqPreamp = useCallback((db: number) => {
    setEq((p) => ({ ...p, preset: 'CUSTOM', customPreamp: Math.max(-12, Math.min(12, db)) }));
  }, []);
  const setPlaybackSpeed = useCallback((speed: number) => setEq((p) => ({ ...p, speed })), []);
  const setSpatialEnabled = useCallback((spatial: boolean) => setEq((p) => ({ ...p, spatial })), []);
  const setSpatialWidth = useCallback((spatialWidth: number) => setEq((p) => ({ ...p, spatialWidth })), []);

  // Extensions
  const toggleExtension = useCallback((id: string) => {
    setExtensions((prev) => prev.map((ext) => (ext.id === id ? { ...ext, enabled: !ext.enabled } : ext)));
  }, []);

  const addCustomStreamExtension = useCallback(
    (name: string, streamUrl: string, artist: string, kind: 'audio' | 'radio') => {
      const id = `ext-user-${Date.now()}`;
      const track: Track = {
        id: `ext-track:${id}`,
        uri: `orpheon:ext:${id}`,
        name: name.trim(),
        artists: [{ id: `ext-artist:${id}`, name: artist.trim() || 'Custom Extension' }],
        albumName: kind === 'radio' ? 'Custom Radio Extension' : 'Custom Audio Extension',
        artworkUrl: kind === 'radio' ? MEDIA.radioCover : MEDIA.localFiles,
        durationMs: 0,
        streamUrl: streamUrl.trim(),
        source: 'extension',
        provider: name.trim(),
        codec: streamUrl.includes('.flac') ? 'FLAC' : streamUrl.includes('.m4a') ? 'AAC' : 'MP3',
        isLive: kind === 'radio',
      };
      const ext: ExtensionItem = {
        id,
        name: name.trim(),
        author: 'Installed by you',
        version: '1.0.0',
        kind,
        description: `User-configured ${kind === 'radio' ? 'HTTPS live broadcast' : 'direct audio stream'} source.`,
        enabled: true,
        builtIn: false,
        permissions: [`Stream audio from ${new URL(streamUrl.trim()).hostname}`],
        endpoint: streamUrl.trim(),
        customTracks: [track],
      };
      setExtensions((prev) => [ext, ...prev]);
      showToast(`Installed extension "${ext.name}"`);
    },
    [showToast]
  );

  const removeExtension = useCallback(
    (id: string) => {
      setExtensions((prev) => prev.filter((e) => e.id !== id || e.builtIn));
      showToast('Extension removed');
    },
    [showToast]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetAllData = useCallback(() => {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    setSettings(DEFAULT_SETTINGS);
    setEq(DEFAULT_EQ);
    setLikedTracks([]);
    setSavedAlbums([]);
    setFollowedArtists([]);
    setFavoriteRadios([]);
    setPlaylists([]);
    setHistory([]);
    setExtensions(DEFAULT_EXTENSIONS);
    showToast('Reset local settings and library');
  }, [showToast]);

  const getPlayerStats = useCallback((): PlayerStats => {
    return (
      engineRef.current?.getStats() || {
        sourceLabel: 'Idle',
        codec: '—',
        sampleRateHz: 48000,
        eqActive: eq.enabled,
        webAudioRouted: false,
        speed: eq.speed,
        streamHost: '—',
      }
    );
  }, [eq.enabled, eq.speed]);

  const value = useMemo<OrpheonContextValue>(
    () => ({
      route,
      canGoBack: routeStack.length > 1,
      navigate,
      goBack,
      currentTrack,
      queue,
      queueIndex,
      isPlaying,
      isBuffering,
      positionMs,
      durationMs,
      shuffle,
      repeat,
      volume,
      sleepTimerEndsAt,
      playbackError,
      playerExpanded,
      playerTab,
      setPlayerExpanded,
      setPlayerTab,
      playTrack,
      togglePlayPause,
      playNext,
      playPrev,
      seekMs,
      setVolume,
      toggleShuffle,
      cycleRepeat,
      addToQueue,
      playNextInQueue,
      removeFromQueue,
      moveQueueItem,
      clearUpcomingQueue,
      setSleepTimerMinutes,
      clearPlaybackError: () => setPlaybackError(null),
      getPlayerStats,
      likedTracks,
      isTrackLiked,
      toggleLikeTrack,
      savedAlbums,
      isAlbumSaved,
      toggleSaveAlbum,
      followedArtists,
      isArtistFollowed,
      toggleFollowArtist,
      favoriteRadios,
      isRadioFavorite,
      toggleFavoriteRadio,
      playlists,
      createPlaylist,
      deletePlaylist,
      renamePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      playlistModalTrack,
      openPlaylistModal: setPlaylistModalTrack,
      localTracks,
      importFiles,
      removeLocalFile,
      history,
      eq,
      setEqEnabled,
      setEqPreset,
      setEqBandGain,
      setEqPreamp,
      setPlaybackSpeed,
      setSpatialEnabled,
      setSpatialWidth,
      extensions,
      toggleExtension,
      addCustomStreamExtension,
      removeExtension,
      settings,
      updateSettings,
      resetAllData,
      toastMessage,
      showToast,
    }),
    [
      route,
      routeStack.length,
      navigate,
      goBack,
      currentTrack,
      queue,
      queueIndex,
      isPlaying,
      isBuffering,
      positionMs,
      durationMs,
      shuffle,
      repeat,
      volume,
      sleepTimerEndsAt,
      playbackError,
      playerExpanded,
      playerTab,
      playTrack,
      togglePlayPause,
      playNext,
      playPrev,
      seekMs,
      setVolume,
      toggleShuffle,
      cycleRepeat,
      addToQueue,
      playNextInQueue,
      removeFromQueue,
      moveQueueItem,
      clearUpcomingQueue,
      setSleepTimerMinutes,
      getPlayerStats,
      likedTracks,
      isTrackLiked,
      toggleLikeTrack,
      savedAlbums,
      isAlbumSaved,
      toggleSaveAlbum,
      followedArtists,
      isArtistFollowed,
      toggleFollowArtist,
      favoriteRadios,
      isRadioFavorite,
      toggleFavoriteRadio,
      playlists,
      createPlaylist,
      deletePlaylist,
      renamePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      playlistModalTrack,
      localTracks,
      importFiles,
      removeLocalFile,
      history,
      eq,
      setEqEnabled,
      setEqPreset,
      setEqBandGain,
      setEqPreamp,
      setPlaybackSpeed,
      setSpatialEnabled,
      setSpatialWidth,
      extensions,
      toggleExtension,
      addCustomStreamExtension,
      removeExtension,
      settings,
      updateSettings,
      resetAllData,
      toastMessage,
      showToast,
    ]
  );

  return <OrpheonContext.Provider value={value}>{children}</OrpheonContext.Provider>;
};

export function useOrpheon(): OrpheonContextValue {
  const ctx = useContext(OrpheonContext);
  if (!ctx) throw new Error('useOrpheon must be used inside OrpheonProvider');
  return ctx;
}
