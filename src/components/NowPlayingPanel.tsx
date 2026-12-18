import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Heart,
  ListPlus,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Playlist, RepeatMode, Track } from '../types/music';
import { Artwork } from './Artwork';
import { WaveformScrubber } from './WaveformScrubber';

interface NowPlayingPanelProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  autoplay: boolean;
  playbackRate: number;
  isFavorite: boolean;
  playlists: Playlist[];
  getAnalyser: () => AnalyserNode | null;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleAutoplay: () => void;
  onPlaybackRateChange: (rate: number) => void;
  onToggleFavorite: (trackId: string) => void;
  onToggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

export function NowPlayingPanel({
  track,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  repeatMode,
  autoplay,
  playbackRate,
  isFavorite,
  playlists,
  getAnalyser,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleAutoplay,
  onPlaybackRateChange,
  onToggleFavorite,
  onToggleTrackInPlaylist,
}: NowPlayingPanelProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  if (!track) {
    return (
      <section className="flex flex-col items-center justify-center min-h-[480px] text-center px-6">
        <p className="font-display text-xl text-[#F4F3EF]">No track selected</p>
        <p className="mt-2 text-sm text-[#9B9A94]">
          Choose a song from the queue or import an audio file to begin listening.
        </p>
      </section>
    );
  }

  const effectiveVol = muted ? 0 : volume;
  const volPct = Math.round(effectiveVol * 100);
  const VolumeIcon = effectiveVol === 0 ? VolumeX : effectiveVol < 0.5 ? Volume1 : Volume2;

  return (
    <section
      aria-label="Now Playing"
      className="flex flex-col justify-between gap-7"
    >
      {/* Album Sleeve Focal Anchor */}
      <div className="relative mx-auto w-full max-w-[390px] lg:max-w-[420px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-full blur-3xl opacity-20 transition-colors duration-500"
          style={{ backgroundColor: track.accentHex }}
        />
        <Artwork
          src={track.coverUrl}
          alt={`${track.title} album cover by ${track.artist}`}
          accentHex={track.accentHex}
          size="lg"
          className={`relative aspect-square w-full rounded-xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)] ring-1 ring-white/10 transition-transform duration-300 ease-out ${
            isPlaying ? 'scale-[1.01]' : 'scale-[0.985]'
          }`}
        />
      </div>

      {/* Track Metadata & Quick Actions */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1
            className="font-display text-[clamp(1.65rem,2.6vw,2.25rem)] font-semibold tracking-tight leading-tight text-[#F4F3EF] truncate"
            style={{ textWrap: 'balance' }}
          >
            {track.title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-[#9B9A94]">
            <span className="text-[#D5D3CC] font-medium">{track.artist}</span>
            <span aria-hidden="true">·</span>
            <span>{track.album}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{track.year}</span>
            {track.source === 'local' && (
              <>
                <span aria-hidden="true">·</span>
                <span>Local file</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 pt-1">
          <button
            type="button"
            onClick={() => onToggleFavorite(track.id)}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-pressed={isFavorite}
            className={`h-10 w-10 rounded-full flex items-center justify-center transition-colors duration-150 ${
              isFavorite
                ? 'text-[#D9822B] bg-[#D9822B]/12'
                : 'text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6'
            }`}
          >
            <Heart className="w-[18px] h-[18px]" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Add to playlist"
              aria-expanded={menuOpen}
              className="h-10 w-10 rounded-full flex items-center justify-center text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6 transition-colors duration-150"
            >
              <ListPlus className="w-[19px] h-[19px]" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 bottom-12 z-30 w-56 rounded-lg bg-[#1A1A1E] border border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.65)] py-1.5"
              >
                <p className="px-3 py-1.5 text-xs font-medium text-[#9B9A94] border-b border-white/6">
                  Add to playlist
                </p>
                {playlists.length === 0 ? (
                  <p className="px-3 py-2.5 text-xs text-[#9B9A94]">
                    No playlists yet.
                  </p>
                ) : (
                  playlists.map((pl) => {
                    const included = pl.trackIds.includes(track.id);
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={included}
                        onClick={() => onToggleTrackInPlaylist(pl.id, track.id)}
                        className="w-full px-3 py-2 flex items-center justify-between gap-3 text-left text-sm text-[#F4F3EF] hover:bg-white/6 transition-colors"
                      >
                        <span className="truncate">{pl.name}</span>
                        {included && <Check className="w-4 h-4 text-[#D9822B] shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Waveform Scrubber */}
      <WaveformScrubber
        waveform={track.waveform}
        currentTime={currentTime}
        duration={duration}
        isPlaying={isPlaying}
        accentHex={track.accentHex}
        getAnalyser={getAnalyser}
        onSeek={onSeek}
      />

      {/* Primary Transport Controls */}
      <div className="flex items-center justify-between gap-2 max-w-[380px] mx-auto w-full">
        <button
          type="button"
          onClick={onToggleShuffle}
          aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
          aria-pressed={shuffle}
          className={`h-11 w-11 rounded-full flex items-center justify-center transition-colors duration-150 ${
            shuffle
              ? 'text-[#D9822B] bg-[#D9822B]/12'
              : 'text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6'
          }`}
        >
          <Shuffle className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous track"
          className="h-12 w-12 rounded-full flex items-center justify-center text-[#F4F3EF] hover:bg-white/8 active:scale-95 transition-all duration-150"
        >
          <SkipBack className="w-5 h-5" fill="currentColor" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="h-16 w-16 rounded-full flex items-center justify-center bg-[#F4F3EF] text-[#0E0E10] hover:bg-white active:scale-95 transition-all duration-150 shadow-[0_8px_28px_rgba(0,0,0,0.45)]"
        >
          {isPlaying ? (
            <Pause className="w-6 h-6" fill="currentColor" />
          ) : (
            <Play className="w-6 h-6 translate-x-[2px]" fill="currentColor" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="Next track"
          className="h-12 w-12 rounded-full flex items-center justify-center text-[#F4F3EF] hover:bg-white/8 active:scale-95 transition-all duration-150"
        >
          <SkipForward className="w-5 h-5" fill="currentColor" />
        </button>

        <button
          type="button"
          onClick={onCycleRepeat}
          aria-label={`Repeat mode: ${repeatMode}`}
          className={`h-11 w-11 rounded-full flex items-center justify-center transition-colors duration-150 ${
            repeatMode !== 'off'
              ? 'text-[#D9822B] bg-[#D9822B]/12'
              : 'text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6'
          }`}
        >
          {repeatMode === 'one' ? (
            <Repeat1 className="w-[18px] h-[18px]" />
          ) : (
            <Repeat className="w-[18px] h-[18px]" />
          )}
        </button>
      </div>

      {/* Bottom Audio Strip: Autoplay, Speed, Volume */}
      <div className="pt-5 border-t border-white/8 flex flex-wrap items-center justify-between gap-4">
        {/* Autoplay + Speed */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            role="switch"
            aria-checked={autoplay}
            onClick={onToggleAutoplay}
            className="flex items-center gap-2.5 text-xs font-medium text-[#D5D3CC] hover:text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0"
          >
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-150 ${
                autoplay ? 'bg-[#D9822B]' : 'bg-white/15'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-[#F4F3EF] transform transition-transform duration-150 mt-[3px] ${
                  autoplay ? 'translate-x-[19px]' : 'translate-x-[3px]'
                }`}
              />
            </span>
            <span>Autoplay</span>
          </button>

          <div className="h-4 w-px bg-white/10" aria-hidden="true" />

          <label className="flex items-center gap-2 text-xs text-[#9B9A94]">
            <span className="sr-only">Playback speed</span>
            <select
              value={playbackRate}
              onChange={(e) => onPlaybackRateChange(Number(e.target.value))}
              aria-label="Playback speed"
              className="bg-transparent text-xs font-mono tabular-nums text-[#D5D3CC] hover:text-[#F4F3EF] cursor-pointer focus:outline-none py-1 pr-1"
            >
              {SPEED_OPTIONS.map((rate) => (
                <option key={rate} value={rate} className="bg-[#161619] text-[#F4F3EF]">
                  {rate}×
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Volume Control */}
        <div className="flex items-center gap-2.5 min-w-[168px]">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
            className="h-9 w-9 rounded-full flex items-center justify-center text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6 transition-colors shrink-0"
          >
            <VolumeIcon className="w-[18px] h-[18px]" />
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={effectiveVol}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Volume"
            className="cadence-slider flex-1 h-5"
            style={{
              background: `linear-gradient(to right, #D9822B 0%, #D9822B ${volPct}%, rgba(255,255,255,0.14) ${volPct}%, rgba(255,255,255,0.14) 100%)`,
              backgroundSize: '100% 4px',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          />

          <span className="w-8 text-right font-mono text-xs tabular-nums text-[#9B9A94] shrink-0">
            {volPct}%
          </span>
        </div>
      </div>
    </section>
  );
}
