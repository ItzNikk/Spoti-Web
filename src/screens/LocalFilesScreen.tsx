import React, { useRef, useState } from 'react';
import { Upload, Play, FolderOpen, HardDrive } from 'lucide-react';
import { useOrpheon } from '../context/OrpheonContext';
import { TrackRow } from '../components/TrackRow';
import { Artwork } from '../components/Artwork';
import { MEDIA } from '../assets/media';

export const LocalFilesScreen: React.FC = () => {
  const { localTracks, importFiles, removeLocalFile, playTrack } = useOrpheon();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importing, setImporting] = useState(false);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setImporting(true);
    try {
      await importFiles(files);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6">
        <Artwork src={MEDIA.localFiles} alt="Local Audio" className="w-40 h-40 shadow-2xl" rounded="lg" />
        <div className="flex-1 text-center sm:text-left">
          <p className="text-xs text-white/55">On-device offline storage · IndexedDB</p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-extrabold text-white">Local Audio Files</h1>
          <p className="mt-2 text-sm text-white/60 max-w-xl">
            Import MP3, M4A, FLAC, WAV, or OGG files from your iPhone Files app, iCloud Drive, or computer. Imported tracks stay cached offline and run through Orpheon&apos;s 10-band Web Audio equalizer.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.m4a,.flac,.wav,.ogg,.aac"
              multiple
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
              style={{ backgroundColor: 'var(--orpheon-accent)' }}
            >
              <Upload className="w-4 h-4" />
              {importing ? 'Importing...' : 'Import Audio Files'}
            </button>

            {localTracks.length > 0 && (
              <button
                type="button"
                onClick={() => playTrack(localTracks[0], localTracks)}
                className="min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white bg-white/10 hover:bg-white/15 inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                Play All
              </button>
            )}
          </div>
        </div>
      </div>

      {localTracks.length === 0 ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="p-10 rounded-3xl border border-dashed border-white/15 bg-white/[0.02] hover:bg-white/[0.04] transition text-center cursor-pointer"
        >
          <FolderOpen className="w-10 h-10 text-white/35 mx-auto mb-3" />
          <p className="text-base font-semibold text-white">No local files imported yet</p>
          <p className="text-xs text-white/50 mt-1 max-w-sm mx-auto">
            Tap here to pick songs from iPhone Files, iCloud Drive, or your local folder. Files never leave your device.
          </p>
        </div>
      ) : (
        <section>
          <div className="flex items-center justify-between mb-2 text-xs text-white/50">
            <span className="inline-flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5" />
              {localTracks.length} {localTracks.length === 1 ? 'file' : 'files'} stored offline
            </span>
          </div>
          <div className="divide-y divide-white/[0.05]">
            {localTracks.map((track) => (
              <TrackRow
                key={track.id}
                track={track}
                queueContext={localTracks}
                onRemove={() => track.localFileId && removeLocalFile(track.localFileId)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
