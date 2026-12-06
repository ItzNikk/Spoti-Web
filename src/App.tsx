/*
 * Orpheon Web — Web & iPhone PWA client derived from Myspoti / Orpheon
 * Origin: https://github.com/kota-zo/myspoti (GNU GPL-3.0)
 */
import React from 'react';
import {
  Home,
  Search,
  Radio,
  Library,
  Heart,
  FolderOpen,
  Sliders,
  Puzzle,
  BarChart3,
  Settings,
  ChevronLeft,
  WifiOff,
  ListMusic,
} from 'lucide-react';
import { OrpheonProvider, useOrpheon } from './context/OrpheonContext';
import { HomeScreen } from './screens/HomeScreen';
import { SearchScreen } from './screens/SearchScreen';
import { RadioScreen } from './screens/RadioScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { AlbumScreen, ArtistScreen, LikedSongsScreen, PlaylistScreen } from './screens/DetailScreens';
import { LocalFilesScreen } from './screens/LocalFilesScreen';
import { EqualizerScreen } from './screens/EqualizerScreen';
import { ExtensionsScreen } from './screens/ExtensionsScreen';
import { RecapScreen } from './screens/RecapScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { MiniPlayer } from './components/MiniPlayer';
import { PlayerOverlay } from './components/PlayerOverlay';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { MEDIA } from './assets/media';

const MOBILE_TABS = [
  { view: 'home', label: 'Home', icon: Home },
  { view: 'search', label: 'Search', icon: Search },
  { view: 'radio', label: 'Radio', icon: Radio },
  { view: 'library', label: 'Library', icon: Library },
] as const;

const DESKTOP_MAIN_NAV = [
  { view: 'home', label: 'Home', icon: Home },
  { view: 'search', label: 'Search', icon: Search },
  { view: 'radio', label: 'Live Radio', icon: Radio },
  { view: 'library', label: 'Your Library', icon: Library },
] as const;

const DESKTOP_TOOLS_NAV = [
  { view: 'liked', label: 'Liked Songs', icon: Heart },
  { view: 'localfiles', label: 'Local Files', icon: FolderOpen },
  { view: 'equalizer', label: 'Equalizer', icon: Sliders },
  { view: 'extensions', label: 'Extensions', icon: Puzzle },
  { view: 'recap', label: 'Your Recap', icon: BarChart3 },
  { view: 'settings', label: 'Settings', icon: Settings },
] as const;

const OrpheonShell: React.FC = () => {
  const {
    route,
    canGoBack,
    navigate,
    goBack,
    currentTrack,
    playlists,
    settings,
    toastMessage,
  } = useOrpheon();
  const isOnline = useOnlineStatus();

  const renderScreen = () => {
    switch (route.view) {
      case 'home':
        return <HomeScreen />;
      case 'search':
        return <SearchScreen initialQuery={route.initialQuery} />;
      case 'radio':
        return <RadioScreen />;
      case 'library':
        return <LibraryScreen />;
      case 'album':
        return <AlbumScreen albumId={route.albumId} initialAlbum={route.album} />;
      case 'artist':
        return (
          <ArtistScreen
            artistId={route.artistId}
            artistName={route.artistName}
            initialArtist={route.artist}
          />
        );
      case 'playlist':
        return <PlaylistScreen playlistId={route.playlistId} />;
      case 'liked':
        return <LikedSongsScreen />;
      case 'localfiles':
        return <LocalFilesScreen />;
      case 'equalizer':
        return <EqualizerScreen />;
      case 'extensions':
        return <ExtensionsScreen />;
      case 'recap':
        return <RecapScreen />;
      case 'settings':
        return <SettingsScreen />;
    }
  };

  return (
    <div
      className="min-h-screen text-white flex"
      style={{ backgroundColor: 'var(--orpheon-bg)' }}
    >
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex flex-col w-[260px] shrink-0 fixed top-0 left-0 bottom-0 border-r border-white/[0.08] bg-black/40 backdrop-blur-xl px-4 py-5 overflow-y-auto no-scrollbar z-30">
        <button
          type="button"
          onClick={() => navigate({ view: 'home' })}
          className="flex items-center gap-3 px-2 mb-6 text-left cursor-pointer shrink-0"
        >
          <img
            src={MEDIA.appIcon}
            alt="Orpheon"
            className="w-9 h-9 rounded-xl object-cover border border-white/15"
          />
          <span className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
            Orpheon
          </span>
        </button>

        <nav className="space-y-1" aria-label="Primary navigation">
          {DESKTOP_MAIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = route.view === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => navigate({ view: item.view })}
                className={`w-full min-h-[42px] px-3 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-white/[0.11] text-white' : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Icon
                  className="w-[18px] h-[18px] shrink-0"
                  style={active ? { color: 'var(--orpheon-accent)' } : undefined}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="my-4 border-t border-white/[0.07]" />

        <nav className="space-y-1" aria-label="Library and audio tools">
          {DESKTOP_TOOLS_NAV.map((item) => {
            const Icon = item.icon;
            const active = route.view === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => navigate({ view: item.view })}
                className={`w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-white/[0.11] text-white' : 'text-white/55 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Icon
                  className="w-[17px] h-[17px] shrink-0"
                  style={active ? { color: 'var(--orpheon-accent)' } : undefined}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {playlists.length > 0 && (
          <>
            <div className="my-4 border-t border-white/[0.07]" />
            <div className="space-y-1 flex-1 min-h-0">
              <p className="px-3 text-xs font-medium text-white/40 mb-1">Playlists</p>
              {playlists.slice(0, 8).map((pl) => {
                const active = route.view === 'playlist' && route.playlistId === pl.id;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => navigate({ view: 'playlist', playlistId: pl.id })}
                    className={`w-full min-h-[36px] px-3 rounded-lg flex items-center gap-2.5 text-xs font-medium truncate transition-colors cursor-pointer ${
                      active ? 'bg-white/10 text-white' : 'text-white/55 hover:text-white'
                    }`}
                  >
                    <ListMusic className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{pl.name}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        <div className={`pt-4 mt-auto ${currentTrack ? 'pb-20' : 'pb-2'}`}>
          <PWAInstallButton compact alwaysShowGuideOption />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 lg:pl-[260px] flex flex-col min-h-screen">
        {/* Compact Mobile Top App Bar (<= 56px height) */}
        <header
          className={`lg:hidden sticky top-0 z-30 h-[54px] px-4 flex items-center justify-between gap-3 border-b border-white/[0.08] ${
            settings.look === 'immersive'
              ? 'bg-black/80 backdrop-blur-xl'
              : 'bg-[#121212]/95'
          }`}
          style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {canGoBack ? (
              <button
                type="button"
                onClick={goBack}
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center text-white cursor-pointer"
                aria-label="Go back"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            ) : (
              <img
                src={MEDIA.appIcon}
                alt="Orpheon"
                className="w-7 h-7 rounded-lg object-cover border border-white/15 shrink-0"
              />
            )}
            <span className="font-display text-base font-extrabold tracking-tight text-white truncate whitespace-nowrap">
              Orpheon
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => navigate({ view: 'settings' })}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Desktop Back Bar for Nested Pages */}
        {canGoBack && (
          <div className="hidden lg:flex items-center px-8 pt-5">
            <button
              type="button"
              onClick={goBack}
              className="min-h-[36px] px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          </div>
        )}

        {/* Active Screen Viewport */}
        <main
          className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 lg:pt-7 ${
            currentTrack ? 'pb-[148px] lg:pb-[116px]' : 'pb-[84px] lg:pb-12'
          }`}
        >
          {renderScreen()}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (4 primary tabs) */}
      <nav
        aria-label="Mobile navigation"
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.09] safe-bottom ${
          settings.look === 'immersive'
            ? 'bg-[#0E0E13]/92 backdrop-blur-2xl'
            : 'bg-[#141416]'
        }`}
      >
        <div className="grid grid-cols-4 h-[56px] items-center">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = route.view === tab.view;
            return (
              <button
                key={tab.view}
                type="button"
                onClick={() => navigate({ view: tab.view })}
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                style={{ color: active ? 'var(--orpheon-accent)' : 'rgba(255,255,255,0.55)' }}
              >
                <Icon className="w-[21px] h-[21px]" />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Persistent Mini-Player & Desktop Dock */}
      <MiniPlayer />

      {/* Full-Screen Immersive Player + Lyrics + Queue */}
      <PlayerOverlay />

      {/* Add to Playlist Modal */}
      <AddToPlaylistModal />

      {/* Offline Connectivity Notice */}
      {!isOnline && (
        <div className="fixed top-16 lg:top-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600/95 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline mode · Local files remain playable</span>
        </div>
      )}

      {/* Subtle Action Toast */}
      {toastMessage && (
        <div className="fixed bottom-36 lg:bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#24242C] border border-white/15 text-xs font-semibold text-white shadow-2xl whitespace-nowrap">
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <OrpheonProvider>
    <OrpheonShell />
  </OrpheonProvider>
);

export default App;
