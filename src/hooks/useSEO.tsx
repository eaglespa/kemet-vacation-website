import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { supportedLngs } from '../i18n';
import type { Trip } from '../data/trips';
import { localizeTrip } from '../data/localizedContent';
import { ogImagePath } from '../lib/images';

export function useSEO(cityName?: string, trip?: Trip) {
  const { t, i18n } = useTranslation();
  const languageCode = i18n.language?.split('-')[0] || 'en';
  const rtlLanguages = ['ar'];
  const dir = rtlLanguages.includes(languageCode) ? 'rtl' : 'ltr';

  let title = t('seo.title');
  let description = t('seo.description');

  if (trip) {
    const lt = localizeTrip(trip, languageCode);
    title = `${lt.title} | Luxury Egypt Tours | KEMET VACATION`;
    description = lt.description;
  } else if (cityName) {
    const cityIdRaw = cityName.toLowerCase().replace(/\s+/g, '');
    const cityId = cityIdRaw === 'sharmelsheikh' ? 'sharm' : cityIdRaw;
    const cityTitleKey = `seo.city.${cityId}.title`;
    const cityDescKey = `seo.city.${cityId}.description`;
    const cityTitle = t(cityTitleKey);
    const cityDesc = t(cityDescKey);
    if (cityTitle !== cityTitleKey) title = cityTitle;
    if (cityDesc !== cityDescKey) description = cityDesc;
  }

  const metaDescription = description.length > 160
    ? description.slice(0, 157).replace(/\s+\S*$/, '') + '…'
    : description;
  const canonicalPath = window.location.pathname.replace(/\/$/, '');
  const canonicalBaseUrl = 'https://kemetvacation.com' + (canonicalPath || '/');
  // Self-referencing canonical per language; English is the bare URL (x-default).
  const canonicalUrl = languageCode === 'en' ? canonicalBaseUrl : `${canonicalBaseUrl}?lang=${languageCode}`;
  const hreflangLngs = supportedLngs.filter((l) => l !== 'he');
  const ogLocales: Record<string, string> = { en: 'en_US', ar: 'ar_EG', de: 'de_DE', fr: 'fr_FR', es: 'es_ES', it: 'it_IT', ru: 'ru_RU', pt: 'pt_PT', nl: 'nl_NL', pl: 'pl_PL', tr: 'tr_TR', zh: 'zh_CN', ja: 'ja_JP', ko: 'ko_KR' };
  const ogLocale = ogLocales[languageCode] || languageCode;
  const ogImage = trip
    ? `https://kemetvacation.com${ogImagePath(trip.image)}`
    : 'https://kemetvacation.com/logo.jpg';

  // Dynamic Google JSON-LD Structured Data
  const jsonLdData: any[] = [];

  // 1. Core TravelAgency Entity
  jsonLdData.push({
    "@context": "https://schema.org",
    "@type": ["Organization", "TravelAgency"],
    "@id": "https://kemetvacation.com/#organization",
    "name": "KEMET VACATION",
    "alternateName": "Kemet Vacation Egypt Tours",
    "url": "https://kemetvacation.com/",
    "logo": "https://kemetvacation.com/logo.png",
    "image": "https://kemetvacation.com/logo.jpg",
    "description": description,
    "telephone": "+201131312402",
    "priceRange": "$$",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Sheraton Road, Sakala",
      "addressLocality": "Hurghada",
      "addressRegion": "Red Sea Governorate",
      "postalCode": "84511",
      "addressCountry": "EG"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": 27.2579,
      "longitude": 33.8116
    },
    "sameAs": [
      "https://www.facebook.com/kemetvacation",
      "https://www.instagram.com/kemetvacation",
      "https://www.tiktok.com/@kemetvacation",
      "https://www.youtube.com/@kemetvacation",
      "https://x.com/kemetvacation",
      "https://www.linkedin.com/company/kemetvacation",
      "https://www.pinterest.com/kemetvacation"
    ]
  });

  // 2. WebSite Entity
  jsonLdData.push({
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://kemetvacation.com/#website",
    "url": "https://kemetvacation.com/",
    "name": "KEMET VACATION",
    "publisher": { "@id": "https://kemetvacation.com/#organization" },
    "inLanguage": hreflangLngs
  });

  // FAQPage schema is emitted by the prerender only where FAQs are visible (/ and /faq).

  // 4. TouristTrip & Product Schema for specific trip pages
  if (trip) {
    jsonLdData.push({
      "@context": "https://schema.org",
      "@type": "TouristTrip",
      "name": localizeTrip(trip, languageCode).title,
      "description": localizeTrip(trip, languageCode).description,
      "image": `https://kemetvacation.com${ogImagePath(trip.image)}`,
      "url": canonicalUrl,
      "provider": { "@id": "https://kemetvacation.com/#organization" },
      "inLanguage": languageCode,
      "touristType": ["Luxury Travelers", "Couples", "Families", "Adventure Seekers"],
      "itinerary": {
        "@type": "ItemList",
        "itemListElement": localizeTrip(trip, languageCode).highlights.map((h, i) => ({
          "@type": "ListItem",
          "position": i + 1,
          "name": h
        }))
      }
    });

    jsonLdData.push({
      "@context": "https://schema.org",
      "@type": "Product",
      "name": localizeTrip(trip, languageCode).title,
      "description": localizeTrip(trip, languageCode).description,
      "image": `https://kemetvacation.com${ogImagePath(trip.image)}`,
      "brand": {
        "@type": "Brand",
        "name": "KEMET VACATION"
      },
      "offers": {
        "@type": "Offer",
        "url": canonicalUrl,
        "priceCurrency": trip.currency || "EUR",
        "price": trip.price,
        "availability": "https://schema.org/InStock",
        "validFrom": new Date().toISOString().split('T')[0],
        "priceValidUntil": new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        "seller": { "@id": "https://kemetvacation.com/#organization" }

      }
    });

    jsonLdData.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://kemetvacation.com/"
        },
        ...(['Hurghada', 'Cairo', 'Luxor', 'Aswan', 'Alexandria', 'Sharm El Sheikh'].includes(trip.location)
          ? [{
              "@type": "ListItem",
              "position": 2,
              "name": trip.location,
              "item": `https://kemetvacation.com/city/${trip.location.toLowerCase().replace(/\s+/g, '-')}`
            }]
          : []),
        {
          "@type": "ListItem",
          "position": 3,
          "name": localizeTrip(trip, languageCode).title,
          "item": `https://kemetvacation.com/trip/${trip.id}`
        }
      ]
    });
  } else if (cityName) {
    jsonLdData.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://kemetvacation.com/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": `${cityName} Experiences`,
          "item": `https://kemetvacation.com/city/${cityName.toLowerCase().replace(/\s+/g, '-')}`
        }
      ]
    });
  }

  return (
    <Helmet>
      <title>{title}</title>
      <html lang={languageCode} dir={dir} />
      <meta name="description" content={metaDescription} />
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:locale" content={ogLocale} />
      <meta property="og:type" content={trip ? 'article' : 'website'} />
      <meta property="og:site_name" content="KEMET VACATION" />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:type" content={ogImage.endsWith('.webp') ? 'image/webp' : 'image/jpeg'} />
      <meta property="og:image:alt" content={title} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={metaDescription} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={title} />
      <link rel="canonical" href={canonicalUrl} />
      {hreflangLngs.map(l => (
        <link key={l} rel="alternate" hrefLang={l} href={l === 'en' ? canonicalBaseUrl : `${canonicalBaseUrl}?lang=${l}`} />
      ))}
      <link rel="alternate" hrefLang="x-default" href={canonicalBaseUrl} />

      {/* Structured Data Scripts */}
      {jsonLdData.map((schemaObj, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(schemaObj)}
        </script>
      ))}
    </Helmet>
  );
}
