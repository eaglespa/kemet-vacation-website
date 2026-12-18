// Synthesized cinematic intro sound (WebAudio). Lazy-loaded on the first
// user gesture so its code never weighs down first paint.
export function playIntroSound() {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AC();
    void ctx.resume();
    const t = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.28;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    const wet = ctx.createGain();
    wet.gain.value = 0.16;
    master.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(ctx.destination);

    const swellFilter = ctx.createBiquadFilter();
    swellFilter.type = 'lowpass';
    swellFilter.frequency.setValueAtTime(220, t);
    swellFilter.frequency.exponentialRampToValueAtTime(1300, t + 2.2);
    swellFilter.frequency.exponentialRampToValueAtTime(420, t + 3.6);
    const swellGain = ctx.createGain();
    swellGain.gain.setValueAtTime(0.0001, t);
    swellGain.gain.exponentialRampToValueAtTime(0.11, t + 1.9);
    swellGain.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
    swellFilter.connect(swellGain);
    swellGain.connect(master);
    [110, 164.81, 220].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 2 ? 'triangle' : 'sawtooth';
      osc.frequency.value = freq;
      osc.detune.value = i * 4 - 4;
      osc.connect(swellFilter);
      osc.start(t);
      osc.stop(t + 3.9);
    });

    const noiseLen = Math.floor(ctx.sampleRate * 2.8);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.1;
    band.frequency.setValueAtTime(320, t + 0.15);
    band.frequency.exponentialRampToValueAtTime(2600, t + 1.35);
    band.frequency.exponentialRampToValueAtTime(380, t + 2.7);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, t + 0.15);
    noiseGain.gain.exponentialRampToValueAtTime(0.16, t + 1.35);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(t + 0.15);
    noise.stop(t + 2.9);

    [880, 1318.51, 1760, 2637.02].forEach((freq, i) => {
      const start = t + 1.45 + i * 0.28;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + 1.5);
    });

    const boomStart = t + 2.35;
    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(74, boomStart);
    boom.frequency.exponentialRampToValueAtTime(36, boomStart + 1.1);
    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(0.0001, boomStart);
    boomGain.gain.exponentialRampToValueAtTime(0.5, boomStart + 0.05);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, boomStart + 1.5);
    boom.connect(boomGain);
    boomGain.connect(master);
    boom.start(boomStart);
    boom.stop(boomStart + 1.6);
  } catch {
    // Sound is optional decoration; never block the intro.
  }
}
