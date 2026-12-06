import React, { useState } from 'react';
import { Smartphone, ExternalLink, Trash2, Check } from 'lucide-react';
import { ACCENT_OPTIONS } from '../types/models';
import { useOrpheon } from '../context/OrpheonContext';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const SettingsScreen: React.FC = () => {
  const { settings, updateSettings, resetAllData } = useOrpheon();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-8 pb-10 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Settings</h1>
        <p className="text-xs text-white/50 mt-1">
          Customize look, playback behavior, iPhone Home Screen install, and GitHub Pages hosting
        </p>
      </div>

      {/* iPhone & GitHub Pages Card */}
      <section className="p-5 rounded-3xl bg-white/[0.04] border border-white/[0.08] space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4" style={{ color: 'var(--orpheon-accent)' }} />
              iPhone Web App &amp; GitHub Pages
            </h2>
            <p className="text-sm text-white/60 max-w-lg">
              Add Orpheon to your iPhone Home Screen in Safari to run full-screen with Lock Screen controls, Dynamic Island artwork, and offline local audio playback.
            </p>
          </div>
          <PWAInstallButton alwaysShowGuideOption />
        </div>

        <div className="pt-3 border-t border-white/[0.07] text-xs text-white/55 space-y-1.5">
          <p className="font-semibold text-white/80">Deploy on GitHub Pages:</p>
          <p>
            1. Push this repository to GitHub (the workflow is pre-configured in{' '}
            <code className="text-white/80">.github/workflows/pages.yml</code>).
          </p>
          <p>
            2. In GitHub, open <strong>Settings &rarr; Pages &rarr; Source</strong> and pick{' '}
            <strong>GitHub Actions</strong>.
          </p>
          <p>
            3. Open your live <code className="text-white/80">https://&lt;username&gt;.github.io/&lt;repo&gt;/</code> link on your iPhone in Safari &rarr; Share &rarr; Add to Home Screen.
          </p>
        </div>
      </section>

      {/* Display & Look */}
      <section className="p-5 rounded-3xl bg-white/[0.04] border border-white/[0.08] space-y-5">
        <h2 className="text-base font-bold text-white">Display</h2>

        <div className="space-y-2">
          <p className="text-sm font-medium text-white/85">Look</p>
          <div className="grid grid-cols-2 gap-3">
            {(['immersive', 'classic'] as const).map((look) => (
              <button
                key={look}
                type="button"
                onClick={() => updateSettings({ look })}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  settings.look === look
                    ? 'bg-white/10 border-white/35'
                    : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06]'
                }`}
              >
                <p className="text-sm font-bold text-white capitalize">{look}</p>
                <p className="text-xs text-white/55 mt-1">
                  {look === 'immersive'
                    ? 'Blurred cover mesh, translucent glass bars, swept lyrics'
                    : 'Clean dark surfaces with classic player layout'}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 py-1">
          <div>
            <p className="text-sm font-medium text-white">AMOLED Pure Black</p>
            <p className="text-xs text-white/50">Use true #000000 canvas for OLED iPhone displays</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.amoledBlack}
            onClick={() => updateSettings({ amoledBlack: !settings.amoledBlack })}
            className="min-h-[38px] px-4 rounded-xl text-xs font-semibold text-white cursor-pointer"
            style={{
              backgroundColor: settings.amoledBlack ? 'var(--orpheon-accent)' : 'rgba(255,255,255,0.1)',
            }}
          >
            {settings.amoledBlack ? 'On' : 'Off'}
          </button>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-medium text-white">Accent Color</p>
          <div className="flex flex-wrap gap-2.5">
            {ACCENT_OPTIONS.map((opt) => {
              const selected = settings.accentHex.toLowerCase() === opt.hex.toLowerCase();
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSettings({ accentHex: opt.hex })}
                  className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition ${
                    selected ? 'border-white text-white bg-white/10' : 'border-white/10 text-white/70 hover:text-white'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: opt.hex }}
                  >
                    {selected && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                  </span>
                  <span>{opt.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Playback & Lyrics */}
      <section className="p-5 rounded-3xl bg-white/[0.04] border border-white/[0.08] space-y-4">
        <h2 className="text-base font-bold text-white">Playback &amp; Lyrics</h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">Word-by-Word Lyrics Sweep</p>
            <p className="text-xs text-white/50">Highlight each word across active synced lines</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.wordSyncLyrics}
            onClick={() => updateSettings({ wordSyncLyrics: !settings.wordSyncLyrics })}
            className="min-h-[38px] px-4 rounded-xl text-xs font-semibold text-white cursor-pointer"
            style={{
              backgroundColor: settings.wordSyncLyrics ? 'var(--orpheon-accent)' : 'rgba(255,255,255,0.1)',
            }}
          >
            {settings.wordSyncLyrics ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/[0.07]">
          <div>
            <p className="text-sm font-medium text-white">Live Radio on Home</p>
            <p className="text-xs text-white/50">Show curated HTTPS public radio stations on the Home screen</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.liveRadioEnabled}
            onClick={() => updateSettings({ liveRadioEnabled: !settings.liveRadioEnabled })}
            className="min-h-[38px] px-4 rounded-xl text-xs font-semibold text-white cursor-pointer"
            style={{
              backgroundColor: settings.liveRadioEnabled ? 'var(--orpheon-accent)' : 'rgba(255,255,255,0.1)',
            }}
          >
            {settings.liveRadioEnabled ? 'On' : 'Off'}
          </button>
        </div>
      </section>

      {/* Storage & Reset */}
      <section className="p-5 rounded-3xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-sm font-bold text-white">Reset Browser Library &amp; Preferences</h2>
          <p className="text-xs text-white/50 mt-0.5">Clears saved playlists, likes, history, and settings on this device</p>
        </div>
        {confirmReset ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetAllData();
                setConfirmReset(false);
              }}
              className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-xs font-semibold text-white cursor-pointer"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="min-h-[40px] px-3 rounded-xl bg-white/10 text-xs text-white/75 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[40px] px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-300 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset Data
          </button>
        )}
      </section>

      {/* About & GPL-3.0 Attribution */}
      <section className="p-5 rounded-3xl bg-white/[0.03] border border-white/[0.07] space-y-2.5 text-xs text-white/55">
        <h2 className="text-sm font-bold text-white">About Orpheon Web</h2>
        <p>
          Derived from <strong>Orpheon / Myspoti</strong> (
          <a
            href="https://github.com/kota-zo/myspoti"
            target="_blank"
            rel="noreferrer"
            className="text-white/85 underline inline-flex items-center gap-1"
          >
            github.com/kota-zo/myspoti <ExternalLink className="w-3 h-3" />
          </a>
          ) and licensed under <strong>GNU GPL-3.0</strong>. The Immersive design language is inspired by{' '}
          <a
            href="https://github.com/kushagrasinghx/BitChord"
            target="_blank"
            rel="noreferrer"
            className="text-white/80 underline"
          >
            BitChord
          </a>{' '}
          (GPL-3.0-or-later).
        </p>
        <p>
          Metadata comes from public catalogs (iTunes, MusicBrainz), synced lyrics from LRCLIB, and HTTPS live streams from Radio Browser. Orpheon hosts no copyrighted media.
        </p>
      </section>
    </div>
  );
};
