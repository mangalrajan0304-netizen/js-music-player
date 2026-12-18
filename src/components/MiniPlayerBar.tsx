import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type { Track } from '../types/music';
import { formatTime } from '../data/tracks';
import { Artwork } from './Artwork';

interface MiniPlayerBarProps {
  track: Track;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  muted: boolean;
  volume: number;
  onOpenPlayer: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onToggleMute: () => void;
}

export function MiniPlayerBar({
  track,
  isPlaying,
  currentTime,
  duration,
  muted,
  volume,
  onOpenPlayer,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleMute,
}: MiniPlayerBarProps) {
  const safeDuration = duration > 0 ? duration : 1;
  const pct = Math.max(0, Math.min(100, (currentTime / safeDuration) * 100));

  return (
    <div
      role="region"
      aria-label="Mini player"
      className="fixed bottom-0 inset-x-0 z-40 bg-[#121215]/95 backdrop-blur-md border-t border-white/10"
    >
      {/* Top hairline progress track */}
      <input
        type="range"
        min={0}
        max={safeDuration}
        step={0.1}
        value={Math.min(currentTime, safeDuration)}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Seek track"
        className="cadence-slider block w-full h-1 -mt-[2px] cursor-pointer"
        style={{
          background: `linear-gradient(to right, #D9822B 0%, #D9822B ${pct}%, rgba(255,255,255,0.1) ${pct}%, rgba(255,255,255,0.1) 100%)`,
          backgroundSize: '100% 2px',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      />

      <div className="max-w-[1280px] mx-auto px-6 h-[68px] flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onOpenPlayer}
          className="flex items-center gap-3.5 min-w-0 text-left hover:opacity-90 transition-opacity"
        >
          <Artwork
            src={track.coverUrl}
            alt={track.title}
            accentHex={track.accentHex}
            size="sm"
            className="w-11 h-11 rounded-md ring-1 ring-white/10 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#F4F3EF] truncate">{track.title}</p>
            <p className="text-xs text-[#9B9A94] truncate">{track.artist}</p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous track"
            className="h-9 w-9 rounded-full flex items-center justify-center text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6 transition-colors"
          >
            <SkipBack className="w-4 h-4" fill="currentColor" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="h-10 w-10 rounded-full flex items-center justify-center bg-[#F4F3EF] text-[#0E0E10] hover:bg-white transition-colors"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" fill="currentColor" />
            ) : (
              <Play className="w-4 h-4 translate-x-[1px]" fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="h-9 w-9 rounded-full flex items-center justify-center text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6 transition-colors"
          >
            <SkipForward className="w-4 h-4" fill="currentColor" />
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-4 shrink-0">
          <span className="font-mono text-xs tabular-nums text-[#9B9A94]">
            {formatTime(currentTime)} / {formatTime(safeDuration)}
          </span>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
            className="h-9 w-9 rounded-full flex items-center justify-center text-[#9B9A94] hover:text-[#F4F3EF] hover:bg-white/6 transition-colors"
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
