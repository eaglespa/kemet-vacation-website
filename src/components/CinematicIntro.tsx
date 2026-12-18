import { useEffect, useRef, useState } from 'react';

type Props = { onFinish: () => void };

/**
 * Cinematic Hollywood-style intro: black letterbox reveal, slow zoom,
 * gold light sweeps, floating dust and a flash over /intro.webp.
 * Sound is synthesized with WebAudio and only starts on the first
 * user gesture (tap/click/key) or the Sound button, per autoplay rules.
 * It never blocks the intro or the page content underneath (SEO-safe).
 */
export default function CinematicIntro({ onFinish }: Props) {
  const [soundOn, setSoundOn] = useState(false);
  const [reduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const playedRef = useRef(false);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  useEffect(() => {
    if (reduced) finishRef.current();
  }, [reduced]);

  const playSound = () => {
    if (playedRef.current) return;
    playedRef.current = true;
    setSoundOn(true);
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
  };

  useEffect(() => {
    if (reduced) return;
    const start = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-intro-skip]')) return;
      playSound();
    };
    window.addEventListener('pointerdown', start);
    window.addEventListener('keydown', start);
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  if (reduced) return null;

  return (
    <div
      role="dialog"
      aria-label="KEMET Vacation cinematic intro"
      className="absolute inset-0 overflow-hidden bg-black"
    >
      <style>{`
        @keyframes ci-zoom { from { transform: scale(1.02); } to { transform: scale(1.16); } }
        @keyframes ci-bar { from { height: 50%; } to { height: 7vh; } }
        @keyframes ci-sweep {
          0% { transform: translateX(-160%) skewX(-18deg); opacity: 0; }
          18% { opacity: 1; }
          55% { transform: translateX(240%) skewX(-18deg); opacity: 0; }
          100% { transform: translateX(240%) skewX(-18deg); opacity: 0; }
        }
        @keyframes ci-flash {
          0%, 52% { opacity: 0; }
          58% { opacity: 0.55; }
          72%, 100% { opacity: 0; }
        }
        @keyframes ci-dust {
          0% { transform: translateY(14px); opacity: 0; }
          25% { opacity: 0.9; }
          75% { opacity: 0.7; }
          100% { transform: translateY(-46px); opacity: 0; }
        }
        @keyframes ci-fadein { from { opacity: 0; } to { opacity: 1; } }
        .ci-img { animation: ci-zoom 4.4s ease-out forwards, ci-fadein 0.9s ease-out both; }
        .ci-bar { animation: ci-bar 1.25s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .ci-sweep { animation: ci-sweep 2.6s ease-in-out 0.7s both; }
        .ci-sweep-late { animation: ci-sweep 2.4s ease-in-out 1.9s both; }
        .ci-flash { animation: ci-flash 4.4s ease-out both; }
        .ci-dust { animation: ci-dust 3.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .ci-img, .ci-bar, .ci-sweep, .ci-sweep-late, .ci-flash, .ci-dust { animation: none; }
        }
      `}</style>

      <img
        src="/intro.webp"
        srcSet="/intro-640.webp 640w, /intro-960.webp 960w, /intro.webp 1600w"
        sizes="100vw"
        alt="KEMET Vacation"
        fetchPriority="high"
        width={1775}
        height={912}
        decoding="sync"
        className="ci-img absolute inset-0 h-full w-full bg-black object-cover portrait:object-contain"
      />

      <div className="ci-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/35 to-transparent blur-md" />
      <div className="ci-sweep-late pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-yellow-100/25 to-transparent blur-lg" />

      {Array.from({ length: 26 }).map((_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="ci-dust pointer-events-none absolute rounded-full bg-amber-200/80 blur-[1px]"
          style={{
            left: `${(i * 37) % 100}%`,
            top: `${(i * 53) % 100}%`,
            width: `${2 + (i % 3)}px`,
            height: `${2 + (i % 3)}px`,
            animationDelay: `${(i % 9) * 0.35}s`,
            animationDuration: `${2.6 + (i % 5) * 0.5}s`,
          }}
        />
      ))}

      <div className="ci-flash pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,214,120,0.85),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_52%,rgba(0,0,0,0.72)_100%)]" />

      <div className="ci-bar absolute inset-x-0 top-0 z-10 border-b border-amber-400/25 bg-black" />
      <div className="ci-bar absolute inset-x-0 bottom-0 z-10 border-t border-amber-400/25 bg-black" />

      <button
        type="button"
        onClick={playSound}
        aria-label="Play intro sound"
        className="absolute bottom-[9vh] left-5 z-20 rounded-full border border-amber-300/40 bg-black/55 px-4 py-2 text-xs font-semibold tracking-[0.18em] text-amber-100 backdrop-blur transition hover:bg-black/80"
      >
        {soundOn ? '♪ SOUND ON' : '🔊 SOUND'}
      </button>
      <button
        type="button"
        data-intro-skip="true"
        onClick={onFinish}
        aria-label="Skip intro"
        className="absolute bottom-[9vh] right-5 z-20 rounded-full border border-amber-300/40 bg-black/55 px-4 py-2 text-xs font-semibold tracking-[0.18em] text-amber-100 backdrop-blur transition hover:bg-black/80"
      >
        SKIP ›
      </button>
    </div>
  );
}
