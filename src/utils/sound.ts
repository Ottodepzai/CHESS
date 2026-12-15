export type ChessSoundKind = 'move' | 'capture' | 'check' | 'castle' | 'gameEnd';

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function triggerTone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  startTimeOffset = 0
): void {
  const now = ctx.currentTime + startTimeOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.58), now + duration);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.01);
}

export function playChessSound(kind: ChessSoundKind, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  switch (kind) {
    case 'move':
      triggerTone(ctx, 235, 0.065, 'triangle', 0.16);
      break;
    case 'capture':
      triggerTone(ctx, 165, 0.09, 'sawtooth', 0.14);
      triggerTone(ctx, 310, 0.055, 'triangle', 0.12, 0.01);
      break;
    case 'castle':
      triggerTone(ctx, 230, 0.055, 'triangle', 0.15, 0);
      triggerTone(ctx, 260, 0.06, 'triangle', 0.14, 0.075);
      break;
    case 'check':
      triggerTone(ctx, 590, 0.13, 'sine', 0.15);
      triggerTone(ctx, 880, 0.16, 'sine', 0.11, 0.045);
      break;
    case 'gameEnd':
      triggerTone(ctx, 440, 0.16, 'triangle', 0.14, 0);
      triggerTone(ctx, 554, 0.18, 'triangle', 0.14, 0.09);
      triggerTone(ctx, 659, 0.28, 'triangle', 0.16, 0.18);
      break;
  }
}
