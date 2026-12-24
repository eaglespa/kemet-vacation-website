import { lazy, Suspense, useState, useEffect } from 'react';
import { Routes, Route, useLocation } from '@/lib/router';
import { AppProvider, useApp } from '@/context/AppContext';
import CinematicIntro from '@/components/CinematicIntro';
import ErrorBoundary from '@/components/ErrorBoundary';
import { LazyMotion, MotionConfig } from 'framer-motion';
// Animation features are not needed until the intro finishes (hero
// entrance/slider are gated on it) or the visitor interacts (menus):
// loading them then keeps their parse/execute out of first paint.
const loadMotionFeatures = () =>
  new Promise<void>((resolve) => {
    const done = () => resolve();
    window.addEventListener('kemet:intro-done', done, { once: true });
    window.addEventListener('pointerdown', done, { once: true, passive: true });
    window.addEventListener('keydown', done, { once: true });
    setTimeout(done, 6000);
  }).then(() => import('./motionFeatures').then((m) => m.default));
// Non-critical widgets are code-split so they never block first paint / LCP.
const CookieConsent = lazy(() => import('@/components/CookieConsent'));
const PushPermission = lazy(() => import('@/components/PushPermission'));
const SpotlightSearch = lazy(() => import('@/components/SpotlightSearch'));
const BackgroundMusic = lazy(() => import('@/components/BackgroundMusic'));
// RAM + WhatsApp widgets mount in the App layout (site-wide), NOT only on
// Home: their open-state/buttons are global, so mounting only in Home left
// dead buttons on trip/city/transportation pages (audit 2026-12-24 C1).
const AIChat = lazy(() => import('@/components/AIChat'));
const WhatsAppWidget = lazy(() => import('@/components/WhatsAppWidget'));
const FloatingButtons = lazy(() => import('@/components/FloatingButtons'));

function GlobalAppFeatures() {
  const { isSearchOpen, setIsSearchOpen } = useApp();
  if (!isSearchOpen) return null;
  return (
    <Suspense fallback={null}>
      <SpotlightSearch isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </Suspense>
  );
}

// Site-wide RAM concierge + WhatsApp widget + floating buttons. Widget JS
// loads on first interaction (or immediately when a button opens one), so
// it never competes with first paint / LCP on any route.
function GlobalWidgets() {
  const { isChatOpen, isWhatsAppOpen } = useApp();
  const [chatReady, setChatReady] = useState(false);
  useEffect(() => {
    if (chatReady) return;
    let idleId: number | undefined;
    const arm = () => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(() => setChatReady(true), { timeout: 3000 });
      } else {
        setChatReady(true);
      }
    };
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((e) => window.addEventListener(e, arm, { once: true, passive: true }));
    const timer = setTimeout(arm, 15000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, arm));
      clearTimeout(timer);
      if (idleId !== undefined && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
    };
  }, [chatReady]);
  return (
    <>
      <Suspense fallback={null}>
        <FloatingButtons />
      </Suspense>
      {(chatReady || isChatOpen || isWhatsAppOpen) && (
        <Suspense fallback={null}>
          <AIChat />
          <WhatsAppWidget />
        </Suspense>
      )}
    </>
  );
}

// Mount overlay widgets only when the browser is idle, so their JS never
// competes with first paint / the cinematic intro / LCP.
function useIdleMount(delayMs = 2500) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idleId: number | undefined;
    const timer = setTimeout(() => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(() => setReady(true), { timeout: 2000 });
      } else {
        setReady(true);
      }
    }, delayMs);
    return () => {
      clearTimeout(timer);
      if (idleId !== undefined && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
    };
  }, [delayMs]);
  return ready;
}

// Lazy load pages for performance scaling
const Home = lazy(() => import('@/pages/Home'));
const CityPage = lazy(() => import('@/pages/CityPage'));
const TripPage = lazy(() => import('@/pages/TripPage'));
const PrivacyPolicy = lazy(() => import('@/pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('@/pages/TermsOfService'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const TransportationPage = lazy(() => import('@/pages/TransportationPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const ContactPage = lazy(() => import('@/pages/ContactPage'));
const FAQPage = lazy(() => import('@/pages/FAQPage'));
const BlogPage = lazy(() => import('@/pages/BlogPage'));

export default function App() {
  const overlaysReady = useIdleMount(7000); // cookie consent, after intro
  // Push prompt is the least urgent overlay: much later.
  const lateOverlaysReady = useIdleMount(9000);
  // KEMET song: mount early so automatic start (autoplay attempt, then
  // first-touch fallback) is armed from the visitor's first interaction.
  const musicReady = useIdleMount(600);
  const [phase, setPhase] = useState<'loading' | 'fading' | 'done'>(() => {
    try {
      if (sessionStorage.getItem('hasSeenIntro')) return 'done';
      // Reduced-motion users skip the cinematic intro entirely (the intro
      // component already bailed, but the overlay used to linger black).
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'done';
    } catch { /* fall through to intro */ }
    return 'loading';
  });

  // Intro finished/skipped: drop the static shell and tell the hero it can
  // start its slider (it renders under the overlay from the first paint).
  // Intro fade start: hero slider / fixed-bg images may load now (they are
  // gated until this point so they never compete with intro/LCP bytes).
  useEffect(() => {
    if (phase === 'fading') {
      (window as unknown as { __kemetIntroFading?: boolean }).__kemetIntroFading = true;
      window.dispatchEvent(new Event('kemet:intro-fading'));
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'done') return;
    (window as unknown as { __kemetIntroFading?: boolean }).__kemetIntroFading = true;
    document.getElementById('kemet-intro-shell')?.remove();
    window.dispatchEvent(new Event('kemet:intro-done'));
  }, [phase]);

  useEffect(() => {
    if (phase === 'done') return;

    try {
      sessionStorage.setItem('hasSeenIntro', 'true');
    } catch {
      // Ignore private browsing storage restrictions
    }

    // Cinematic intro: 4 seconds total. Timers run once only — depending
    // on `phase` here re-armed the done timer when fading started, which
    // stretched the intro to ~8.9s. Fade at 3.3s, unmount at 4.0s.
    const fadeTimer = setTimeout(() => setPhase('fading'), 3300);
    const doneTimer = setTimeout(() => setPhase('done'), 4000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global smooth scroll handler for all /#section links across pages
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const timer = setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, location.hash]);

  return (
    <LazyMotion features={loadMotionFeatures} strict>
    <MotionConfig reducedMotion="user">
    <ErrorBoundary>
      <AppProvider>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:px-6 focus:py-3 focus:bg-gold focus:text-white focus:rounded-xl focus:font-bold focus:shadow-lg">
          Skip to main content
        </a>
        {/* Organization/WebSite schema is in the prerendered static HTML
            and useSEO; no duplicate runtime injection. */}

        {/* === LOADING OVERLAY — sits on top of everything === */}
        {phase !== 'done' && (
          <div
            className={`fixed inset-0 z-[9999] bg-[#05070D] transition-all duration-700 ease-out ${
              phase === 'fading' ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100 pointer-events-auto'
            }`}
          >
            <CinematicIntro onFinish={() => setPhase('done')} />
          </div>
        )}

        {/* === MAIN APP — always renders, hidden under the overlay === */}
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/city/:cityName" element={<CityPage />} />
            <Route path="/trip/:tripId" element={<TripPage />} />
            <Route path="/transportation" element={<TransportationPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/faq" element={<FAQPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPage />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>

        {overlaysReady && (
          <Suspense fallback={null}>
            <CookieConsent />
          </Suspense>
        )}

        {musicReady && (
          <Suspense fallback={null}>
            <BackgroundMusic />
          </Suspense>
        )}

        {lateOverlaysReady && (
          <Suspense fallback={null}>
            <PushPermission />
          </Suspense>
        )}

        {/* Spotlight Search mounts on demand when opened */}
        <GlobalAppFeatures />

        {/* RAM + WhatsApp + floating buttons: every page, once */}
        <GlobalWidgets />
      </AppProvider>
    </ErrorBoundary>
    </MotionConfig>
    </LazyMotion>
  );
}
