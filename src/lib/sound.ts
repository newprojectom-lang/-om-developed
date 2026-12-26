let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function beep(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08): void {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(gainVal, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export const gameSound = {
  tick: () => beep(520, 0.05, 'triangle', 0.04),
  win: () => {
    beep(523, 0.12, 'sine', 0.09);
    setTimeout(() => beep(659, 0.12, 'sine', 0.09), 90);
    setTimeout(() => beep(784, 0.22, 'triangle', 0.1), 180);
  },
  lose: () => {
    beep(240, 0.18, 'sawtooth', 0.06);
    setTimeout(() => beep(180, 0.25, 'sawtooth', 0.05), 140);
  },
  element: (el: 'FIRE' | 'WATER' | 'AIR' | 'EARTH' | 'LIGHTNING') => {
    if (el === 'FIRE') beep(220, 0.22, 'sawtooth', 0.07);
    if (el === 'WATER') beep(460, 0.18, 'sine', 0.07);
    if (el === 'AIR') beep(680, 0.16, 'triangle', 0.05);
    if (el === 'EARTH') beep(110, 0.24, 'square', 0.07);
    if (el === 'LIGHTNING') {
      beep(920, 0.08, 'sawtooth', 0.06);
      setTimeout(() => beep(380, 0.14, 'square', 0.05), 60);
    }
  },
};
