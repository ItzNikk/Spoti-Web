import React, { useState } from 'react';
import { Plus, Heart, FolderOpen, Radio, ListMusic, Disc3, User } from 'lucide-react';
import { useOrpheon } from '../context/OrpheonContext';
import { Artwork } from '../components/Artwork';
import { MEDIA } from '../assets/media';

export const LibraryScreen: React.FC = () => {
  const {
    navigate,
    likedTracks,
    savedAlbums,
    followedArtists,
    favoriteRadios,
    localTracks,
    playlists,
    createPlaylist,
  } = useOrpheon();

  const [filter, setFilter] = useState<'all' | 'playlists' | 'albums' | 'artists'>('all');
  const [creating, setCreating] = useState(false);
  const [playlistName, setPlaylistName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistName.trim()) return;
    const pl = createPlaylist(playlistName.trim());
    setPlaylistName('');
    setCreating(false);
    navigate({ view: 'playlist', playlistId: pl.id });
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Your Library</h1>
          <p className="text-xs text-white/50 mt-1">Stored locally in your browser &amp; iPhone storage</p>
        </div>

        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          style={{ backgroundColor: 'var(--orpheon-accent)' }}
        >
          <Plus className="w-4 h-4" />
          New Playlist
        </button>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="p-4 rounded-2xl bg-white/[0.06] border border-white/10 flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            autoFocus
            value={playlistName}
            onChange={(e) => setPlaylistName(e.target.value)}
            placeholder="Playlist name (e.g., Late Night Drive)"
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/30"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={!playlistName.trim()}
              className="min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white disabled:opacity-40 cursor-pointer"
              style={{ backgroundColor: 'var(--orpheon-accent)' }}
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="min-h-[44px] px-4 rounded-xl text-sm text-white/70 bg-white/8 hover:bg-white/12 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/[0.07]">
        {(['all', 'playlists', 'albums', 'artists'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
              filter === t ? 'bg-white text-black' : 'text-white/65 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Pinned Collections */}
      {filter === 'all' && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => navigate({ view: 'liked' })}
            className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.07] text-left cursor-pointer"
          >
            <div
              className="w-13 h-13 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ background: 'linear-gradient(135deg, var(--orpheon-accent), #43182f)' }}
            >
              <Heart className="w-6 h-6 fill-white" />
            </div>
            <div className="min-w-0">
              <p className="text-base font-bold text-white">Liked Songs</p>
              <p className="text-xs text-white/55 font-mono-num">{likedTracks.length} songs</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate({ view: 'localfiles' })}
            className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.07] text-left cursor-pointer"
          >
            <Artwork src={MEDIA.localFiles} alt="Local Files" className="w-13 h-13" rounded="md" />
            <div className="min-w-0">
              <p className="text-base font-bold text-white">Local Audio</p>
              <p className="text-xs text-white/55 font-mono-num">{localTracks.length} offline files</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate({ view: 'radio' })}
            className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.07] text-left cursor-pointer"
          >
            <Artwork src={MEDIA.radioCover} alt="Radio Favorites" className="w-13 h-13" rounded="md" kind="radio" />
            <div className="min-w-0">
              <p className="text-base font-bold text-white">Radio Favorites</p>
              <p className="text-xs text-white/55 font-mono-num">{favoriteRadios.length} stations</p>
            </div>
          </button>
        </section>
      )}

      {/* Playlists */}
      {(filter === 'all' || filter === 'playlists') && (
        <section>
          <h2 className="text-base font-bold text-white mb-3">Playlists</h2>
          {playlists.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center">
              <ListMusic className="w-8 h-8 text-white/25 mx-auto mb-2" />
              <p className="text-sm text-white/60">No playlists created yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => navigate({ view: 'playlist', playlistId: pl.id })}
                  className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-left cursor-pointer"
                >
                  <Artwork
                    src={pl.artworkUrl || pl.tracks[0]?.artworkUrl}
                    alt={pl.name}
                    className="w-14 h-14"
                    rounded="md"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{pl.name}</p>
                    <p className="text-xs text-white/50 font-mono-num mt-0.5">
                      Playlist · {pl.tracks.length} {pl.tracks.length === 1 ? 'track' : 'tracks'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Saved Albums */}
      {(filter === 'all' || filter === 'albums') && (
        <section>
          <h2 className="text-base font-bold text-white mb-3">Saved Albums</h2>
          {savedAlbums.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center">
              <Disc3 className="w-8 h-8 text-white/25 mx-auto mb-2" />
              <p className="text-sm text-white/60">Albums you save from Search or Home will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {savedAlbums.map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => navigate({ view: 'album', albumId: al.id, album: al })}
                  className="text-left cursor-pointer group"
                >
                  <Artwork
                    src={al.artworkUrl}
                    alt={al.name}
                    className="w-full aspect-square group-hover:scale-[1.02] transition-transform"
                    rounded="lg"
                  />
                  <p className="mt-2 text-sm font-semibold text-white truncate">{al.name}</p>
                  <p className="text-xs text-white/50 truncate">{al.artists.map((a) => a.name).join(', ')}</p>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Followed Artists */}
      {(filter === 'all' || filter === 'artists') && (
        <section>
          <h2 className="text-base font-bold text-white mb-3">Artists</h2>
          {followedArtists.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center">
              <User className="w-8 h-8 text-white/25 mx-auto mb-2" />
              <p className="text-sm text-white/60">Follow artists to keep their discographies one tap away.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
              {followedArtists.map((artist) => (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() =>
                    navigate({ view: 'artist', artistId: artist.id, artistName: artist.name, artist })
                  }
                  className="text-center p-2 rounded-2xl hover:bg-white/[0.05] cursor-pointer"
                >
                  <Artwork
                    src={artist.artworkUrl}
                    alt={artist.name}
                    className="w-24 h-24 mx-auto"
                    rounded="full"
                    kind="artist"
                  />
                  <p className="mt-2 text-sm font-semibold text-white truncate">{artist.name}</p>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Quick shortcut footer for mobile discovery */}
      <div className="pt-2 flex flex-wrap gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => navigate({ view: 'equalizer' })}
          className="min-h-[42px] px-4 rounded-xl bg-white/[0.07] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
        >
          Equalizer
        </button>
        <button
          type="button"
          onClick={() => navigate({ view: 'extensions' })}
          className="min-h-[42px] px-4 rounded-xl bg-white/[0.07] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
        >
          <Radio className="w-3.5 h-3.5" /> Extensions
        </button>
        <button
          type="button"
          onClick={() => navigate({ view: 'recap' })}
          className="min-h-[42px] px-4 rounded-xl bg-white/[0.07] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" /> Listening Recap
        </button>
      </div>
    </div>
  );
};
