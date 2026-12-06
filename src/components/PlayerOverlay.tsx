import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  ListMusic,
  MicVocal,
  Sliders,
  Moon,
  Activity,
  ChevronUp,
  Trash2,
  Plus,
  Volume2,
  X,
  FileEdit,
} from 'lucide-react';
import { useOrpheon } from '../context/OrpheonContext';
import { Artwork } from './Artwork';
import { formatDuration } from './TrackRow';
import { fetchLyricsForTrack, setCustomLyrics } from '../services/lyricsApi';
import type { LyricsData } from '../types/models';

export const PlayerOverlay: React.FC = () => {
  const {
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
    togglePlayPause,
    playNext,
    playPrev,
    seekMs,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    isTrackLiked,
    toggleLikeTrack,
    playTrack,
    removeFromQueue,
    moveQueueItem,
    clearUpcomingQueue,
    setSleepTimerMinutes,
    clearPlaybackError,
    getPlayerStats,
    openPlaylistModal,
    navigate,
    settings,
    eq,
    setPlaybackSpeed,
  } = useOrpheon();

  const [lyrics, setLyrics] = useState<LyricsData | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [showSleepMenu, setShowSleepMenu] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showCustomLyricsEditor, setShowCustomLyricsEditor] = useState(false);
  const [customLrcInput, setCustomLrcInput] = useState('');
  const [draggingPos, setDraggingPos] = useState<number | null>(null);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!currentTrack || currentTrack.isLive) {
      setLyrics(null);
      return;
    }
    let cancelled = false;
    setLyricsLoading(true);
    fetchLyricsForTrack(currentTrack)
      .then((res) => {
        if (!cancelled) setLyrics(res);
      })
      .finally(() => {
        if (!cancelled) setLyricsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentTrack]);

  // Determine active lyric line index
  const activeLineIdx = React.useMemo(() => {
    if (!lyrics || !lyrics.synced) return -1;
    let idx = -1;
    for (let i = 0; i < lyrics.lines.length; i++) {
      if (positionMs >= lyrics.lines[i].timeMs - 120) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [lyrics, positionMs]);

  useEffect(() => {
    if (playerTab === 'lyrics' && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLineIdx, playerTab]);

  if (!playerExpanded || !currentTrack) return null;

  const effectivePos = draggingPos !== null ? draggingPos : positionMs;
  const maxDur = currentTrack.isLive ? 1 : Math.max(durationMs || currentTrack.durationMs || 30000, 1);
  const pct = currentTrack.isLive ? 100 : Math.min(100, Math.max(0, (effectivePos / maxDur) * 100));
  const liked = isTrackLiked(currentTrack.id);
  const stats = getPlayerStats();
  const sleepRemainingMin = sleepTimerEndsAt
    ? Math.max(1, Math.ceil((sleepTimerEndsAt - Date.now()) / 60_000))
    : null;

  const renderLyricsContent = () => (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white">Lyrics</h3>
          <p className="text-xs text-white/50">
            {lyrics
              ? `${lyrics.provider} · ${lyrics.synced ? (settings.wordSyncLyrics ? 'Word-synced' : 'Line-synced') : 'Plain text'}`
              : currentTrack.isLive
                ? 'Live broadcast'
                : 'LRCLIB lookup'}
          </p>
        </div>
        {!currentTrack.isLive && (
          <button
            type="button"
            onClick={() => setShowCustomLyricsEditor((v) => !v)}
            className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>{showCustomLyricsEditor ? 'Cancel' : 'Edit LRC'}</span>
          </button>
        )}
      </div>

      {showCustomLyricsEditor ? (
        <div className="flex flex-col gap-3 flex-1">
          <textarea
            value={customLrcInput}
            onChange={(e) => setCustomLrcInput(e.target.value)}
            placeholder="[00:12.40] Paste synced LRC or plain lyrics here..."
            className="flex-1 min-h-[220px] p-3.5 rounded-2xl bg-black/40 border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white/40 font-mono"
          />
          <button
            type="button"
            onClick={() => {
              if (!customLrcInput.trim()) return;
              const updated = setCustomLyrics(currentTrack, customLrcInput);
              setLyrics(updated);
              setShowCustomLyricsEditor(false);
            }}
            className="min-h-[44px] rounded-xl font-semibold text-sm text-white cursor-pointer"
            style={{ backgroundColor: 'var(--orpheon-accent)' }}
          >
            Save Lyrics
          </button>
        </div>
      ) : currentTrack.isLive ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <MicVocal className="w-10 h-10 text-white/30 mb-3" />
          <p className="text-base font-semibold text-white">Live Radio Broadcast</p>
          <p className="text-sm text-white/55 mt-1 max-w-xs">
            Synced lyrics are available for catalog and local music tracks.
          </p>
        </div>
      ) : lyricsLoading ? (
        <div className="flex-1 flex flex-col justify-center gap-4 px-2">
          {[0.8, 0.65, 0.9, 0.55, 0.75].map((w, i) => (
            <div
              key={i}
              className="h-7 rounded-lg bg-white/10 animate-pulse"
              style={{ width: `${w * 100}%` }}
            />
          ))}
        </div>
      ) : !lyrics || lyrics.lines.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <MicVocal className="w-10 h-10 text-white/30 mb-3" />
          <p className="text-base font-semibold text-white">No synced lyrics found</p>
          <p className="text-sm text-white/55 mt-1 max-w-xs">
            LRCLIB didn&apos;t have a match for this recording yet. You can paste LRC lyrics with the button above.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 py-6 pr-1">
          {lyrics.lines.map((line, i) => {
            const isCurrent = lyrics.synced && i === activeLineIdx;
            const isPast = lyrics.synced && activeLineIdx > -1 && i < activeLineIdx;
            return (
              <button
                key={`${line.timeMs}-${i}`}
                ref={isCurrent ? activeLineRef : undefined}
                type="button"
                onClick={() => {
                  if (lyrics.synced) seekMs(line.timeMs);
                }}
                className={`block w-full text-left transition-all duration-200 cursor-pointer leading-snug ${
                  isCurrent
                    ? 'text-2xl sm:text-3xl font-bold text-white scale-[1.01] origin-left'
                    : isPast
                      ? 'text-lg sm:text-xl font-semibold text-white/35 hover:text-white/65'
                      : 'text-lg sm:text-xl font-semibold text-white/55 hover:text-white/85'
                }`}
              >
                {isCurrent && settings.wordSyncLyrics && line.words && line.words.length > 0 ? (
                  <span className="inline-flex flex-wrap gap-x-2">
                    {line.words.map((w, wi) => {
                      const lit = positionMs >= w.startMs;
                      return (
                        <span
                          key={wi}
                          className="transition-colors duration-150"
                          style={{ color: lit ? '#FFFFFF' : 'rgba(255,255,255,0.38)' }}
                        >
                          {w.text}
                        </span>
                      );
                    })}
                  </span>
                ) : (
                  line.text
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderQueueContent = () => (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Up Next</h3>
          <p className="text-xs text-white/50 font-mono-num">
            {queue.length} {queue.length === 1 ? 'track' : 'tracks'} in queue
          </p>
        </div>
        {queue.length > 1 && (
          <button
            type="button"
            onClick={clearUpcomingQueue}
            className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white/80 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar space-y-1.5 pr-1">
        {queue.map((item, idx) => {
          const isCurrent = idx === queueIndex;
          return (
            <div
              key={`${item.id}-${idx}`}
              className={`flex items-center gap-2.5 p-2 rounded-xl transition-colors ${
                isCurrent ? 'bg-white/14' : 'hover:bg-white/8'
              }`}
            >
              <button
                type="button"
                onClick={() => playTrack(item, queue)}
                className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
              >
                <Artwork src={item.artworkUrl} alt={item.name} className="w-10 h-10" rounded="sm" />
                <div className="min-w-0 flex-1">
                  <p
                    className="text-sm font-semibold truncate"
                    style={isCurrent ? { color: 'var(--orpheon-accent)' } : undefined}
                  >
                    {item.name}
                  </p>
                  <p className="text-xs text-white/55 truncate">
                    {item.artists.map((a) => a.name).join(', ')}
                  </p>
                </div>
              </button>

              <div className="flex items-center shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveQueueItem(idx, idx - 1)}
                  className="min-w-[34px] min-h-[38px] flex items-center justify-center text-white/50 hover:text-white disabled:opacity-20 cursor-pointer"
                  aria-label="Move up"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === queue.length - 1}
                  onClick={() => moveQueueItem(idx, idx + 1)}
                  className="min-w-[34px] min-h-[38px] flex items-center justify-center text-white/50 hover:text-white disabled:opacity-20 cursor-pointer"
                  aria-label="Move down"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                {!isCurrent && (
                  <button
                    type="button"
                    onClick={() => removeFromQueue(idx)}
                    className="min-w-[34px] min-h-[38px] flex items-center justify-center text-white/45 hover:text-rose-400 cursor-pointer"
                    aria-label="Remove from queue"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white overflow-hidden">
      {/* Immersive dynamic cover mesh backdrop */}
      {settings.look === 'immersive' && currentTrack.artworkUrl && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <img
            src={currentTrack.artworkUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-125 blur-[72px] opacity-40 saturate-150"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/65 to-black/92" />
        </div>
      )}

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-8 pt-3 pb-2 safe-top">
        <button
          type="button"
          onClick={() => setPlayerExpanded(false)}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/15 text-white cursor-pointer"
          aria-label="Collapse player"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <div className="text-center min-w-0 px-2">
          <p className="text-xs font-medium text-white/60 truncate">
            {currentTrack.isLive ? 'Live Radio' : currentTrack.provider || 'Now Playing'}
          </p>
          <p className="text-xs text-white/40 truncate">{currentTrack.albumName}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowStatsModal(true)}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/15 text-white/80 hover:text-white cursor-pointer"
          aria-label="Stats for nerds"
          title="Stats for nerds"
        >
          <Activity className="w-5 h-5" />
        </button>
      </div>

      {/* Main Content — Responsive 2-column on Desktop, tabbed on Mobile */}
      <div className="relative z-10 flex-1 min-h-0 max-w-6xl w-full mx-auto px-5 sm:px-8 py-3 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left / Primary Player Column */}
        <div
          className={`lg:col-span-6 flex flex-col justify-between h-full max-h-[680px] mx-auto w-full max-w-md ${
            playerTab !== 'player' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Artwork */}
          <div className="flex-1 flex items-center justify-center py-2">
            <div
              className={`relative w-full max-w-[320px] sm:max-w-[360px] aspect-square transition-transform duration-300 ${
                isPlaying ? 'scale-100' : 'scale-[0.93]'
              }`}
            >
              <Artwork
                src={currentTrack.artworkUrl}
                alt={currentTrack.name}
                className="w-full h-full shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
                rounded="lg"
                kind={currentTrack.isLive ? 'radio' : 'track'}
              />
            </div>
          </div>

          {/* Track Meta + Like */}
          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-xl sm:text-2xl font-bold text-white truncate">{currentTrack.name}</h2>
              <button
                type="button"
                onClick={() => {
                  const primary = currentTrack.artists[0];
                  if (primary && currentTrack.source === 'catalog') {
                    setPlayerExpanded(false);
                    navigate({ view: 'artist', artistId: primary.id, artistName: primary.name });
                  }
                }}
                className="text-sm sm:text-base text-white/65 hover:text-white truncate block max-w-full text-left mt-0.5 cursor-pointer"
              >
                {currentTrack.artists.map((a) => a.name).join(', ')}
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => toggleLikeTrack(currentTrack)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                aria-label={liked ? 'Unlike track' : 'Like track'}
              >
                <Heart
                  className="w-6 h-6"
                  style={liked ? { color: 'var(--orpheon-accent)', fill: 'var(--orpheon-accent)' } : undefined}
                />
              </button>
              <button
                type="button"
                onClick={() => openPlaylistModal(currentTrack)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-white/10 text-white/75 hover:text-white cursor-pointer"
                aria-label="Add to playlist"
              >
                <Plus className="w-6 h-6" />
              </button>
            </div>
          </div>

          {playbackError && (
            <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/30 text-xs text-rose-200 flex items-center justify-between gap-2">
              <span>{playbackError}</span>
              <button type="button" onClick={clearPlaybackError} className="text-white/80 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Scrubber */}
          <div className="mt-5">
            <input
              type="range"
              min={0}
              max={maxDur}
              value={currentTrack.isLive ? maxDur : effectivePos}
              disabled={currentTrack.isLive}
              onChange={(e) => setDraggingPos(Number(e.target.value))}
              onMouseUp={(e) => {
                seekMs(Number((e.target as HTMLInputElement).value));
                setDraggingPos(null);
              }}
              onTouchEnd={(e) => {
                seekMs(Number((e.target as HTMLInputElement).value));
                setDraggingPos(null);
              }}
              aria-label="Playback position"
              className="w-full orpheon-slider"
              style={{
                background: `linear-gradient(to right, #ffffff ${pct}%, rgba(255,255,255,0.22) ${pct}%)`,
                borderRadius: '999px',
                height: '4px',
              }}
            />
            <div className="flex items-center justify-between text-xs font-mono-num text-white/50 mt-2">
              <span>{currentTrack.isLive ? 'LIVE' : formatDuration(effectivePos)}</span>
              <span>
                {currentTrack.isLive
                  ? `${currentTrack.codec || 'MP3'} · ${currentTrack.bitrateKbps || 128} kbps`
                  : formatDuration(maxDur)}
              </span>
            </div>
          </div>

          {/* Transport */}
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={toggleShuffle}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
              style={{ color: shuffle ? 'var(--orpheon-accent)' : 'rgba(255,255,255,0.65)' }}
              aria-label="Toggle shuffle"
            >
              <Shuffle className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={playPrev}
              className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full hover:bg-white/10 text-white cursor-pointer"
              aria-label="Previous track"
            >
              <SkipBack className="w-7 h-7 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center shadow-xl active:scale-95 transition-transform cursor-pointer"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isBuffering ? (
                <div className="w-6 h-6 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-7 h-7 fill-black" />
              ) : (
                <Play className="w-7 h-7 fill-black ml-1" />
              )}
            </button>

            <button
              type="button"
              onClick={playNext}
              className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full hover:bg-white/10 text-white cursor-pointer"
              aria-label="Next track"
            >
              <SkipForward className="w-7 h-7 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeat}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
              style={{ color: repeat !== 'off' ? 'var(--orpheon-accent)' : 'rgba(255,255,255,0.65)' }}
              aria-label={`Repeat mode: ${repeat}`}
            >
              {repeat === 'track' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
            </button>
          </div>

          {/* Secondary Utility Row */}
          <div className="mt-5 flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setPlayerExpanded(false);
                navigate({ view: 'equalizer' });
              }}
              className="min-h-[44px] px-2.5 flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white cursor-pointer whitespace-nowrap"
            >
              <Sliders className="w-4 h-4" style={eq.enabled ? { color: 'var(--orpheon-accent)' } : undefined} />
              <span>{eq.enabled ? 'EQ On' : 'Equalizer'}</span>
            </button>

            {!currentTrack.isLive && (
              <button
                type="button"
                onClick={() => {
                  const speeds = [0.75, 1, 1.25, 1.5, 2];
                  const nextIdx = (speeds.indexOf(eq.speed) + 1) % speeds.length;
                  setPlaybackSpeed(speeds[nextIdx]);
                }}
                className="min-h-[44px] px-2.5 text-xs font-mono-num font-semibold text-white/75 hover:text-white cursor-pointer"
              >
                {eq.speed}x
              </button>
            )}

            <div className="hidden sm:flex items-center gap-2 w-28">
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
                  background: `linear-gradient(to right, #ffffff ${volume * 100}%, rgba(255,255,255,0.22) ${volume * 100}%)`,
                  borderRadius: '999px',
                  height: '4px',
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowSleepMenu(true)}
              className="min-h-[44px] px-2.5 flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white cursor-pointer whitespace-nowrap"
            >
              <Moon className="w-4 h-4" style={sleepRemainingMin ? { color: 'var(--orpheon-accent)' } : undefined} />
              <span>{sleepRemainingMin ? `${sleepRemainingMin}m` : 'Sleep'}</span>
            </button>
          </div>
        </div>

        {/* Right Column on Desktop / Active Tab Panel on Mobile (Lyrics or Queue) */}
        <div
          className={`lg:col-span-6 h-full max-h-[680px] min-h-0 flex-col bg-white/[0.05] border border-white/10 rounded-3xl p-5 backdrop-blur-md ${
            playerTab === 'player' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Desktop panel switcher */}
          <div className="hidden lg:flex items-center gap-1 p-1 bg-black/30 rounded-xl w-fit mb-4">
            <button
              type="button"
              onClick={() => setPlayerTab('lyrics')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                playerTab !== 'queue' ? 'bg-white text-black' : 'text-white/65 hover:text-white'
              }`}
            >
              Lyrics
            </button>
            <button
              type="button"
              onClick={() => setPlayerTab('queue')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                playerTab === 'queue' ? 'bg-white text-black' : 'text-white/65 hover:text-white'
              }`}
            >
              Queue ({queue.length})
            </button>
          </div>

          <div className="flex-1 min-h-0">
            {playerTab === 'queue' ? renderQueueContent() : renderLyricsContent()}
          </div>
        </div>
      </div>

      {/* Mobile Bottom View Switcher (Player / Lyrics / Queue) */}
      <div className="relative z-10 lg:hidden px-5 pt-2 pb-4 safe-bottom">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
          <button
            type="button"
            onClick={() => setPlayerTab('player')}
            className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              playerTab === 'player' ? 'bg-white text-black' : 'text-white/75'
            }`}
          >
            Player
          </button>
          <button
            type="button"
            onClick={() => setPlayerTab('lyrics')}
            className={`min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              playerTab === 'lyrics' ? 'bg-white text-black' : 'text-white/75'
            }`}
          >
            <MicVocal className="w-3.5 h-3.5" />
            Lyrics
          </button>
          <button
            type="button"
            onClick={() => setPlayerTab('queue')}
            className={`min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              playerTab === 'queue' ? 'bg-white text-black' : 'text-white/75'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" />
            Queue
          </button>
        </div>
      </div>

      {/* Sleep Timer Sheet */}
      {showSleepMenu && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4"
          onClick={() => setShowSleepMenu(false)}
        >
          <div
            className="w-full max-w-xs rounded-3xl bg-[#18181E] border border-white/12 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-white mb-3">Sleep Timer</h3>
            <div className="space-y-1">
              {[5, 15, 30, 45, 60].map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => {
                    setSleepTimerMinutes(min);
                    setShowSleepMenu(false);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm text-white/90 hover:bg-white/10 cursor-pointer"
                >
                  {min} minutes
                </button>
              ))}
              {sleepTimerEndsAt && (
                <button
                  type="button"
                  onClick={() => {
                    setSleepTimerMinutes(null);
                    setShowSleepMenu(false);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm text-rose-400 hover:bg-white/10 cursor-pointer"
                >
                  Turn off timer
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Stats for Nerds Modal */}
      {showStatsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setShowStatsModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#16161C] border border-white/12 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">Stats for Nerds</h3>
              <button
                type="button"
                onClick={() => setShowStatsModal(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4 py-1.5 border-b border-white/8">
                <dt className="text-white/50">Provider</dt>
                <dd className="font-mono-num text-white text-right">{stats.sourceLabel}</dd>
              </div>
              <div className="flex justify-between gap-4 py-1.5 border-b border-white/8">
                <dt className="text-white/50">Codec / Bitrate</dt>
                <dd className="font-mono-num text-white text-right">
                  {stats.codec} {currentTrack.bitrateKbps ? `· ${currentTrack.bitrateKbps} kbps` : ''}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-1.5 border-b border-white/8">
                <dt className="text-white/50">Output Rate</dt>
                <dd className="font-mono-num text-white text-right">{stats.sampleRateHz ? `${stats.sampleRateHz} Hz` : 'Native'}</dd>
              </div>
              <div className="flex justify-between gap-4 py-1.5 border-b border-white/8">
                <dt className="text-white/50">DSP Pipeline</dt>
                <dd className="font-mono-num text-white text-right">
                  {stats.webAudioRouted ? (stats.eqActive ? 'WebAudio 10-Band EQ' : 'WebAudio Flat') : 'Direct Native Audio'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-1.5 border-b border-white/8">
                <dt className="text-white/50">Speed</dt>
                <dd className="font-mono-num text-white text-right">{stats.speed}x</dd>
              </div>
              <div className="flex justify-between gap-4 py-1.5">
                <dt className="text-white/50">Stream Host</dt>
                <dd className="font-mono-num text-xs text-white/80 text-right truncate max-w-[180px]">{stats.streamHost}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
};
