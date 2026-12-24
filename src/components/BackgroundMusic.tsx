import { useEffect, useRef, useState } from 'react';

/**
 * BackgroundMusic — KEMET song ("KEMET — Where Egypt Begins")
 * ------------------------------------------------------------
 * Strongest automatic start browsers allow:
 *  1. Attempt play() WITH SOUND immediately on mount and again when the
 *     cinematic intro finishes (autoplay works for returning/engaged
 *     visitors whose browser permits it).
 *  2. If Chrome/Safari blocks sound autoplay, start automatically on the
 *     very first interaction of any kind (pointerdown/touchstart/click/
 *     keydown anywhere) — the visitor never has to find the toggle.
 * No muted-then-unmute tricks. Loop, low volume, gentle fade-in.
 * Toggle pauses/resumes; a paused choice is remembered in localStorage
 * and respected on the next visit. Pauses when the tab is hidden.
 * UI: fixed gold toggle bottom-LEFT (RAM/WhatsApp live bottom-right).
 */
const SRC = '/audio/kemet-song.mp3';
const PREF_KEY = 'kemet-music-pref'; // 'on' | 'off'
const TARGET_VOLUME = 0.35;

export default function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userPausedRef = useRef(false);
  const wasPlayingRef = useRef(false);
  const fadeRef = useRef<number | undefined>(undefined);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [formFocused, setFormFocused] = useState(false);
  useEffect(() => {
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) &&
      window.matchMedia('(max-width: 767px)').matches;
    const onIn = (e: FocusEvent) => { if (isField(e.target)) setFormFocused(true); };
    const onOut = (e: FocusEvent) => { if (isField(e.target)) setFormFocused(false); };
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => {
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
    };
  }, []);

  useEffect(() => {
    try {
      userPausedRef.current = localStorage.getItem(PREF_KEY) === 'off';
    } catch { /* storage unavailable: default on */ }

    const audio = new Audio();
    audio.src = SRC;
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    // Honest autoplay attempt with sound (browser may block it).
    audio.autoplay = true;
    audioRef.current = audio;

    const fadeIn = () => {
      window.clearInterval(fadeRef.current);
      fadeRef.current = window.setInterval(() => {
        if (audio.volume < TARGET_VOLUME) {
          audio.volume = Math.min(TARGET_VOLUME, audio.volume + 0.02);
        } else {
          window.clearInterval(fadeRef.current);
        }
      }, 90);
    };

    const tryPlay = () => {
      if (userPausedRef.current || !audio.paused) return;
      audio.play().then(fadeIn).catch(() => { /* blocked: first-touch fallback below */ });
    };

    const onPlay = () => { setPlaying(true); wasPlayingRef.current = true; };
    const onPause = () => setPlaying(false);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    // 1) Automatic attempt right away, and again after the 4s intro so the
    //    song never clashes with the intro sound.
    tryPlay();
    const introTimer = window.setTimeout(tryPlay, 4300);
    window.addEventListener('kemet:intro-done', tryPlay);

    // 2) First interaction of any kind starts it automatically.
    const gestures = ['pointerdown', 'touchstart', 'click', 'keydown'] as const;
    const onGesture = () => tryPlay();
    gestures.forEach((g) => window.addEventListener(g, onGesture, { passive: true }));

    // Pause in background tab; resume on return if it was playing.
    const onVisibility = () => {
      if (document.hidden) {
        wasPlayingRef.current = !audio.paused;
        if (!audio.paused) audio.pause();
      } else if (wasPlayingRef.current && !userPausedRef.current) {
        tryPlay();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const revealTimer = setTimeout(() => setVisible(true), 1500);

    return () => {
      clearTimeout(revealTimer);
      window.clearTimeout(introTimer);
      window.clearInterval(fadeRef.current);
      window.removeEventListener('kemet:intro-done', tryPlay);
      gestures.forEach((g) => window.removeEventListener(g, onGesture));
      document.removeEventListener('visibilitychange', onVisibility);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.pause();
      audio.src = '';
    };
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      userPausedRef.current = true;
      wasPlayingRef.current = false;
      try { localStorage.setItem(PREF_KEY, 'off'); } catch { /* ignore */ }
      audio.pause();
    } else {
      userPausedRef.current = false;
      try { localStorage.setItem(PREF_KEY, 'on'); } catch { /* ignore */ }
      if (!audio.src) audio.src = SRC;
      audio.volume = TARGET_VOLUME;
      audio.play().catch(() => {});
    }
  };

  return (
    <>
      <style>{`
        @keyframes musicPulse {
          0%, 100% { transform: scale(1);   opacity: 0.5; }
          50%       { transform: scale(1.4); opacity: 0;   }
        }
        @keyframes bar1 { 0%,100%{height:6px}  50%{height:16px} }
        @keyframes bar2 { 0%,100%{height:14px} 50%{height:4px}  }
        @keyframes bar3 { 0%,100%{height:10px} 50%{height:18px} }
        @keyframes bar4 { 0%,100%{height:4px}  50%{height:12px} }
        .music-btn {
          position: fixed;
          bottom: 88px;
          left: 20px;
          z-index: 9990;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          border: 2px solid rgba(212,175,55,0.6);
          background: rgba(5,7,13,0.80);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: opacity 0.6s ease, transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
          box-shadow: 0 4px 20px rgba(0,0,0,0.4);
          padding: 0;
          outline: none;
        }
        .music-btn:hover {
          border-color: rgba(212,175,55,1);
          transform: scale(1.12);
          box-shadow: 0 6px 28px rgba(212,175,55,0.25);
        }
        .music-btn:active { transform: scale(0.95); }
        .music-bars { display: flex; align-items: flex-end; gap: 2.5px; height: 20px; }
        .music-bars span { width: 3px; border-radius: 2px; background: #D4AF37; display: block; }
        .music-bars span:nth-child(1) { animation: bar1 0.8s ease-in-out infinite; }
        .music-bars span:nth-child(2) { animation: bar2 0.8s ease-in-out infinite 0.15s; }
        .music-bars span:nth-child(3) { animation: bar3 0.8s ease-in-out infinite 0.3s; }
        .music-bars span:nth-child(4) { animation: bar4 0.8s ease-in-out infinite 0.45s; }
        @media (prefers-reduced-motion: reduce) {
          .music-bars span { animation: none; }
        }
      `}</style>

      <button
        className="music-btn"
        onClick={toggle}
        aria-label={playing ? 'Pause KEMET background music' : 'Play KEMET background music'}
        aria-pressed={playing}
        title={playing ? 'Pause music' : 'Play music'}
        style={{
          opacity: visible && !formFocused ? 1 : 0,
          transform: visible ? 'scale(1)' : 'scale(0.7)',
          pointerEvents: visible && !formFocused ? 'auto' : 'none',
        }}
      >
        {playing ? (
          <div className="music-bars" aria-hidden="true">
            <span style={{ height: '6px' }} />
            <span style={{ height: '14px' }} />
            <span style={{ height: '10px' }} />
            <span style={{ height: '4px' }} />
          </div>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D4AF37"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        )}
        {playing && (
          <span style={{
            position: 'absolute', inset: '-5px', borderRadius: '50%',
            border: '2px solid rgba(212,175,55,0.35)',
            animation: 'musicPulse 2s ease-in-out infinite', pointerEvents: 'none',
          }} />
        )}
      </button>
    </>
  );
}
