import React, { useState } from 'react';
import { X, Plus, ListMusic, ListPlus } from 'lucide-react';
import { useOrpheon } from '../context/OrpheonContext';

export const AddToPlaylistModal: React.FC = () => {
  const {
    playlistModalTrack,
    openPlaylistModal,
    playlists,
    createPlaylist,
    addTrackToPlaylist,
    playNextInQueue,
    addToQueue,
  } = useOrpheon();
  const [newName, setNewName] = useState('');

  if (!playlistModalTrack) return null;

  const handleCreateAndAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const pl = createPlaylist(newName.trim());
    addTrackToPlaylist(pl.id, playlistModalTrack);
    setNewName('');
    openPlaylistModal(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={() => openPlaylistModal(null)}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#16161B] border border-white/12 p-5 pb-8 sm:pb-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-white truncate">{playlistModalTrack.name}</h3>
            <p className="text-xs text-white/55 truncate mt-0.5">
              {playlistModalTrack.artists.map((a) => a.name).join(', ')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openPlaylistModal(null)}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/8 text-white/70 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <button
            type="button"
            onClick={() => {
              playNextInQueue(playlistModalTrack);
              openPlaylistModal(null);
            }}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <ListPlus className="w-4 h-4" />
            Play Next
          </button>
          <button
            type="button"
            onClick={() => {
              addToQueue(playlistModalTrack);
              openPlaylistModal(null);
            }}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add to Queue
          </button>
        </div>

        <form onSubmit={handleCreateAndAdd} className="mt-4 flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name..."
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white/30"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white disabled:opacity-40 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'var(--orpheon-accent)' }}
          >
            Create
          </button>
        </form>

        <div className="mt-4 max-h-56 overflow-y-auto divide-y divide-white/[0.06]">
          {playlists.length === 0 ? (
            <p className="py-6 text-center text-xs text-white/45">
              Create your first playlist above to save tracks.
            </p>
          ) : (
            playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  addTrackToPlaylist(pl.id, playlistModalTrack);
                  openPlaylistModal(null);
                }}
                className="w-full min-h-[52px] flex items-center justify-between gap-3 px-2 hover:bg-white/[0.05] rounded-lg transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-white/8 flex items-center justify-center text-white/60 shrink-0">
                    <ListMusic className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{pl.name}</p>
                    <p className="text-xs text-white/45 font-mono-num">
                      {pl.tracks.length} {pl.tracks.length === 1 ? 'track' : 'tracks'}
                    </p>
                  </div>
                </div>
                <Plus className="w-4 h-4 text-white/50 shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
