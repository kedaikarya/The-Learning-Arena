let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {
      // ignore autoplay resume rejections
    });
  }
  return sharedAudioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType = 'sine'
) {
  const start = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

/**
 * Efek suara ceria saat menekan tombol Mulai Simulasi TLA / Mulai Kuis.
 */
export function playStartQuizSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    scheduleTone(ctx, 523.25, 0, 0.11, 0.11, 'triangle'); // C5
    scheduleTone(ctx, 659.25, 0.075, 0.12, 0.11, 'triangle'); // E5
    scheduleTone(ctx, 783.99, 0.15, 0.2, 0.13, 'sine'); // G5
  } catch {
    // ignore audio errors
  }
}

/**
 * Efek suara ringan saat menekan tombol Selanjutnya ketika mengerjakan soal.
 */
export function playNextQuestionSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    scheduleTone(ctx, 587.33, 0, 0.07, 0.09, 'sine'); // D5
    scheduleTone(ctx, 783.99, 0.05, 0.1, 0.08, 'sine'); // G5
  } catch {
    // ignore audio errors
  }
}
