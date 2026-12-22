import type { MedicationSoundTone } from '../types/health';

/**
 * Generates gentle, non-startling chimes using the Web Audio API.
 * Mirrors the calm per-medication notification tones planned for Flutter Android.
 */
export function playGentleReminderChime(tone: MedicationSoundTone = 'lembut'): void {
  if (tone === 'getar_saja') {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([120, 80, 120]);
    }
    return;
  }

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = tone === 'lonceng' ? [659.25, 783.99, 1046.5] : [523.25, 659.25];
    const spacing = tone === 'lonceng' ? 0.18 : 0.24;
    const peakGain = tone === 'lonceng' ? 0.16 : 0.13;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone === 'lonceng' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * spacing);

      gain.gain.setValueAtTime(0.001, now + idx * spacing);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + idx * spacing + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * spacing + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * spacing);
      osc.stop(now + idx * spacing + 0.7);
    });
  } catch {
    // Audio playback may be blocked until user interaction; fail silently.
  }
}
