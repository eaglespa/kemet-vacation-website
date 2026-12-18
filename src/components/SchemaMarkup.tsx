import { Helmet } from 'react-helmet-async';
import { supportedLngs } from '@/i18n';

const languageNames: Record<string, string> = {
  en: 'English', de: 'German', fr: 'French', ru: 'Russian', ar: 'Arabic',
  it: 'Italian', es: 'Spanish', zh: 'Chinese', ja: 'Japanese', ko: 'Korean',
  nl: 'Dutch', pl: 'Polish', tr: 'Turkish', pt: 'Portuguese', sv: 'Swedish',
  cs: 'Czech', uk: 'Ukrainian', hu: 'Hungarian', ro: 'Romanian', sk: 'Slovak',
  da: 'Danish', no: 'Norwegian', fi: 'Finnish', sr: 'Serbian', bg: 'Bulgarian',
  hi: 'Hindi', id: 'Indonesian', el: 'Greek', vi: 'Vietnamese',
  kk: 'Kazakh', lt: 'Lithuanian'
};

/**
 * Site-wide entity schema only (Organization/TravelAgency + WebSite).
 * Per-page schema (TouristTrip/Product/Breadcrumb/FAQ/Article) is emitted
 * once by scripts/prerender.mjs into the static HTML and, for trip/city
 * pages, by useSEO. This component previously also injected a 52-trip
 * ItemList and an FAQPage on every route, duplicating the static graph,
 * bloating every page, and claiming FAQ rich results where no FAQ is shown.
 */
export default function SchemaMarkup() {
  const availableLanguage = supportedLngs
    .filter((l) => l !== 'he')
    .map((l) => languageNames[l] || l);

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": ["Organization", "TravelAgency"],
    "@id": "https://kemetvacation.com/#organization",
    "name": "KEMET VACATION",
    "alternateName": "Kemet Vacation",
    "url": "https://kemetvacation.com/",
    "logo": { "@type": "ImageObject", "url": "https://kemetvacation.com/logo.png" },
    "image": "https://kemetvacation.com/logo.jpg",
    "description": "Premier luxury travel agency in Egypt, specializing in private Red Sea yacht charters, Nile cruises, VIP Cairo Pyramids access, and bespoke multi-day expeditions across Hurghada, Cairo, Luxor, Aswan, Sharm El Sheikh, and Alexandria.",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Hurghada Marina Boulevard",
      "addressLocality": "Hurghada",
      "addressRegion": "Red Sea Governorate",
      "postalCode": "84511",
      "addressCountry": "EG"
    },
    "telephone": "+201131312402",
    "contactPoint": [
      {
        "@type": "ContactPoint",
        "telephone": "+201131312402",
        "contactType": "reservations",
        "areaServed": "Worldwide",
        "availableLanguage": availableLanguage
      }
    ],
    "priceRange": "$$",
    "currenciesAccepted": "USD, EUR, GBP, EGP",
    "paymentAccepted": "Cash, Credit Card, Wire Transfer",
    "openingHours": "Mo-Su 00:00-24:00",
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": 27.2579,
      "longitude": 33.8116
    },
    "areaServed": { "@type": "Country", "name": "Egypt" },
    "sameAs": [
      "https://www.facebook.com/kemetvacation",
      "https://www.instagram.com/kemetvacation",
      "https://www.tiktok.com/@kemetvacation",
      "https://www.youtube.com/@kemetvacation",
      "https://x.com/kemetvacation",
      "https://www.linkedin.com/company/kemetvacation",
      "https://www.pinterest.com/kemetvacation"
    ]
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://kemetvacation.com/#website",
    "name": "KEMET VACATION",
    "url": "https://kemetvacation.com/",
    "publisher": { "@id": "https://kemetvacation.com/#organization" },
    "inLanguage": supportedLngs.filter((l) => l !== 'he')
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(organizationSchema)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(websiteSchema)}
      </script>
    </Helmet>
  );
}
