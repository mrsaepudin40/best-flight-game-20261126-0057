// Sound, generated with WebAudio — no audio files, no network.
// An engine hum whose pitch follows throttle, a chime for a ring, a low
// thud for a crash and a soft click for a landing. Created lazily on the
// first user gesture, so browsers never block it.
export function createAudio() {
  let context = null;
  let humOsc = null;
  let humGain = null;
  let enabled = true;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      humOsc = context.createOscillator();
      humOsc.type = 'sawtooth';
      humOsc.frequency.value = 62;
      humGain = context.createGain();
      humGain.gain.value = 0;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      humOsc.connect(filter);
      filter.connect(humGain);
      humGain.connect(context.destination);
      humOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function tone(frequency, seconds, type, volume, when) {
    if (!context || !enabled) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    const start = context.currentTime + (when || 0);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume();
    },
    setEngine(throttle, flying) {
      if (!context || !humOsc || !humGain) return;
      humOsc.frequency.value = 52 + throttle * 68;
      humGain.gain.value = flying ? 0.028 + throttle * 0.03 : 0;
    },
    ring() {
      tone(880, 0.5, 'sine', 0.16, 0);
      tone(1318, 0.6, 'sine', 0.12, 0.08);
    },
    land() {
      tone(392, 0.35, 'sine', 0.14, 0);
      tone(523, 0.45, 'sine', 0.12, 0.1);
    },
    crash() {
      tone(70, 0.7, 'triangle', 0.22, 0);
      tone(48, 0.9, 'sine', 0.18, 0.05);
    },
    toggle() {
      enabled = !enabled;
      if (humGain) humGain.gain.value = 0;
      return enabled;
    },
  };
}
