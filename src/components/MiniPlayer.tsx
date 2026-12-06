import React from 'react';
import { Play, Pause, SkipForward, SkipBack, Heart, MicVocal, ListMusic, Maximize2, Volume2 } from 'lucide-react';
import { useOrpheon } from '../context/OrpheonContext';
import { Artwork } from './Artwork';
import { formatDuration } from './TrackRow';

export const MiniPlayer: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    positionMs,
    durationMs,
    volume,
    setVolume,
    togglePlayPause,
    playNext,
    playPrev,
    seekMs,
    setPlayerExpanded,
    setPlayerTab,
    isTrackLiked,
    toggleLikeTrack,
    settings,
  } = useOrpheon();

  if (!currentTrack) return null;

  const maxDur = currentTrack.isLive ? 1 : Math.max(durationMs || currentTrack.durationMs || 30000, 1);
  const progressPct = currentTrack.isLive ? 100 : Math.min(100, Math.max(0, (positionMs / maxDur) * 100));
  const liked = isTrackLiked(currentTrack.id);

  return (
    <>
      {/* Mobile Floating Glass Mini-Player (sits directly above Bottom Tab Bar) */}
      <div className="lg:hidden fixed left-3 right-3 bottom-[calc(62px+env(safe-area-inset-bottom,0px))] z-40">
        <div
          className={`relative overflow-hidden flex items-center gap-2.5 px-2.5 py-1.5 shadow-2xl border border-white/12 ${
            settings.look === 'immersive'
              ? 'rounded-2xl bg-[#1E1E26]/92 backdrop-blur-xl'
              : 'rounded-xl bg-[#222226]'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setPlayerTab('player');
              setPlayerExpanded(true);
            }}
            className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
          >
            <Artwork
              src={currentTrack.artworkUrl}
              alt={currentTrack.name}
              className="w-10 h-10"
              rounded="sm"
              kind={currentTrack.isLive ? 'radio' : 'track'}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-white truncate">{currentTrack.name}</p>
              <p className="text-[11px] text-white/55 truncate">
                {currentTrack.artists.map((a) => a.name).join(', ')}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={togglePlayPause}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white cursor-pointer"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isBuffering ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-white" />
            ) : (
              <Play className="w-5 h-5 fill-white ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={playNext}
            className="min-w-[40px] min-h-[44px] flex items-center justify-center text-white/80 cursor-pointer"
            aria-label="Next track"
          >
            <SkipForward className="w-5 h-5" />
          </button>

          {/* Subtle progress hairline along bottom edge */}
          <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/10">
            <div
              className="h-full transition-all duration-200"
              style={{ width: `${progressPct}%`, backgroundColor: 'var(--orpheon-accent)' }}
            />
          </div>
        </div>
      </div>

      {/* Desktop Full-Width Bottom Playback Dock */}
      <div
        className={`hidden lg:flex fixed bottom-0 left-0 right-0 z-40 h-[84px] px-6 items-center justify-between gap-6 border-t border-white/10 ${
          settings.look === 'immersive'
            ? 'bg-[#101015]/92 backdrop-blur-2xl'
            : 'bg-[#161618]'
        }`}
      >
        {/* Left: Track Info */}
        <div className="flex items-center gap-3.5 w-[28%] min-w-[220px]">
          <button
            type="button"
            onClick={() => {
              setPlayerTab('player');
              setPlayerExpanded(true);
            }}
            className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
          >
            <Artwork
              src={currentTrack.artworkUrl}
              alt={currentTrack.name}
              className="w-13 h-13 group-hover:brightness-110 transition"
              rounded="md"
              kind={currentTrack.isLive ? 'radio' : 'track'}
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate group-hover:underline">{currentTrack.name}</p>
              <p className="text-xs text-white/55 truncate mt-0.5">
                {currentTrack.artists.map((a) => a.name).join(', ')}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => toggleLikeTrack(currentTrack)}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-white/55 hover:text-white cursor-pointer shrink-0"
            aria-label="Toggle like"
          >
            <Heart
              className="w-4 h-4"
              style={liked ? { color: 'var(--orpheon-accent)', fill: 'var(--orpheon-accent)' } : undefined}
            />
          </button>
        </div>

        {/* Center: Transport & Scrubber */}
        <div className="flex flex-col items-center gap-1.5 flex-1 max-w-xl">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={playPrev}
              className="text-white/75 hover:text-white cursor-pointer"
              aria-label="Previous"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button
              type="button"
              onClick={togglePlayPause}
              className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isBuffering ? (
                <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-black" />
              ) : (
                <Play className="w-4 h-4 fill-black ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={playNext}
              className="text-white/75 hover:text-white cursor-pointer"
              aria-label="Next"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
          </div>

          <div className="w-full flex items-center gap-2.5">
            <span className="text-[11px] font-mono-num text-white/45 w-10 text-right">
              {currentTrack.isLive ? 'LIVE' : formatDuration(positionMs)}
            </span>
            <input
              type="range"
              min={0}
              max={maxDur}
              value={currentTrack.isLive ? maxDur : positionMs}
              disabled={currentTrack.isLive}
              onChange={(e) => seekMs(Number(e.target.value))}
              aria-label="Seek"
              className="flex-1 orpheon-slider"
              style={{
                background: `linear-gradient(to right, #ffffff ${progressPct}%, rgba(255,255,255,0.2) ${progressPct}%)`,
                borderRadius: '999px',
                height: '4px',
              }}
            />
            <span className="text-[11px] font-mono-num text-white/45 w-10">
              {currentTrack.isLive ? 'HD' : formatDuration(maxDur)}
            </span>
          </div>
        </div>

        {/* Right: Lyrics, Queue, Volume, Expand */}
        <div className="flex items-center justify-end gap-2 w-[28%]">
          <button
            type="button"
            onClick={() => {
              setPlayerTab('lyrics');
              setPlayerExpanded(true);
            }}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-white/65 hover:text-white hover:bg-white/8 cursor-pointer"
            title="Lyrics"
          >
            <MicVocal className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPlayerTab('queue');
              setPlayerExpanded(true);
            }}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-white/65 hover:text-white hover:bg-white/8 cursor-pointer"
            title="Queue"
          >
            <ListMusic className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 w-24 mx-1">
            <Volume2 className="w-4 h-4 text-white/55 shrink-0" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volume"
              className="w-full orpheon-slider"
              style={{
                background: `linear-gradient(to right, #ffffff ${volume * 100}%, rgba(255,255,255,0.2) ${volume * 100}%)`,
                borderRadius: '999px',
                height: '4px',
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setPlayerTab('player');
              setPlayerExpanded(true);
            }}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-white/65 hover:text-white hover:bg-white/8 cursor-pointer"
            title="Open Immersive Player"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );
};
