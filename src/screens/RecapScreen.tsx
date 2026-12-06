import React, { useMemo } from 'react';
import { Clock, Music2, Users } from 'lucide-react';
import { useOrpheon } from '../context/OrpheonContext';
import { TrackRow } from '../components/TrackRow';
import type { Track } from '../types/models';

export const RecapScreen: React.FC = () => {
  const { history } = useOrpheon();

  const stats = useMemo(() => {
    const totalMinutes = Math.round(history.reduce((sum, h) => sum + h.listenedSec, 0) / 60);
    const trackCounts = new Map<string, { track: Track; count: number }>();
    const artistCounts = new Map<string, number>();

    for (const entry of history) {
      const existing = trackCounts.get(entry.track.id);
      if (existing) existing.count += 1;
      else trackCounts.set(entry.track.id, { track: entry.track, count: 1 });

      const artist = entry.track.artists[0]?.name || 'Unknown';
      artistCounts.set(artist, (artistCounts.get(artist) || 0) + 1);
    }

    const topTracks = Array.from(trackCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const topArtists = Array.from(artistCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return {
      totalMinutes,
      totalPlays: history.length,
      uniqueArtists: artistCounts.size,
      topTracks,
      topArtists,
    };
  }, [history]);

  return (
    <div className="space-y-8 pb-8 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Your Recap</h1>
        <p className="text-xs text-white/50 mt-1">
          Calculated privately on your device from your listening history
        </p>
      </div>

      {/* 3-Column Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
          <Clock className="w-5 h-5 text-white/50 mb-3" />
          <p className="text-3xl font-extrabold font-mono-num text-white">{stats.totalMinutes}</p>
          <p className="text-xs text-white/55 mt-1">Minutes listened</p>
        </div>

        <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
          <Music2 className="w-5 h-5 text-white/50 mb-3" />
          <p className="text-3xl font-extrabold font-mono-num text-white">{stats.totalPlays}</p>
          <p className="text-xs text-white/55 mt-1">Total plays</p>
        </div>

        <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
          <Users className="w-5 h-5 text-white/50 mb-3" />
          <p className="text-3xl font-extrabold font-mono-num text-white">{stats.uniqueArtists}</p>
          <p className="text-xs text-white/55 mt-1">Distinct artists &amp; stations</p>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="py-12 text-center rounded-3xl bg-white/[0.03] border border-white/[0.06]">
          <p className="text-sm text-white/60">
            Start listening to music, Live Radio, or local files to build your personal recap.
          </p>
        </div>
      ) : (
        <>
          <section>
            <h2 className="text-lg font-bold text-white mb-3">Top Artists &amp; Broadcasters</h2>
            <div className="divide-y divide-white/[0.06] rounded-2xl bg-white/[0.03] border border-white/[0.07] px-4">
              {stats.topArtists.map(([artist, plays], i) => (
                <div key={artist} className="flex items-center justify-between py-3.5 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-num text-xs text-white/40 w-5">{i + 1}</span>
                    <span className="font-semibold text-white truncate">{artist}</span>
                  </div>
                  <span className="font-mono-num text-xs text-white/55 shrink-0">
                    {plays} {plays === 1 ? 'play' : 'plays'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-2">Most Played</h2>
            <div className="divide-y divide-white/[0.05]">
              {stats.topTracks.map(({ track }) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  queueContext={stats.topTracks.map((t) => t.track)}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
