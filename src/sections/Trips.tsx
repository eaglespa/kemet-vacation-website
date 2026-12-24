import { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { useApp } from '@/context/AppContext';
import { trips as tripsCore } from '@/data/tripsCore';
import { withCardDetail } from '@/data/tripsCardDetail';

// Card fields load with this section/route, not the home hero.
const trips = tripsCore.map(withCardDetail);
// HOT badge means something only if it is rare: max 6 across the catalogue
// (audit 2026-12-24 design #3 — previously nearly every card was HOT).
const HOT_IDS = new Set(tripsCore.filter((t) => t.hot).slice(0, 6).map((t) => t.id));
import { categories, cities } from '@/data/tripsMeta';
import { localizeTrip, tripUiText } from '@/data/localizedContent';
import { useLocalized } from '@/hooks/useLocalized';
import { 
  Clock, 
  MapPin, 
  Heart, 
  Waves, 
  Landmark, 
  Compass, 
  Ship, 
  Palmtree, 
  Sparkles, 
  Flame, 
  CheckCircle2, 
  ArrowRight, 
  MessageCircle,
  SlidersHorizontal
} from 'lucide-react';
import DeferredSection from '@/components/DeferredSection';
// Heavy interactive map: separate chunk, mounted as it nears the viewport.
const EgyptMap = lazy(() => import('@/components/EgyptMap'));
import { m, AnimatePresence } from 'framer-motion';
import { imageSrcSet } from '@/lib/images';
import { Link } from '@/lib/router';

// Category specific styling configuration
const categoryThemeMap: Record<string, {
  gradient: string;
  glowColor: string;
  badgeGradient: string;
  titleHover: string;
  priceGradient: string;
  chipBg: string;
  icon: typeof Waves;
  shadowHover: string;
}> = {
  Sea: {
    gradient: 'from-[#0f2847] via-[#14365e] to-[#1b3a5f]',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    badgeGradient: 'from-[#0f2847] via-[#14365e] to-[#1b3a5f]',
    titleHover: 'group-hover:text-amber-700',
    priceGradient: 'from-amber-700 to-yellow-700',
    chipBg: 'bg-amber-50 text-amber-900 border-amber-200/80',
    icon: Waves,
    shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
  },
  Historical: {
    gradient: 'from-amber-500 via-yellow-500 to-orange-600',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    badgeGradient: 'from-amber-500 via-orange-500 to-yellow-600',
    titleHover: 'group-hover:text-amber-600',
    priceGradient: 'from-amber-600 to-orange-600',
    chipBg: 'bg-amber-50 text-amber-800 border-amber-200/80',
    icon: Landmark,
    shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
  },
  Adventure: {
    gradient: 'from-amber-600 via-yellow-600 to-amber-700',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    badgeGradient: 'from-amber-600 via-yellow-600 to-amber-700',
    titleHover: 'group-hover:text-amber-700',
    priceGradient: 'from-amber-700 to-yellow-700',
    chipBg: 'bg-amber-50 text-amber-900 border-amber-200/80',
    icon: Compass,
    shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
  },
  Cruise: {
    gradient: 'from-[#0f2847] via-[#14365e] to-[#1b3a5f]',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    badgeGradient: 'from-[#0f2847] via-[#14365e] to-[#1b3a5f]',
    titleHover: 'group-hover:text-amber-700',
    priceGradient: 'from-amber-700 to-yellow-700',
    chipBg: 'bg-amber-50 text-amber-900 border-amber-200/80',
    icon: Ship,
    shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
  },
  Relaxation: {
    gradient: 'from-[#14365e] via-[#0f2847] to-[#1b3a5f]',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    badgeGradient: 'from-[#14365e] to-[#0f2847]',
    titleHover: 'group-hover:text-amber-700',
    priceGradient: 'from-amber-700 to-yellow-700',
    chipBg: 'bg-amber-50 text-amber-900 border-amber-200/80',
    icon: Palmtree,
    shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
  },
};

const defaultTheme = {
  gradient: 'from-[#0f2847] via-[#14365e] to-[#1b3a5f]',
  glowColor: 'rgba(245, 158, 11, 0.45)',
  badgeGradient: 'from-[#0f2847] to-[#14365e]',
  titleHover: 'group-hover:text-amber-700',
  priceGradient: 'from-amber-700 to-yellow-700',
  chipBg: 'bg-amber-50 text-amber-900 border-amber-200/80',
  icon: Sparkles,
  shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
};

const categoryIconMap: Record<string, typeof Waves> = {
  All: Sparkles,
  Sea: Waves,
  Historical: Landmark,
  Adventure: Compass,
  Cruise: Ship,
  Relaxation: Palmtree,
};

export default function Trips() {
  const { t, language, formatPrice, wishlist, toggleWishlist, setIsWhatsAppOpen, setSelectedTrip } = useApp();
  useLocalized(language);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeCity, setActiveCity] = useState('All');
  const [filterMode, setFilterMode] = useState<'category' | 'city'>('category');
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const filteredTrips = useMemo(() => trips.filter(trip => {
    const categoryMatch = activeCategory === 'All' || trip.category === activeCategory;
    const cityMatch = activeCity === 'All' || trip.location.toLowerCase().includes(activeCity.toLowerCase());
    return categoryMatch && cityMatch;
  }), [activeCategory, activeCity]);

  // Render the grid in batches as the visitor scrolls (same cards, same
  // order, same look) instead of mounting all 52 cards + animations at
  // once. A sentinel below the grid grows the batch ahead of the viewport.
  const BATCH = 12;
  const [visibleCount, setVisibleCount] = useState(BATCH);
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setVisibleCount(BATCH); }, [activeCategory, activeCity, filterMode]);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const grow = () =>
      setVisibleCount((c) => Math.min(c + BATCH, filteredTrips.length));
    // IntersectionObserver alone can miss a fast jump scroll that passes
    // the sentinel between frames; a scroll check covers that case.
    const check = () => {
      if (el.getBoundingClientRect().top <= window.innerHeight + 1400) grow();
    };
    check();
    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) grow(); },
        { rootMargin: '1400px 0px' },
      );
      observer.observe(el);
    }
    window.addEventListener('scroll', check, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', check);
    };
  }, [filteredTrips.length, visibleCount]);
  const visibleTrips = filteredTrips.slice(0, visibleCount);

  return (
    <section id="trips" ref={sectionRef} className="relative py-24 lg:py-32 overflow-hidden">
      {/* Dynamic Background Ambient Glow Orbs */}
      <div className="absolute top-1/4 -left-40 w-96 h-96 bg-gradient-to-tr from-amber-400/15 via-yellow-300/10 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-1/3 -right-40 w-96 h-96 bg-gradient-to-bl from-amber-400/15 via-orange-300/10 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-2/3 left-1/3 w-[500px] h-[500px] bg-gradient-to-r from-amber-400/10 via-yellow-300/10 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="section-padding relative z-10">
        {/* Header */}
        <div className={`text-center mb-14 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-blue-500/10 via-amber-500/10 to-yellow-500/10 border border-amber-500/20 text-amber-600 font-semibold text-xs uppercase tracking-wider mb-4 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" style={{ animationDuration: '6s' }} />
            <span>{t('trips.subtitle') || 'Explore Premier Egypt Experiences'}</span>
          </div>
          <h2 className="text-3xl md:text-5xl lg:text-6xl font-extrabold text-ink mb-4 tracking-tight">
            {t('trips.title')}
          </h2>
          <p className="text-base md:text-lg text-ink/70 max-w-2xl mx-auto leading-relaxed">
            {tripUiText(language, 'tripsIntro')}
          </p>
        </div>

        {/* Map Explorer with dynamic city filter link */}
        <div className="mb-14">
          <DeferredSection placeholderClassName="min-h-[720px]" rootMargin="900px 0px">
            <Suspense fallback={<div className="min-h-[720px]" />}>
              <EgyptMap
                selectedCity={activeCity !== 'All' ? activeCity : undefined}
                onSelectCity={(city) => {
                  setFilterMode('city');
                  setActiveCity(city);
                  setActiveCategory('All');
                }}
              />
            </Suspense>
          </DeferredSection>
        </div>

        {/* Filter Toggle */}
        <div className="flex justify-center mb-8">
          <div className="glass p-1.5 rounded-2xl flex gap-1.5 shadow-md border border-white/60 bg-white/70 backdrop-blur-xl">
            <button
              onClick={() => { setFilterMode('category'); setActiveCity('All'); setActiveCategory('All'); }}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 flex items-center gap-2 ${
                filterMode === 'category' 
                  ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 text-slate-950 font-bold shadow-lg shadow-amber-500/30 scale-105' 
                  : 'text-ink/70 hover:text-ink hover:bg-white/50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t('trips.byType')}
            </button>
            <button
              onClick={() => { setFilterMode('city'); setActiveCategory('All'); setActiveCity('All'); }}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 flex items-center gap-2 ${
                filterMode === 'city' 
                  ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 text-slate-950 font-bold shadow-lg shadow-amber-500/30 scale-105' 
                  : 'text-ink/70 hover:text-ink hover:bg-white/50'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {t('trips.byCity')}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className={`flex flex-wrap justify-center gap-2.5 md:gap-3 mb-14 transition-all duration-700 delay-100 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <button
            onClick={() => { setActiveCategory('All'); setActiveCity('All'); }}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 flex items-center gap-2 ${
              activeCategory === 'All' && activeCity === 'All'
                ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 text-slate-950 font-bold shadow-lg shadow-amber-500/30 scale-105'
                : 'glass text-ink/75 hover:text-ink hover:bg-white/90 hover:scale-102 border border-slate-200/80 shadow-sm'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            {t('trips.filter.all')}
          </button>
          
          {filterMode === 'category' ? (
            categories.filter(cat => cat !== 'All').map((cat) => {
              const theme = categoryThemeMap[cat] || defaultTheme;
              const IconComp = categoryIconMap[cat] || Sparkles;
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => { setActiveCategory(cat); setActiveCity('All'); }}
                  className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 flex items-center gap-2 ${
                    isSelected
                      ? `bg-gradient-to-r ${theme.gradient} text-white shadow-lg shadow-amber-500/30 scale-105`
                      : 'glass text-ink/75 hover:text-ink hover:bg-white/80 hover:scale-102 border border-slate-200/60 shadow-sm'
                  }`}
                >
                  <IconComp className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
                  {t(`trips.filter.${cat.toLowerCase()}`) || cat}
                </button>
              );
            })
          ) : (
            cities.map((city) => {
              const isSelected = activeCity === city;
              return (
                <button
                  key={city}
                  onClick={() => { setActiveCity(city); setActiveCategory('All'); }}
                  className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 flex items-center gap-2 ${
                    isSelected
                      ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 text-slate-950 font-bold shadow-lg shadow-amber-500/30 scale-105'
                      : 'glass text-ink/75 hover:text-ink hover:bg-white/80 hover:scale-102 border border-slate-200/60 shadow-sm'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-600" />
                  {city}
                </button>
              );
            })
          )}
        </div>

        {/* Trips Grid */}
        <m.div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-7">
          <AnimatePresence>
          {visibleTrips.map((trip) => {
            const lt = localizeTrip(trip, language);
            const theme = categoryThemeMap[trip.category] || defaultTheme;
            const CategoryIcon = theme.icon;
            const isWishlisted = Array.isArray(wishlist) && wishlist.includes(trip.id);

            return (
              <m.div
                key={trip.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4 }}
                className="group relative h-full [content-visibility:auto] [contain-intrinsic-size:auto_560px]"
              >
                {/* Dynamic Glowing Ambient Aura on Card Hover */}
                <div 
                  className={`absolute -inset-0.5 rounded-[26px] bg-gradient-to-r ${theme.gradient} opacity-0 group-hover:opacity-100 blur-md transition-all duration-500 -z-10 group-hover:scale-[1.01]`} 
                />

                {/* Card Container */}
                <div className={`relative rounded-3xl bg-white/95 backdrop-blur-2xl border border-slate-200/70 group-hover:border-transparent shadow-md transition-all duration-500 ease-out group-hover:-translate-y-2.5 ${theme.shadowHover} overflow-hidden flex flex-col h-full`}>
                  
                  {/* Top Animated Color Bar */}
                  <div className={`h-1.5 w-full bg-gradient-to-r ${theme.gradient} transform scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500 ease-out`} />

                  {/* Image Stage */}
                  <div className="relative h-60 w-full overflow-hidden bg-slate-900">
                    <Link to={`/trip/${trip.id}`} className="block w-full h-full cursor-pointer">
                      <img
                        src={trip.image}
                        srcSet={imageSrcSet(trip.image)}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                        decoding="async"
                        alt={t('alt.trip', { title: lt.title })}
                        loading="lazy"
                        width={400}
                        height={240}
                        className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-115 group-hover:rotate-0.5 group-hover:brightness-105"
                      />
                    </Link>

                    {/* Gradient Vignettes */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent pointer-events-none" />
                    
                    {/* Light Sweep Glare on Hover */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />

                    {/* Badges on Top-Left */}
                    <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5 z-10 pointer-events-none">
                      {/* Category Badge */}
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold text-white shadow-md backdrop-blur-md bg-gradient-to-r ${theme.badgeGradient} transition-transform duration-300 group-hover:scale-105`}>
                        <CategoryIcon className="w-3 h-3 text-white" />
                        {t(`trips.filter.${trip.category.toLowerCase()}`) || trip.category}
                      </span>

                      {/* Hot Badge */}
                      {HOT_IDS.has(trip.id) && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-500 shadow-lg shadow-amber-500/30 text-slate-950 animate-pulse">
                          <Flame className="w-3 h-3 text-slate-950 animate-bounce" />
                          {t('trips.hot')}
                        </span>
                      )}

                    </div>

                    {/* Top-Right Wishlist Heart Button */}
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleWishlist(trip.id);
                      }}
                      title={isWishlisted ? t('wishlist.saved') : t('wishlist.save')}
                      aria-label="Toggle Wishlist"
                      className="absolute top-3.5 right-3.5 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/80 hover:bg-white backdrop-blur-md flex items-center justify-center shadow-lg transition-all duration-300 hover:scale-115 active:scale-90 z-20 group/heart"
                    >
                      <Heart 
                        className={`w-4 h-4 transition-all duration-300 ${
                          isWishlisted 
                            ? 'fill-red-500 text-red-500 scale-110' 
                            : 'text-slate-700 group-hover/heart:text-red-500 group-hover/heart:scale-115'
                        }`} 
                      />
                    </button>

                    {/* Bottom-Left Duration Pill */}
                    <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-xl shadow-md border border-white/60 group-hover:bg-white transition-colors duration-300 z-10 pointer-events-none">
                      <Clock className="w-3.5 h-3.5 text-amber-500 transition-transform duration-300 group-hover:rotate-12" />
                      <span className="text-xs font-bold text-slate-900">{lt.duration}</span>
                    </div>

                    {/* Bottom-Right Starting Price Pill */}
                    <div className="absolute bottom-3 right-3 z-10 pointer-events-none">
                      <div className="bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-2xl flex flex-col items-end border border-white/70 shadow-lg group-hover:scale-105 transition-transform duration-300">
                        <span className="text-[9px] uppercase font-bold tracking-wider text-slate-500 leading-none mb-0.5">
                          {t('trips.startingFrom')}
                        </span>
                        <div className="flex items-baseline gap-0.5">
                          <span className={`text-lg font-black bg-gradient-to-r ${theme.priceGradient} bg-clip-text text-transparent leading-none`}>
                            {formatPrice(trip.price)}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 ml-0.5">{t('trip.perPerson')}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Content Area */}
                  <div className="p-5 flex flex-col flex-1">
                    
                    {/* Location & Duration Badges */}
                    <div className="flex items-center gap-2 mb-3">
                      <span className="inline-flex items-center gap-1 bg-blue-50/90 text-blue-700 border border-blue-200/70 rounded-lg px-2.5 py-1 text-[11px] font-bold group-hover:bg-amber-50 transition-colors">
                        <Clock className="w-3 h-3 text-amber-600 group-hover:rotate-45 transition-transform duration-300" />
                        <span>{lt.duration}</span>
                      </span>

                      <span className="inline-flex items-center gap-1 bg-amber-50/90 text-amber-800 border border-amber-200/70 rounded-lg px-2.5 py-1 text-[11px] font-bold group-hover:bg-amber-100 transition-colors">
                        <MapPin className="w-3 h-3 text-amber-600 group-hover:animate-bounce" />
                        <span className="truncate max-w-[110px]">{lt.location}</span>
                      </span>
                    </div>

                    {/* Title */}
                    <Link to={`/trip/${trip.id}`} className="block mb-2 group/title">
                      <h3 className={`text-slate-900 font-bold text-base md:text-lg leading-snug line-clamp-1 transition-colors duration-300 ${theme.titleHover}`}>
                        {lt.title}
                      </h3>
                    </Link>

                    {/* Description */}
                    <p className="text-slate-600 text-xs leading-relaxed line-clamp-2 mb-4">
                      {lt.description}
                    </p>

                    {/* Highlights Preview */}
                    {lt.highlights && lt.highlights.length > 0 && (
                      <div className="space-y-1.5 mb-4 bg-slate-50/80 p-2.5 rounded-xl border border-slate-100/80">
                        {lt.highlights.slice(0, 2).map((hl, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="truncate">{hl}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Card Footer */}
                    <div className="pt-3.5 mt-auto border-t border-slate-100 flex items-center justify-between gap-2">
                      {/* Availability Pulse Dot */}
                      <div className="flex items-center gap-1.5">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                        </span>
                        <span className="text-[11px] font-bold text-amber-800">
                          {t('trips.available')}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2">
                        {/* Details Arrow Link */}
                        <Link
                          to={`/trip/${trip.id}`}
                          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all duration-300 hover:scale-105"
                          title={t('trips.details')}
                          aria-label={t('trips.details')}
                        >
                          <ArrowRight className="w-4 h-4 text-slate-700 group-hover:translate-x-0.5 transition-transform" />
                        </Link>

                        {/* WhatsApp / Book CTA */}
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedTrip(trip.id);
                            setIsWhatsAppOpen(true);
                          }}
                          className="bg-gradient-to-r from-[#128C7E] via-[#0e7a6e] to-[#075E54] hover:from-[#0e7a6e] hover:to-[#075E54] text-white shadow-md shadow-[#25D366]/25 hover:shadow-lg hover:shadow-[#25D366]/40 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold transition-all duration-300 hover:scale-105 active:scale-95 flex items-center gap-1.5 group/btn"
                        >
                          <MessageCircle className="w-3.5 h-3.5 group-hover/btn:rotate-12 transition-transform" />
                          <span>{t('trips.book')}</span>
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              </m.div>
            );
          })}
          </AnimatePresence>
        </m.div>
        {visibleCount < filteredTrips.length && (
          <div ref={sentinelRef} aria-hidden="true" className="h-2" />
        )}
      </div>
    </section>
  );
}

