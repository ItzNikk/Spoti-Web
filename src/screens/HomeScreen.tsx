import React, { useEffect, useState } from 'react';
import { Play, Radio, FolderOpen, Sliders, Sparkles, ArrowRight } from 'lucide-react';
import { useOrpheon } from '../context/OrpheonContext';
import { loadDiscoverFeed, type DiscoverBundle } from '../services/catalogApi';
import { CURATED_RADIO_STATIONS, radioStationToTrack } from '../services/radioApi';
import { Artwork } from '../components/Artwork';
import { TrackRow } from '../components/TrackRow';
import { MEDIA } from '../assets/media';

function greetingForHour(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export const HomeScreen: React.FC = () => {
  const { navigate, playTrack, history, localTracks, likedTracks, settings } = useOrpheon();
  const [discover, setDiscover] = useState<DiscoverBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'all' | 'music' | 'radio'>('all');

  useEffect(() => {
    let active = true;
    loadDiscoverFeed()
      .then((bundle) => {
        if (active) setDiscover(bundle);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const recentUnique = React.useMemo(() => {
    const seen = new Set<string>();
    return history
      .filter((h) => {
        if (seen.has(h.track.id)) return false;
        seen.add(h.track.id);
        return true;
      })
      .slice(0, 6);
  }, [history]);

  return (
    <div className="space-y-9 pb-8">
      {/* Editorial Hero Feature Card */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 min-h-[220px] sm:min-h-[260px] flex flex-col justify-end p-6 sm:p-8">
        <img
          src={MEDIA.heroAmbient}
          alt="Orpheon listening room"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/25" />

        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-medium text-white/70">
            {greetingForHour()} · {settings.look === 'immersive' ? 'Immersive Look' : 'Classic Look'}
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            Your music, radio, and local files in one player
          </h1>
          <p className="mt-2 text-sm text-white/70 max-w-xl">
            Stream HTTPS Live Radio, browse public catalogs with synced LRCLIB lyrics, shape sound with a 10-band equalizer, or play your own audio files offline on iPhone.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const firstStation = CURATED_RADIO_STATIONS[6] || CURATED_RADIO_STATIONS[0];
                playTrack(radioStationToTrack(firstStation, MEDIA.radioCover));
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 hover:opacity-90 transition cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: 'var(--orpheon-accent)' }}
            >
              <Play className="w-4 h-4 fill-white" />
              Play Live Radio
            </button>

            <button
              type="button"
              onClick={() => navigate({ view: 'localfiles' })}
              className="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-white/12 hover:bg-white/18 backdrop-blur-md inline-flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <FolderOpen className="w-4 h-4" />
              Local Files {localTracks.length > 0 ? `(${localTracks.length})` : ''}
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Filter Segmented Control */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/[0.07]">
          {(['all', 'music', 'radio'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveFilter(tab)}
              className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                activeFilter === tab ? 'bg-white text-black' : 'text-white/65 hover:text-white'
              }`}
            >
              {tab === 'all' ? 'All' : tab === 'music' ? 'Music' : 'Live Radio'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs text-white/55">
          <button
            type="button"
            onClick={() => navigate({ view: 'equalizer' })}
            className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5" />
            10-Band EQ
          </button>
          <button
            type="button"
            onClick={() => navigate({ view: 'recap' })}
            className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Recap
          </button>
        </div>
      </div>

      {/* Quick Access Grid (Liked, Local Files, Live Radio, Recently Played) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => navigate({ view: 'liked' })}
          className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.07] transition text-left cursor-pointer"
        >
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-white font-bold text-lg"
            style={{ background: 'linear-gradient(135deg, var(--orpheon-accent), #3b1c32)' }}
          >
            ♥
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">Liked Songs</p>
            <p className="text-xs text-white/50 font-mono-num">{likedTracks.length} saved</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate({ view: 'radio' })}
          className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.07] transition text-left cursor-pointer"
        >
          <Artwork src={MEDIA.radioCover} alt="Live Radio" className="w-12 h-12" rounded="md" kind="radio" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">Live Radio</p>
            <p className="text-xs text-white/50 truncate">HTTPS streams</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate({ view: 'localfiles' })}
          className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.07] transition text-left cursor-pointer"
        >
          <Artwork src={MEDIA.localFiles} alt="Local Files" className="w-12 h-12" rounded="md" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">Local Audio</p>
            <p className="text-xs text-white/50 font-mono-num">{localTracks.length} files</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate({ view: 'extensions' })}
          className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.07] transition text-left cursor-pointer"
        >
          <div className="w-12 h-12 rounded-xl bg-zinc-800 border border-white/10 flex items-center justify-center shrink-0 text-white/80">
            <Radio className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">Extensions</p>
            <p className="text-xs text-white/50 truncate">Sources &amp; feeds</p>
          </div>
        </button>
      </section>

      {/* Recently Played */}
      {recentUnique.length > 0 && activeFilter !== 'radio' && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-white">Jump back in</h2>
            <button
              type="button"
              onClick={() => navigate({ view: 'recap' })}
              className="text-xs font-semibold text-white/55 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              View Recap <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {recentUnique.map(({ track }) => (
              <button
                key={track.id}
                type="button"
                onClick={() => playTrack(track, recentUnique.map((r) => r.track))}
                className="group text-left cursor-pointer"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl">
                  <Artwork
                    src={track.artworkUrl}
                    alt={track.name}
                    className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                    rounded="lg"
                    kind={track.isLive ? 'radio' : 'track'}
                  />
                </div>
                <p className="mt-2.5 text-sm font-semibold text-white truncate">{track.name}</p>
                <p className="text-xs text-white/50 truncate">
                  {track.artists.map((a) => a.name).join(', ')}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Curated Live Radio Stations */}
      {activeFilter !== 'music' && settings.liveRadioEnabled && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">Live Radio Stations</h2>
              <p className="text-xs text-white/50 mt-0.5">Public HTTPS streams ready for instant playback on iPhone &amp; web</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ view: 'radio' })}
              className="text-xs font-semibold text-white/60 hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Browse directory <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {CURATED_RADIO_STATIONS.slice(0, 6).map((station) => (
              <button
                key={station.stationUuid}
                type="button"
                onClick={() => playTrack(radioStationToTrack(station, MEDIA.radioCover))}
                className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] transition text-left cursor-pointer group"
              >
                <Artwork
                  src={station.favicon || MEDIA.radioCover}
                  alt={station.name}
                  className="w-13 h-13"
                  rounded="md"
                  kind="radio"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">{station.name}</p>
                  <p className="text-xs text-white/50 truncate mt-0.5">
                    {station.country} · {station.tags.slice(0, 2).join(', ')}
                  </p>
                  <p className="text-[11px] font-mono-num text-white/40 mt-0.5">
                    {station.codec} · {station.bitrateKbps} kbps
                  </p>
                </div>
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white opacity-85 group-hover:opacity-100 shrink-0"
                  style={{ backgroundColor: 'var(--orpheon-accent)' }}
                >
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Featured Albums from Public Catalog */}
      {activeFilter !== 'radio' && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">Featured Albums</h2>
              <p className="text-xs text-white/50 mt-0.5">Public catalog metadata · Tap any album for full tracklist</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ view: 'search' })}
              className="text-xs font-semibold text-white/60 hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Search all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-2.5">
                  <div className="aspect-square rounded-2xl bg-white/[0.06] animate-pulse" />
                  <div className="h-4 w-3/4 rounded bg-white/[0.06] animate-pulse" />
                  <div className="h-3 w-1/2 rounded bg-white/[0.05] animate-pulse" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {(discover?.featuredAlbums || []).slice(0, 10).map((album) => (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => navigate({ view: 'album', albumId: album.id, album })}
                  className="group text-left cursor-pointer"
                >
                  <div className="aspect-square w-full overflow-hidden rounded-2xl">
                    <Artwork
                      src={album.artworkUrl}
                      alt={album.name}
                      className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                      rounded="lg"
                    />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-white truncate">{album.name}</p>
                  <p className="text-xs text-white/50 truncate">
                    {album.artists.map((a) => a.name).join(', ')}
                    {album.releaseDate ? ` · ${album.releaseDate.slice(0, 4)}` : ''}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Trending Catalog Tracks */}
      {activeFilter !== 'radio' && discover && discover.featuredTracks.length > 0 && (
        <section>
          <h2 className="text-lg sm:text-xl font-bold text-white mb-3">Quick Picks</h2>
          <div className="divide-y divide-white/[0.05]">
            {discover.featuredTracks.slice(0, 8).map((track) => (
              <TrackRow key={track.id} track={track} queueContext={discover.featuredTracks} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
