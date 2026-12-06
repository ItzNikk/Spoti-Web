import React, { useEffect, useState } from 'react';
import { Search, Heart, Play, Pause, Radio as RadioIcon } from 'lucide-react';
import {
  CURATED_RADIO_STATIONS,
  fetchRadioTags,
  radioStationToTrack,
  searchRadioStations,
} from '../services/radioApi';
import type { RadioStation, RadioTag } from '../types/models';
import { useOrpheon } from '../context/OrpheonContext';
import { Artwork } from '../components/Artwork';
import { MEDIA } from '../assets/media';

export const RadioScreen: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    togglePlayPause,
    favoriteRadios,
    isRadioFavorite,
    toggleFavoriteRadio,
  } = useOrpheon();

  const [tab, setTab] = useState<'popular' | 'browse' | 'favorites'>('popular');
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [stations, setStations] = useState<RadioStation[]>(CURATED_RADIO_STATIONS);
  const [tags, setTags] = useState<RadioTag[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRadioTags(18).then(setTags).catch(() => {});
  }, []);

  useEffect(() => {
    if (tab === 'favorites') return;
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await searchRadioStations(query, selectedTag, 32);
        if (!cancelled) {
          if (!query.trim() && !selectedTag) {
            // Merge curated reliable HTTPS broadcasters first, deduplicated
            const existingUrls = new Set(CURATED_RADIO_STATIONS.map((s) => s.streamUrl));
            setStations([...CURATED_RADIO_STATIONS, ...res.filter((r) => !existingUrls.has(r.streamUrl))]);
          } else {
            setStations(res);
          }
        }
      } catch {
        if (!cancelled) {
          if (!query.trim() && !selectedTag) {
            setStations(CURATED_RADIO_STATIONS);
          } else {
            setError('Radio Browser mirrors are temporarily unreachable. Curated stations remain available.');
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const timer = window.setTimeout(run, query ? 350 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, selectedTag, tab]);

  const listToDisplay = tab === 'favorites' ? favoriteRadios : stations;

  const handlePlayStation = (station: RadioStation) => {
    const track = radioStationToTrack(station, MEDIA.radioCover);
    if (currentTrack?.id === track.id) {
      togglePlayPause();
    } else {
      playTrack(track, listToDisplay.map((s) => radioStationToTrack(s, MEDIA.radioCover)));
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Live Radio</h1>
          <p className="text-xs text-white/50 mt-1">
            HTTPS internet radio powered by Radio Browser · Plays directly on iPhone &amp; web
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/[0.07] w-fit">
          {(['popular', 'browse', 'favorites'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                tab === t ? 'bg-white text-black' : 'text-white/65 hover:text-white'
              }`}
            >
              {t === 'favorites' ? `Favorites (${favoriteRadios.length})` : t}
            </button>
          ))}
        </div>
      </div>

      {tab !== 'favorites' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-5 h-5 text-white/45 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (tab === 'popular' && e.target.value) setTab('browse');
              }}
              placeholder="Search stations by name (e.g., BBC, Jazz, SomaFM, Lo-Fi)..."
              className="w-full min-h-[48px] pl-12 pr-4 rounded-2xl bg-white/[0.08] border border-white/10 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/30"
            />
          </div>

          {tags.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedTag('')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedTag === '' ? 'bg-white text-black' : 'bg-white/[0.07] text-white/70 hover:text-white'
                }`}
              >
                All genres
              </button>
              {tags.map((tag) => (
                <button
                  key={tag.name}
                  type="button"
                  onClick={() => {
                    setSelectedTag(tag.name === selectedTag ? '' : tag.name);
                    setTab('browse');
                  }}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedTag === tag.name
                      ? 'bg-white text-black'
                      : 'bg-white/[0.07] text-white/70 hover:text-white'
                  }`}
                >
                  {tag.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/25 text-xs text-amber-200">
          {error}
        </div>
      )}

      {loading && listToDisplay.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl bg-white/[0.05] animate-pulse" />
          ))}
        </div>
      ) : listToDisplay.length === 0 ? (
        <div className="py-16 text-center">
          <RadioIcon className="w-10 h-10 text-white/25 mx-auto mb-3" />
          <p className="text-base font-semibold text-white">
            {tab === 'favorites' ? 'No favorite stations yet' : 'No matching HTTPS stations found'}
          </p>
          <p className="text-xs text-white/50 mt-1">
            {tab === 'favorites'
              ? 'Tap the heart on any station to keep it here for quick tuning.'
              : 'Try another genre tag or station name.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {listToDisplay.map((station) => {
            const active = currentTrack?.id === `radio:${station.stationUuid}`;
            const fav = isRadioFavorite(station.stationUuid);
            return (
              <div
                key={station.stationUuid}
                className={`flex items-center gap-3 p-3 rounded-2xl border transition ${
                  active
                    ? 'bg-white/[0.1] border-white/20'
                    : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.07]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handlePlayStation(station)}
                  className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="relative shrink-0">
                    <Artwork
                      src={station.favicon || MEDIA.radioCover}
                      alt={station.name}
                      className="w-13 h-13"
                      rounded="md"
                      kind="radio"
                    />
                    <div
                      className={`absolute inset-0 rounded-xl bg-black/45 flex items-center justify-center transition-opacity ${
                        active ? 'opacity-100' : 'opacity-0 hover:opacity-100'
                      }`}
                    >
                      {active && isPlaying ? (
                        <Pause className="w-5 h-5 text-white fill-white" />
                      ) : (
                        <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-sm font-semibold truncate"
                      style={active ? { color: 'var(--orpheon-accent)' } : undefined}
                    >
                      {station.name}
                    </p>
                    <p className="text-xs text-white/55 truncate mt-0.5">
                      {station.country || 'International'}
                      {station.tags.length > 0 ? ` · ${station.tags.slice(0, 2).join(', ')}` : ''}
                    </p>
                    <p className="text-[11px] font-mono-num text-white/40 mt-0.5">
                      {station.codec || 'MP3'} · {station.bitrateKbps || 128} kbps
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => toggleFavoriteRadio(station)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/55 hover:text-white cursor-pointer shrink-0"
                  aria-label={fav ? 'Remove favorite' : 'Favorite station'}
                >
                  <Heart
                    className="w-5 h-5"
                    style={fav ? { color: 'var(--orpheon-accent)', fill: 'var(--orpheon-accent)' } : undefined}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
