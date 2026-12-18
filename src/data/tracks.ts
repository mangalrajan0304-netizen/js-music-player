import type { Playlist, Track } from '../types/music';

// Deterministic pseudo-random waveform generator so each track has an organic, unique silhouette
function generateWaveform(seed: number, bars = 68, contour: 'flat' | 'arc' | 'pulse' = 'arc'): number[] {
  const result: number[] = [];
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < bars; i++) {
    const t = i / (bars - 1);
    let env = 0.72;
    if (contour === 'arc') {
      env = 0.35 + 0.65 * Math.sin(t * Math.PI);
    } else if (contour === 'pulse') {
      env = 0.45 + 0.4 * Math.abs(Math.sin(t * Math.PI * 3.5));
    } else {
      env = 0.55 + 0.25 * Math.sin(t * Math.PI * 2);
    }
    const raw = 0.22 + rand() * 0.78;
    const val = Math.max(0.14, Math.min(1, raw * env + 0.1));
    result.push(Number(val.toFixed(3)));
  }
  return result;
}

export const BUILTIN_TRACKS: Track[] = [
  {
    id: 'amber-horizon',
    title: 'Amber Horizon',
    artist: 'Nora Halvorsen',
    album: 'Concrete Sunlight',
    year: 2025,
    genre: 'Lo-Fi',
    duration: 96,
    bpm: 78,
    keySignature: 'F maj',
    coverUrl: '/src/assets/images/cover_amber_horizon_1797615502566.jpg',
    accentHex: '#D9822B',
    waveform: generateWaveform(1042, 68, 'arc'),
    source: 'synth',
    synthPreset: 'amber_lofi',
  },
  {
    id: 'glass-harbor',
    title: 'Glass Harbor',
    artist: 'Kenji Sato',
    album: 'Northern Stillness',
    year: 2024,
    genre: 'Piano',
    duration: 112,
    bpm: 66,
    keySignature: 'A min',
    coverUrl: '/src/assets/images/cover_glass_harbor_1797615504386.jpg',
    accentHex: '#6F8FA8',
    waveform: generateWaveform(2198, 68, 'arc'),
    source: 'synth',
    synthPreset: 'glass_piano',
  },
  {
    id: 'velvet-transit',
    title: 'Velvet Transit',
    artist: 'Elena Vance',
    album: 'Late Lines',
    year: 2025,
    genre: 'Downtempo',
    duration: 104,
    bpm: 88,
    keySignature: 'D min',
    coverUrl: '/src/assets/images/cover_velvet_transit_1797615502745.jpg',
    accentHex: '#C87842',
    waveform: generateWaveform(3317, 68, 'pulse'),
    source: 'synth',
    synthPreset: 'velvet_jazz',
  },
  {
    id: 'sunlit-courtyard',
    title: 'Sunlit Courtyard',
    artist: 'Mateo Rivera',
    album: 'Limewash & Clay',
    year: 2023,
    genre: 'Acoustic',
    duration: 92,
    bpm: 96,
    keySignature: 'G maj',
    coverUrl: '/src/assets/images/cover_sunlit_courtyard_1797615505410.jpg',
    accentHex: '#B89B72',
    waveform: generateWaveform(4481, 68, 'flat'),
    source: 'synth',
    synthPreset: 'sunlit_bossa',
  },
  {
    id: 'northbound-rain',
    title: 'Northbound Rain',
    artist: 'Soren Lindqvist',
    album: 'Silver Ridge',
    year: 2024,
    genre: 'Ambient',
    duration: 124,
    bpm: 58,
    keySignature: 'C min',
    coverUrl: '/src/assets/images/cover_northbound_rain_1797615505337.jpg',
    accentHex: '#8E99A2',
    waveform: generateWaveform(5529, 68, 'arc'),
    source: 'synth',
    synthPreset: 'northbound_ambient',
  },
  {
    id: 'night-market',
    title: 'Night Market',
    artist: 'Amina Diallo',
    album: 'Cedar Lanterns',
    year: 2026,
    genre: 'Organic',
    duration: 108,
    bpm: 102,
    keySignature: 'E min',
    coverUrl: '/src/assets/images/cover_night_market_1797615503475.jpg',
    accentHex: '#C9963A',
    waveform: generateWaveform(6691, 68, 'pulse'),
    source: 'synth',
    synthPreset: 'night_kalimba',
  },
];

export const DEFAULT_PLAYLISTS: Playlist[] = [
  {
    id: 'late-night-focus',
    name: 'Late Night Focus',
    description: 'Warm keys and hushed textures for deep evening sessions.',
    trackIds: ['amber-horizon', 'glass-harbor', 'velvet-transit', 'northbound-rain'],
    createdAt: 1700000001000,
  },
  {
    id: 'warm-morning',
    name: 'Warm Morning',
    description: 'Acoustic plucks and gentle grooves to ease into the day.',
    trackIds: ['sunlit-courtyard', 'night-market', 'amber-horizon'],
    createdAt: 1700000002000,
  },
];

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTotalDuration(totalSeconds: number): string {
  const total = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
