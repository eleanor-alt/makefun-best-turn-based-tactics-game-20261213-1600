// Emberfall Tactics — synthesized sound effects (WebAudio, no audio files).

export function makeAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slide) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.06, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  }
  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    select() { tone(660, 0.07, 'square', 0.04); },
    step() { tone(220, 0.05, 'triangle', 0.03); },
    hit(crit) { tone(crit ? 180 : 140, 0.16, 'sawtooth', 0.09, 60); },
    miss() { tone(900, 0.12, 'sine', 0.05, 300); },
    heal() { tone(523, 0.12, 'sine', 0.06); setTimeout(() => tone(784, 0.16, 'sine', 0.06), 90); },
    fall() { tone(300, 0.3, 'sawtooth', 0.07, 50); },
    turn() { tone(440, 0.1, 'triangle', 0.06); setTimeout(() => tone(554, 0.12, 'triangle', 0.06), 100); },
    victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.07), i * 130)); },
    defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.07), i * 150)); },
  };
}
