import React, { useEffect, useMemo, useState } from 'react';
import { Play, Shuffle, Heart, Trash2, ArrowUpDown, Disc3 } from 'lucide-react';
import type { Album, Artist, Track } from '../types/models';
import { lookupAlbum, lookupArtist, searchMusicBrainzArtistBio } from '../services/catalogApi';
import { useOrpheon } from '../context/OrpheonContext';
import { Artwork } from '../components/Artwork';
import { TrackRow } from '../components/TrackRow';

export const AlbumScreen: React.FC<{ albumId: string; initialAlbum?: Album }> = ({
  albumId,
  initialAlbum,
}) => {
  const { playTrack, isAlbumSaved, toggleSaveAlbum, navigate, toggleShuffle } = useOrpheon();
  const [album, setAlbum] = useState<Album | null>(initialAlbum || null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    lookupAlbum(albumId)
      .then((res) => {
        if (!active) return;
        if (res.album) setAlbum(res.album);
        setTracks(res.tracks);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [albumId]);

  const saved = album ? isAlbumSaved(album.id) : false;

  const playAll = (shuffled = false) => {
    if (tracks.length === 0) return;
    if (shuffled) {
      const idx = Math.floor(Math.random() * tracks.length);
      toggleShuffle();
      playTrack(tracks[idx], tracks);
    } else {
      playTrack(tracks[0], tracks);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6">
        <Artwork
          src={album?.artworkUrl}
          alt={album?.name || 'Album'}
          className="w-48 h-48 sm:w-56 sm:h-56 shadow-2xl"
          rounded="lg"
        />
        <div className="flex-1 min-w-0 text-center sm:text-left">
          <p className="text-xs font-medium text-white/55">
            Album {album?.genre ? `· ${album.genre}` : ''} {album?.releaseDate ? `· ${album.releaseDate.slice(0, 4)}` : ''}
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-extrabold text-white">
            {album?.name || 'Loading album...'}
          </h1>
          {album?.artists[0] && (
            <button
              type="button"
              onClick={() =>
                navigate({
                  view: 'artist',
                  artistId: album.artists[0].id,
                  artistName: album.artists[0].name,
                })
              }
              className="mt-2 text-sm font-semibold text-white/80 hover:text-white hover:underline cursor-pointer"
            >
              {album.artists.map((a) => a.name).join(', ')}
            </button>
          )}
          <p className="mt-1 text-xs text-white/45 font-mono-num">
            {tracks.length || album?.trackCount || 0} tracks
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <button
              type="button"
              disabled={tracks.length === 0}
              onClick={() => playAll(false)}
              className="min-h-[44px] px-6 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              style={{ backgroundColor: 'var(--orpheon-accent)' }}
            >
              <Play className="w-4 h-4 fill-white" />
              Play
            </button>
            <button
              type="button"
              disabled={tracks.length === 0}
              onClick={() => playAll(true)}
              className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white bg-white/10 hover:bg-white/15 inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              Shuffle
            </button>
            {album && (
              <button
                type="button"
                onClick={() => toggleSaveAlbum(album)}
                className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white bg-white/10 hover:bg-white/15 inline-flex items-center gap-2 cursor-pointer"
              >
                <Heart
                  className="w-4 h-4"
                  style={saved ? { color: 'var(--orpheon-accent)', fill: 'var(--orpheon-accent)' } : undefined}
                />
                {saved ? 'Saved' : 'Save'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tracklist */}
      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-white/[0.05] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-white/[0.05]">
          {tracks.map((track, idx) => (
            <TrackRow key={track.id} track={track} index={idx} showArtwork={false} queueContext={tracks} />
          ))}
        </div>
      )}

      {album?.copyright && (
        <p className="text-xs text-white/35 pt-4 border-t border-white/[0.06]">{album.copyright}</p>
      )}
    </div>
  );
};

export const ArtistScreen: React.FC<{ artistId: string; artistName: string; initialArtist?: Artist }> = ({
  artistId,
  artistName,
  initialArtist,
}) => {
  const { playTrack, isArtistFollowed, toggleFollowArtist, navigate } = useOrpheon();
  const [artist, setArtist] = useState<Artist | null>(initialArtist || null);
  const [topTracks, setTopTracks] = useState<Track[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [bio, setBio] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([lookupArtist(artistId, artistName), searchMusicBrainzArtistBio(artistName)])
      .then(([res, mbBio]) => {
        if (!active) return;
        setArtist(res.artist);
        setTopTracks(res.topTracks);
        setAlbums(res.albums);
        setBio(mbBio);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [artistId, artistName]);

  const followed = artist ? isArtistFollowed(artist.id) : false;

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6">
        <Artwork
          src={artist?.artworkUrl}
          alt={artist?.name || artistName}
          className="w-40 h-40 sm:w-48 sm:h-48 shadow-2xl"
          rounded="full"
          kind="artist"
        />
        <div className="flex-1 min-w-0 text-center sm:text-left">
          <p className="text-xs text-white/55">Artist {artist?.genre ? `· ${artist.genre}` : ''}</p>
          <h1 className="mt-1 text-3xl sm:text-5xl font-extrabold text-white">
            {artist?.name || artistName}
          </h1>
          {bio && <p className="mt-2 text-sm text-white/65 max-w-2xl">{bio}</p>}

          <div className="mt-5 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <button
              type="button"
              disabled={topTracks.length === 0}
              onClick={() => topTracks[0] && playTrack(topTracks[0], topTracks)}
              className="min-h-[44px] px-6 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              style={{ backgroundColor: 'var(--orpheon-accent)' }}
            >
              <Play className="w-4 h-4 fill-white" />
              Play Top Songs
            </button>
            {artist && (
              <button
                type="button"
                onClick={() => toggleFollowArtist(artist)}
                className="min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white bg-white/10 hover:bg-white/15 cursor-pointer"
              >
                {followed ? 'Following' : 'Follow'}
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-white/[0.05] animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {topTracks.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-white mb-2">Popular Tracks</h2>
              <div className="divide-y divide-white/[0.05]">
                {topTracks.slice(0, 10).map((t) => (
                  <TrackRow key={t.id} track={t} queueContext={topTracks} />
                ))}
              </div>
            </section>
          )}

          {albums.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-white mb-3">Discography</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {albums.map((al) => (
                  <button
                    key={al.id}
                    type="button"
                    onClick={() => navigate({ view: 'album', albumId: al.id, album: al })}
                    className="text-left group cursor-pointer"
                  >
                    <Artwork
                      src={al.artworkUrl}
                      alt={al.name}
                      className="w-full aspect-square group-hover:scale-[1.02] transition-transform"
                      rounded="lg"
                    />
                    <p className="mt-2 text-sm font-semibold text-white truncate">{al.name}</p>
                    <p className="text-xs text-white/50 font-mono-num">
                      {al.releaseDate?.slice(0, 4) || 'Release'} · {al.trackCount} tracks
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export const PlaylistScreen: React.FC<{ playlistId: string }> = ({ playlistId }) => {
  const { playlists, playTrack, removeTrackFromPlaylist, deletePlaylist, goBack } = useOrpheon();
  const [sortBy, setSortBy] = useState<'custom' | 'title' | 'artist' | 'duration'>('custom');

  const playlist = playlists.find((p) => p.id === playlistId);

  const sortedTracks = useMemo(() => {
    if (!playlist) return [];
    const copy = [...playlist.tracks];
    if (sortBy === 'title') copy.sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'artist')
      copy.sort((a, b) => (a.artists[0]?.name || '').localeCompare(b.artists[0]?.name || ''));
    if (sortBy === 'duration') copy.sort((a, b) => a.durationMs - b.durationMs);
    return copy;
  }, [playlist, sortBy]);

  if (!playlist) {
    return (
      <div className="py-16 text-center">
        <p className="text-base font-semibold text-white">Playlist not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6">
        <Artwork
          src={playlist.artworkUrl || playlist.tracks[0]?.artworkUrl}
          alt={playlist.name}
          className="w-44 h-44 sm:w-52 sm:h-52 shadow-2xl"
          rounded="lg"
        />
        <div className="flex-1 min-w-0 text-center sm:text-left">
          <p className="text-xs text-white/55">Playlist</p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-extrabold text-white">{playlist.name}</h1>
          {playlist.description && <p className="mt-1 text-sm text-white/60">{playlist.description}</p>}
          <p className="mt-1 text-xs text-white/45 font-mono-num">
            {playlist.tracks.length} {playlist.tracks.length === 1 ? 'track' : 'tracks'}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <button
              type="button"
              disabled={sortedTracks.length === 0}
              onClick={() => sortedTracks[0] && playTrack(sortedTracks[0], sortedTracks)}
              className="min-h-[44px] px-6 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              style={{ backgroundColor: 'var(--orpheon-accent)' }}
            >
              <Play className="w-4 h-4 fill-white" />
              Play
            </button>

            <button
              type="button"
              onClick={() => {
                const order: Array<'custom' | 'title' | 'artist' | 'duration'> = [
                  'custom',
                  'title',
                  'artist',
                  'duration',
                ];
                setSortBy(order[(order.indexOf(sortBy) + 1) % order.length]);
              }}
              className="min-h-[44px] px-4 rounded-xl text-xs font-semibold text-white bg-white/10 hover:bg-white/15 inline-flex items-center gap-2 cursor-pointer capitalize"
            >
              <ArrowUpDown className="w-4 h-4" />
              Sort: {sortBy}
            </button>

            <button
              type="button"
              onClick={() => {
                deletePlaylist(playlist.id);
                goBack();
              }}
              className="min-h-[44px] px-4 rounded-xl text-xs font-semibold text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>
      </div>

      {sortedTracks.length === 0 ? (
        <div className="py-12 text-center rounded-2xl bg-white/[0.03] border border-white/[0.06]">
          <Disc3 className="w-9 h-9 text-white/25 mx-auto mb-2" />
          <p className="text-sm text-white/60">This playlist is empty. Tap + on any song to add it here.</p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.05]">
          {sortedTracks.map((t) => (
            <TrackRow
              key={t.id}
              track={t}
              queueContext={sortedTracks}
              onRemove={() => removeTrackFromPlaylist(playlist.id, t.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const LikedSongsScreen: React.FC = () => {
  const { likedTracks, playTrack } = useOrpheon();

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6">
        <div
          className="w-44 h-44 rounded-3xl flex items-center justify-center shadow-2xl shrink-0"
          style={{ background: 'linear-gradient(135deg, var(--orpheon-accent), #2b1025)' }}
        >
          <Heart className="w-16 h-16 text-white fill-white" />
        </div>
        <div className="text-center sm:text-left">
          <p className="text-xs text-white/55">Collection</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold text-white">Liked Songs</h1>
          <p className="mt-1 text-xs text-white/50 font-mono-num">{likedTracks.length} saved tracks</p>
          <button
            type="button"
            disabled={likedTracks.length === 0}
            onClick={() => likedTracks[0] && playTrack(likedTracks[0], likedTracks)}
            className="mt-5 min-h-[44px] px-6 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer"
            style={{ backgroundColor: 'var(--orpheon-accent)' }}
          >
            <Play className="w-4 h-4 fill-white" />
            Play Liked Songs
          </button>
        </div>
      </div>

      {likedTracks.length === 0 ? (
        <p className="py-12 text-center text-sm text-white/50">
          Tap the heart icon on any track to save it here.
        </p>
      ) : (
        <div className="divide-y divide-white/[0.05]">
          {likedTracks.map((t) => (
            <TrackRow key={t.id} track={t} queueContext={likedTracks} />
          ))}
        </div>
      )}
    </div>
  );
};
