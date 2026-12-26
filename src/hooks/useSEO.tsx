import { PHONE_E164 } from '../lib/contact';
import { useEffect } from 'react';
import { removeAlternatesExcept, setAlternate, setCanonical, setJsonLd, setMeta, setTitle, OG_IMAGE } from '../lib/head';
import { useTranslation } from '@/i18n';
import type { Trip } from '../data/trips';
import { localizeTrip } from '../data/localizedContent';
import { useLocalized } from './useLocalized';
import { ogImagePath } from '../lib/images';

export function useSEO(cityName?: string, trip?: Trip) {
  const { t, i18n } = useTranslation();
  const languageCode = i18n.language?.split('-')[0] || 'en';
  useLocalized(languageCode);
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
  // SEO honesty (audit wave 3): only en + ar/de/fr/es/ru have real
  // localized folders, and only on home/city/static routes. Other UI
  // languages switch in-page (?lang=) and canonicalize to the English
  // URL, so they are never declared as hreflang alternates.
  const FOLDER_LANGS = ['ar', 'de', 'fr', 'es', 'ru'];
  const barePath = canonicalPath.replace(/^\/(ar|de|fr|es|ru)(?=\/|$)/, '') || '/';
  const isFolderRoute = ['/', '/transportation', '/about', '/contact', '/faq', '/blog', '/privacy', '/terms'].includes(barePath) || barePath.startsWith('/city/');
  const enUrl = 'https://kemetvacation.com' + (barePath === '/' ? '/' : barePath);
  const canonicalUrl = isFolderRoute && FOLDER_LANGS.includes(languageCode)
    ? `https://kemetvacation.com/${languageCode}${barePath === '/' ? '/' : barePath}`
    : enUrl;
  const hreflangLngs = ['en', ...FOLDER_LANGS]; // proven folder locales only
  const ogLocales: Record<string, string> = { en: 'en_US', ar: 'ar_EG', de: 'de_DE', fr: 'fr_FR', es: 'es_ES', it: 'it_IT', ru: 'ru_RU', pt: 'pt_PT', nl: 'nl_NL', pl: 'pl_PL', tr: 'tr_TR', zh: 'zh_CN', ja: 'ja_JP', ko: 'ko_KR' };
  const ogLocale = ogLocales[languageCode] || languageCode;
  const ogImage = trip
    ? `https://kemetvacation.com${ogImagePath(trip.image)}`
    : OG_IMAGE;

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
    "image": OG_IMAGE,
    "description": description,
    "inLanguage": languageCode,
    "telephone": PHONE_E164,
    "priceRange": "€€",
    "currenciesAccepted": "EUR",
    "knowsLanguage": ["en", "ar", "de", "fr", "es", "ru"],
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "El Kawthar, Front of Sindbad Hotel, 1st Floor",
      "addressLocality": "Hurghada",
      "addressRegion": "Red Sea Governorate",
      "addressCountry": "EG"
    },
    "geo": { "@type": "GeoCoordinates", "latitude": 27.1919, "longitude": 33.8305 },
    "hasMap": "https://www.google.com/maps/search/?api=1&query=27.1919,33.8305",
    "sameAs": [
      "https://www.facebook.com/vacationinegypt",
      "https://www.instagram.com/vacationinegypt",
      
      "https://www.youtube.com/@vacationinegypt",
      
      
      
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
        "priceValidUntil": "2027-06-30",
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

  // Keep the head in sync on SPA navigation/language change. Static
  // prerendered tags are upserted in place (see lib/head.ts).
  const jsonLdKey = JSON.stringify(jsonLdData);
  useEffect(() => {
    setTitle(title);
    document.documentElement.lang = languageCode;
    document.documentElement.dir = dir;
    setMeta('name', 'description', metaDescription);
    setMeta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', metaDescription);
    setMeta('property', 'og:locale', ogLocale);
    setMeta('property', 'og:type', trip ? 'article' : 'website');
    setMeta('property', 'og:site_name', 'KEMET VACATION');
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:image', ogImage);
    setMeta('property', 'og:image:type', ogImage.endsWith('.webp') ? 'image/webp' : 'image/jpeg');
    setMeta('property', 'og:image:alt', title);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', metaDescription);
    setMeta('name', 'twitter:image', ogImage);
    setMeta('name', 'twitter:image:alt', title);
    setCanonical(canonicalUrl);
    const alternates: [string, string][] = isFolderRoute
      ? [['en', enUrl], ...FOLDER_LANGS.map((l): [string, string] => [l, `https://kemetvacation.com/${l}${barePath === '/' ? '/' : barePath}`])]
      : [['en', enUrl]];
    removeAlternatesExcept([...alternates.map(([l]) => l), 'x-default']);
    for (const [l, href] of alternates) setAlternate(l, href);
    setAlternate('x-default', enUrl);
    jsonLdData.forEach((schemaObj, i) => setJsonLd(`seo-${i}`, schemaObj));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, metaDescription, canonicalUrl, canonicalBaseUrl, languageCode, dir, ogLocale, ogImage, jsonLdKey]);

  return null;
}
