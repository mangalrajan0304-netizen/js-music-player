import React, { useState } from 'react';
import { Check, Play, Plus, Trash2 } from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { formatTime, formatTotalDuration } from '../data/tracks';
import { Artwork } from './Artwork';

interface PlaylistsViewProps {
  allTracks: Track[];
  playlists: Playlist[];
  favoriteIds: string[];
  currentTrackId: string | null;
  onCreatePlaylist: (name: string, description: string) => string;
  onDeletePlaylist: (playlistId: string) => void;
  onToggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
  onPlayPlaylist: (playlistId: string, firstTrackId?: string) => void;
}

export function PlaylistsView({
  allTracks,
  playlists,
  favoriteIds,
  currentTrackId,
  onCreatePlaylist,
  onDeletePlaylist,
  onToggleTrackInPlaylist,
  onPlayPlaylist,
}: PlaylistsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(playlists[0]?.id ?? 'favorites');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const newId = onCreatePlaylist(trimmed, description.trim());
    setSelectedId(newId);
    setName('');
    setDescription('');
    setCreating(false);
  };

  const selectedPlaylist = playlists.find((p) => p.id === selectedId) ?? null;
  const isFavorites = selectedId === 'favorites';

  const selectedTracks = isFavorites
    ? allTracks.filter((t) => favoriteIds.includes(t.id))
    : selectedPlaylist
      ? selectedPlaylist.trackIds
          .map((id) => allTracks.find((t) => t.id === id))
          .filter((t): t is Track => Boolean(t))
      : [];

  const totalDur = selectedTracks.reduce((s, t) => s + t.duration, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-8 items-start">
      {/* Left column: playlist directory + create form */}
      <aside className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-semibold text-[#F4F3EF]">Playlists</h1>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F3EF] text-[#0E0E10] text-xs font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
        </div>

        {creating && (
          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-xl bg-[#161619] border border-white/10 space-y-3"
          >
            <div>
              <label htmlFor="playlist-name" className="block text-xs text-[#9B9A94] mb-1">
                Name
              </label>
              <input
                id="playlist-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Evening Drives"
                required
                className="w-full h-9 px-3 rounded-md bg-[#0E0E10] border border-white/10 text-sm text-[#F4F3EF] placeholder:text-[#6E6D68] focus:border-[#D9822B] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="playlist-desc" className="block text-xs text-[#9B9A94] mb-1">
                Description
              </label>
              <input
                id="playlist-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional note"
                className="w-full h-9 px-3 rounded-md bg-[#0E0E10] border border-white/10 text-sm text-[#F4F3EF] placeholder:text-[#6E6D68] focus:border-[#D9822B] focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="px-3 py-1.5 rounded-md text-xs text-[#9B9A94] hover:text-[#F4F3EF]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-md bg-[#D9822B] text-[#0E0E10] text-xs font-semibold hover:bg-[#e58e35] transition-colors"
              >
                Create
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-white/6 border-t border-b border-white/8">
          <button
            type="button"
            onClick={() => setSelectedId('favorites')}
            className={`w-full px-3 py-3.5 flex items-center justify-between gap-3 text-left transition-colors ${
              isFavorites ? 'bg-white/[0.06] text-[#F4F3EF]' : 'text-[#D5D3CC] hover:bg-white/[0.03]'
            }`}
          >
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">Favorites</p>
              <p className="text-xs text-[#9B9A94] tabular-nums">
                {favoriteIds.length} {favoriteIds.length === 1 ? 'track' : 'tracks'}
              </p>
            </div>
          </button>

          {playlists.map((pl) => {
            const active = selectedId === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => setSelectedId(pl.id)}
                className={`w-full px-3 py-3.5 flex items-center justify-between gap-3 text-left transition-colors ${
                  active ? 'bg-white/[0.06] text-[#F4F3EF]' : 'text-[#D5D3CC] hover:bg-white/[0.03]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{pl.name}</p>
                  <p className="text-xs text-[#9B9A94] tabular-nums">
                    {pl.trackIds.length} {pl.trackIds.length === 1 ? 'track' : 'tracks'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right column: selected playlist detail & track assignment */}
      <section className="rounded-xl bg-[#141417] border border-white/8 p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/8 pb-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F4F3EF]">
              {isFavorites ? 'Favorites' : selectedPlaylist?.name ?? 'Select a playlist'}
            </h2>
            <p className="mt-1 text-sm text-[#9B9A94]">
              {isFavorites
                ? 'Songs you have marked with a heart across your library.'
                : selectedPlaylist?.description || 'Curated collection'}
            </p>
            <p className="mt-2 font-mono text-xs tabular-nums text-[#6E6D68]">
              {selectedTracks.length} {selectedTracks.length === 1 ? 'track' : 'tracks'} ·{' '}
              {formatTotalDuration(totalDur)}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={selectedTracks.length === 0}
              onClick={() =>
                onPlayPlaylist(isFavorites ? 'favorites' : selectedId, selectedTracks[0]?.id)
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D9822B] text-[#0E0E10] text-sm font-semibold hover:bg-[#e58e35] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4" fill="currentColor" />
              <span>Play All</span>
            </button>

            {selectedPlaylist && !isFavorites && (
              <button
                type="button"
                onClick={() => {
                  onDeletePlaylist(selectedPlaylist.id);
                  setSelectedId('favorites');
                }}
                aria-label={`Delete ${selectedPlaylist.name}`}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Track list */}
        {selectedTracks.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#9B9A94]">
            {isFavorites
              ? 'No favorite tracks yet. Click the heart icon on any track to add it.'
              : 'Use the track selector below to add songs to this playlist.'}
          </p>
        ) : (
          <div className="divide-y divide-white/6">
            {selectedTracks.map((track, idx) => (
              <div
                key={track.id}
                onClick={() =>
                  onPlayPlaylist(isFavorites ? 'favorites' : selectedId, track.id)
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPlayPlaylist(isFavorites ? 'favorites' : selectedId, track.id);
                  }
                }}
                className="py-3 flex items-center gap-3.5 cursor-pointer hover:bg-white/[0.03] px-2 -mx-2 rounded-lg transition-colors"
              >
                <span className="w-6 text-center font-mono text-xs tabular-nums text-[#6E6D68]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <Artwork
                  src={track.coverUrl}
                  alt={track.title}
                  accentHex={track.accentHex}
                  size="sm"
                  className="w-10 h-10 rounded-md ring-1 ring-white/10 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium truncate ${
                      track.id === currentTrackId ? 'text-[#D9822B]' : 'text-[#F4F3EF]'
                    }`}
                  >
                    {track.title}
                  </p>
                  <p className="text-xs text-[#9B9A94] truncate">
                    {track.artist} · {track.album}
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-[#9B9A94]">
                  {formatTime(track.duration)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Quick add/remove tracks for custom playlists */}
        {selectedPlaylist && !isFavorites && (
          <div className="pt-5 border-t border-white/8 space-y-3">
            <h3 className="text-xs font-medium text-[#9B9A94]">
              Manage tracks in {selectedPlaylist.name}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {allTracks.map((track) => {
                const included = selectedPlaylist.trackIds.includes(track.id);
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onToggleTrackInPlaylist(selectedPlaylist.id, track.id)}
                    className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                      included
                        ? 'bg-[#D9822B]/10 border-[#D9822B]/40 text-[#F4F3EF]'
                        : 'bg-[#0E0E10] border-white/8 text-[#9B9A94] hover:text-[#F4F3EF] hover:border-white/16'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate text-[#F4F3EF]">{track.title}</p>
                      <p className="text-[11px] truncate text-[#9B9A94]">{track.artist}</p>
                    </div>
                    {included ? (
                      <Check className="w-4 h-4 text-[#D9822B] shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 text-[#6E6D68] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
