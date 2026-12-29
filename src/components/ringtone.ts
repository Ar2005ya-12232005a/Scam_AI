/** A soft two-note ring of our own, with vibration where the phone has it. Returns how to stop it. */
export function startRinging(): () => void {
  let context: AudioContext | null = null;
  const ring = () => {
    if (document.hidden) return;
    navigator.vibrate?.([500, 250, 500]);
    if (!context) return;
    [0, 0.22, 0.44, 0.66].forEach((delay, note) => {
      const at = context!.currentTime + delay;
      const tone = context!.createOscillator();
      const volume = context!.createGain();
      tone.frequency.value = note % 2 ? 659 : 523;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.12, at + 0.03);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
      tone.connect(volume).connect(context!.destination);
      tone.start(at);
      tone.stop(at + 0.21);
    });
  };
  try {
    context = new AudioContext();
  } catch {
    // No sound: the call still shows and vibrates.
  }
  ring();
  const timer = window.setInterval(ring, 2500);
  return () => {
    clearInterval(timer);
    navigator.vibrate?.(0);
    void context?.close();
  };
}
