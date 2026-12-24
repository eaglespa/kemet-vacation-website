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
    void import('./introSound').then((m) => m.playIntroSound()).catch(() => {});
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
        @keyframes ci-bar { from { transform: scaleY(1); } to { transform: scaleY(0.14); } }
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
        .ci-img { animation: ci-zoom 4.0s ease-out forwards, ci-fadein 0.9s ease-out both; }
        .ci-zoom-soft { animation: ci-zoom-soft 4.0s ease-out forwards, ci-fadein 0.9s ease-out both; }
        @keyframes ci-zoom-soft { from { transform: scale(0.985); } to { transform: scale(1.0); } }
        .ci-bar { height: 50%; will-change: transform; animation: ci-bar 1.25s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .ci-sweep { animation: ci-sweep 2.6s ease-in-out 0.7s both; }
        .ci-sweep-late { animation: ci-sweep 2.4s ease-in-out 1.9s both; }
        .ci-flash { animation: ci-flash 4.0s ease-out both; }
        .ci-dust { animation: ci-dust 3.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .ci-img, .ci-bar, .ci-sweep, .ci-sweep-late, .ci-flash, .ci-dust { animation: none; }
        }
      `}</style>

      {/* Blurred backdrop fills the frame (phone especially) while the
          brand image itself is contained — KEMET VACATION is never
          cropped on desktop or phone (audit 2026-12-24 design #2). */}
      <img
        src="/intro.webp"
        srcSet="/intro-640.webp 640w, /intro-960.webp 960w, /intro.webp 1600w"
        sizes="100vw"
        alt=""
        aria-hidden="true"
        width={1775}
        height={912}
        decoding="sync"
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl"
      />
      <div className="absolute inset-0 bg-black/45" />
      <img
        src="/intro.webp"
        srcSet="/intro-640.webp 640w, /intro-960.webp 960w, /intro.webp 1600w"
        sizes="100vw"
        alt="KEMET Vacation"
        fetchPriority="high"
        width={1775}
        height={912}
        decoding="sync"
        className="ci-zoom-soft absolute inset-0 h-full w-full object-contain"
      />

      <div className="ci-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/35 to-transparent blur-md" />
      <div className="ci-sweep-late pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-yellow-100/25 to-transparent blur-lg" />

      {Array.from({ length: 26 }).map((_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="ci-dust pointer-events-none absolute rounded-full bg-amber-200/70"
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

      <div className="ci-bar absolute inset-x-0 top-0 z-10 origin-top border-b border-amber-400/25 bg-black" />
      <div className="ci-bar absolute inset-x-0 bottom-0 z-10 origin-bottom border-t border-amber-400/25 bg-black" />

      <button
        type="button"
        onClick={playSound}
        aria-label="Play intro sound"
        className="absolute bottom-[9vh] left-5 z-20 min-h-[44px] rounded-full border border-amber-300/40 bg-black/55 px-4 py-2 text-xs font-semibold tracking-[0.18em] text-amber-100 backdrop-blur transition hover:bg-black/80"
      >
        {soundOn ? '♪ SOUND ON' : '🔊 SOUND'}
      </button>
      <button
        type="button"
        data-intro-skip="true"
        onClick={onFinish}
        aria-label="Skip intro"
        className="absolute bottom-[9vh] right-5 z-20 min-h-[44px] rounded-full border border-amber-300/40 bg-black/55 px-4 py-2 text-xs font-semibold tracking-[0.18em] text-amber-100 backdrop-blur transition hover:bg-black/80"
      >
        SKIP ›
      </button>
    </div>
  );
}
