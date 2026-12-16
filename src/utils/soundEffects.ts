import type { SoundPresetId } from './clientLogic';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export interface SoundSpec {
  id: SoundPresetId;
  label: string;
  description: string;
  notesHz: number[];
  waveform: OscillatorType;
  stepSec: number;
}

export const SOUND_PRESETS: SoundSpec[] = [
  {
    id: 'sakura-chime',
    label: 'Sakura Chime',
    description: 'Warm pentatonic rose chime',
    notesHz: [587.33, 783.99, 987.77, 1174.66],
    waveform: 'triangle',
    stepSec: 0.085,
  },
  {
    id: 'arcade-up',
    label: 'Arcade Level-Up',
    description: 'Crisp retro synth arpeggio',
    notesHz: [440, 554.37, 659.25, 880],
    waveform: 'square',
    stepSec: 0.07,
  },
  {
    id: 'crystal-ping',
    label: 'Crystal Ping',
    description: 'Glass bell harmonic pair',
    notesHz: [880, 1318.51, 1760],
    waveform: 'sine',
    stepSec: 0.095,
  },
  {
    id: 'neon-chord',
    label: 'Neon Synth',
    description: 'Soft violet synth bloom',
    notesHz: [523.25, 659.25, 783.99, 1046.5],
    waveform: 'sawtooth',
    stepSec: 0.075,
  },
];

/**
 * Plays a short non-intrusive announcement alert sound via Web Audio API.
 * Safe no-op in headless/test environments or when muted.
 */
export function playCreatorSound(
  presetId: SoundPresetId,
  volumePct: number,
  enabled: boolean,
): boolean {
  if (!enabled || volumePct <= 0) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  const spec = SOUND_PRESETS.find((s) => s.id === presetId) ?? SOUND_PRESETS[0];
  const gainScale = Math.min(1, Math.max(0, volumePct / 100)) * 0.16;
  const now = ctx.currentTime;

  spec.notesHz.forEach((freq, idx) => {
    const start = now + idx * spec.stepSec;
    const stop = start + 0.24;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = spec.waveform;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainScale, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(stop + 0.02);
  });

  return true;
}
