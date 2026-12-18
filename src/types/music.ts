export type SynthPreset =
  | 'amber_lofi'
  | 'glass_piano'
  | 'velvet_jazz'
  | 'sunlit_bossa'
  | 'northbound_ambient'
  | 'night_kalimba';

export type RepeatMode = 'off' | 'all' | 'one';

export type AppView = 'player' | 'playlists' | 'library';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  year: number;
  genre: string;
  duration: number; // in seconds
  bpm: number;
  keySignature: string;
  coverUrl: string;
  accentHex: string;
  waveform: number[]; // normalized 0.12–1.0 peaks for scrubber preview
  source: 'synth' | 'local';
  synthPreset?: SynthPreset;
  objectUrl?: string; // for user-imported local audio files
  fileName?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  isSystem?: boolean;
  createdAt: number;
}
