import React, { useEffect, useState } from 'react';
import { Search as SearchIcon, X, Disc3 } from 'lucide-react';
import { BROWSE_CATEGORIES, searchCatalog, type CatalogSearchResults } from '../services/catalogApi';
import { useOrpheon } from '../context/OrpheonContext';
import { TrackRow } from '../components/TrackRow';
import { Artwork } from '../components/Artwork';

interface SearchScreenProps {
  initialQuery?: string;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({ initialQuery = '' }) => {
  const { navigate } = useOrpheon();
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<CatalogSearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'all' | 'tracks' | 'albums' | 'artists'>('all');

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setError(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      searchCatalog(trimmed)
        .then((res) => {
          if (!cancelled) setResults(res);
        })
        .catch(() => {
          if (!cancelled) setError('Could not reach the public catalog. Check your internet connection.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Search</h1>
        <p className="text-xs text-white/50 mt-1">
          Songs, albums, and artists from public catalogs (iTunes &amp; MusicBrainz)
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <SearchIcon className="w-5 h-5 text-white/45 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Artists, songs, or albums..."
          className="w-full min-h-[50px] pl-12 pr-11 rounded-2xl bg-white/[0.08] border border-white/10 text-[15px] text-white placeholder:text-white/40 focus:outline-none focus:border-white/30"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-white/55 hover:text-white cursor-pointer"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category Browse when input empty */}
      {!query.trim() && (
        <section>
          <h2 className="text-base font-bold text-white mb-3">Browse genres</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {BROWSE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setQuery(cat.query)}
                className="min-h-[92px] p-4 rounded-2xl border border-white/10 flex flex-col justify-between text-left hover:brightness-115 transition cursor-pointer"
                style={{ backgroundColor: cat.tint }}
              >
                <Disc3 className="w-5 h-5 text-white/50" />
                <span className="text-sm sm:text-base font-bold text-white">{cat.title}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Filter Tabs when searching */}
      {query.trim() && (
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/[0.07]">
          {(['all', 'tracks', 'albums', 'artists'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                tab === t ? 'bg-white text-black' : 'text-white/65 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-white/[0.05] animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/25 text-sm text-rose-200">
          {error}
        </div>
      )}

      {!loading && results && (
        <div className="space-y-8">
          {results.tracks.length === 0 && results.albums.length === 0 && results.artists.length === 0 && (
            <p className="py-12 text-center text-sm text-white/50">No matches found for &ldquo;{query}&rdquo;.</p>
          )}

          {(tab === 'all' || tab === 'artists') && results.artists.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-white mb-3">Artists</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
                {results.artists.slice(0, tab === 'all' ? 5 : 10).map((artist) => (
                  <button
                    key={artist.id}
                    type="button"
                    onClick={() =>
                      navigate({ view: 'artist', artistId: artist.id, artistName: artist.name, artist })
                    }
                    className="group text-center cursor-pointer p-2 rounded-2xl hover:bg-white/[0.05] transition"
                  >
                    <Artwork
                      src={artist.artworkUrl}
                      alt={artist.name}
                      className="w-24 h-24 sm:w-28 sm:h-28 mx-auto"
                      rounded="full"
                      kind="artist"
                    />
                    <p className="mt-2.5 text-sm font-semibold text-white truncate">{artist.name}</p>
                    <p className="text-xs text-white/45 truncate">{artist.genre || 'Artist'}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {(tab === 'all' || tab === 'tracks') && results.tracks.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-white mb-2">Songs</h2>
              <div className="divide-y divide-white/[0.05]">
                {results.tracks.slice(0, tab === 'all' ? 10 : 25).map((track) => (
                  <TrackRow key={track.id} track={track} queueContext={results.tracks} />
                ))}
              </div>
            </section>
          )}

          {(tab === 'all' || tab === 'albums') && results.albums.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-white mb-3">Albums</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {results.albums.map((album) => (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => navigate({ view: 'album', albumId: album.id, album })}
                    className="group text-left cursor-pointer"
                  >
                    <Artwork
                      src={album.artworkUrl}
                      alt={album.name}
                      className="w-full aspect-square group-hover:scale-[1.02] transition-transform"
                      rounded="lg"
                    />
                    <p className="mt-2 text-sm font-semibold text-white truncate">{album.name}</p>
                    <p className="text-xs text-white/50 truncate">
                      {album.artists.map((a) => a.name).join(', ')}
                      {album.releaseDate ? ` · ${album.releaseDate.slice(0, 4)}` : ''}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
