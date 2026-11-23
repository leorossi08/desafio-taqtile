/** Short Web Audio beep sequence. Silently does nothing where AudioContext is unavailable (tests, old browsers). */
export function playBeep(): void {
  try {
    const AudioContextClass =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }
    const context = new AudioContextClass();
    const start = context.currentTime;
    [0, 0.25, 0.5].forEach(offset => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, start + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, start + offset + 0.2);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start + offset);
      oscillator.stop(start + offset + 0.2);
    });
    setTimeout(() => void context.close(), 1200);
  } catch {
    // Sound is a nicety; never let it break the timer.
  }
}
