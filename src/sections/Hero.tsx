import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link } from '@/lib/router';
import { useApp } from '@/context/AppContext';
import { trips } from '@/data/tripsCore';
import { ChevronLeft, ChevronRight, MapPin, Waves, Sun, Moon, CloudRain, Cloud, Wind, DollarSign, Euro, Sparkles, Compass, Star } from 'lucide-react';
import { m, useScroll, useTransform, AnimatePresence, useReducedMotion } from 'framer-motion';
import { imageSrcSet, webpVariant } from '@/lib/images';

export default function Hero() {
  const { t, weather, formatPrice } = useApp();
  const [isVisible, setIsVisible] = useState(false);
  const [exchangeRates, setExchangeRates] = useState<{ usd: string | null; eur: string | null }>({ usd: null, eur: null });
  const containerRef = useRef<HTMLDivElement>(null);

  // Mouse coordinate tracker for 3D tilt & dynamic light beacon
  // Spotlight/tilt follow the cursor via direct DOM writes, so mousemove
  // never re-renders the hero tree.
  const spotlightRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);

  const mouseRaf = useRef(0);
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    // Spotlight follows the cursor; coalesce to one state update per frame.
    const { clientX, clientY } = e;
    if (mouseRaf.current) return;
    mouseRaf.current = requestAnimationFrame(() => {
      mouseRaf.current = 0;
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const normX = (x / rect.width - 0.5) * 2; // -1 to 1
      const normY = (y / rect.height - 0.5) * 2; // -1 to 1
      if (spotlightRef.current) {
        spotlightRef.current.style.background =
          `radial-gradient(750px circle at ${x}px ${y}px, rgba(253,224,71,0.16), rgba(56,189,248,0.12) 40%, transparent 80%)`;
      }
      if (tiltRef.current && !shouldReduceMotionRef.current) {
        tiltRef.current.style.transform =
          `rotateY(${normX * -5}deg) rotateX(${normY * 5}deg)`;
      }
    });
  };

  useEffect(() => {
    setIsVisible(true);
    // EGP rate badge is decorative: fetch on idle, never vs first paint.
    const idle = window.setTimeout(() => {
    fetch('https://open.er-api.com/v6/latest/EUR')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.rates && data.rates.EGP) {
          setExchangeRates({
            eur: data.rates.EGP.toFixed(2),
            usd: (data.rates.EGP / data.rates.USD).toFixed(2),
          });
        }
      })
      .catch((err) => console.error('Failed to fetch EGP rate', err));
    }, 5600);
    return () => window.clearTimeout(idle);
  }, []);

  const shouldReduceMotion = useReducedMotion();
  const shouldReduceMotionRef = useRef(false);
  shouldReduceMotionRef.current = !!shouldReduceMotion;
  const [sloganIndex, setSloganIndex] = useState(0);
  const firstSlogan = useRef(true);
  useEffect(() => { firstSlogan.current = false; }, []);
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState(1);
  const [isSliderPaused, setIsSliderPaused] = useState(false);

  const tripPairs = useMemo(() => {
    const pairs: typeof trips[] = [];
    for (let i = 0; i < trips.length; i += 2) {
      const pair = trips.slice(i, i + 2);
      if (pair.length === 1 && trips.length > 1) {
        pair.push(trips[0]);
      }
      pairs.push(pair);
    }
    return pairs;
  }, []);

  const nextSlide = useCallback(() => {
    setSlideDirection(1);
    setSlideIndex((prev) => (prev + 1) % tripPairs.length);
  }, [tripPairs.length]);

  const prevSlide = useCallback(() => {
    setSlideDirection(-1);
    setSlideIndex((prev) => (prev - 1 + tripPairs.length) % tripPairs.length);
  }, [tripPairs.length]);

  const [isHeroOnScreen, setIsHeroOnScreen] = useState(true);
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsHeroOnScreen(entry.isIntersecting),
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [introDone, setIntroDone] = useState(false);
  // Slider card images (165KiB+) stay unloaded until the intro starts
  // fading: they are opacity-0/below-fold until then and only stole
  // bandwidth from LCP. Repeat visits / reduced motion load immediately.
  const [introFading, setIntroFading] = useState(() => {
    // NOTE: sessionStorage.hasSeenIntro is set at intro START, so it
    // cannot distinguish repeat visits here; App sets this flag instead.
    try {
      return !!(window as unknown as { __kemetIntroFading?: boolean }).__kemetIntroFading ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch { return false; }
  });
  useEffect(() => {
    const done = () => { setIntroDone(true); setIntroFading(true); };
    const fading = () => setIntroFading(true);
    window.addEventListener('kemet:intro-done', done);
    window.addEventListener('kemet:intro-fading', fading);
    const fallback = setTimeout(done, 6000);
    return () => {
      window.removeEventListener('kemet:intro-done', done);
      window.removeEventListener('kemet:intro-fading', fading);
      clearTimeout(fallback);
    };
  }, []);

  useEffect(() => {
    if (!introDone || !isVisible || isSliderPaused || shouldReduceMotion || !isHeroOnScreen || document.hidden || tripPairs.length <= 1) return;
    const timer = setInterval(nextSlide, 2000);
    return () => clearInterval(timer);
  }, [introDone, isVisible, isSliderPaused, shouldReduceMotion, isHeroOnScreen, tripPairs.length, nextSlide]);

  // Preload next slide images for smooth transitions
  useEffect(() => {
    if (!introDone || tripPairs.length <= 1 || !isHeroOnScreen) return;
    const nextPair = tripPairs[(slideIndex + 1) % tripPairs.length];
    nextPair.forEach((trip) => {
      const img = new Image();
      img.fetchPriority = 'low';
      img.decoding = 'async';
      img.src = webpVariant(trip.image, 800);
      img.decode?.().catch(() => {});
    });
  }, [introDone, slideIndex, tripPairs, isHeroOnScreen]);

  const slogans = useMemo(() => [
    t('hero.title'),
    t('hero.slogan2'),
    t('hero.slogan3'),
    t('hero.slogan4'),
  ], [t]);

  useEffect(() => {
    if (!introDone || !isVisible) return;
    const interval = setInterval(() => {
      setSloganIndex((prev) => (prev + 1) % slogans.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [introDone, isVisible, slogans.length]);

  const scrollToTrips = () => {
    document.getElementById('trips')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToPlanner = () => {
    document.getElementById('planner')?.scrollIntoView({ behavior: 'smooth' });
  };

  const { scrollYProgress } = useScroll();
  const yParallax = useTransform(scrollYProgress, [0, 1], [0, 250]);
  const opacityParallax = useTransform(scrollYProgress, [0, 0.4], [1, 0.2]);

  return (
    <section 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className={`relative min-h-screen w-full overflow-hidden bg-gradient-to-b from-[#12335c] via-[#174270] to-[#0e2a4d] flex flex-col justify-between ${introDone ? '' : 'animations-paused'}`}
      style={{ perspective: 1200 }}
    >
      {/* Dynamic 3D Cursor Spotlight Beacon */}
      <div
        ref={spotlightRef}
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          background: 'radial-gradient(750px circle at 0px 0px, rgba(253,224,71,0.16), rgba(56,189,248,0.12) 40%, transparent 80%)',
        }}
      />

      {/* Cinematic Background with Parallax */}
      <m.div 
        className="absolute inset-0 z-0 scale-105"
        style={{ y: yParallax, opacity: opacityParallax }}
      >
        <div className="absolute inset-0 z-0 overflow-hidden bg-gradient-to-b from-[#12335c] via-[#174270] to-[#0e2a4d]" aria-hidden="true">
          {/* Volumetric Glowing Light Shafts & Radiant Aura Orbs */}
          <div className="absolute top-1/4 -left-20 w-[650px] h-[650px] bg-gradient-to-tr from-cyan-300/40 via-sky-200/20 to-transparent rounded-full hero-orb blur-[130px] pointer-events-none animate-pulse-glow" />
          <div className="absolute -top-10 right-0 w-[800px] h-[800px] bg-gradient-to-bl from-amber-200/35 via-yellow-100/20 to-transparent rounded-full hero-orb blur-[150px] pointer-events-none animate-float-slow" />
          <div className="absolute -bottom-20 left-1/3 w-[550px] h-[550px] bg-sky-300/30 rounded-full hero-orb blur-[130px] pointer-events-none" />
          
          <div className="absolute inset-0 animate-ken-burns">
            <img
              src="/images/hero.webp"
              srcSet="/images/hero-800.webp 800w, /images/hero-1280.webp 1280w, /images/hero.webp 1920w"
              sizes="100vw"
              alt=""
              aria-hidden="true"
              width={1920}
              height={1188}
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-center -z-10 transition-opacity duration-1000 opacity-95 brightness-115 contrast-105"
            />
          </div>

          {/* Luxury Multi-layer Radiant Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0e294b]/55 via-[#133863]/15 to-sky-900/20" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0e294b]/60 via-[#12355e]/20 to-transparent" />
          
          {/* Subtle grid line overlay */}
          <div 
            className="absolute inset-0 opacity-[0.04] pointer-events-none"
            style={{
              backgroundImage: 'linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)',
              backgroundSize: '80px 80px',
            }}
          />
        </div>
      </m.div>
 
      {/* Main Content Grid */}
      <div className="relative z-10 w-full min-h-screen flex flex-col justify-center pt-32 pb-16 section-padding">
        <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Headlines & Controls (7 cols) */}
          <div className="lg:col-span-7">
            
            {/* 3D Location & Agency Trust Badge */}
            <m.div
              initial={{ opacity: 0, y: 25 }}
              animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 25 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
              className="inline-flex items-center gap-3 px-4 py-2 rounded-full mb-6 border border-amber-300/50 bg-gradient-to-r from-amber-400/25 via-sky-900/45 to-cyan-900/35 backdrop-blur-xl shadow-[0_0_30px_rgba(251,191,36,0.3)] group cursor-pointer hover:border-amber-300/80 transition-all duration-300"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-300"></span>
              </span>
              <MapPin className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
              <span className="text-xs sm:text-sm text-white font-semibold tracking-wide">
                Hurghada &amp; Red Sea Riviera · Egypt
              </span>
              <span className="w-px h-3.5 bg-white/20 hidden sm:inline" />
              <span className="text-[11px] text-amber-200 font-bold uppercase tracking-wider hidden sm:flex items-center gap-1">
                <Star className="w-3 h-3 fill-current text-amber-400" />
                Private VIP · 32 Languages
              </span>
            </m.div>
   
            {/* Main Headline with Animated Gilded Slogans */}
            <div className="relative mb-6 min-h-[95px] sm:min-h-[120px] md:min-h-[145px] lg:min-h-[160px]">
              <AnimatePresence mode="wait">
                <m.h1
                  key={sloganIndex}
                  initial={firstSlogan.current ? false : { opacity: 0, y: 35, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -30, filter: 'blur(8px)' }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  className="text-3xl sm:text-5xl md:text-6xl font-black text-white leading-[1.1] tracking-tight drop-shadow-2xl text-balance max-w-2xl font-sans"
                >
                  <span
                    style={{
                      background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFBEB 25%, #FDE68A 55%, #F59E0B 85%, #D97706 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      filter: 'drop-shadow(0 0 35px rgba(245,158,11,0.4))',
                    }}
                  >
                    {slogans[sloganIndex]}
                  </span>
                </m.h1>
              </AnimatePresence>
            </div>

            <m.p
              initial={{ opacity: 0, y: 25 }}
              animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 25 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
              className="text-base sm:text-lg text-slate-100 max-w-xl mb-8 leading-relaxed font-normal drop-shadow-sm"
            >
              {t('hero.subtitle')}
            </m.p>

            {/* Luxury Action CTAs */}
            <m.div
              initial={{ opacity: 0, y: 25 }}
              animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 25 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.6 }}
              className="flex flex-wrap gap-4 mb-10"
            >
              {/* Primary Explore CTA with golden shimmer aura */}
              <m.button
                whileHover={{ scale: 1.04, y: -4 }}
                whileTap={{ scale: 0.96 }}
                onClick={scrollToTrips}
                className="relative group px-8 py-4 rounded-2xl bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#FCD34D] text-slate-950 font-black text-base shadow-[0_12px_40px_rgba(245,158,11,0.5)] transition-all duration-300 flex items-center gap-3 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out" />
                <Compass className="w-5 h-5 text-slate-950 animate-spin-slow" />
                <span>{t('hero.cta.explore')}</span>
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-300" />
              </m.button>

              {/* Secondary AI Plan CTA */}
              <m.button
                whileHover={{ scale: 1.04, y: -4 }}
                whileTap={{ scale: 0.96 }}
                onClick={scrollToPlanner}
                className="px-8 py-4 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-xl border border-white/30 text-white font-bold text-base shadow-lg hover:border-amber-400/60 transition-all duration-300 flex items-center gap-2.5"
              >
                <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
                <span>{t('hero.cta.plan')}</span>
              </m.button>
            </m.div>

            {/* 3D Glass Command Hub (Weather & Currency) */}
            <m.div
              initial={{ opacity: 0, y: 30 }}
              animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 25 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.8 }}
              whileHover={{ y: -4, scale: 1.01 }}
              className="flex flex-wrap items-center gap-5 sm:gap-7 px-5 sm:px-7 py-4 rounded-3xl w-fit backdrop-blur-2xl bg-slate-900/40 border border-white/30 hover:border-amber-300/60 shadow-[0_20px_50px_rgba(14,41,75,0.35)] relative overflow-hidden group cursor-pointer transition-all duration-500"
            >
              {/* Ambient Inner Shimmer */}
              <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent group-hover:animate-sweep pointer-events-none" />

              {/* Air Temp & Dynamic Icon */}
              <div className="flex items-center gap-3 relative z-10">
                {(() => {
                  const isDay = new Date().getHours() >= 6 && new Date().getHours() < 18;
                  const cond = weather.condition.toLowerCase();
                  if (cond.includes('rain')) return <CloudRain className="w-8 h-8 text-blue-400 animate-bounce drop-shadow-[0_0_10px_rgba(96,165,250,0.8)]" />;
                  if (cond.includes('wind')) return <Wind className="w-8 h-8 text-cyan-400 animate-pulse drop-shadow-[0_0_10px_rgba(6,182,212,0.8)]" />;
                  if (cond.includes('cloud')) return <Cloud className="w-8 h-8 text-slate-300 animate-float drop-shadow-[0_0_10px_rgba(209,213,219,0.8)]" />;
                  
                  return isDay ? (
                    <Sun className="w-8 h-8 text-amber-400 animate-[spin_12s_linear_infinite] drop-shadow-[0_0_15px_rgba(250,204,21,0.9)]" />
                  ) : (
                    <Moon className="w-8 h-8 text-cyan-200 animate-pulse drop-shadow-[0_0_15px_rgba(191,219,254,0.9)]" />
                  );
                })()}
                <div className="flex flex-col">
                  <span className="text-white font-extrabold text-xl tracking-tight leading-none drop-shadow-md">{weather.temp}°C</span>
                  <span className="text-amber-300 text-[11px] font-bold uppercase tracking-wider mt-1">{t('weather.temp')}</span>
                </div>
              </div>

              <div className="hidden sm:block w-px h-8 bg-white/20 relative z-10" />

              {/* Sea Temp — real Open-Meteo Marine value, updated hourly */}
              <div className="flex items-center gap-3 relative z-10" title={weather.seaTempUpdated ? `Red Sea surface temperature, updated ${weather.seaTempUpdated.slice(11, 16)} Cairo time (Open-Meteo Marine)` : 'Red Sea surface temperature (Open-Meteo Marine)'}>
                <Waves className="w-8 h-8 text-cyan-300 animate-pulse-glow drop-shadow-[0_0_12px_rgba(6,182,212,0.8)]" />
                <div className="flex flex-col">
                  <span className="text-white font-extrabold text-xl tracking-tight leading-none drop-shadow-md">{weather.seaTemp !== null ? `${weather.seaTemp}°C` : '—°C'}</span>
                  <span className="text-cyan-300 text-[11px] font-bold uppercase tracking-wider mt-1">{t('weather.sea')}{weather.seaTempUpdated ? ` · ${weather.seaTempUpdated.slice(11, 16)}` : ''}</span>
                </div>
              </div>

              {exchangeRates.eur && (
                <>
                  <div className="hidden md:block w-px h-8 bg-white/20 relative z-10" />
                  {/* Exchange Rates */}
                  <div className="hidden md:flex items-center gap-3 relative z-10">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1">
                        <Euro className="w-3.5 h-3.5 text-amber-400" />
                        <span className="text-white font-bold text-xs tracking-tight">{exchangeRates.eur} <span className="text-[10px] text-slate-300 font-normal">EGP</span></span>
                      </div>
                      {exchangeRates.usd && (
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-white font-bold text-xs tracking-tight">{exchangeRates.usd} <span className="text-[10px] text-slate-300 font-normal">EGP</span></span>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </m.div>
          </div>

          {/* Right Column: 2-by-2 Sliding Trip Showcase (All Trips) */}
          <m.div
            initial={{ opacity: 0, x: 30 }}
            animate={introDone ? { opacity: 1, x: 0 } : { opacity: 0, x: 30 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
            onMouseEnter={() => setIsSliderPaused(true)}
            onMouseLeave={() => setIsSliderPaused(false)}
            onFocus={() => setIsSliderPaused(true)}
            onBlur={() => setIsSliderPaused(false)}
            ref={tiltRef}
            style={{
              transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="lg:col-span-5 flex flex-col gap-3"
          >
            <div className="relative overflow-hidden">
              <AnimatePresence mode="wait" custom={slideDirection}>
                <m.div
                  key={slideIndex}
                  custom={slideDirection}
                  initial={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, x: slideDirection > 0 ? 56 : -56 }
                  }
                  animate={introDone ? { opacity: 1, x: 0 } : { opacity: 0, x: 30 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, x: slideDirection > 0 ? -56 : 56 }
                  }
                  transition={{ duration: shouldReduceMotion ? 0.15 : 0.38, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5"
                >
                  {tripPairs[slideIndex]?.map((trip, cardIdx) => {
                    const isCyan = cardIdx === 0;
                    return (
                      <Link
                        key={trip.id}
                        to={`/trip/${trip.id}`}
                        className={`group relative rounded-3xl overflow-hidden aspect-[4/5] p-5 flex flex-col justify-between border ${
                          isCyan
                            ? 'border-cyan-400/45 hover:border-cyan-300 shadow-[0_20px_50px_rgba(6,182,212,0.25)] hover:shadow-[0_25px_70px_rgba(6,182,212,0.5)]'
                            : 'border-amber-400/50 hover:border-amber-300 shadow-[0_20px_50px_rgba(245,158,11,0.25)] hover:shadow-[0_25px_70px_rgba(245,158,11,0.5)]'
                        } cursor-pointer transition-all duration-500 bg-slate-900/40`}
                      >
                        {introFading && (
                        <img
                          src={trip.image}
                          srcSet={imageSrcSet(trip.image)}
                          sizes="(max-width: 640px) 100vw, 400px"
                          alt={trip.title}
                          width={400}
                          height={500}
                          decoding="async"
                          loading="lazy"
                          fetchPriority="low"
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 brightness-105"
                        />
                        )}

                        {/* Rich Gradient Vignette */}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0e294b]/85 via-[#0e294b]/25 to-transparent transition-all duration-500" />

                        {/* Top Location Badge */}
                        <div className="relative z-10 flex justify-between items-start gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-[10px] uppercase font-black tracking-widest backdrop-blur-md border shadow-lg flex items-center gap-1.5 ${
                              isCyan
                                ? 'text-cyan-200 bg-cyan-950/80 border-cyan-400/50'
                                : 'text-amber-200 bg-amber-950/80 border-amber-400/50'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full animate-ping ${
                                isCyan ? 'bg-cyan-400' : 'bg-amber-400'
                              }`}
                            />
                            {trip.location}
                          </span>
                        </div>

                        {/* Bottom Details */}
                        <div className="relative z-10">
                          <span
                            className={`text-[10px] uppercase font-bold tracking-wider block mb-0.5 ${
                              isCyan ? 'text-cyan-300' : 'text-amber-300'
                            }`}
                          >
                            {trip.category} · {trip.duration}
                          </span>
                          <h2
                            className={`text-base sm:text-lg font-black text-white mb-2 leading-snug line-clamp-2 transition-colors drop-shadow-md ${
                              isCyan ? 'group-hover:text-cyan-200' : 'group-hover:text-amber-200'
                            }`}
                          >
                            {trip.title}
                          </h2>
                          <div className="flex items-center justify-between pt-2 border-t border-white/15">
                            <span className="text-xs text-white/85">
                              {t('trips.price')}{' '}
                              <strong className="text-white text-sm font-black">
                                {formatPrice(trip.price)}
                              </strong>
                            </span>
                            <div
                              className={`w-7 h-7 rounded-full border flex items-center justify-center transition-all ${
                                isCyan
                                  ? 'bg-cyan-500/30 border-cyan-400/50 text-cyan-200 group-hover:bg-cyan-400 group-hover:text-black'
                                  : 'bg-amber-500/30 border-amber-400/50 text-amber-200 group-hover:bg-amber-400 group-hover:text-black'
                              }`}
                            >
                              <ChevronRight className="w-4 h-4 transition-colors" />
                            </div>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </m.div>
              </AnimatePresence>
            </div>

            {/* Compact Slider Controls */}
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold tracking-widest uppercase text-white/70">
                {String(slideIndex + 1).padStart(2, '0')} / {String(tripPairs.length).padStart(2, '0')} · {trips.length} Experiences
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous trips slide"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next trips slide"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </m.div>
        </div>
      </div>

      {/* Luxury Animated Scroll Indicator */}
      <div className="relative z-10 flex justify-center pb-8">
        <button 
          onClick={scrollToTrips}
          aria-label="Scroll to trips"
          className="group flex flex-col items-center gap-2 text-white/50 hover:text-gold transition-colors"
        >
          <span className="text-[10px] uppercase font-bold tracking-[0.25em] text-white/60 group-hover:text-gold transition-colors">{t('hero.cta.explore')}</span>
          <div className="w-5 h-8 rounded-full border-2 border-white/30 group-hover:border-gold/60 flex justify-center pt-1.5 transition-colors">
            <m.div 
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
              className="w-1 h-2 bg-gold rounded-full" 
            />
          </div>
        </button>
      </div>
    </section>
  );
}
