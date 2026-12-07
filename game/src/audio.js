// VOLTA ARENA — synthesized sound. No audio files: every sound is built
// with WebAudio (whistle, kick thump, crowd roar), so the game loads nothing
// over the network. Safe to call before any user gesture: it stays silent
// until the audio context is allowed to start.

export function createAudio() {
  const audio = { ctx: null, muted: false, crowdGain: null, crowdOn: false };

  function ensure() {
    if (audio.ctx) return audio.ctx;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audio.ctx = new Ctx();
      return audio.ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ctx = ensure();
    if (!ctx || audio.muted) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      g.gain.setValueAtTime(gain, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  function noise(dur, gain, filterFreq) {
    const ctx = ensure();
    if (!ctx || audio.muted) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start();
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      audio.muted = !audio.muted;
      return audio.muted;
    },
    kick(power) {
      tone(140, 0.09, 'sine', 0.25 + power * 0.2, 55);
      noise(0.06, 0.12, 900);
    },
    pass() {
      tone(320, 0.07, 'triangle', 0.14, 210);
    },
    whistle(long) {
      tone(2350, long ? 0.7 : 0.28, 'square', 0.06);
      tone(2480, long ? 0.7 : 0.28, 'square', 0.05);
    },
    cheer() {
      noise(1.6, 0.3, 1100);
      noise(1.2, 0.2, 2400);
    },
    bounce() {
      tone(190, 0.05, 'sine', 0.1, 120);
    },
  };
}
