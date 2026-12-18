import Navigation from '@/components/Navigation';
import Footer from '@/sections/Footer';
import { Scale } from 'lucide-react';
import { Helmet } from '@/lib/head';
import { useTranslation } from '@/i18n';
import { supportedLngs } from '@/i18n';
import { legalText } from '@/data/localizedContent';
import { useLocalized } from '@/hooks/useLocalized';

export default function TermsOfService() {
  const { i18n } = useTranslation();
  useLocalized(i18n.language);
  const lang = i18n.language?.split('-')[0] || 'en';
  const L = legalText(lang);
  const title = L.termsTitle;

  return (
    <div className="min-h-screen bg-navy text-ink">
      <Helmet>
        <title>{`${title} | KEMET VACATION`}</title>
        <meta name="description" content={title} />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content={`${title} | KEMET VACATION`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="KEMET VACATION" />
        <meta property="og:url" content="https://kemetvacation.com/terms" />
        <meta property="og:image" content="https://kemetvacation.com/logo.jpg" />
        <link rel="canonical" href="https://kemetvacation.com/terms" />
        {supportedLngs.filter(l => l !== lang && l !== 'he').map(l => (
          <link key={l} rel="alternate" hrefLang={l} href={`https://kemetvacation.com/terms?lang=${l}`} />
        ))}
        <link rel="alternate" hrefLang="x-default" href="https://kemetvacation.com/terms" />
      </Helmet>
      <Navigation />
      <main className="pt-32 pb-24 section-padding">
        <div className="max-w-4xl mx-auto glass-strong p-8 md:p-12 rounded-3xl border border-ink/10">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gold/20 flex items-center justify-center border border-gold/30">
              <Scale className="w-6 h-6 text-gold" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold">{title}</h1>
          </div>
          <div className="space-y-8 text-ink/70 leading-relaxed">
            <section>
              <h2 className="text-xl font-bold text-ink mb-4">{L.tH[0]}</h2>
              <p>{L.tB[0]}</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-ink mb-4">{L.tH[1]}</h2>
              <p>{L.tB[1]}</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-ink mb-4">{L.tH[2]}</h2>
              <p>{L.tB[2]}</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-ink mb-4">{L.tH[3]}</h2>
              <p>{L.tB[3]}</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-ink mb-4">{L.tH[4]}</h2>
              <p>{L.tB[4]}</p>
            </section>
            <section>
              <h2 className="text-xl font-bold text-ink mb-4">{L.tH[5]}</h2>
              <p>{L.tB[5]}</p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
