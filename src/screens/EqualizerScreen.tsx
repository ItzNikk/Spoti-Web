import React from 'react';
import { RotateCcw } from 'lucide-react';
import { EQ_BAND_LABELS, EQ_PRESETS } from '../types/models';
import { useOrpheon } from '../context/OrpheonContext';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export const EqualizerScreen: React.FC = () => {
  const {
    eq,
    setEqEnabled,
    setEqPreset,
    setEqBandGain,
    setEqPreamp,
    setPlaybackSpeed,
  } = useOrpheon();

  const activePresetObj = EQ_PRESETS.find((p) => p.id === eq.preset) || EQ_PRESETS[0];
  const gains = eq.preset === 'CUSTOM' ? eq.customGains : activePresetObj.gains;
  const preamp = eq.preset === 'CUSTOM' ? eq.customPreamp : activePresetObj.preamp;

  // Build smooth SVG polyline coordinates for the 10-band curve preview
  const svgPoints = gains
    .map((g, i) => {
      const x = 16 + (i / 9) * 328;
      const y = 60 - (g / 12) * 44;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-6 pb-8 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Equalizer</h1>
          <p className="text-xs text-white/50 mt-1">
            10-band parametric EQ &amp; playback speed · Full DSP applies to imported local audio files
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={eq.enabled}
          onClick={() => setEqEnabled(!eq.enabled)}
          className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white transition cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: eq.enabled ? 'var(--orpheon-accent)' : 'rgba(255,255,255,0.1)',
          }}
        >
          {eq.enabled ? 'Enabled' : 'Off'}
        </button>
      </div>

      {/* Curve Visualization */}
      <div className="p-5 rounded-3xl bg-white/[0.04] border border-white/[0.08]">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-white/75">{activePresetObj.label} Curve</span>
          <button
            type="button"
            onClick={() => setEqPreset('FLAT')}
            className="text-xs text-white/55 hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Flat
          </button>
        </div>

        <svg viewBox="0 0 360 120" className="w-full h-28 overflow-visible">
          <line x1="16" y1="60" x2="344" y2="60" stroke="rgba(255,255,255,0.14)" strokeDasharray="4 4" />
          <line x1="16" y1="16" x2="344" y2="16" stroke="rgba(255,255,255,0.06)" />
          <line x1="16" y1="104" x2="344" y2="104" stroke="rgba(255,255,255,0.06)" />
          <polyline
            fill="none"
            stroke={eq.enabled ? 'var(--orpheon-accent)' : 'rgba(255,255,255,0.35)'}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={svgPoints}
          />
          {gains.map((g, i) => {
            const x = 16 + (i / 9) * 328;
            const y = 60 - (g / 12) * 44;
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="4"
                fill={eq.enabled ? '#FFFFFF' : 'rgba(255,255,255,0.4)'}
              />
            );
          })}
        </svg>

        {/* Presets Selector */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {EQ_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setEqPreset(preset.id);
                if (!eq.enabled) setEqEnabled(true);
              }}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                eq.preset === preset.id
                  ? 'bg-white text-black'
                  : 'bg-white/[0.07] text-white/70 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* 10-Band Sliders */}
      <div className="p-5 rounded-3xl bg-white/[0.04] border border-white/[0.08] space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white">Preamp</span>
          <span className="text-xs font-mono-num text-white/70">{preamp > 0 ? `+${preamp}` : preamp} dB</span>
        </div>
        <input
          type="range"
          min={-12}
          max={12}
          step={0.5}
          value={preamp}
          onChange={(e) => {
            if (!eq.enabled) setEqEnabled(true);
            setEqPreamp(Number(e.target.value));
          }}
          className="w-full orpheon-slider"
          style={{
            background: `linear-gradient(to right, var(--orpheon-accent) ${((preamp + 12) / 24) * 100}%, rgba(255,255,255,0.16) ${((preamp + 12) / 24) * 100}%)`,
            borderRadius: '999px',
            height: '4px',
          }}
        />

        <div className="pt-4 border-t border-white/[0.07] grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {EQ_BAND_LABELS.map((label, idx) => {
            const val = gains[idx] ?? 0;
            const pct = ((val + 12) / 24) * 100;
            return (
              <div key={label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-num text-white/75">{label} Hz</span>
                  <span className="font-mono-num text-white/55">
                    {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)} dB
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={val}
                  onChange={(e) => {
                    if (!eq.enabled) setEqEnabled(true);
                    setEqBandGain(idx, Number(e.target.value));
                  }}
                  aria-label={`${label} Hz gain`}
                  className="w-full orpheon-slider"
                  style={{
                    background: `linear-gradient(to right, var(--orpheon-accent) ${pct}%, rgba(255,255,255,0.16) ${pct}%)`,
                    borderRadius: '999px',
                    height: '4px',
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Playback Speed */}
      <div className="p-5 rounded-3xl bg-white/[0.04] border border-white/[0.08]">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Playback Speed</h2>
            <p className="text-xs text-white/50">Applies to music tracks and local files</p>
          </div>
          <span className="text-sm font-mono-num font-bold text-white">{eq.speed}x</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setPlaybackSpeed(s)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-mono-num font-semibold transition-colors cursor-pointer ${
                eq.speed === s ? 'bg-white text-black' : 'bg-white/[0.08] text-white/75 hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
