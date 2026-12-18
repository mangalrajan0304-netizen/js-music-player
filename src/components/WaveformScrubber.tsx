import React, { useEffect, useRef, useState } from 'react';
import { formatTime } from '../data/tracks';

interface WaveformScrubberProps {
  waveform: number[];
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  accentHex: string;
  getAnalyser: () => AnalyserNode | null;
  onSeek: (time: number) => void;
}

export function WaveformScrubber({
  waveform,
  currentTime,
  duration,
  isPlaying,
  accentHex,
  getAnalyser,
  onSeek,
}: WaveformScrubberProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const barRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [dragging, setDragging] = useState(false);
  const [hoverPct, setHoverPct] = useState<number | null>(null);

  const safeDuration = duration > 0 ? duration : 1;
  const progress = Math.max(0, Math.min(1, currentTime / safeDuration));

  // Subtle live audio energy modulation on waveform bars using compositor scaleY
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!isPlaying || prefersReduced) {
      barRefs.current.forEach((el) => {
        if (el) el.style.transform = 'scaleY(1)';
      });
      return;
    }

    let rafId = 0;
    const freqData = new Uint8Array(64);

    const animate = () => {
      const analyser = getAnalyser();
      if (analyser) {
        analyser.getByteFrequencyData(freqData);
      }
      const count = barRefs.current.length;
      for (let i = 0; i < count; i++) {
        const el = barRefs.current[i];
        if (!el) continue;
        const bin = Math.floor((i / Math.max(1, count)) * 40);
        const energy = analyser ? freqData[bin] / 255 : 0;
        const pct = i / Math.max(1, count - 1);
        const isNearPlayhead = Math.abs(pct - progress) < 0.08;
        const boost = isNearPlayhead ? energy * 0.42 : energy * 0.16;
        el.style.transform = `scaleY(${(1 + boost).toFixed(3)})`;
      }
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, getAnalyser, progress]);

  const computeTimeFromClientX = (clientX: number): { pct: number; time: number } => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return { pct: 0, time: 0 };
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return { pct, time: pct * safeDuration };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const { pct, time } = computeTimeFromClientX(e.clientX);
    setHoverPct(pct);
    onSeek(time);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const { pct, time } = computeTimeFromClientX(e.clientX);
    setHoverPct(pct);
    if (dragging) {
      onSeek(time);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDragging(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = Math.max(2, Math.round(safeDuration * 0.05));
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onSeek(Math.min(safeDuration, currentTime + step));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onSeek(Math.max(0, currentTime - step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSeek(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onSeek(safeDuration);
    }
  };

  return (
    <div className="w-full select-none">
      {/* Interactive waveform track */}
      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label="Track progress"
        aria-valuemin={0}
        aria-valuemax={Math.round(safeDuration)}
        aria-valuenow={Math.round(currentTime)}
        aria-valuetext={`${formatTime(currentTime)} of ${formatTime(safeDuration)}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          if (!dragging) setHoverPct(null);
        }}
        onKeyDown={handleKeyDown}
        className="group relative h-14 flex items-center gap-[3px] cursor-pointer touch-none rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9822B]"
      >
        {waveform.map((peak, index) => {
          const pct = index / Math.max(1, waveform.length - 1);
          const isPlayed = pct <= progress;
          const isHovered = hoverPct !== null && pct <= hoverPct && !isPlayed;
          const baseHeightPct = Math.round(Math.max(16, Math.min(92, peak * 88)));

          return (
            <div
              key={index}
              ref={(el) => {
                barRefs.current[index] = el;
              }}
              style={{
                height: `${baseHeightPct}%`,
                backgroundColor: isPlayed
                  ? accentHex
                  : isHovered
                    ? 'rgba(244, 243, 239, 0.36)'
                    : 'rgba(244, 243, 239, 0.14)',
              }}
              className="flex-1 rounded-[2px] transition-colors duration-100 will-change-transform"
            />
          );
        })}

        {/* Hover preview timestamp */}
        {hoverPct !== null && (
          <div
            className="pointer-events-none absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-[#1E1E22] border border-white/10 font-mono text-[11px] tabular-nums text-[#F4F3EF]"
            style={{
              left: `${Math.max(5, Math.min(95, hoverPct * 100))}%`,
            }}
          >
            {formatTime(hoverPct * safeDuration)}
          </div>
        )}
      </div>

      {/* Slim hairline progress bar + timestamps */}
      <div className="mt-2.5 flex items-center justify-between font-mono text-xs tabular-nums text-[#9B9A94]">
        <span className="text-[#F4F3EF]">{formatTime(currentTime)}</span>
        <span className="text-[#9B9A94]">{formatTime(safeDuration)}</span>
      </div>
    </div>
  );
}
