import { useMemo, useState } from 'react';
import { Heart, Pause, Play, Search } from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../data/tracks';
import { Artwork } from './Artwork';

interface LibraryViewProps {
  tracks: Track[];
  favoriteIds: string[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track) => void;
  onToggleFavorite: (trackId: string) => void;
}

export function LibraryView({
  tracks,
  favoriteIds,
  currentTrackId,
  isPlaying,
  onPlayTrack,
  onToggleFavorite,
}: LibraryViewProps) {
  const [genre, setGenre] = useState('All');
  const [search, setSearch] = useState('');

  const genres = useMemo(() => {
    const unique = Array.from(new Set(tracks.map((t) => t.genre)));
    return ['All', ...unique];
  }, [tracks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tracks.filter((t) => {
      const matchGenre = genre === 'All' || t.genre === genre;
      const matchQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q);
      return matchGenre && matchQuery;
    });
  }, [tracks, genre, search]);

  return (
    <section className="space-y-8">
      {/* Header + Filters */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/8 pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F4F3EF]">
            Library
          </h1>
          <p className="mt-1 text-sm text-[#9B9A94] tabular-nums">
            {tracks.length} {tracks.length === 1 ? 'recording' : 'recordings'} ready to play
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141417] border border-white/8 overflow-x-auto">
            {genres.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenre(g)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  genre === g
                    ? 'bg-[#F4F3EF] text-[#0E0E10]'
                    : 'text-[#9B9A94] hover:text-[#F4F3EF]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="relative w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9B9A94]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search library"
              aria-label="Search library"
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#141417] border border-white/8 text-sm text-[#F4F3EF] placeholder:text-[#6E6D68] focus:border-[#D9822B] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Album Sleeve Grid */}
      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-[#9B9A94]">
          No recordings match your filter.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          {filtered.map((track) => {
            const isCurrent = track.id === currentTrackId;
            const isFav = favoriteIds.includes(track.id);

            return (
              <article key={track.id} className="group flex flex-col gap-3.5">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onPlayTrack(track)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onPlayTrack(track);
                    }
                  }}
                  aria-label={`Play ${track.title} by ${track.artist}`}
                  className="relative aspect-square rounded-xl overflow-hidden cursor-pointer ring-1 ring-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9822B]"
                >
                  <Artwork
                    src={track.coverUrl}
                    alt={`${track.title} album cover`}
                    accentHex={track.accentHex}
                    size="lg"
                    className="w-full h-full"
                    imgClassName="transition-transform duration-300 ease-out group-hover:scale-[1.08]"
                  />

                  <div
                    className={`absolute inset-0 bg-black/30 flex items-center justify-center transition-opacity duration-150 ${
                      isCurrent && isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <span className="h-14 w-14 rounded-full bg-[#F4F3EF] text-[#0E0E10] flex items-center justify-center shadow-lg">
                      {isCurrent && isPlaying ? (
                        <Pause className="w-5 h-5" fill="currentColor" />
                      ) : (
                        <Play className="w-5 h-5 translate-x-[1.5px]" fill="currentColor" />
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2
                      className={`font-display text-base font-semibold truncate ${
                        isCurrent ? 'text-[#D9822B]' : 'text-[#F4F3EF]'
                      }`}
                    >
                      {track.title}
                    </h2>
                    <p className="mt-0.5 text-sm text-[#9B9A94] truncate">
                      {track.artist} · {track.album}
                    </p>
                    <p className="mt-1 font-mono text-xs tabular-nums text-[#6E6D68]">
                      {track.genre} · {track.year} · {formatTime(track.duration)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track.id)}
                    aria-label={isFav ? `Remove ${track.title} from favorites` : `Add ${track.title} to favorites`}
                    className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isFav
                        ? 'text-[#D9822B] bg-[#D9822B]/10'
                        : 'text-[#6E6D68] hover:text-[#F4F3EF] hover:bg-white/6'
                    }`}
                  >
                    <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
