// All sound is synthesised with WebAudio — no audio files, no network.
// The context is created lazily on the first player gesture (browsers block
// audio before one), so every call first checks that it exists.
export function createSoundBank() {
  let ctx = null;
  let musicTimer = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone({ freq, endFreq = null, seconds = 0.15, type = 'sine', gain = 0.12, when = 0 }) {
    const ac = ctx;
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + seconds);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function unlock() {
    ensure();
  }

  // The turkey's own voice: three fast low gobbles.
  function gobble() {
    if (!ensure()) return;
    for (let i = 0; i < 3; i += 1) {
      tone({ freq: 320, endFreq: 170, seconds: 0.09, type: 'square', gain: 0.07, when: i * 0.11 });
    }
  }

  function jump() {
    if (!ensure()) return;
    tone({ freq: 280, endFreq: 620, seconds: 0.16, type: 'sine', gain: 0.1 });
  }

  function flap() {
    if (!ensure()) return;
    tone({ freq: 420, endFreq: 760, seconds: 0.12, type: 'triangle', gain: 0.08 });
  }

  function dash() {
    if (!ensure()) return;
    tone({ freq: 500, endFreq: 1400, seconds: 0.18, type: 'sawtooth', gain: 0.05 });
  }

  function pickup() {
    if (!ensure()) return;
    tone({ freq: 880, seconds: 0.08, type: 'triangle', gain: 0.09 });
    tone({ freq: 1318, seconds: 0.12, type: 'triangle', gain: 0.09, when: 0.07 });
  }

  function goldenPickup() {
    if (!ensure()) return;
    [1046, 1318, 1568, 2093].forEach((f, i) => tone({ freq: f, seconds: 0.14, type: 'triangle', gain: 0.09, when: i * 0.07 }));
  }

  function hit() {
    if (!ensure()) return;
    tone({ freq: 160, endFreq: 55, seconds: 0.25, type: 'sawtooth', gain: 0.14 });
    tone({ freq: 90, endFreq: 40, seconds: 0.3, type: 'square', gain: 0.1, when: 0.02 });
  }

  // Two-tone alarm: the farmer has spotted the turkey.
  function spotted() {
    if (!ensure()) return;
    tone({ freq: 740, seconds: 0.12, type: 'square', gain: 0.08 });
    tone({ freq: 988, seconds: 0.12, type: 'square', gain: 0.08, when: 0.14 });
  }

  function hideRustle() {
    if (!ensure()) return;
    tone({ freq: 300, endFreq: 120, seconds: 0.2, type: 'triangle', gain: 0.05 });
  }

  function fanfare() {
    if (!ensure()) return;
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ freq: f, seconds: 0.22, type: 'triangle', gain: 0.1, when: i * 0.11 }));
  }

  function caught() {
    if (!ensure()) return;
    [392, 370, 349, 311].forEach((f, i) => tone({ freq: f, seconds: 0.3, type: 'sawtooth', gain: 0.08, when: i * 0.18 }));
  }

  // A quiet banjo-ish pluck loop for the farmyard, started once per run.
  function startMusic() {
    if (!ensure() || musicTimer !== null) return;
    const notes = [392, 494, 587, 494, 440, 494, 587, 659];
    let step = 0;
    musicTimer = window.setInterval(() => {
      if (!ctx || document.hidden) return;
      tone({ freq: notes[step % notes.length], seconds: 0.16, type: 'triangle', gain: 0.035 });
      step += 1;
    }, 240);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return { unlock, gobble, jump, flap, dash, pickup, goldenPickup, hit, spotted, hideRustle, fanfare, caught, startMusic, stopMusic };
}
