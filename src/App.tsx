/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { AudioEngine } from './audio/audioEngine';
import { BUILTIN_TRACKS, DEFAULT_PLAYLISTS } from './data/tracks';
import type { AppView, Playlist, RepeatMode, Track } from './types/music';
import { NowPlayingPanel } from './components/NowPlayingPanel';
import { QueuePanel } from './components/QueuePanel';
import { PlaylistsView } from './components/PlaylistsView';
import { LibraryView } from './components/LibraryView';
import { MiniPlayerBar } from './components/MiniPlayerBar';

const STORAGE_KEY = 'cadence_player_state_v1';

interface PersistedState {
  playlists: Playlist[];
  favoriteIds: string[];
  volume: number;
  autoplay: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  playbackRate: number;
}

function loadPersisted(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

function buildLocalWaveform(seedText: string): number[] {
  let s = 0;
  for (let i = 0; i < seedText.length; i++) {
    s = (s * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  const bars: number[] = [];
  for (let i = 0; i < 68; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const t = i / 67;
    const env = 0.4 + 0.6 * Math.sin(t * Math.PI);
    bars.push(Number(Math.max(0.18, Math.min(1, ((s / 4294967296) * 0.78 + 0.22) * env)).toFixed(3)));
  }
  return bars;
}

export default function App() {
  const initial = useMemo(() => loadPersisted(), []);

  const [view, setView] = useState<AppView>('player');
  const [localTracks, setLocalTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>(
    initial.playlists && initial.playlists.length > 0 ? initial.playlists : DEFAULT_PLAYLISTS
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(
    Array.isArray(initial.favoriteIds) ? initial.favoriteIds : ['amber-horizon', 'glass-harbor']
  );

  const [activePlaylistId, setActivePlaylistId] = useState<string>('all');
  const [currentTrackId, setCurrentTrackId] = useState<string>(BUILTIN_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(BUILTIN_TRACKS[0].duration);

  const [volume, setVolume] = useState(
    typeof initial.volume === 'number' ? Math.max(0, Math.min(1, initial.volume)) : 0.72
  );
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(Boolean(initial.shuffle));
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(initial.repeatMode ?? 'all');
  const [autoplay, setAutoplay] = useState(
    typeof initial.autoplay === 'boolean' ? initial.autoplay : true
  );
  const [playbackRate, setPlaybackRate] = useState(
    typeof initial.playbackRate === 'number' ? initial.playbackRate : 1
  );

  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const engineRef = useRef<AudioEngine | null>(null);
  const localUrlsRef = useRef<string[]>([]);

  const allTracks = useMemo(() => [...localTracks, ...BUILTIN_TRACKS], [localTracks]);

  const activeQueue = useMemo(() => {
    if (activePlaylistId === 'all') return allTracks;
    if (activePlaylistId === 'favorites') {
      return allTracks.filter((t) => favoriteIds.includes(t.id));
    }
    const pl = playlists.find((p) => p.id === activePlaylistId);
    if (!pl) return allTracks;
    const list = pl.trackIds
      .map((id) => allTracks.find((t) => t.id === id))
      .filter((t): t is Track => Boolean(t));
    return list.length > 0 ? list : allTracks;
  }, [activePlaylistId, allTracks, favoriteIds, playlists]);

  const currentTrack = useMemo(
    () => allTracks.find((t) => t.id === currentTrackId) ?? allTracks[0] ?? null,
    [allTracks, currentTrackId]
  );

  // Latest-ref pattern so AudioEngine callbacks never suffer stale closures
  const stateRef = useRef({
    activeQueue,
    currentTrack,
    shuffle,
    repeatMode,
    autoplay,
    volume,
    muted,
    isPlaying,
  });
  stateRef.current = {
    activeQueue,
    currentTrack,
    shuffle,
    repeatMode,
    autoplay,
    volume,
    muted,
    isPlaying,
  };

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [notice]);

  const advanceTrack = useCallback((direction: 1 | -1, triggeredByEnd: boolean) => {
    const { activeQueue: queue, currentTrack: curr, shuffle: shuf, repeatMode: rep, autoplay: auto } =
      stateRef.current;
    if (queue.length === 0) return;

    const currentIdx = curr ? queue.findIndex((t) => t.id === curr.id) : -1;

    if (triggeredByEnd) {
      if (rep === 'one' && curr) {
        engineRef.current?.loadTrack(curr, true, 0);
        setCurrentTime(0);
        setIsPlaying(true);
        return;
      }
      if (!auto) {
        setIsPlaying(false);
        setCurrentTime(0);
        return;
      }
    }

    let nextIdx = 0;
    if (shuf && queue.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * queue.length);
      } while (nextIdx === currentIdx);
    } else if (direction === 1) {
      if (currentIdx === queue.length - 1) {
        if (triggeredByEnd && rep === 'off') {
          setIsPlaying(false);
          setCurrentTime(0);
          return;
        }
        nextIdx = 0;
      } else {
        nextIdx = currentIdx + 1;
      }
    } else {
      nextIdx = currentIdx <= 0 ? queue.length - 1 : currentIdx - 1;
    }

    const next = queue[nextIdx];
    if (next) {
      setCurrentTrackId(next.id);
      setCurrentTime(0);
      setDuration(next.duration);
      setIsPlaying(true);
      engineRef.current?.loadTrack(next, true, 0);
    }
  }, []);

  // Initialize AudioEngine once
  useEffect(() => {
    const engine = new AudioEngine({
      onTimeUpdate: (time, dur) => {
        setCurrentTime(time);
        if (Number.isFinite(dur) && dur > 0) {
          setDuration(dur);
        }
      },
      onEnded: () => {
        advanceTrack(1, true);
      },
    });
    engineRef.current = engine;
    engine.loadTrack(BUILTIN_TRACKS[0], false, 0);

    const createdUrls = localUrlsRef.current;
    return () => {
      engine.destroy();
      engineRef.current = null;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [advanceTrack]);

  // Keep engine volume / rate synced
  useEffect(() => {
    engineRef.current?.setVolume(volume, muted);
  }, [volume, muted]);

  useEffect(() => {
    engineRef.current?.setPlaybackRate(playbackRate);
  }, [playbackRate]);

  // Persist user preferences and playlists
  useEffect(() => {
    try {
      const payload: PersistedState = {
        playlists,
        favoriteIds,
        volume,
        autoplay,
        shuffle,
        repeatMode,
        playbackRate,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [playlists, favoriteIds, volume, autoplay, shuffle, repeatMode, playbackRate]);

  const handleTogglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || !currentTrack) return;
    if (isPlaying) {
      engine.pause();
      setIsPlaying(false);
    } else {
      engine.play();
      setIsPlaying(true);
    }
  }, [isPlaying, currentTrack]);

  const handlePlayTrack = useCallback(
    (track: Track, playlistId?: string) => {
      if (playlistId) {
        setActivePlaylistId(playlistId);
      }
      if (track.id === currentTrackId) {
        handleTogglePlay();
        return;
      }
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.duration);
      setIsPlaying(true);
      engineRef.current?.loadTrack(track, true, 0);
    },
    [currentTrackId, handleTogglePlay]
  );

  const handlePrev = useCallback(() => {
    if (currentTime > 3) {
      engineRef.current?.seek(0);
      setCurrentTime(0);
      return;
    }
    advanceTrack(-1, false);
  }, [currentTime, advanceTrack]);

  const handleNext = useCallback(() => {
    advanceTrack(1, false);
  }, [advanceTrack]);

  const handleSeek = useCallback((time: number) => {
    engineRef.current?.seek(time);
    setCurrentTime(time);
  }, []);

  const handleVolumeChange = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolume(clamped);
    if (clamped > 0 && muted) setMuted(false);
    if (clamped === 0) setMuted(true);
  }, [muted]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => !prev);
  }, []);

  const handleCycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const handleToggleFavorite = useCallback((trackId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId]
    );
  }, []);

  const handleCreatePlaylist = useCallback(
    (name: string, description: string) => {
      const id = `pl-${Date.now()}`;
      setPlaylists((prev) => [
        ...prev,
        { id, name, description, trackIds: [], createdAt: Date.now() },
      ]);
      showNotice(`Created playlist “${name}”`);
      return id;
    },
    [showNotice]
  );

  const handleDeletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      if (activePlaylistId === playlistId) {
        setActivePlaylistId('all');
      }
      showNotice('Playlist deleted');
    },
    [activePlaylistId, showNotice]
  );

  const handleToggleTrackInPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const exists = pl.trackIds.includes(trackId);
        return {
          ...pl,
          trackIds: exists ? pl.trackIds.filter((id) => id !== trackId) : [...pl.trackIds, trackId],
        };
      })
    );
  }, []);

  const handlePlayPlaylist = useCallback(
    (playlistId: string, firstTrackId?: string) => {
      setActivePlaylistId(playlistId);
      const target = firstTrackId ? allTracks.find((t) => t.id === firstTrackId) : undefined;
      if (target) {
        setCurrentTrackId(target.id);
        setCurrentTime(0);
        setDuration(target.duration);
        setIsPlaying(true);
        engineRef.current?.loadTrack(target, true, 0);
        setView('player');
      }
    },
    [allTracks]
  );

  const handleImportFiles = useCallback(
    (files: FileList) => {
      const accepted = Array.from(files).filter(
        (f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(f.name)
      );
      if (accepted.length === 0) {
        showNotice('Please select an audio file (MP3, WAV, OGG, M4A, or FLAC).');
        return;
      }

      accepted.forEach((file, index) => {
        const objectUrl = URL.createObjectURL(file);
        localUrlsRef.current.push(objectUrl);

        const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');
        const parts = baseName.split(' - ');
        const artist = parts.length >= 2 ? parts[0].trim() : 'Local Import';
        const title = parts.length >= 2 ? parts.slice(1).join(' - ').trim() : baseName.trim();
        const id = `local-${Date.now()}-${index}`;

        const probe = new Audio();
        probe.preload = 'metadata';
        probe.src = objectUrl;

        const finalize = (dur: number) => {
          const safeDur = Number.isFinite(dur) && dur > 0 ? dur : 180;
          const newTrack: Track = {
            id,
            title: title || 'Untitled Track',
            artist: artist || 'Local Import',
            album: 'Imported Audio',
            year: new Date().getFullYear(),
            genre: 'Local',
            duration: safeDur,
            bpm: 0,
            keySignature: '—',
            coverUrl: '',
            accentHex: '#D9822B',
            waveform: buildLocalWaveform(file.name),
            source: 'local',
            objectUrl,
            fileName: file.name,
          };
          setLocalTracks((prev) => [newTrack, ...prev]);
          if (index === 0) {
            setCurrentTrackId(newTrack.id);
            setCurrentTime(0);
            setDuration(safeDur);
            setIsPlaying(true);
            engineRef.current?.loadTrack(newTrack, true, 0);
            setActivePlaylistId('all');
            setView('player');
          }
        };

        probe.addEventListener('loadedmetadata', () => finalize(probe.duration), { once: true });
        probe.addEventListener('error', () => finalize(180), { once: true });
      });

      showNotice(
        accepted.length === 1
          ? `Added “${accepted[0].name}”`
          : `Added ${accepted.length} audio files`
      );
    },
    [showNotice]
  );

  const handleDeleteLocalTrack = useCallback(
    (trackId: string) => {
      const target = localTracks.find((t) => t.id === trackId);
      if (target?.objectUrl) {
        URL.revokeObjectURL(target.objectUrl);
      }
      setLocalTracks((prev) => prev.filter((t) => t.id !== trackId));
      setFavoriteIds((prev) => prev.filter((id) => id !== trackId));
      setPlaylists((prev) =>
        prev.map((pl) => ({ ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }))
      );
      if (currentTrackId === trackId) {
        const fallback = BUILTIN_TRACKS[0];
        setCurrentTrackId(fallback.id);
        setCurrentTime(0);
        setDuration(fallback.duration);
        setIsPlaying(false);
        engineRef.current?.loadTrack(fallback, false, 0);
      }
      showNotice('Removed imported track');
    },
    [localTracks, currentTrackId, showNotice]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSeek(Math.min(duration, currentTime + 5));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, currentTime - 5));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleVolumeChange(volume + 0.05);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleVolumeChange(volume - 0.05);
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      } else if (e.key.toLowerCase() === 'n') {
        handleNext();
      } else if (e.key.toLowerCase() === 'p') {
        handlePrev();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleTogglePlay,
    handleSeek,
    handleVolumeChange,
    handleToggleMute,
    handleNext,
    handlePrev,
    duration,
    currentTime,
    volume,
  ]);

  const getAnalyser = useCallback(() => engineRef.current?.getAnalyser() ?? null, []);

  return (
    <div className="min-h-screen bg-[#0E0E10] text-[#F4F3EF] flex flex-col">
      {/* Hidden file input for local audio import */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
        multiple
        className="hidden"
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          if (e.target.files && e.target.files.length > 0) {
            handleImportFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#0E0E10]/90 backdrop-blur-md border-b border-white/8">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setView('player')}
            className="font-display text-lg font-bold tracking-tight text-[#F4F3EF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cadence
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav aria-label="Primary navigation" className="flex items-center gap-6 sm:gap-8 text-sm">
            {(
              [
                { id: 'player', label: 'Now Playing' },
                { id: 'playlists', label: 'Playlists' },
                { id: 'library', label: 'Library' },
              ] as const
            ).map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-[#F4F3EF] font-medium' : 'text-[#9B9A94] hover:text-[#F4F3EF]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[18px] h-[2px] bg-[#D9822B]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F4F3EF] text-[#0E0E10] text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Import Audio</span>
              <span className="sm:hidden">Import</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main
        className={`flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 lg:py-12 ${
          view !== 'player' ? 'pb-28' : ''
        }`}
      >
        {view === 'player' && (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] gap-10 lg:gap-14 items-start">
            <NowPlayingPanel
              track={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              volume={volume}
              muted={muted}
              shuffle={shuffle}
              repeatMode={repeatMode}
              autoplay={autoplay}
              playbackRate={playbackRate}
              isFavorite={currentTrack ? favoriteIds.includes(currentTrack.id) : false}
              playlists={playlists}
              getAnalyser={getAnalyser}
              onTogglePlay={handleTogglePlay}
              onPrev={handlePrev}
              onNext={handleNext}
              onSeek={handleSeek}
              onVolumeChange={handleVolumeChange}
              onToggleMute={handleToggleMute}
              onToggleShuffle={() => setShuffle((s) => !s)}
              onCycleRepeat={handleCycleRepeat}
              onToggleAutoplay={() => setAutoplay((a) => !a)}
              onPlaybackRateChange={setPlaybackRate}
              onToggleFavorite={handleToggleFavorite}
              onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
            />

            <QueuePanel
              allTracks={allTracks}
              activePlaylistId={activePlaylistId}
              playlists={playlists}
              favoriteIds={favoriteIds}
              currentTrackId={currentTrack?.id ?? null}
              isPlaying={isPlaying}
              onSelectPlaylist={setActivePlaylistId}
              onPlayTrack={handlePlayTrack}
              onToggleFavorite={handleToggleFavorite}
              onRemoveFromPlaylist={handleToggleTrackInPlaylist}
              onDeleteLocalTrack={handleDeleteLocalTrack}
              onImportFiles={handleImportFiles}
            />
          </div>
        )}

        {view === 'playlists' && (
          <PlaylistsView
            allTracks={allTracks}
            playlists={playlists}
            favoriteIds={favoriteIds}
            currentTrackId={currentTrack?.id ?? null}
            onCreatePlaylist={handleCreatePlaylist}
            onDeletePlaylist={handleDeletePlaylist}
            onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
            onPlayPlaylist={handlePlayPlaylist}
          />
        )}

        {view === 'library' && (
          <LibraryView
            tracks={allTracks}
            favoriteIds={favoriteIds}
            currentTrackId={currentTrack?.id ?? null}
            isPlaying={isPlaying}
            onPlayTrack={(track) => {
              handlePlayTrack(track, 'all');
            }}
            onToggleFavorite={handleToggleFavorite}
          />
        )}
      </main>

      {/* Persistent Mini-Player when away from Now Playing view */}
      {view !== 'player' && currentTrack && (
        <MiniPlayerBar
          track={currentTrack}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          muted={muted}
          volume={volume}
          onOpenPlayer={() => setView('player')}
          onTogglePlay={handleTogglePlay}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={handleSeek}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Subtle transient confirmation toast */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#1E1E22] border border-white/12 text-xs font-medium text-[#F4F3EF] shadow-[0_12px_32px_rgba(0,0,0,0.6)]"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
