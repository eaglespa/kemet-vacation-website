import Navigation from '@/components/Navigation';
import Footer from '@/sections/Footer';
import { HelpCircle } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export default function FAQPage() {
  const { t } = useTranslation();

  const faqs = [
    { q: t('faq.q1'), a: t('faq.a1') },
    { q: t('faq.q2'), a: t('faq.a2') },
    { q: t('faq.q3'), a: t('faq.a3') },
    { q: t('faq.q4'), a: t('faq.a4') },
    { q: t('faq.q5'), a: t('faq.a5') },
    { q: t('faq.q6'), a: t('faq.a6') },
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://kemetvacation.com/' },
      { '@type': 'ListItem', position: 2, name: 'FAQ', item: 'https://kemetvacation.com/faq' },
    ],
  };

  return (
    <div className="min-h-screen bg-navy text-ink">
      <Helmet>
        <title>Frequently Asked Questions | KEMET VACATION</title>
        <meta
          name="description"
          content="Answers to common questions about visiting Hurghada and Egypt: best travel season, visas, safety, currencies, booking, and meal inclusions."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://kemetvacation.com/faq" />
        <meta property="og:title" content="Frequently Asked Questions | KEMET VACATION" />
        <meta property="og:description" content="Everything you need to know about booking luxury Egypt tours with KEMET VACATION." />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="KEMET VACATION" />
        <meta property="og:url" content="https://kemetvacation.com/faq" />
        <meta property="og:image" content="https://kemetvacation.com/logo.jpg" />
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </Helmet>

      <Navigation />

      <main id="main-content" className="pt-32 pb-24 section-padding">
        <div className="max-w-4xl mx-auto space-y-8">
          <nav aria-label="Breadcrumb" className="text-sm text-ink/60 flex items-center gap-2">
            <Link to="/" className="hover:text-gold transition-colors">Home</Link>
            <span>/</span>
            <span className="text-ink font-medium">FAQ</span>
          </nav>

          <div className="glass-strong p-8 md:p-12 rounded-3xl border border-ink/10 space-y-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gold/20 flex items-center justify-center border border-gold/30">
                <HelpCircle className="w-6 h-6 text-gold" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold">{t('faq.title')}</h1>
                <p className="text-ink/70 text-sm mt-1">{t('faq.subtitle')}</p>
              </div>
            </div>

            <div className="space-y-6">
              {faqs.map((item, idx) => (
                <section key={idx} className="p-6 rounded-2xl bg-ink/5 border border-ink/10">
                  <h2 className="text-lg font-bold text-ink mb-2">{item.q}</h2>
                  <p className="text-ink/75 leading-relaxed">{item.a}</p>
                </section>
              ))}
            </div>

            <div className="pt-4 border-t border-ink/10 flex flex-wrap gap-3">
              <Link to="/contact" className="px-5 py-2.5 rounded-xl bg-gold-gradient text-white font-semibold text-sm">
                Ask Our Concierge
              </Link>
              <Link to="/#trips" className="px-5 py-2.5 rounded-xl border border-ink/20 text-ink font-semibold text-sm hover:border-gold transition-colors">
                Browse All Tours
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
