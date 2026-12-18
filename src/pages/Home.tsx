import { Suspense, lazy, useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import Hero from '@/sections/Hero';
import FloatingButtons from '@/components/FloatingButtons';
import ScrollProgress from '@/components/ScrollProgress';
import DeferredSection from '@/components/DeferredSection';
import { useApp } from '@/context/AppContext';
import { useSEO } from '@/hooks/useSEO';

// Below-fold sections are code-split AND mount only when they approach the
// viewport (DeferredSection), so their JS/DOM/layout/paint never compete
// with the intro, hero and LCP. Visual order and design are unchanged.
const MomentsStories = lazy(() => import('@/components/MomentsStories'));
const TrustBadges = lazy(() => import('@/sections/TrustBadges'));
const Trips = lazy(() => import('@/sections/Trips'));
const VIPPackages = lazy(() => import('@/sections/VIPPackages'));
const CustomJourneyBuilder = lazy(() => import('@/sections/CustomJourneyBuilder'));
const VIPFleetFastTrack = lazy(() => import('@/sections/VIPFleetFastTrack'));
const Services = lazy(() => import('@/sections/Services'));
const HotOffers = lazy(() => import('@/sections/HotOffers'));
const AIPlanner = lazy(() => import('@/sections/AIPlanner'));
const Gallery = lazy(() => import('@/sections/Gallery'));
const FAQ = lazy(() => import('@/sections/FAQ'));
const Blog = lazy(() => import('@/sections/Blog'));
const Footer = lazy(() => import('@/sections/Footer'));
const GoogleReviews = lazy(() => import('@/sections/GoogleReviews'));
const AIChat = lazy(() => import('@/components/AIChat'));
const WhatsAppWidget = lazy(() => import('@/components/WhatsAppWidget'));
const CustomCursor = lazy(() => import('@/components/CustomCursor'));

export default function Home() {
  const seo = useSEO();
  // Fixed red-sea bg is occluded by the hero during the intro: load it only
  // once the intro fades (immediately on repeat visits/reduced motion).
  const [introFading, setIntroFading] = useState(() => {
    // NOTE: sessionStorage.hasSeenIntro is set at intro START, so it
    // cannot distinguish repeat visits here; App sets this flag instead.
    try {
      return !!(window as unknown as { __kemetIntroFading?: boolean }).__kemetIntroFading ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch { return false; }
  });
  useEffect(() => {
    if (introFading) return;
    const on = () => setIntroFading(true);
    window.addEventListener('kemet:intro-fading', on);
    window.addEventListener('kemet:intro-done', on);
    const fallback = setTimeout(on, 6000);
    return () => {
      window.removeEventListener('kemet:intro-fading', on);
      window.removeEventListener('kemet:intro-done', on);
      clearTimeout(fallback);
    };
  }, [introFading]);
  const { isChatOpen, isWhatsAppOpen } = useApp();
  // RAM chat / WhatsApp widget render nothing while closed, so their JS
  // loads on first interaction (or immediately when opened), never vs LCP.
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
    // Long-idle fallback so the widgets are warm for readers who never tap.
    const timer = setTimeout(arm, 15000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, arm));
      clearTimeout(timer);
      if (idleId !== undefined && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
    };
  }, [chatReady]);

  // Custom cursor is desktop-only decoration (hidden below lg): only load
  // its code on fine-pointer large screens.
  const [cursorReady] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine) and (min-width: 1024px)').matches,
  );

  return (
    <>
      {seo}
    <div className="min-h-screen text-ink overflow-x-hidden relative">
      {cursorReady && (
        <Suspense fallback={null}>
          <CustomCursor />
        </Suspense>
      )}
      <ScrollProgress />

      {/* Global Fixed Video Background */}
      <div className="fixed inset-0 z-[-2] bg-gradient-to-b from-[#0a192f] via-[#0f2847] to-[#0a192f]">
        {introFading && <img src="/images/hero-redsea-800.webp" srcSet="/images/hero-redsea-400.webp 400w, /images/hero-redsea-800.webp 800w, /images/hero-redsea.webp 1200w" sizes="100vw" alt="" aria-hidden="true" width={1200} height={686} decoding="async" fetchPriority="low" className="w-full h-full object-cover brightness-105 contrast-105" />}
        {/* Subtle luminous ambient gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-sky-950/20 via-transparent to-slate-950/30" />
      </div>

      <Navigation />

      <main id="main-content" className="relative z-0">
        <Hero />
        <DeferredSection placeholderClassName="min-h-[240px]">
          <Suspense fallback={<div className="min-h-[240px]" />}>
            <MomentsStories />
          </Suspense>
        </DeferredSection>
        <DeferredSection placeholderClassName="min-h-[200px]">
          <Suspense fallback={<div className="min-h-[200px]" />}>
            <TrustBadges />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="trips" placeholderClassName="min-h-[5200px] md:min-h-[3200px] lg:min-h-[2400px]">
          <Suspense fallback={<div className="min-h-[5200px] md:min-h-[3200px] lg:min-h-[2400px]" />}>
            <Trips />
          </Suspense>
        </DeferredSection>

        <DeferredSection id="vip-packages" placeholderClassName="min-h-[900px]">
          <Suspense fallback={<div className="min-h-[900px]" />}>
            <VIPPackages />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="custom-journey" placeholderClassName="min-h-[900px]">
          <Suspense fallback={<div className="min-h-[900px]" />}>
            <CustomJourneyBuilder />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="vip-fleet" placeholderClassName="min-h-[900px]">
          <Suspense fallback={<div className="min-h-[900px]" />}>
            <VIPFleetFastTrack />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="services" placeholderClassName="min-h-[800px]">
          <Suspense fallback={<div className="min-h-[800px]" />}>
            <Services />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="offers" placeholderClassName="min-h-[800px]">
          <Suspense fallback={<div className="min-h-[800px]" />}>
            <HotOffers />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="planner" placeholderClassName="min-h-[900px]">
          <Suspense fallback={<div className="min-h-[900px]" />}>
            <AIPlanner />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="gallery" placeholderClassName="min-h-[800px]">
          <Suspense fallback={<div className="min-h-[800px]" />}>
            <Gallery />
          </Suspense>
        </DeferredSection>
        <DeferredSection placeholderClassName="min-h-[700px]">
          <Suspense fallback={<div className="min-h-[700px]" />}>
            <GoogleReviews />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="faq" placeholderClassName="min-h-[700px]">
          <Suspense fallback={<div className="min-h-[700px]" />}>
            <FAQ />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="blog" placeholderClassName="min-h-[800px]">
          <Suspense fallback={<div className="min-h-[800px]" />}>
            <Blog />
          </Suspense>
        </DeferredSection>
        <DeferredSection placeholderClassName="min-h-[600px]">
          <Suspense fallback={<div className="min-h-[600px]" />}>
            <Footer />
          </Suspense>
        </DeferredSection>
      </main>

      <FloatingButtons />

      {(chatReady || isChatOpen || isWhatsAppOpen) && (
        <Suspense fallback={null}>
          <AIChat />
          <WhatsAppWidget />
        </Suspense>
      )}
      </div>
    </>
  );
}
