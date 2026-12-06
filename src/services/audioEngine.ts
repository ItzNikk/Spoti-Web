/*
 * Orpheon Web Audio Engine
 * - Direct HTML5 <audio> playback with iOS Safari playsInline support
 * - 10-band Web Audio API BiquadFilterNode Equalizer (applied cleanly when audio is same-origin/CORS-safe)
 * - Automatic direct fallback for cross-origin radio streams so iOS Safari never mutes playback
 * - Native Media Session API for iPhone Lock Screen, Dynamic Island & AirPods controls
 */
import {
  EQ_FREQUENCIES,
  EQ_PRESETS,
  type EqSettings,
  type PlayerStats,
  type Track,
} from '../types/models';

export interface EngineCallbacks {
  onTimeUpdate: (currentMs: number, durationMs: number) => void;
  onStateChange: (isPlaying: boolean, isBuffering: boolean) => void;
  onEnded: () => void;
  onError: (message: string) => void;
  onRemoteNext: () => void;
  onRemotePrev: () => void;
}

export class OrpheonAudioEngine {
  private audio: HTMLAudioElement;
  private ctx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private preampNode: GainNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private webAudioConnected = false;
  private currentTrack: Track | null = null;
  private eqSettings: EqSettings;
  private callbacks: EngineCallbacks;
  private volume = 1;

  constructor(initialEq: EqSettings, callbacks: EngineCallbacks) {
    this.eqSettings = initialEq;
    this.callbacks = callbacks;

    this.audio = document.createElement('audio');
    this.audio.preload = 'auto';
    this.audio.setAttribute('playsinline', 'true');
    this.audio.setAttribute('webkit-playsinline', 'true');

    this.bindAudioEvents();
  }

  private bindAudioEvents() {
    this.audio.addEventListener('timeupdate', () => {
      const currentMs = Math.round((this.audio.currentTime || 0) * 1000);
      const dur = Number.isFinite(this.audio.duration)
        ? Math.round(this.audio.duration * 1000)
        : this.currentTrack?.durationMs || 0;
      this.callbacks.onTimeUpdate(currentMs, dur);
    });

    this.audio.addEventListener('playing', () => {
      this.callbacks.onStateChange(true, false);
    });

    this.audio.addEventListener('pause', () => {
      this.callbacks.onStateChange(false, false);
    });

    this.audio.addEventListener('waiting', () => {
      this.callbacks.onStateChange(!this.audio.paused, true);
    });

    this.audio.addEventListener('ended', () => {
      this.callbacks.onStateChange(false, false);
      this.callbacks.onEnded();
    });

    this.audio.addEventListener('error', () => {
      this.callbacks.onStateChange(false, false);
      const err = this.audio.error;
      const msg =
        err?.code === MediaError.MEDIA_ERR_NETWORK
          ? 'Network interrupted while streaming audio.'
          : err?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED
            ? 'This stream format is not supported by your browser.'
            : 'Unable to play this audio source.';
      this.callbacks.onError(msg);
    });
  }

  /** Connects the 10-band EQ graph ONLY for blob: (local files) where Web Audio never hits CORS silence. */
  private ensureWebAudioForLocal() {
    if (this.webAudioConnected) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.sourceNode = this.ctx.createMediaElementSource(this.audio);
      this.preampNode = this.ctx.createGain();

      this.filters = EQ_FREQUENCIES.map((freq, idx) => {
        const filter = this.ctx!.createBiquadFilter();
        filter.type = idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
        filter.frequency.value = freq;
        filter.Q.value = 1.4;
        filter.gain.value = 0;
        return filter;
      });

      this.sourceNode.connect(this.preampNode);
      let prev: AudioNode = this.preampNode;
      for (const filter of this.filters) {
        prev.connect(filter);
        prev = filter;
      }
      prev.connect(this.ctx.destination);
      this.webAudioConnected = true;
      this.applyEqNodes();
    } catch {
      this.webAudioConnected = false;
    }
  }

  private getActiveCurve(): { gains: number[]; preamp: number } {
    if (!this.eqSettings.enabled) {
      return { gains: EQ_FREQUENCIES.map(() => 0), preamp: 0 };
    }
    if (this.eqSettings.preset === 'CUSTOM') {
      return { gains: this.eqSettings.customGains, preamp: this.eqSettings.customPreamp };
    }
    const found = EQ_PRESETS.find((p) => p.id === this.eqSettings.preset);
    return found ? { gains: found.gains, preamp: found.preamp } : { gains: EQ_FREQUENCIES.map(() => 0), preamp: 0 };
  }

  private applyEqNodes() {
    this.audio.playbackRate = this.currentTrack?.isLive ? 1 : this.eqSettings.speed;
    if (!this.webAudioConnected || !this.ctx || !this.preampNode) return;
    const { gains, preamp } = this.getActiveCurve();
    const now = this.ctx.currentTime;
    const linearPreamp = Math.pow(10, preamp / 20);
    this.preampNode.gain.setTargetAtTime(linearPreamp, now, 0.04);
    this.filters.forEach((f, i) => {
      const db = gains[i] ?? 0;
      f.gain.setTargetAtTime(db, now, 0.04);
    });
  }

  updateEq(next: EqSettings) {
    this.eqSettings = next;
    this.applyEqNodes();
  }

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    this.audio.volume = this.volume;
  }

  async playTrack(track: Track) {
    this.currentTrack = track;
    if (!track.streamUrl) {
      this.callbacks.onError('No audio stream URL is available for this track.');
      return;
    }

    const isLocalBlob = track.streamUrl.startsWith('blob:');
    if (isLocalBlob) {
      this.ensureWebAudioForLocal();
    }

    // If Web Audio was connected previously for a local blob, and now we play a remote HTTPS radio/preview stream
    // without CORS headers, create a fresh un-routed audio element so cross-origin streams never get silenced by Safari!
    if (this.webAudioConnected && !isLocalBlob) {
      this.audio.pause();
      this.audio.src = '';
      this.webAudioConnected = false;
      this.ctx?.close().catch(() => {});
      this.ctx = null;
      this.sourceNode = null;
      this.preampNode = null;
      this.filters = [];
      this.audio = document.createElement('audio');
      this.audio.preload = 'auto';
      this.audio.volume = this.volume;
      this.audio.setAttribute('playsinline', 'true');
      this.audio.setAttribute('webkit-playsinline', 'true');
      this.bindAudioEvents();
    }

    this.callbacks.onStateChange(false, true);
    this.audio.src = track.streamUrl;
    this.audio.playbackRate = track.isLive ? 1 : this.eqSettings.speed;
    this.audio.volume = this.volume;

    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }

    this.updateMediaSession(track);

    try {
      await this.audio.play();
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return;
      this.callbacks.onStateChange(false, false);
      this.callbacks.onError('Tap Play to start audio playback.');
    }
  }

  async togglePlayPause(): Promise<boolean> {
    if (!this.audio.src) return false;
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }
    if (this.audio.paused) {
      try {
        await this.audio.play();
        return true;
      } catch {
        return false;
      }
    } else {
      this.audio.pause();
      return false;
    }
  }

  pause() {
    this.audio.pause();
  }

  seekMs(ms: number) {
    if (!Number.isFinite(this.audio.duration) || this.currentTrack?.isLive) return;
    const sec = Math.max(0, Math.min(this.audio.duration, ms / 1000));
    this.audio.currentTime = sec;
  }

  getStats(): PlayerStats {
    let streamHost = 'Local Device';
    if (this.currentTrack?.streamUrl && !this.currentTrack.streamUrl.startsWith('blob:')) {
      try {
        streamHost = new URL(this.currentTrack.streamUrl).hostname;
      } catch {
        streamHost = 'Remote Stream';
      }
    }
    return {
      sourceLabel: this.currentTrack?.provider || 'None',
      codec: this.currentTrack?.codec || 'AAC',
      sampleRateHz: this.ctx?.sampleRate ?? 48000,
      eqActive: this.eqSettings.enabled,
      webAudioRouted: this.webAudioConnected,
      speed: this.currentTrack?.isLive ? 1 : this.eqSettings.speed,
      streamHost,
    };
  }

  private updateMediaSession(track: Track) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.name,
        artist: track.artists.map((a) => a.name).join(', '),
        album: track.albumName,
        artwork: track.artworkUrl
          ? [{ src: track.artworkUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [],
      });
      navigator.mediaSession.setActionHandler('play', () => {
        this.audio.play().catch(() => {});
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        this.audio.pause();
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        this.callbacks.onRemoteNext();
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        this.callbacks.onRemotePrev();
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) {
          this.seekMs(details.seekTime * 1000);
        }
      });
    } catch {
      // Some browsers restrict partial mediaSession handlers
    }
  }

  destroy() {
    this.audio.pause();
    this.audio.src = '';
    this.ctx?.close().catch(() => {});
  }
}
