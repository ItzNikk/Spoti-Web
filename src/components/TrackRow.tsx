import React from 'react';
import { Heart, ListPlus, Play, Pause, Plus, MoreHorizontal } from 'lucide-react';
import type { Track } from '../types/models';
import { useOrpheon } from '../context/OrpheonContext';
import { Artwork } from './Artwork';

export function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return 'Live';
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

interface TrackRowProps {
  track: Track;
  index?: number;
  queueContext?: Track[];
  showArtwork?: boolean;
  onRemove?: () => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  queueContext,
  showArtwork = true,
  onRemove,
}) => {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    togglePlayPause,
    isTrackLiked,
    toggleLikeTrack,
    addToQueue,
    openPlaylistModal,
    navigate,
  } = useOrpheon();

  const isActive = currentTrack?.id === track.id;
  const liked = isTrackLiked(track.id);
  const artistText = track.artists.map((a) => a.name).join(', ');

  const handleRowPlay = () => {
    if (isActive) {
      togglePlayPause();
    } else {
      playTrack(track, queueContext);
    }
  };

  return (
    <div
      className={`group flex items-center gap-3 px-2 sm:px-3 py-2 rounded-xl transition-colors ${
        isActive ? 'bg-white/[0.08]' : 'hover:bg-white/[0.05]'
      }`}
    >
      {index !== undefined && !showArtwork && (
        <button
          type="button"
          onClick={handleRowPlay}
          className="w-8 min-h-[44px] flex items-center justify-center text-xs font-mono-num text-white/50 cursor-pointer shrink-0"
          aria-label={`Play ${track.name}`}
        >
          {isActive && isPlaying ? (
            <Pause className="w-4 h-4" style={{ color: 'var(--orpheon-accent)' }} />
          ) : (
            <span className="group-hover:hidden">{index + 1}</span>
          )}
          {!(isActive && isPlaying) && <Play className="w-4 h-4 hidden group-hover:block text-white" />}
        </button>
      )}

      {showArtwork && (
        <button
          type="button"
          onClick={handleRowPlay}
          className="relative shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white rounded-lg"
          aria-label={`Play ${track.name}`}
        >
          <Artwork
            src={track.artworkUrl}
            alt={track.name}
            className="w-12 h-12"
            rounded="md"
            kind={track.isLive ? 'radio' : 'track'}
          />
          <div
            className={`absolute inset-0 rounded-xl bg-black/45 flex items-center justify-center transition-opacity ${
              isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            {isActive && isPlaying ? (
              <Pause className="w-5 h-5 text-white fill-white" />
            ) : (
              <Play className="w-5 h-5 text-white fill-white ml-0.5" />
            )}
          </div>
        </button>
      )}

      <div className="min-w-0 flex-1 cursor-pointer py-1" onClick={handleRowPlay}>
        <div className="flex items-center gap-2 min-w-0">
          <p
            className="text-[15px] font-semibold truncate"
            style={isActive ? { color: 'var(--orpheon-accent)' } : undefined}
          >
            {track.name}
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-white/55 truncate mt-0.5">
          {track.explicit && <span className="text-[10px] font-semibold text-white/75">E</span>}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const primary = track.artists[0];
              if (primary && track.source === 'catalog') {
                navigate({ view: 'artist', artistId: primary.id, artistName: primary.name });
              }
            }}
            className="hover:underline hover:text-white/85 truncate text-left cursor-pointer"
          >
            {artistText}
          </button>
          <span aria-hidden="true">·</span>
          <span className="truncate">{track.albumName}</span>
          {track.codec && (
            <>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline font-mono-num text-[11px] text-white/40">{track.codec}</span>
            </>
          )}
        </div>
      </div>

      <span className="hidden sm:block text-xs font-mono-num text-white/45 shrink-0 mr-1">
        {formatDuration(track.durationMs)}
      </span>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => toggleLikeTrack(track)}
          className="min-w-[40px] min-h-[44px] flex items-center justify-center text-white/55 hover:text-white transition-colors cursor-pointer"
          aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
        >
          <Heart
            className="w-[18px] h-[18px]"
            style={liked ? { color: 'var(--orpheon-accent)', fill: 'var(--orpheon-accent)' } : undefined}
          />
        </button>

        <button
          type="button"
          onClick={() => addToQueue(track)}
          className="hidden sm:flex min-w-[40px] min-h-[44px] items-center justify-center text-white/50 hover:text-white transition-colors cursor-pointer"
          aria-label="Add to queue"
          title="Add to queue"
        >
          <ListPlus className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          onClick={() => openPlaylistModal(track)}
          className="min-w-[40px] min-h-[44px] flex items-center justify-center text-white/50 hover:text-white transition-colors cursor-pointer"
          aria-label="Add to playlist"
          title="Add to playlist"
        >
          {onRemove ? <MoreHorizontal className="w-[18px] h-[18px]" /> : <Plus className="w-[18px] h-[18px]" />}
        </button>

        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-xs text-rose-400 hover:text-rose-300 px-2 min-h-[44px] cursor-pointer whitespace-nowrap"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
};
