import { PHONE_DISPLAY, TEL_HREF, waLink } from '@/lib/contact';
import { m } from 'framer-motion';
import { Link, useNavigate } from '@/lib/router';
import { useApp } from '@/context/AppContext';
import { Phone, MapPin, Instagram, Facebook, Youtube, ChevronRight, CheckCircle2, Shield, MessageCircle } from 'lucide-react';

// Designer credit numbers (ROMERO'S STUDIOS) — separate from the KEMET
// VACATION booking WhatsApp in src/lib/contact.ts, which stays unchanged.
const designerNumbers = [
  { display: '+20 120 303 1230', e164: '+201203031230', wa: '201203031230' },
  { display: '+20 113 361 9446', e164: '+201133619446', wa: '201133619446' },
];

const socialLinks = [
  {
    href: 'https://www.instagram.com/vacationinegypt',
    label: 'Follow KEMET VACATION on Instagram',
    icon: Instagram,
    bg: 'linear-gradient(135deg, #405DE6, #5851DB, #833AB4, #C13584, #E1306C, #FD1D1D)',
    shadow: 'rgba(225,48,108,0.6)',
    name: 'Instagram',
  },
  {
    href: 'https://www.facebook.com/vacationinegypt',
    label: 'Follow KEMET VACATION on Facebook',
    icon: Facebook,
    bg: '#1877F2',
    shadow: 'rgba(24,119,242,0.6)',
    name: 'Facebook',
  },
  {
    href: 'https://www.youtube.com/@vacationinegypt',
    label: 'Subscribe to KEMET VACATION on YouTube',
    icon: Youtube,
    bg: '#FF0000',
    shadow: 'rgba(255,0,0,0.6)',
    name: 'YouTube',
  },
];

const trustBadges = [
  { icon: Shield, label: 'SSL Secured', color: '#4ade80' },
  { icon: MapPin, label: 'Hurghada Based', color: '#D4AF37' },
  { icon: CheckCircle2, label: 'WhatsApp Booking', color: '#63B3ED' },
];

export default function Footer() {
  const { t } = useApp();
  const navigate = useNavigate();

  const handleLogoClick = () => {
    if (window.location.pathname !== '/') {
      navigate('/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (id: string) => {
    if (id === 'transportation') {
      navigate('/transportation');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (window.location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 300);
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="relative overflow-hidden" style={{ background: 'linear-gradient(180deg, #0b1736 0%, #0f2352 50%, #08132e 100%)' }}>
      {/* Ambient glow orbs */}
      <m.div
        animate={{ opacity: [0.1, 0.25, 0.1] }}
        transition={{ duration: 6, repeat: Infinity }}
        className="absolute top-0 left-1/4 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.35), transparent 70%)' }}
      />
      <m.div
        animate={{ opacity: [0.08, 0.2, 0.08] }}
        transition={{ duration: 8, repeat: Infinity, delay: 3 }}
        className="absolute bottom-0 right-1/4 w-80 h-80 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.35), transparent 70%)' }}
      />

      {/* Top glowing border */}
      <div className="h-px w-full" style={{ background: 'linear-gradient(90deg, transparent, rgba(245,158,11,0.6), rgba(6,182,212,0.6), transparent)' }} />

      <div className="section-padding py-16 relative">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12">

          {/* Brand Column */}
          <div className="lg:col-span-1">
            <m.button
              onClick={handleLogoClick}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
              className="relative flex items-center gap-3.5 mb-6 group cursor-pointer"
            >
              {/* Logo glow backlight */}
              <m.div
                animate={{ opacity: [0, 0.5, 0] }}
                transition={{ duration: 2.5, repeat: Infinity }}
                className="absolute -inset-2 rounded-xl blur-lg pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(212,175,55,0.3), transparent)' }}
              />
              <img
                src="/logo.webp"
                alt="KEMET VACATION"
                loading="lazy"
                width={64}
                height={64}
                className="h-14 w-auto relative z-10 shrink-0 object-contain"
                style={{ filter: 'drop-shadow(0 0 12px rgba(212,175,55,0.4))' }}
              />
            </m.button>

            <p className="text-white/40 text-sm leading-relaxed mb-6">
              Luxury travel experiences across Egypt's most extraordinary destinations.
              Curated with precision, delivered with passion.
            </p>

            {/* Social links */}
            <div className="flex gap-3 mb-6">
              {socialLinks.map((social, i) => {
                const Icon = social.icon;
                return (
                  <m.a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 * i }}
                    whileHover={{ scale: 1.15, y: -4 }}
                    whileTap={{ scale: 0.95 }}
                    className="w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-300"
                    style={{
                      background: social.bg,
                      boxShadow: `0 4px 20px ${social.shadow}`,
                    }}
                  >
                    <Icon className="w-5 h-5 text-white" />
                  </m.a>
                );
              })}
            </div>

            {/* Trust badges */}
            <div className="flex flex-col gap-2">
              {trustBadges.map((badge, i) => {
                const Icon = badge.icon;
                return (
                  <m.div
                    key={badge.label}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + i * 0.08 }}
                    className="flex items-center gap-2"
                  >
                    <Icon className="w-3.5 h-3.5" style={{ color: badge.color }} />
                    <span className="text-white/30 text-xs tracking-wide">{badge.label}</span>
                  </m.div>
                );
              })}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4
              className="font-bold mb-5 text-sm tracking-widest uppercase"
              style={{
                background: 'linear-gradient(135deg, #D4AF37, #FFD700)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              {t('footer.quickLinks') || 'Quick Links'}
            </h4>
            <ul className="space-y-3">
              {[
                { label: t('nav.trips'), id: 'trips' },
                { label: t('nav.vip_packages', 'VIP Packages'), id: 'vip-packages' },
                { label: t('nav.services'), id: 'services' },
                { label: t('nav.ai.planner'), id: 'planner' },
                { label: t('nav.gallery'), id: 'gallery' }
              ].map((link, i) => (
                <m.li
                  key={link.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                >
                  <m.button
                    onClick={() => scrollToSection(link.id)}
                    whileHover={{ x: 5 }}
                    className="flex items-center gap-2 text-white/40 hover:text-gold transition-colors text-sm group"
                  >
                    <m.div
                      whileHover={{ x: 3 }}
                      className="text-gold/50 group-hover:text-gold transition-colors"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </m.div>
                    {link.label}
                  </m.button>
                </m.li>
              ))}
              {[
                { label: 'About Us', to: '/about' },
                { label: 'Travel Insights (Blog)', to: '/blog' },
                { label: 'FAQ', to: '/faq' },
                { label: 'Contact Us', to: '/contact' },
              ].map((routeLink) => (
                <li key={routeLink.to}>
                  <Link
                    to={routeLink.to}
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="flex items-center gap-2 text-white/40 hover:text-gold transition-colors text-sm group"
                  >
                    <ChevronRight className="w-3 h-3 text-gold/50 group-hover:text-gold transition-colors" />
                    {routeLink.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4
              className="font-bold mb-5 text-sm tracking-widest uppercase"
              style={{
                background: 'linear-gradient(135deg, #63B3ED, #90CDF4)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              {t('footer.ourServices') || 'Our Services'}
            </h4>
            <ul className="space-y-3">
              {[
                { label: t('footer.hotels', 'Hotels'), defaultLabel: 'Hotels', id: 'services' },
                { label: t('nav.transport', 'Private Transportation'), defaultLabel: 'Private Transportation', id: 'transportation' },
                { label: t('footer.privateTours', 'Private Tours'), defaultLabel: 'Private Tours', id: 'trips' },
                { label: t('footer.groupBookings', 'Group Bookings'), defaultLabel: 'Group Bookings', id: 'services' },
                { label: t('footer.vipConcierge', 'VIP Concierge'), defaultLabel: 'VIP Concierge', id: 'services' }
              ].map((link, i) => {
                const displayLabel = (!link.label || link.label.startsWith('footer.') || link.label.startsWith('services.'))
                  ? link.defaultLabel
                  : link.label;

                return (
                  <m.li
                    key={link.id + i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 }}
                  >
                    <m.button
                      onClick={() => scrollToSection(link.id)}
                      whileHover={{ x: 5 }}
                      className="flex items-center gap-2 text-white/40 hover:text-cyan-400 transition-colors text-sm group cursor-pointer"
                    >
                      <ChevronRight className="w-3 h-3 text-cyan-500/50 group-hover:text-cyan-400 transition-colors" />
                      {displayLabel}
                    </m.button>
                  </m.li>
                );
              })}
            </ul>
          </div>

          {/* Contact + Newsletter */}
          <div>
            <h4
              className="font-bold mb-5 text-sm tracking-widest uppercase"
              style={{
                background: 'linear-gradient(135deg, #D4AF37, #FFD700)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              {t('footer.contact')}
            </h4>
            <ul className="space-y-4 mb-8">
              <li className="flex items-start gap-3 group">
                <m.div
                  whileHover={{ scale: 1.2 }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.2)' }}
                >
                  <MapPin className="w-4 h-4 text-gold" />
                </m.div>
                <span className="text-white/40 text-sm pt-1.5">El Kawthar, Front of Sindbad Hotel, 1st Floor, Hurghada, Red Sea Governorate, Egypt</span>
              </li>
              <li className="flex items-center gap-3 group">
                <m.div
                  whileHover={{ scale: 1.2 }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.2)' }}
                >
                  <Phone className="w-4 h-4 text-gold" />
                </m.div>
                <a href={TEL_HREF} className="text-white/40 hover:text-gold text-sm transition-colors">
                  {PHONE_DISPLAY}
                </a>
              </li>            </ul>
          </div>
        </div>


        {/* Bottom Bar */}
        <div className="pt-8 relative">
          {/* Divider */}
          <div className="h-px w-full mb-8" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)' }} />

          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-col md:flex-row items-center gap-2 md:gap-6">
              <p className="text-white/25 text-sm">
                © 2026 KEMET VACATION. {t('footer.rights') || 'All rights reserved.'}
              </p>

              {/* Designer credit + designer numbers (not the booking number) */}
              <div
                className="inline-flex max-w-full flex-col items-center justify-center gap-1 px-5 py-2.5 rounded-3xl sm:rounded-full text-center"
                style={{
                  border: '1px solid rgba(212,175,55,0.25)',
                  background: 'rgba(212,175,55,0.05)',
                }}
              >
                <span
                  className="text-[11px] sm:text-xs tracking-[0.18em] font-bold"
                  style={{
                    background: 'linear-gradient(135deg, #D4AF37, #FFD700)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    filter: 'drop-shadow(0 0 6px rgba(212,175,55,0.6))',
                  }}
                >
                  DESIGNED BY ROMERO'S STUDIOS
                </span>
                <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                  {designerNumbers.map((n) => (
                    <span key={n.wa} className="inline-flex items-center gap-1.5">
                      <a
                        href={`tel:${n.e164}`}
                        aria-label={`Call the designer, Romero's Studios, on ${n.display}`}
                        className="text-xs sm:text-sm font-semibold tracking-wide text-white/85 hover:text-gold transition-colors"
                        dir="ltr"
                      >
                        {n.display}
                      </a>
                      <a
                        href={`https://wa.me/${n.wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`WhatsApp the designer, Romero's Studios, on ${n.display}`}
                        className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[#25D366] hover:scale-110 transition-transform"
                        style={{ background: 'rgba(37,211,102,0.12)', border: '1px solid rgba(37,211,102,0.35)' }}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    </span>
                  ))}
                </span>
              </div>
            </div>

            <div className="flex gap-6">
              {[
                { label: 'Privacy Policy', href: '/privacy' },
                { label: 'Terms of Service', href: '/terms' },
                { label: 'Cookie Policy', href: '/privacy#cookies' },
                { label: 'Review your trip', href: waLink('Hello KEMET VACATION, I would like to review my trip.') },
              ].map((link) => (
                <Link
                  key={link.label}
                  to={link.href}
                  className="text-white/30 hover:text-white/70 text-sm transition-colors duration-300"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
