import { Suspense, lazy, useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import Hero from '@/sections/Hero';
import Trips from '@/sections/Trips';
import Services from '@/sections/Services';
import TrustBadges from '@/sections/TrustBadges';
import FloatingButtons from '@/components/FloatingButtons';
import CustomCursor from '@/components/CustomCursor';
import ScrollProgress from '@/components/ScrollProgress';
import { useSEO } from '@/hooks/useSEO';

// Lazy load non-critical sections for performance
const MomentsStories = lazy(() => import('@/components/MomentsStories'));
const VIPPackages = lazy(() => import('@/sections/VIPPackages'));
const CustomJourneyBuilder = lazy(() => import('@/sections/CustomJourneyBuilder'));
const VIPFleetFastTrack = lazy(() => import('@/sections/VIPFleetFastTrack'));
const HotOffers = lazy(() => import('@/sections/HotOffers'));
const AIPlanner = lazy(() => import('@/sections/AIPlanner'));
const Gallery = lazy(() => import('@/sections/Gallery'));

const FAQ = lazy(() => import('@/sections/FAQ'));
const Blog = lazy(() => import('@/sections/Blog'));
const Footer = lazy(() => import('@/sections/Footer'));
const GoogleReviews = lazy(() => import('@/sections/GoogleReviews'));
const AIChat = lazy(() => import('@/components/AIChat'));
const WhatsAppWidget = lazy(() => import('@/components/WhatsAppWidget'));

export default function Home() {
  const seo = useSEO();
  // RAM chat / WhatsApp widget JS loads on idle, never against LCP.
  const [chatReady, setChatReady] = useState(false);
  useEffect(() => {
    let idleId: number | undefined;
    const timer = setTimeout(() => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(() => setChatReady(true), { timeout: 2000 });
      } else {
        setChatReady(true);
      }
    }, 2000);
    return () => {
      clearTimeout(timer);
      if (idleId !== undefined && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
    };
  }, []);

  return (
    <>
      {seo}
    <div className="min-h-screen text-ink overflow-x-hidden relative">
      <CustomCursor />
      <ScrollProgress />
      
      {/* Global Fixed Video Background */}
      <div className="fixed inset-0 z-[-2] bg-gradient-to-b from-[#0a192f] via-[#0f2847] to-[#0a192f]">
        <img src="/images/hero-redsea-800.webp" srcSet="/images/hero-redsea-400.webp 400w, /images/hero-redsea-800.webp 800w, /images/hero-redsea.webp 1200w" sizes="100vw" alt="" aria-hidden="true" width={1200} height={686} decoding="async" className="w-full h-full object-cover brightness-105 contrast-105" />
        {/* Subtle luminous ambient gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-sky-950/20 via-transparent to-slate-950/30" />
      </div>

      <Navigation />
      
      <main id="main-content" className="relative z-0">
        <Hero />
        <Suspense fallback={null}>
          <MomentsStories />
        </Suspense>
        <TrustBadges />
        <Trips />
        
        <Suspense fallback={<div className="h-96" />}>
          <VIPPackages />
          <CustomJourneyBuilder />
          <VIPFleetFastTrack />
          <Services />
          <HotOffers />
          <AIPlanner />
          <Gallery />

          <GoogleReviews />
          <FAQ />
          <Blog />
          <Footer />
        </Suspense>
      </main>
      
      <FloatingButtons />
      
      {chatReady && (
        <Suspense fallback={null}>
          <AIChat />
          <WhatsAppWidget />
        </Suspense>
      )}
      </div>
    </>
  );
}
