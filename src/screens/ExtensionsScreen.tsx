import React, { useState } from 'react';
import { Puzzle, Plus, Trash2, Play, ShieldCheck } from 'lucide-react';
import { useOrpheon } from '../context/OrpheonContext';

export const ExtensionsScreen: React.FC = () => {
  const { extensions, toggleExtension, addCustomStreamExtension, removeExtension, playTrack } = useOrpheon();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [artist, setArtist] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [kind, setKind] = useState<'radio' | 'audio'>('radio');
  const [acceptedRisk, setAcceptedRisk] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleInstall = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      const parsed = new URL(streamUrl.trim());
      if (parsed.protocol !== 'https:') {
        setFormError('Only HTTPS audio or broadcast URLs are permitted.');
        return;
      }
    } catch {
      setFormError('Enter a valid HTTPS stream URL.');
      return;
    }
    if (!name.trim()) {
      setFormError('Give this source a name.');
      return;
    }
    if (!acceptedRisk) {
      setFormError('Confirm the source permission checkbox before installing.');
      return;
    }
    addCustomStreamExtension(name, streamUrl, artist, kind);
    setName('');
    setArtist('');
    setStreamUrl('');
    setAcceptedRisk(false);
    setShowAdd(false);
  };

  return (
    <div className="space-y-6 pb-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Extensions</h1>
          <p className="text-xs text-white/55 mt-1 max-w-xl">
            Orpheon hosts no media of its own. Manage public metadata/lyrics providers or add your own HTTPS audio &amp; radio stream sources.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap w-fit"
          style={{ backgroundColor: 'var(--orpheon-accent)' }}
        >
          <Plus className="w-4 h-4" />
          Add Custom Source
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleInstall}
          className="p-5 rounded-3xl bg-white/[0.05] border border-white/12 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <ShieldCheck className="w-4 h-4" style={{ color: 'var(--orpheon-accent)' }} />
            Install Custom HTTPS Audio Source
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Source name (e.g., My Self-Hosted Stream)"
              className="min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white/30"
            />
            <input
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="Creator / Station label (optional)"
              className="min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white/30"
            />
          </div>

          <input
            type="url"
            value={streamUrl}
            onChange={(e) => setStreamUrl(e.target.value)}
            placeholder="https://example.com/stream.mp3"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white/30 font-mono"
          />

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
            {(['radio', 'audio'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  kind === k ? 'bg-white text-black' : 'text-white/65'
                }`}
              >
                {k === 'radio' ? 'Live Radio Stream' : 'Direct Audio Track'}
              </button>
            ))}
          </div>

          <label className="flex items-start gap-2.5 text-xs text-white/70 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedRisk}
              onChange={(e) => setAcceptedRisk(e.target.checked)}
              className="mt-0.5 accent-rose-500"
            />
            <span>
              I confirm I have the right to stream from this URL and understand it runs directly from the host I entered.
            </span>
          </label>

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--orpheon-accent)' }}
            >
              Install Source
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="min-h-[44px] px-4 rounded-xl text-sm text-white/70 bg-white/8 hover:bg-white/12 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {extensions.map((ext) => (
          <div
            key={ext.id}
            className="p-4 sm:p-5 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex flex-col sm:flex-row sm:items-start justify-between gap-4"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <Puzzle className="w-4 h-4 text-white/60 shrink-0" />
                <h2 className="text-base font-bold text-white">{ext.name}</h2>
                <span className="text-xs text-white/45 font-mono-num">
                  v{ext.version} · {ext.kind}
                </span>
              </div>
              <p className="text-sm text-white/65">{ext.description}</p>
              <p className="text-xs text-white/40">
                Permissions: {ext.permissions.join(' · ')}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {ext.customTracks && ext.customTracks[0] && (
                <button
                  type="button"
                  onClick={() => playTrack(ext.customTracks![0])}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  Play
                </button>
              )}

              <button
                type="button"
                role="switch"
                aria-checked={ext.enabled}
                onClick={() => toggleExtension(ext.id)}
                className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition cursor-pointer"
                style={{
                  backgroundColor: ext.enabled ? 'var(--orpheon-accent)' : 'rgba(255,255,255,0.1)',
                  color: '#FFFFFF',
                }}
              >
                {ext.enabled ? 'Enabled' : 'Disabled'}
              </button>

              {!ext.builtIn && (
                <button
                  type="button"
                  onClick={() => removeExtension(ext.id)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                  aria-label="Remove extension"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
