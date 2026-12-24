import { imageSrcSet } from '@/lib/images';
import { useParams, Link } from '@/lib/router';
import { useApp } from '@/context/AppContext';
import { trips as tripsCore } from '@/data/tripsCore';
import { withCardDetail } from '@/data/tripsCardDetail';

// Card fields load with this section/route, not the home hero.
const trips = tripsCore.map(withCardDetail);
// HOT badge max 6 catalogue-wide (same set as Trips.tsx).
const HOT_IDS = new Set(tripsCore.filter((t) => t.hot).slice(0, 6).map((t) => t.id));
import { localizeTrip } from '@/data/localizedContent';
import { useLocalized } from '@/hooks/useLocalized';
import { longformText } from '@/data/longformContent';
import {
  Clock,
  MapPin,
  ArrowLeft,
  Heart,
  CheckCircle2,
  ArrowRight,
  MessageCircle,
  Sparkles,
  Waves,
  Landmark,
  Compass,
  Ship,
  Palmtree,
  Flame,
} from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import Navigation from '@/components/Navigation';
import Footer from '@/sections/Footer';
import { useEffect, useMemo } from 'react';
import { useSEO } from '@/hooks/useSEO';

/* ── Shared category theme map (aligned with Trips.tsx) ── */
const categoryThemeMap: Record<string, {
  gradient: string;
  glowColor: string;
  badgeGradient: string;
  titleHover: string;
  priceGradient: string;
  shadowHover: string;
  icon: React.ComponentType<{ className?: string }>;
}> = {
  Sea: {
    gradient: 'from-[#0f2847] via-[#14365e] to-[#1b3a5f]',
    glowColor: 'rgba(6,182,212,0.45)',
    badgeGradient: 'from-[#0f2847] via-[#14365e] to-[#1b3a5f]',
    titleHover: 'group-hover:text-amber-700',
    priceGradient: 'from-amber-700 to-yellow-700',
    shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
    icon: Waves,
  },
  Historical: {
    gradient: 'from-amber-500 via-yellow-500 to-orange-600',
    glowColor: 'rgba(245,158,11,0.45)',
    badgeGradient: 'from-amber-500 via-orange-500 to-yellow-600',
    titleHover: 'group-hover:text-amber-600',
    priceGradient: 'from-amber-600 to-orange-600',
    shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
    icon: Landmark,
  },
  Adventure: {
    gradient: 'from-amber-600 via-yellow-600 to-amber-700',
    glowColor: 'rgba(249,115,22,0.45)',
    badgeGradient: 'from-amber-600 via-yellow-600 to-amber-700',
    titleHover: 'group-hover:text-amber-700',
    priceGradient: 'from-amber-700 to-yellow-700',
    shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
    icon: Compass,
  },
  Cruise: {
    gradient: 'from-[#0f2847] via-[#14365e] to-[#1b3a5f]',
    glowColor: 'rgba(99,102,241,0.45)',
    badgeGradient: 'from-[#0f2847] via-[#14365e] to-[#1b3a5f]',
    titleHover: 'group-hover:text-amber-700',
    priceGradient: 'from-amber-700 to-yellow-700',
    shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
    icon: Ship,
  },
  Relaxation: {
    gradient: 'from-[#14365e] via-[#0f2847] to-[#1b3a5f]',
    glowColor: 'rgba(16,185,129,0.45)',
    badgeGradient: 'from-[#14365e] to-[#0f2847]',
    titleHover: 'group-hover:text-amber-700',
    priceGradient: 'from-amber-700 to-yellow-700',
    shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
    icon: Palmtree,
  },
};

const defaultTheme = {
  gradient: 'from-[#0f2847] via-[#14365e] to-[#1b3a5f]',
  glowColor: 'rgba(59,130,246,0.45)',
  badgeGradient: 'from-[#0f2847] to-[#14365e]',
  titleHover: 'group-hover:text-amber-700',
  priceGradient: 'from-amber-700 to-yellow-700',
  shadowHover: 'group-hover:shadow-[0_20px_45px_-12px_rgba(245,158,11,0.35)]',
  icon: Sparkles,
};

/** Capitalise every word, e.g. "cairo & giza" → "Cairo & Giza" */
const toTitleCase = (str: string) =>
  str.replace(/\b\w/g, (c) => c.toUpperCase());

export default function CityPage() {
  const { cityName } = useParams();
  const { t, language, formatPrice, wishlist, toggleWishlist, setIsWhatsAppOpen, setSelectedTrip } = useApp();
  useLocalized(language);

  const cleanCity = cityName ? decodeURIComponent(cityName).replace(/-/g, ' ').trim() : '';
  const searchCity = cleanCity.toLowerCase();
  const displayName = cleanCity ? toTitleCase(cleanCity) : '';
  const seo = useSEO(displayName);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [cityName]);

  const cityTrips = useMemo(() => trips.filter(trip => {
    if (!searchCity) return false;
    const loc = trip.location.toLowerCase();
    return loc.includes(searchCity) ||
      searchCity.includes(loc) ||
      (searchCity.includes('luxor') && searchCity.includes('aswan') && (loc.includes('luxor') || loc.includes('aswan'))) ||
      ((searchCity === 'cairo' || searchCity === 'cairo & giza') && loc === 'cairo');
  }), [searchCity]);

  return (
    <>
      {seo}
      <div className="min-h-screen text-white relative selection:bg-amber-400 selection:text-slate-950">

        {/* ── Global Unified Video Background (Identical to Home page) ── */}
        <div className="fixed inset-0 z-[-2] bg-black" aria-hidden="true">
          <img src="/images/hero-redsea-800.webp" srcSet="/images/hero-redsea-400.webp 400w, /images/hero-redsea-800.webp 800w, /images/hero-redsea.webp 1200w" sizes="100vw" alt="" aria-hidden="true" width={1200} height={686} decoding="async" className="w-full h-full object-cover opacity-70" />
          {/* Brighter overlay — video stays very prominent */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#04060C]/75 via-[#04060C]/45 to-[#04060C]/80 backdrop-blur-[0.5px]" />
        </div>

        <Navigation />

        <main id="main-content" className="relative z-10 pt-32 pb-24">

          {/* ── Ambient glow orbs (matching website luxury feel) ── */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden -z-10" aria-hidden="true">
            <div className="absolute top-20 -left-40 w-[600px] h-[600px] bg-gradient-to-tr from-amber-500/15 via-yellow-400/10 to-transparent rounded-full blur-[140px]" />
            <div className="absolute top-40 -right-40 w-[500px] h-[500px] bg-gradient-to-bl from-amber-500/15 via-orange-400/10 to-transparent rounded-full blur-[140px]" />
            <div className="absolute bottom-20 left-1/3 w-[600px] h-[600px] bg-gradient-to-r from-blue-600/10 via-amber-500/10 to-transparent rounded-full blur-[140px]" />
          </div>

          <div className="section-padding max-w-7xl mx-auto">

            {/* ── Breadcrumb / Back Link ── */}
            <m.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Link
                to="/"
                className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white/10 hover:bg-white/15 backdrop-blur-xl border border-white/20 text-white/90 hover:text-white transition-all text-xs font-bold uppercase tracking-wider mb-8 group shadow-sm hover:border-amber-400/50"
              >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform text-amber-400" />
                <span>{t('trip.backToTrips') || 'Back to All Trips'}</span>
              </Link>
            </m.div>

            {/* ── Hero Header ── */}
            <m.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="mb-14"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-blue-500/20 border border-amber-400/30 text-amber-300 font-bold text-xs uppercase tracking-widest mb-4 shadow-sm backdrop-blur-md">
                <MapPin className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                <span>{longformText(language, 'cityGuide')}</span>
              </div>

              <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-white mb-4 tracking-tight drop-shadow-lg">
                {displayName}{' '}
                <span
                  style={{
                    background: 'linear-gradient(135deg, #FFE259 0%, #FFA751 50%, #FFD700 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {t('trips.title')}
                </span>
              </h1>

              <p className="text-lg md:text-xl text-slate-300 max-w-2xl leading-relaxed">
{longformText(language, 'cityDiscover', { city: displayName })}
              </p>

              {/* Stats row */}
              {cityTrips.length > 0 && (
                <m.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex flex-wrap gap-3 mt-6"
                >
                  <div className="px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 flex items-center gap-2 text-xs font-bold text-slate-200 shadow-sm">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>{longformText(language, 'cityCurated', { n: cityTrips.length })}</span>
                  </div>
                  <div className="px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 flex items-center gap-2 text-xs font-bold text-slate-200 shadow-sm">
                    <MapPin className="w-4 h-4 text-amber-400" />
                    <span>{displayName}, Egypt</span>
                  </div>
                  <div className="px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 flex items-center gap-2 text-xs font-bold text-slate-200 shadow-sm">
                    <CheckCircle2 className="w-4 h-4 text-amber-400" />
                    <span>{longformText(language, 'cityInstant')}</span>
                  </div>
                </m.div>
              )}
            </m.div>

            {/* ── Trips Grid ── */}
            {cityTrips.length > 0 ? (
              <m.div
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-7"
              >
                <AnimatePresence>
                  {cityTrips.map((trip, i) => {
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
                        transition={{ duration: 0.4, delay: i * 0.06 }}
                        className="group relative h-full"
                      >
                        {/* Dynamic glowing ambient aura */}
                        <div
                          className={`absolute -inset-0.5 rounded-[26px] bg-gradient-to-r ${theme.gradient} opacity-0 group-hover:opacity-100 blur-md transition-all duration-500 -z-10 group-hover:scale-[1.01]`}
                        />

                        {/* Card Container */}
                        <div className={`relative rounded-3xl bg-white/95 backdrop-blur-2xl border border-slate-200/70 group-hover:border-transparent shadow-md transition-all duration-500 ease-out group-hover:-translate-y-2.5 ${theme.shadowHover} overflow-hidden flex flex-col h-full text-slate-900`}>

                          {/* Top animated color bar */}
                          <div className={`h-1.5 w-full bg-gradient-to-r ${theme.gradient} transform scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500 ease-out`} />

                          {/* Image Stage */}
                          <div className="relative h-60 w-full overflow-hidden bg-slate-900">
                            <Link to={`/trip/${trip.id}`} className="block w-full h-full">
                              <img
                                src={trip.image}
                                srcSet={imageSrcSet(trip.image)}
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                                decoding="async"
                                alt={t('alt.trip', { title: lt.title })}
                                loading="lazy"
                                width={400}
                                height={240}
                                className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-110 group-hover:brightness-105"
                              />
                            </Link>

                            {/* Gradient Vignettes */}
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent pointer-events-none" />

                            {/* Glare sweep */}
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />

                            {/* Badges — Top Left */}
                            <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5 z-10 pointer-events-none">
                              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold text-white shadow-md backdrop-blur-md bg-gradient-to-r ${theme.badgeGradient}`}>
                                <CategoryIcon className="w-3 h-3 text-white" />
                                {t(`trips.filter.${trip.category.toLowerCase()}`) || trip.category}
                              </span>
                              {HOT_IDS.has(trip.id) && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-500 shadow-lg shadow-amber-500/30 text-slate-950 animate-pulse">
                                  <Flame className="w-3 h-3 text-yellow-300" />
                                  {t('trips.hot')}
                                </span>
                              )}
                            </div>

                            {/* Wishlist Heart — Top Right */}
                            <button
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWishlist(trip.id); }}
                              title={isWishlisted ? t('wishlist.saved') : t('wishlist.save')}
                              aria-label="Toggle Wishlist"
                              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/80 hover:bg-white backdrop-blur-md flex items-center justify-center shadow-lg transition-all duration-300 hover:scale-115 active:scale-90 z-20 group/heart"
                            >
                              <Heart className={`w-4 h-4 transition-all duration-300 ${isWishlisted ? 'fill-red-500 text-red-500 scale-110' : 'text-slate-700 group-hover/heart:text-red-500'}`} />
                            </button>

                            {/* Duration Pill — Bottom Left */}
                            <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-xl shadow-md border border-white/60 z-10 pointer-events-none">
                              <Clock className="w-3.5 h-3.5 text-amber-500" />
                              <span className="text-xs font-bold text-slate-900">{trip.duration}</span>
                            </div>

                            {/* Price Pill — Bottom Right */}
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
                            {/* Meta Chips */}
                            <div className="flex items-center gap-2 mb-3">
                              <span className="inline-flex items-center gap-1 bg-blue-50/90 text-blue-700 border border-blue-200/70 rounded-lg px-2.5 py-1 text-[11px] font-bold">
                                <Clock className="w-3 h-3 text-amber-600" />
                                {lt.duration}
                              </span>
                              <span className="inline-flex items-center gap-1 bg-amber-50/90 text-amber-800 border border-amber-200/70 rounded-lg px-2.5 py-1 text-[11px] font-bold">
                                <MapPin className="w-3 h-3 text-amber-600" />
                                <span className="truncate max-w-[110px]">{lt.location}</span>
                              </span>
                            </div>

                            {/* Title */}
                            <Link to={`/trip/${trip.id}`} className="block mb-2">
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
                              <div className="flex items-center gap-1.5">
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                                </span>
                                <span className="text-[11px] font-bold text-amber-800">
                                  {t('trips.available')}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <Link
                                  to={`/trip/${trip.id}`}
                                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-all duration-300 hover:scale-105"
                                  title={t('trips.details')}
                                  aria-label={t('trips.details')}
                                >
                                  <ArrowRight className="w-4 h-4 text-slate-700" />
                                </Link>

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
            ) : (
              /* ── Premium Frosted Empty State ── */
              <m.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="text-center py-20 px-6 rounded-3xl bg-white/10 backdrop-blur-2xl border border-white/20 max-w-2xl mx-auto shadow-2xl"
              >
                <div className="relative inline-block mb-6">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400/30 via-amber-500/20 to-blue-500/30 border border-white/30 backdrop-blur-xl flex items-center justify-center mx-auto shadow-xl">
                    <MapPin className="w-9 h-9 text-amber-300" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 flex items-center justify-center shadow-md">
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                  </div>
                </div>

                <h2 className="text-2xl md:text-3xl font-black text-white mb-3">
                  Coming Soon to{' '}
                  <span
                    style={{
                      background: 'linear-gradient(135deg, #FFE259 0%, #FFA751 50%, #FFD700 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {displayName}
                  </span>
                </h2>
                <p className="text-slate-300 text-sm md:text-base max-w-md mx-auto mb-8 leading-relaxed">
                  We're curating exclusive VIP experiences for {displayName}. Explore our other luxury destinations or connect with our concierge.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link
                    to="/#trips"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-yellow-500 via-amber-500 to-blue-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/30 hover:shadow-amber-500/50 hover:-translate-y-0.5 transition-all duration-300"
                  >
                    <Sparkles className="w-4 h-4" />
                    Explore All Trips
                  </Link>
                  <Link
                    to="/"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-white/10 hover:bg-white/15 backdrop-blur-xl border border-white/20 text-white font-bold text-xs uppercase tracking-wider hover:-translate-y-0.5 transition-all duration-300"
                  >
                    <ArrowLeft className="w-4 h-4 text-amber-400" />
                    Back to Home
                  </Link>
                </div>
              </m.div>
            )}
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
