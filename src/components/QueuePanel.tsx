import React, { useMemo, useState } from 'react';
import {
  Heart,
  Pause,
  Play,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { formatTime, formatTotalDuration } from '../data/tracks';
import { Artwork } from './Artwork';

interface QueuePanelProps {
  allTracks: Track[];
  activePlaylistId: string;
  playlists: Playlist[];
  favoriteIds: string[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onSelectPlaylist: (playlistId: string) => void;
  onPlayTrack: (track: Track, playlistId: string) => void;
  onToggleFavorite: (trackId: string) => void;
  onRemoveFromPlaylist: (playlistId: string, trackId: string) => void;
  onDeleteLocalTrack: (trackId: string) => void;
  onImportFiles: (files: FileList) => void;
}

export function QueuePanel({
  allTracks,
  activePlaylistId,
  playlists,
  favoriteIds,
  currentTrackId,
  isPlaying,
  onSelectPlaylist,
  onPlayTrack,
  onToggleFavorite,
  onRemoveFromPlaylist,
  onDeleteLocalTrack,
  onImportFiles,
}: QueuePanelProps) {
  const [query, setQuery] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const activePlaylist = playlists.find((p) => p.id === activePlaylistId) ?? null;

  const baseTracks = useMemo(() => {
    if (activePlaylistId === 'all') return allTracks;
    if (activePlaylistId === 'favorites') {
      return allTracks.filter((t) => favoriteIds.includes(t.id));
    }
    if (activePlaylist) {
      return activePlaylist.trackIds
        .map((id) => allTracks.find((t) => t.id === id))
        .filter((t): t is Track => Boolean(t));
    }
    return allTracks;
  }, [activePlaylistId, activePlaylist, allTracks, favoriteIds]);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return baseTracks;
    return baseTracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
    );
  }, [baseTracks, query]);

  const totalRuntime = useMemo(
    () => baseTracks.reduce((sum, t) => sum + t.duration, 0),
    [baseTracks]
  );

  const activeTitle =
    activePlaylistId === 'all'
      ? 'All Tracks'
      : activePlaylistId === 'favorites'
        ? 'Favorites'
        : activePlaylist?.name ?? 'Queue';

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onImportFiles(e.dataTransfer.files);
    }
  };

  return (
    <section
      aria-label="Playlist queue"
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      className={`relative flex flex-col min-h-[540px] lg:h-[660px] rounded-xl bg-[#141417] border transition-colors duration-150 ${
        dragActive ? 'border-[#D9822B]' : 'border-white/8'
      }`}
    >
      {/* Header */}
      <div className="px-6 pt-5 pb-4 border-b border-white/8 space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[#F4F3EF] truncate">
            {activeTitle}
          </h2>
          <p className="text-xs font-mono tabular-nums text-[#9B9A94] whitespace-nowrap shrink-0">
            {baseTracks.length} {baseTracks.length === 1 ? 'track' : 'tracks'} ·{' '}
            {formatTotalDuration(totalRuntime)}
          </p>
        </div>

        {/* Playlist switcher tabs (interactive filter controls) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 cadence-scroll">
          <button
            type="button"
            onClick={() => onSelectPlaylist('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activePlaylistId === 'all'
                ? 'bg-[#F4F3EF] text-[#0E0E10]'
                : 'text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6'
            }`}
          >
            All Tracks
          </button>
          <button
            type="button"
            onClick={() => onSelectPlaylist('favorites')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activePlaylistId === 'favorites'
                ? 'bg-[#F4F3EF] text-[#0E0E10]'
                : 'text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6'
            }`}
          >
            Favorites
          </button>
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => onSelectPlaylist(pl.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activePlaylistId === pl.id
                  ? 'bg-[#F4F3EF] text-[#0E0E10]'
                  : 'text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6'
              }`}
            >
              {pl.name}
            </button>
          ))}
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9B9A94]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, artist, or genre"
            aria-label="Filter playlist"
            className="w-full h-10 pl-9 pr-8 rounded-lg bg-[#0E0E10] border border-white/8 text-sm text-[#F4F3EF] placeholder:text-[#6E6D68] focus:border-[#D9822B] focus:outline-none transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9B9A94] hover:text-[#F4F3EF]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-[28px_40px_1fr_auto_48px] items-center gap-3 px-6 py-2.5 border-b border-white/6 text-xs text-[#9B9A94]">
        <span className="text-center font-mono">#</span>
        <span />
        <span>Title</span>
        <span className="sr-only">Actions</span>
        <span className="text-right">Time</span>
      </div>

      {/* Track rows */}
      <div className="flex-1 overflow-y-auto cadence-scroll divide-y divide-white/5">
        {filteredTracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[240px] px-6 text-center">
            <p className="text-sm font-medium text-[#F4F3EF]">
              {query
                ? 'No matching tracks'
                : activePlaylistId === 'favorites'
                  ? 'No favorite tracks yet'
                  : 'This playlist is empty'}
            </p>
            <p className="mt-1.5 text-xs text-[#9B9A94] max-w-[260px]">
              {query
                ? 'Try a different title, artist, or genre.'
                : activePlaylistId === 'favorites'
                  ? 'Tap the heart on any song to save it here.'
                  : 'Add tracks from the Now Playing panel or Library.'}
            </p>
          </div>
        ) : (
          filteredTracks.map((track, idx) => {
            const isCurrent = track.id === currentTrackId;
            const isFav = favoriteIds.includes(track.id);
            const canRemoveFromCustom = activePlaylistId !== 'all' && activePlaylistId !== 'favorites';

            return (
              <div
                key={track.id}
                role="button"
                tabIndex={0}
                onClick={() => onPlayTrack(track, activePlaylistId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPlayTrack(track, activePlaylistId);
                  }
                }}
                aria-current={isCurrent ? 'true' : undefined}
                className={`group grid grid-cols-[28px_40px_1fr_auto_48px] items-center gap-3 px-6 py-3 cursor-pointer transition-colors duration-150 ${
                  isCurrent ? 'bg-white/[0.06]' : 'hover:bg-white/[0.035]'
                }`}
              >
                {/* Index / Active Equalizer / Hover Play */}
                <div className="flex items-center justify-center w-7 h-7">
                  {isCurrent && isPlaying ? (
                    <div className="flex items-end gap-[2px] h-3.5 group-hover:hidden" aria-hidden="true">
                      <span className="w-[3px] h-full rounded-full bg-[#D9822B] eq-bar-1" />
                      <span className="w-[3px] h-full rounded-full bg-[#D9822B] eq-bar-2" />
                      <span className="w-[3px] h-full rounded-full bg-[#D9822B] eq-bar-3" />
                    </div>
                  ) : (
                    <span
                      className={`font-mono text-xs tabular-nums group-hover:hidden ${
                        isCurrent ? 'text-[#D9822B]' : 'text-[#6E6D68]'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  )}
                  <span className="hidden group-hover:flex items-center justify-center text-[#F4F3EF]">
                    {isCurrent && isPlaying ? (
                      <Pause className="w-3.5 h-3.5" fill="currentColor" />
                    ) : (
                      <Play className="w-3.5 h-3.5 translate-x-[1px]" fill="currentColor" />
                    )}
                  </span>
                </div>

                {/* Thumbnail */}
                <Artwork
                  src={track.coverUrl}
                  alt={track.title}
                  accentHex={track.accentHex}
                  size="sm"
                  className="w-10 h-10 rounded-md ring-1 ring-white/10 shrink-0"
                />

                {/* Title & Artist */}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium truncate ${
                      isCurrent ? 'text-[#D9822B]' : 'text-[#F4F3EF]'
                    }`}
                  >
                    {track.title}
                  </p>
                  <p className="text-xs text-[#9B9A94] truncate">
                    {track.artist} · {track.genre}
                  </p>
                </div>

                {/* Row Actions */}
                <div
                  className="flex items-center gap-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track.id)}
                    aria-label={isFav ? `Unfavorite ${track.title}` : `Favorite ${track.title}`}
                    className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${
                      isFav
                        ? 'text-[#D9822B]'
                        : 'text-[#6E6D68] opacity-0 group-hover:opacity-100 hover:text-[#F4F3EF]'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                  </button>

                  {(canRemoveFromCustom || track.source === 'local') && (
                    <button
                      type="button"
                      onClick={() => {
                        if (canRemoveFromCustom) {
                          onRemoveFromPlaylist(activePlaylistId, track.id);
                        } else if (track.source === 'local') {
                          onDeleteLocalTrack(track.id);
                        }
                      }}
                      aria-label={
                        canRemoveFromCustom
                          ? `Remove ${track.title} from ${activeTitle}`
                          : `Delete ${track.title}`
                      }
                      className="h-8 w-8 rounded-full flex items-center justify-center text-[#6E6D68] opacity-0 group-hover:opacity-100 hover:text-[#F4F3EF] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Duration */}
                <span className="text-right font-mono text-xs tabular-nums text-[#9B9A94]">
                  {formatTime(track.duration)}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Subtle footer hint for local file drag & drop */}
      <div className="px-6 py-3 border-t border-white/8 flex items-center justify-between gap-3 text-xs text-[#9B9A94]">
        <span>Drop MP3, WAV, or OGG files anywhere here to add to queue</span>
        <span className="font-mono tabular-nums text-[#6E6D68] whitespace-nowrap shrink-0">
          Space · ← →
        </span>
      </div>

      {/* Drag overlay */}
      {dragActive && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 rounded-xl bg-[#0E0E10]/90 border-2 border-dashed border-[#D9822B]">
          <Upload className="w-7 h-7 text-[#D9822B]" />
          <p className="font-display text-base font-semibold text-[#F4F3EF]">
            Drop audio files to play
          </p>
          <p className="text-xs text-[#9B9A94]">Supports MP3, WAV, OGG, M4A, and FLAC</p>
        </div>
      )}
    </section>
  );
}
