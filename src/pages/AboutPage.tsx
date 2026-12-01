import Navigation from '@/components/Navigation';
import Footer from '@/sections/Footer';
import { Award, Compass, MapPin, ShieldCheck, Users } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router';

export default function AboutPage() {
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://kemetvacation.com/' },
      { '@type': 'ListItem', position: 2, name: 'About Us', item: 'https://kemetvacation.com/about' },
    ],
  };

  return (
    <div className="min-h-screen bg-navy text-ink">
      <Helmet>
        <title>About KEMET VACATION | Luxury Egypt Tours &amp; Red Sea Concierge</title>
        <meta
          name="description"
          content="Learn about KEMET VACATION, our Hurghada Marina headquarters, licensed Egyptologist guides, and PADI-certified Red Sea diving teams."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://kemetvacation.com/about" />
        <meta property="og:title" content="About KEMET VACATION | Luxury Egypt Tours" />
        <meta
          property="og:description"
          content="Based at Hurghada Marina Boulevard, KEMET VACATION curates private Nile cruises, Pyramids access, and Red Sea yacht charters."
        />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="KEMET VACATION" />
        <meta property="og:url" content="https://kemetvacation.com/about" />
        <meta property="og:image" content="https://kemetvacation.com/logo.jpg" />
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </Helmet>

      <Navigation />

      <main id="main-content" className="pt-32 pb-24 section-padding">
        <div className="max-w-4xl mx-auto space-y-8">
          <nav aria-label="Breadcrumb" className="text-sm text-ink/60 flex items-center gap-2">
            <Link to="/" className="hover:text-gold transition-colors">Home</Link>
            <span>/</span>
            <span className="text-ink font-medium">About Us</span>
          </nav>

          <div className="glass-strong p-8 md:p-12 rounded-3xl border border-ink/10 space-y-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gold mb-2">
                Hurghada Marina Boulevard · Egypt
              </p>
              <h1 className="text-3xl md:text-5xl font-bold mb-4">About KEMET VACATION</h1>
              <p className="text-ink/75 text-lg leading-relaxed">
                KEMET VACATION is a luxury travel and concierge operator based at Hurghada Marina Boulevard
                in Egypt&apos;s Red Sea Governorate. We curate 52 private and small-group journeys across
                Hurghada, Cairo &amp; Giza, Luxor, Aswan, Alexandria, and Sharm El Sheikh.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl bg-ink/5 border border-ink/10 space-y-2">
                <Award className="w-6 h-6 text-gold" />
                <h2 className="text-lg font-bold">Licensed Egyptologist Guides</h2>
                <p className="text-sm text-ink/70">
                  Historical excursions in Cairo, Luxor, Aswan, and Alexandria are led by licensed
                  multilingual Egyptologist guides.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-ink/5 border border-ink/10 space-y-2">
                <Compass className="w-6 h-6 text-gold" />
                <h2 className="text-lg font-bold">PADI &amp; CMAS Marine Teams</h2>
                <p className="text-sm text-ink/70">
                  Red Sea diving and yacht excursions operate with safety-certified marine instructors
                  and private air-conditioned transfers.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-ink/5 border border-ink/10 space-y-2">
                <Users className="w-6 h-6 text-gold" />
                <h2 className="text-lg font-bold">24/7 Multilingual Concierge</h2>
                <p className="text-sm text-ink/70">
                  Our reservations team supports guests across 32 interface languages with WhatsApp
                  booking confirmation typically within 2 hours.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-ink/5 border border-ink/10 space-y-2">
                <ShieldCheck className="w-6 h-6 text-gold" />
                <h2 className="text-lg font-bold">Credentials &amp; Licensing</h2>
                <p className="text-sm text-ink/70">
                  Egyptian Ministry of Tourism &amp; Chamber of Tourism Establishments registration
                  details are available upon request via{' '}
                  <a href="mailto:hello@kemetvacation.com" className="text-gold underline">
                    hello@kemetvacation.com
                  </a>.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-ink/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm text-ink/70">
                <MapPin className="w-4 h-4 text-gold" />
                <span>Hurghada Marina Boulevard, Hurghada, Red Sea Governorate 84511, EG</span>
              </div>
              <div className="flex gap-3">
                <Link
                  to="/contact"
                  className="px-5 py-2.5 rounded-xl bg-gold-gradient text-white font-semibold text-sm"
                >
                  Contact Concierge
                </Link>
                <Link
                  to="/#trips"
                  className="px-5 py-2.5 rounded-xl border border-ink/20 text-ink font-semibold text-sm hover:border-gold transition-colors"
                >
                  Explore 52 Trips
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
