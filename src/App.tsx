import { lazy, Suspense, useState, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router';
import { AppProvider, useApp } from '@/context/AppContext';
import SchemaMarkup from '@/components/SchemaMarkup';
import CinematicIntro from '@/components/CinematicIntro';
import ErrorBoundary from '@/components/ErrorBoundary';
// Non-critical widgets are code-split so they never block first paint / LCP.
const CookieConsent = lazy(() => import('@/components/CookieConsent'));
const PushPermission = lazy(() => import('@/components/PushPermission'));
const SpotlightSearch = lazy(() => import('@/components/SpotlightSearch'));
const BackgroundMusic = lazy(() => import('@/components/BackgroundMusic'));

function GlobalAppFeatures() {
  const { isSearchOpen, setIsSearchOpen } = useApp();
  if (!isSearchOpen) return null;
  return (
    <Suspense fallback={null}>
      <SpotlightSearch isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </Suspense>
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
  const overlaysReady = useIdleMount();
  const [phase, setPhase] = useState<'loading' | 'fading' | 'done'>(() => { try { return sessionStorage.getItem('hasSeenIntro') ? 'done' : 'loading'; } catch { return 'loading'; } });

  useEffect(() => {
    if (phase === 'done') return;

    try {
      sessionStorage.setItem('hasSeenIntro', 'true');
    } catch {
      // Ignore private browsing storage restrictions
    }

    // High-impact intro sequence (1.2s reveal, 0.5s dissolve)
    const fadeTimer = setTimeout(() => setPhase('fading'), 3900);
    const doneTimer = setTimeout(() => setPhase('done'), 4400);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [phase]);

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
    <ErrorBoundary>
      <AppProvider>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:px-6 focus:py-3 focus:bg-gold focus:text-white focus:rounded-xl focus:font-bold focus:shadow-lg">
          Skip to main content
        </a>
        <SchemaMarkup />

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
          <>
            {/* Cookie Consent — GDPR compliant */}
            <Suspense fallback={null}>
              <CookieConsent />
            </Suspense>

            {/* Push Notification Permission */}
            <Suspense fallback={null}>
              <PushPermission />
            </Suspense>

            {/* Ambient background music — starts on first gesture */}
            <Suspense fallback={null}>
              <BackgroundMusic />
            </Suspense>
          </>
        )}

        {/* Spotlight Search mounts on demand when opened */}
        <GlobalAppFeatures />
      </AppProvider>
    </ErrorBoundary>
  );
}
