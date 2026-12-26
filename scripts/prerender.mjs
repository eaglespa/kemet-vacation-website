// Per-route prerender for the KEMET VACATION SPA.
//
// Runs after `vite build` (wired into the build script and as postbuild).
// For every route in dist/sitemap.xml (plus any trip/blog/city route found
// in the data files) it writes static HTML derived from dist/index.html
// with that route's own title, description, canonical, Open Graph/Twitter
// tags, reciprocal hreflang (only real folders: en + ar/de/fr/es/ru on
// home/city/static routes; en + x-default elsewhere — audit wave 3),
// JSON-LD schema and a <noscript> summary, so crawlers and AI bots that
// do not execute JavaScript see the real page instead of the home shell.
// The React app hydrates/renders exactly as before; design is untouched.
//
// Output per non-home route: dist/<path>.html AND dist/<path>/index.html
// (flat file = clean-URL hosts, directory index = trailing-slash hosts;
// canonical always points at the no-trailing-slash URL).
// The script is idempotent and fails the build if verification fails.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SITE = 'https://kemetvacation.com';
const DIST = 'dist';
// UI languages the switcher offers (schema knowsLanguage only — these are
// NOT all indexed versions; hreflang below declares real folders only).
const LANGS = ['en', 'ar', 'de', 'fr', 'es', 'ru']; // proven folder locales only (CRO audit 2026-12-26)
const GUIDE_UPDATED = '2026-12-24'; // wave 3 guide/internal-link update
const PHONE = '+20 113 131 2402';
// Clean language folders for top locales on home/city/static routes
// (real localized meta exists there); trips/blog posts keep ?lang=
// until localized trip titles exist. No Hebrew.
const FOLDER_LANGS = ['ar', 'de', 'fr', 'es', 'ru'];
const FOLDER_ROUTES = ['/', '/transportation', '/about', '/contact', '/faq', '/blog', '/privacy', '/terms'];
const isFolderRoute = (path) => FOLDER_ROUTES.includes(path) || path.startsWith('/city/');
const localizedLocales = {};
for (const l of FOLDER_LANGS) {
  try { localizedLocales[l] = JSON.parse(readFileSync(`public/locales/${l}/translation.json`, 'utf8')); } catch { localizedLocales[l] = {}; }
}
// Privacy/Terms labels live in the lazy lang bundles (str[0], str[1]).
const legalLabels = {};
for (const l of FOLDER_LANGS) {
  try {
    const src = readFileSync(`src/data/lang/${l}.ts`, 'utf8');
    const arr = JSON.parse(src.slice(src.indexOf('['), src.indexOf('], "long"') + 1));
    legalLabels[l] = { privacy: arr[0], terms: arr[1] };
  } catch { legalLabels[l] = {}; }
}

const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unescapeJs = (s) => s.replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\n/g, ' ').replace(/\\\\/g, '\\');
const truncate = (s, max = 160) => {
  const clean = String(s).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')).trim() + '…';
};
const slugify = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const humanize = (slug) => slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

// ---- image dimensions (for correct og:image:width/height), best effort ----
function imageSize(publicPath) {
  try {
    const buf = readFileSync(join('public', publicPath.replace(/^\//, '')));
    if (buf.length > 24 && buf.toString('ascii', 1, 4) === 'PNG') {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    if (buf.length > 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
      const fmt = buf.toString('ascii', 12, 16);
      if (fmt === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
      if (fmt === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
      if (fmt === 'VP8L') {
        const bits = buf.readUInt32LE(21);
        return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
      }
      return null;
    }
    if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) { // JPEG: scan SOF markers
      let off = 2;
      while (off + 9 < buf.length) {
        if (buf[off] !== 0xff) { off += 1; continue; }
        const marker = buf[off + 1];
        const len = buf.readUInt16BE(off + 2);
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { height: buf.readUInt16BE(off + 5), width: buf.readUInt16BE(off + 7) };
        }
        off += 2 + len;
      }
    }
  } catch { /* missing/unreadable image: omit dimensions */ }
  return null;
}

// ---- data: trips + blog posts parsed from src/data/trips.ts ----
const tripsSrc = readFileSync('src/data/trips.ts', 'utf8');
const strField = (block, field) => {
  const m = block.match(new RegExp(field + ': "((?:[^"\\\\]|\\\\.)*)"'));
  return m ? unescapeJs(m[1]) : '';
};
const numField = (block, field) => {
  const m = block.match(new RegExp(field + ': ([0-9.]+)'));
  return m ? Number(m[1]) : null;
};

const trips = new Map();
// Only the trips array itself - later sections (services etc.) reuse the
// same object shape but are not /trip/ routes.
const tripsSection = (tripsSrc.split('export const trips')[1] || '').split('export const categories')[0];
for (const m of tripsSection.matchAll(/\n  \{\n    id: "([^"]+)",([\s\S]*?)\n  \},?/g)) {
  const [, id, block] = m;
  if (!block.includes('title:')) continue;
  const highlightsBlock = block.match(/highlights: \[([\s\S]*?)\]/)?.[1] || '';
  trips.set(id, {
    id,
    title: strField(block, 'title'),
    description: strField(block, 'description'),
    price: numField(block, 'price'),
    currency: strField(block, 'currency') || 'EUR',
    duration: strField(block, 'duration'),
    image: strField(block, 'image'),
    rating: numField(block, 'rating'),
    reviews: numField(block, 'reviews'),
    location: strField(block, 'location'),
    highlights: [...highlightsBlock.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((h) => unescapeJs(h[1])),
    included: [...(block.match(/included: \[([\s\S]*?)\]/)?.[1] || '').matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((h) => unescapeJs(h[1])),
    groupSize: strField(block, 'groupSize'),
    availability: strField(block, 'availability'),
  });
}

const blogPosts = new Map();
const blogSection = tripsSrc.split('export const blogPosts')[1] || '';
for (const m of blogSection.matchAll(/title: "((?:[^"\\]|\\.)*)",\s*\n\s*excerpt: "((?:[^"\\]|\\.)*)",\s*\n\s*image: "([^"]*)",\s*\n\s*date: "([^"]*)"/g)) {
  const title = unescapeJs(m[1]);
  blogPosts.set(slugify(title), { title, excerpt: unescapeJs(m[2]), image: m[3], date: m[4] });
}
// Guides with explicit slug/body/faq/related (JSON arrays in trips.ts)
for (const m of blogSection.matchAll(/slug: "([^"]+)",\s*\n\s*title: "((?:[^"\\]|\\.)*)",\s*\n\s*excerpt: "((?:[^"\\]|\\.)*)",\s*\n\s*image: "([^"]*)",\s*\n\s*date: "([^"]*)",\s*\n\s*category: "[^"]*",\s*\n\s*sections: (\[.*\]),\s*\n\s*table: (\[.*\]),\s*\n\s*faqs: (\[.*\]),\s*\n\s*related: (\[.*\])/g)) {
  try {
    blogPosts.delete(slugify(unescapeJs(m[2])));
    blogPosts.set(m[1], { title: unescapeJs(m[2]), excerpt: unescapeJs(m[3]), image: m[4], date: m[5],
      sections: JSON.parse(m[6]), table: JSON.parse(m[7]), faqs: JSON.parse(m[8]), related: JSON.parse(m[9]) });
  } catch { /* guide body best-effort */ }
}

// ---- city + home SEO copy from the English locale (same source as useSEO) ----
let locale = {};
try { locale = JSON.parse(readFileSync('public/locales/en/translation.json', 'utf8')); } catch { /* fallbacks below */ }
const CITY_KEYS = {
  hurghada: 'hurghada', cairo: 'cairo', luxor: 'luxor', aswan: 'aswan',
  alexandria: 'alexandria', 'sharm-el-sheikh': 'sharm',
};
const CITY_NAMES = {
  hurghada: 'Hurghada', cairo: 'Cairo', luxor: 'Luxor', aswan: 'Aswan',
  alexandria: 'Alexandria', 'sharm-el-sheikh': 'Sharm El Sheikh',
};

// Static pages: exact titles/descriptions already used by each page's Helmet.
const STATIC_PAGES = {
  '/': {
    title: 'Egypt Tours | Luxury Cairo, Pyramids & Nile Trips - KEMET VACATION',
    description: 'Luxury Egypt tours and private trips: Cairo Pyramids, Grand Egyptian Museum, Luxor, Aswan Nile cruises, Hurghada Red Sea diving and desert safaris. Book direct with KEMET VACATION.',
    h1: 'Egypt Tours - Luxury Cairo, Pyramids, Nile and Red Sea Trips by KEMET VACATION',
  },
  '/transportation': {
    title: 'Private Airport Transfers & Luxury Fleet | KEMET VACATION',
    description: 'Book private chauffeured transfers across Egypt. Safe, air-conditioned luxury sedans, VIP Hiace vans, coaster buses, and buses connecting Cairo, Hurghada, Luxor, Aswan, and Sharm El Sheikh.',
    h1: 'Private Airport Transfers & Luxury Fleet in Egypt',
  },
  '/about': {
    title: 'About KEMET VACATION | Luxury Egypt Tours & Red Sea Concierge',
    description: 'Learn about KEMET VACATION, our El Kawthar headquarters, licensed Egyptologist guides, and PADI-certified Red Sea diving teams.',
    h1: 'About KEMET VACATION',
  },
  '/contact': {
    title: 'Contact KEMET VACATION | Reservations & VIP Concierge in Egypt',
    description: 'Contact KEMET VACATION in Hurghada, Egypt. Reach our 24/7 VIP concierge by WhatsApp or phone.',
    h1: 'Contact KEMET VACATION',
  },
  '/faq': {
    title: 'Frequently Asked Questions | KEMET VACATION',
    description: 'Answers to common questions about visiting Hurghada and Egypt: best travel season, visas, safety, currencies, booking, and meal inclusions.',
    h1: 'Frequently Asked Questions',
  },
  '/blog': {
    title: 'Egypt Travel Guides & Insights | KEMET VACATION',
    description: 'Read KEMET VACATION travel guides covering Hurghada weather, Egypt visas, Red Sea diving, Cairo itineraries, and Nile cruises.',
    h1: 'Travel Insights & Guides',
  },
  '/privacy': {
    title: 'Privacy Policy | KEMET VACATION Luxury Egypt Tours',
    description: "Read KEMET VACATION's privacy policy. We are committed to protecting your personal data and privacy when using our luxury Egypt tour booking services.",
    h1: 'Privacy Policy',
  },
  '/terms': {
    title: 'Terms of Service | KEMET VACATION Luxury Egypt Tours',
    description: "Read KEMET VACATION's Terms of Service. Understand our booking policies, user obligations, and terms governing luxury Egypt tour services.",
    h1: 'Terms of Service',
  },
};

const WEBP_ONLY = /\/(HM|SP|VISA|Saqqara|hero|blob[^/]*)\.webp$/i;
const ogPath = (img) =>
  img && img.startsWith('/images/') && /\.webp$/i.test(img) && !WEBP_ONLY.test(img)
    ? img.replace(/\.webp$/i, '.jpg')
    : img;

function routeMeta(path, lang = 'en') {
  if (lang !== 'en' && isFolderRoute(path)) {
    const loc = localizedLocales[lang] || {};
    const base = routeMeta(path, 'en');
    if (path === '/') return { ...base, title: loc['seo.title'] || base.title, description: loc['seo.description'] || base.description, h1: loc['hero.title'] || base.h1 };
    const cityMatch = path.match(/^\/city\/(.+)$/);
    if (cityMatch) {
      const key = CITY_KEYS[cityMatch[1]];
      return { ...base, title: loc[`seo.city.${key}.title`] || base.title, description: loc[`seo.city.${key}.description`] || base.description };
    }
    const labels = {
      '/transportation': loc['nav.transport'], '/about': 'KEMET VACATION',
      '/contact': loc['footer.contact'], '/faq': loc['faq.title'],
      '/blog': loc['blog.title'], '/privacy': legalLabels[lang]?.privacy,
      '/terms': legalLabels[lang]?.terms,
    };
    const label = labels[path] || base.h1;
    return { ...base, title: `${label} | KEMET VACATION`, description: truncate(`${label}. ${loc['seo.description'] || base.description}`), h1: label };
  }
  if (STATIC_PAGES[path]) return { ...STATIC_PAGES[path], type: 'website', image: '/og-image.jpg', crumbs: path === '/' ? [['Home', '/']] : [['Home', '/'], [STATIC_PAGES[path].h1, path]] };

  const tripMatch = path.match(/^\/trip\/(.+)$/);
  if (tripMatch) {
    const trip = trips.get(tripMatch[1]);
    const name = trip?.title || humanize(tripMatch[1]);
    const citySlug = trip?.location ? slugify(trip.location) : null;
    return {
      title: `${name} | Luxury Egypt Tours | KEMET VACATION`,
      description: truncate(trip?.description || `Book ${name} with KEMET VACATION: private luxury Egypt tour with licensed guide, hotel pickup and 24/7 concierge support.`),
      h1: name, type: 'article', image: ogPath(trip?.image) || '/og-image.jpg', trip,
      crumbs: [['Home', '/'], ...(citySlug && CITY_NAMES[citySlug] ? [[CITY_NAMES[citySlug], `/city/${citySlug}`]] : []), [name, path]],
    };
  }

  const cityMatch = path.match(/^\/city\/(.+)$/);
  if (cityMatch) {
    const slug = cityMatch[1];
    const key = CITY_KEYS[slug];
    const name = CITY_NAMES[slug] || humanize(slug);
    return {
      title: locale[`seo.city.${key}.title`] || `${name} Tours & Excursions | KEMET VACATION`,
      description: locale[`seo.city.${key}.description`] || `Discover the best luxury tours and excursions in ${name}, Egypt, with KEMET VACATION: private guides, VIP transfers and 24/7 concierge.`,
      h1: `${name} Tours & Excursions`, type: 'website', image: '/og-image.jpg', city: name,
      crumbs: [['Home', '/'], [`${name} Experiences`, path]],
    };
  }

  const blogMatch = path.match(/^\/blog\/(.+)$/);
  if (blogMatch) {
    const post = blogPosts.get(blogMatch[1]);
    const name = post?.title || humanize(blogMatch[1]);
    return {
      title: `${name} | KEMET VACATION`,
      description: truncate(post?.excerpt || `Read the KEMET VACATION guide: ${name}. Egypt travel tips from our Hurghada concierge team.`),
      h1: name, type: 'article', image: ogPath(post?.image) || '/og-image.jpg', post,
      crumbs: [['Home', '/'], ['Blog', '/blog'], [name, path]],
    };
  }

  const name = humanize(path.replace(/^\//, ''));
  return {
    title: `${name} | KEMET VACATION`,
    description: `${name} with KEMET VACATION, luxury Egypt tour operator in Hurghada. Contact ${PHONE}.`,
    h1: name, type: 'website', image: '/og-image.jpg',
    crumbs: [['Home', '/'], [name, path]],
  };
}

// ---- transportation routes (183 routes x 3 vehicle prices, real data) ----
const transportRoutes = [...readFileSync('src/data/transportation.ts', 'utf8')
  .matchAll(/from: "([^"]+)",\s*\n\s*to: "([^"]+)",\s*\n\s*sedanPrice: "([^"]+)",\s*\n\s*hiacePrice: "([^"]+)",\s*\n\s*coasterPrice: "([^"]+)"/g)]
  .map((m) => ({ from: m[1], to: m[2], sedan: m[3], hiace: m[4], coaster: m[5] }));

function faqPairs(lang = 'en') {
  const src = lang !== 'en' ? (localizedLocales[lang] || locale) : locale;
  const out = [];
  for (let i = 1; i <= 6; i += 1) {
    const q = src[`faq.q${i}`]; const a = src[`faq.a${i}`];
    if (q && a) out.push([q, a]);
  }
  return out;
}
const CANCEL_TEXT = 'Standard day-trip cancellations made at least 24 hours before pickup are eligible for rescheduling or refund unless otherwise stated for domestic flights, Nile cruises, or bespoke charters. Specific deposit and cancellation windows are confirmed in writing at booking.';
function tripFaqs(t) {
  return [
    [`How much does ${t.title} cost?`, `${t.price} ${t.currency} per person${t.duration ? ` for ${t.duration}` : ''}. Prices on this site are valid until June 2027; the final price is confirmed in writing on WhatsApp ${PHONE} before booking.`],
    [`What is included in ${t.title}?`, t.included?.length ? `Included: ${t.included.join('; ')}. Anything not listed is not included unless confirmed in writing before booking.` : 'Inclusions are confirmed in writing on WhatsApp before booking.'],
    [`What is the cancellation policy for ${t.title}?`, CANCEL_TEXT],
  ];
}

function schemaGraph(path, meta, canonical, lang = 'en') {
  const graph = [
    {
      '@type': ['Organization', 'TravelAgency'],
      '@id': `${SITE}/#organization`,
      name: 'KEMET VACATION',
      alternateName: 'Kemet Vacation Egypt Tours',
      url: `${SITE}/`,
      logo: { '@type': 'ImageObject', url: `${SITE}/logo.png` },
      image: `${SITE}/og-image.jpg`,
      description: lang === 'en' ? 'Egypt tour operator for Cairo Pyramids, Luxor, Aswan Nile cruise, Hurghada Red Sea and desert safari trips.' : meta.description,
      inLanguage: lang,
      telephone: PHONE,
      priceRange: '€€',
      currenciesAccepted: 'EUR',
      address: { '@type': 'PostalAddress', streetAddress: 'El Kawthar, Front of Sindbad Hotel, 1st Floor', addressLocality: 'Hurghada', addressRegion: 'Red Sea Governorate', addressCountry: 'EG' },
      geo: { '@type': 'GeoCoordinates', latitude: 27.1919, longitude: 33.8305 },
      hasMap: 'https://www.google.com/maps/search/?api=1&query=27.1919,33.8305',
      areaServed: { '@type': 'Country', name: 'Egypt' },
      knowsLanguage: LANGS,
      sameAs: [
        'https://www.facebook.com/vacationinegypt', 'https://www.instagram.com/vacationinegypt', 'https://www.youtube.com/@vacationinegypt',
      ],
      contactPoint: { '@type': 'ContactPoint', telephone: PHONE, contactType: 'reservations', areaServed: 'Worldwide', availableLanguage: LANGS },
    },
    {
      '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'KEMET VACATION',
      description: 'Egypt tours, Cairo Pyramids trips, Nile cruises and Red Sea excursions.',
      publisher: { '@id': `${SITE}/#organization` }, inLanguage: LANGS,
    },
    {
      '@type': 'WebPage', '@id': `${canonical}#webpage`, url: canonical, name: meta.title,
      description: meta.description, isPartOf: { '@id': `${SITE}/#website` },
      about: { '@id': `${SITE}/#organization` }, inLanguage: lang,
      primaryImageOfPage: { '@type': 'ImageObject', url: meta.image.startsWith('http') ? meta.image : SITE + meta.image },
      breadcrumb: { '@id': `${canonical}#breadcrumb` },
    },
    {
      '@type': 'BreadcrumbList', '@id': `${canonical}#breadcrumb`,
      itemListElement: meta.crumbs.map(([name, href], i) => ({
        '@type': 'ListItem', position: i + 1, name, item: href === '/' ? `${SITE}/` : SITE + href,
      })),
    },
  ];

  if (meta.trip) {
    const t = meta.trip;
    graph.push({
      '@type': 'TouristTrip', name: t.title, description: t.description,
      image: SITE + ogPath(t.image), url: canonical,
      provider: { '@id': `${SITE}/#organization` },
      touristType: ['Luxury Travelers', 'Couples', 'Families', 'Adventure Seekers'],
      ...(t.included?.length ? { additionalProperty: [
        { '@type': 'PropertyValue', name: 'Included', value: t.included.join('; ') },
        { '@type': 'PropertyValue', name: 'Not included', value: 'Anything not listed under Included (personal expenses, photos, tips) unless confirmed in writing before booking. Pickup area and any park/island fees not listed under Included are confirmed in writing on WhatsApp before booking.' },
        { '@type': 'PropertyValue', name: 'Cancellation', value: 'Standard day-trip cancellations at least 24 hours before pickup are eligible for rescheduling or refund unless otherwise stated for domestic flights, Nile cruises, or bespoke charters. Specific windows confirmed in writing at booking.' },
        ...(t.duration ? [{ '@type': 'PropertyValue', name: 'Duration', value: t.duration }] : []),
        { '@type': 'PropertyValue', name: 'Price basis', value: `${t.price} ${t.currency} per person; final price confirmed in writing on WhatsApp before booking` },
        ...(t.groupSize ? [{ '@type': 'PropertyValue', name: 'Group size', value: t.groupSize }] : []),
        ...(t.availability ? [{ '@type': 'PropertyValue', name: 'Availability', value: t.availability }] : []),
      ] } : {}),
      ...(t.highlights.length ? {
        itinerary: { '@type': 'ItemList', itemListElement: t.highlights.map((h, i) => ({ '@type': 'ListItem', position: i + 1, name: h })) },
      } : {}),
    });
    if (t.price !== null) {
      graph.push({
        '@type': 'Product', name: t.title, description: t.description, image: SITE + ogPath(t.image),
        brand: { '@type': 'Brand', name: 'KEMET VACATION' },
        offers: {
          '@type': 'Offer', url: canonical, priceCurrency: t.currency, price: t.price,
          availability: 'https://schema.org/InStock',
          priceValidUntil: '2027-06-30',
          seller: { '@id': `${SITE}/#organization` },
        },
      });
    }
  }
  if (meta.city) {
    const CITY_GEO = {
      Hurghada: [27.2579, 33.8116], Cairo: [29.9792, 31.1342], Luxor: [25.6872, 32.6396],
      Aswan: [24.0889, 32.8998], 'Sharm El Sheikh': [27.9158, 34.3299], Alexandria: [31.2001, 29.9187],
    };
    const [latitude, longitude] = CITY_GEO[meta.city] || [27.2579, 33.8116];
    graph.push({
      '@type': 'TouristDestination', name: `${meta.city}, Egypt`, description: meta.description,
      url: canonical, geo: { '@type': 'GeoCoordinates', latitude, longitude },
      containedInPlace: { '@type': 'Country', name: 'Egypt' },
      touristType: ['Luxury Travelers', 'Couples', 'Families', 'Adventure Seekers'],
    });
  }
  if (meta.post) {
    graph.push({
      '@type': 'Article', headline: meta.post.title, description: meta.description,
      image: SITE + ogPath(meta.post.image), datePublished: meta.post.date,
      dateModified: GUIDE_UPDATED > meta.post.date ? GUIDE_UPDATED : meta.post.date, inLanguage: 'en',
      author: { '@id': `${SITE}/#organization` },
      publisher: { '@id': `${SITE}/#organization` }, mainEntityOfPage: canonical,
    });
  }
  if (meta.post?.faqs?.length) {
    graph.push({ '@type': 'FAQPage', mainEntity: meta.post.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  }
  if (path === '/faq' || path === '/') {
    const faqs = faqPairs(lang).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }));
    if (faqs.length) graph.push({ '@type': 'FAQPage', mainEntity: faqs });
  }
  if (meta.trip && meta.trip.price !== null) {
    graph.push({ '@type': 'FAQPage', mainEntity: tripFaqs(meta.trip).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  }
  if (path === '/transportation') {
    const popular = transportRoutes.filter((r) => /Hurghada Airport|Cairo|Luxor/.test(r.from)).slice(0, 12);
    graph.push({
      '@type': 'Service', name: 'Private airport transfers and chauffeur fleet in Egypt',
      description: `Private transfers on ${transportRoutes.length} routes across Egypt (sedan, Hiace van and coaster prices listed on this page). Book on WhatsApp ${PHONE}.`,
      provider: { '@id': `${SITE}/#organization` }, areaServed: { '@type': 'Country', name: 'Egypt' },
      hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Popular private transfer routes', itemListElement: popular.map((r) => ({
        '@type': 'Offer', name: `${r.from} to ${r.to} private sedan transfer`,
        price: r.sedan.replace(/[^0-9.]/g, ''), priceCurrency: 'EUR', url: canonical,
      })) },
    });
    graph.push({ '@type': 'FAQPage', mainEntity: [
      { '@type': 'Question', name: 'How much is a private transfer from Hurghada Airport to Hurghada hotels?', acceptedAnswer: { '@type': 'Answer', text: `Sedan ${transportRoutes.find((r) => r.from === 'Hurghada Airport' && r.to === 'All Hurghada Hotels')?.sedan || ''}, Hiace van ${transportRoutes.find((r) => r.from === 'Hurghada Airport' && r.to === 'All Hurghada Hotels')?.hiace || ''}, coaster ${transportRoutes.find((r) => r.from === 'Hurghada Airport' && r.to === 'All Hurghada Hotels')?.coaster || ''} per vehicle. All ${transportRoutes.length} route prices are listed on this page; final price confirmed on WhatsApp ${PHONE}.` } },
      { '@type': 'Question', name: 'How do I book a private transfer?', acceptedAnswer: { '@type': 'Answer', text: `Message KEMET VACATION on WhatsApp ${PHONE} with route, date and passengers. Prices on this site are valid until June 2027.` } },
    ] });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

const KEY_LINKS = [
  ['/', 'Home'], ['/transportation', 'Transportation'],
  ['/city/hurghada', 'Hurghada tours'], ['/city/cairo', 'Cairo tours'],
  ['/city/luxor', 'Luxor tours'], ['/city/aswan', 'Aswan tours'],
  ['/city/sharm-el-sheikh', 'Sharm El Sheikh tours'], ['/city/alexandria', 'Alexandria tours'],
  ['/blog', 'Egypt travel blog'], ['/faq', 'FAQ'], ['/about', 'About'], ['/contact', 'Contact'],
  ['/sitemap.xml', 'Sitemap'], ['/llms.txt', 'LLM summary'],
];

function renderRoute(template, path, lang = 'en') {
  const meta = routeMeta(path, lang);
  const bareCanonical = path === '/' ? `${SITE}/` : SITE + path;
  const canonical = lang === 'en' ? bareCanonical : `${SITE}/${lang}${path === '/' ? '/' : path}`;
  const imageUrl = meta.image.startsWith('http') ? meta.image : SITE + meta.image;
  const size = meta.image === '/og-image.jpg' ? { width: 1200, height: 630 } : (meta.image.startsWith('/') ? imageSize(meta.image) : null);
  let html = template;
  html = html.replace(/<html lang="[^"]*"( dir="[^"]*")?/, `<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
  // The static hero shell is home-only; other routes keep the intro shell.
  if (path !== '/') {
    html = html.replace(/<!--hero-shell-->[\s\S]*?<!--\/hero-shell-->/, '');
    html = html.replace(/\s*<link rel="modulepreload" crossorigin data-home-preload[^>]*>/g, '');
  }

  const setMeta = (attr, key, value) => {
    const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
    if (re.test(html)) html = html.replace(re, `$1${escAttr(value)}$2`);
    else html = html.replace('</head>', `    <meta ${attr}="${key}" content="${escAttr(value)}" />\n  </head>`);
  };

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escText(meta.title)}</title>`);
  setMeta('name', 'description', meta.description);
  html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonical}" />`);
  setMeta('property', 'og:type', meta.type);
  setMeta('property', 'og:locale', { en: 'en_US', ar: 'ar_EG', de: 'de_DE', fr: 'fr_FR', es: 'es_ES', ru: 'ru_RU' }[lang] || 'en_US');
  setMeta('property', 'og:title', meta.title);
  setMeta('property', 'og:description', meta.description);
  setMeta('property', 'og:url', canonical);
  setMeta('property', 'og:image', imageUrl);
  setMeta('property', 'og:image:alt', meta.h1);
  setMeta('name', 'twitter:title', meta.title);
  setMeta('name', 'twitter:description', meta.description);
  setMeta('name', 'twitter:image', imageUrl);
  setMeta('name', 'twitter:image:alt', meta.h1);
  if (size) {
    setMeta('property', 'og:image:width', String(size.width));
    setMeta('property', 'og:image:height', String(size.height));
  } else {
    html = html.replace(/\s*<meta property="og:image:(width|height)" content="[^"]*" \/>/g, '');
  }

  // Correct LCP preload on every route: the cinematic intro WebP is the
  // first full-screen paint; the old hero-redsea.jpg poster preload competed with it.
  html = html.replace(/<link rel="preload" as="image"[^>]*>/,
    '<link rel="preload" as="image" href="/intro.webp" imagesrcset="/intro-640.webp 640w, /intro-960.webp 960w, /intro.webp 1600w" imagesizes="100vw" type="image/webp" fetchpriority="high" />');

  // Reciprocal hreflang, honest (wave 3): folder routes declare en +
  // ar/de/fr/es/ru real folders; trip/blog routes declare en only.
  // x-default always points at the English URL.
  html = html.replace(/\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>/g, '');
  const altLangs = isFolderRoute(path) ? ['en', ...FOLDER_LANGS] : ['en'];
  const hreflang = altLangs.map((l) => {
    const href = l === 'en' ? bareCanonical : `${SITE}/${l}${path === '/' ? '/' : path}`;
    return `    <link rel="alternate" hreflang="${l}" href="${escAttr(href)}" />`;
  }).concat(`    <link rel="alternate" hreflang="x-default" href="${bareCanonical}" />`).join('\n');

  const jsonLd = JSON.stringify(schemaGraph(path, meta, canonical, lang)).replace(/</g, '\\u003c');
  html = html.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  html = html.replace('</head>', `${hreflang}\n    <script type="application/ld+json">${jsonLd}</script>\n  </head>`);

  const related = [];
  if (meta.trip?.location && CITY_NAMES[slugify(meta.trip.location)]) {
    related.push([`/city/${slugify(meta.trip.location)}`, `More ${meta.trip.location} tours`]);
    for (const t of trips.values()) {
      if (related.length >= 7) break;
      if (t.location === meta.trip.location && t.id !== meta.trip.id) related.push([`/trip/${t.id}`, t.title]);
    }
  }
  if (meta.city) {
    for (const t of trips.values()) {
      if (t.location === meta.city) related.push([`/trip/${t.id}`, t.title]);
    }
  }
  const links = [...related.slice(0, 12), ...KEY_LINKS]
    .map(([href, label]) => `          <a href="${href}">${escText(label)}</a>`).join('\n');
  const tripFacts = meta.trip
    ? `<h2>Quick answer</h2><p>${escText(meta.trip.title)}${meta.trip.location ? ` in ${escText(meta.trip.location)}, Egypt` : ''} costs ${meta.trip.price} ${escText(meta.trip.currency)} per person${meta.trip.duration ? `, duration ${escText(meta.trip.duration)}` : ''}${meta.trip.groupSize ? `, group size ${escText(meta.trip.groupSize)}` : ''}${meta.trip.availability ? `, availability ${escText(meta.trip.availability)}` : ''}. ${escText(meta.trip.description)} Prices are valid until June 2027 and are confirmed in writing on WhatsApp ${PHONE} before booking.</p>` +
      (meta.trip.highlights.length
        ? `<h2>Highlights</h2><ul>${meta.trip.highlights.map((h) => `<li>${escText(h)}</li>`).join('')}</ul>`
        : '') +
      (meta.trip.included?.length
        ? `<h2>What's included</h2><ul>${meta.trip.included.map((h) => `<li>${escText(h)}</li>`).join('')}</ul>` +
          `<h2>Not included / confirm before booking</h2><p>Anything not listed under What's included (personal expenses, photos, tips) is not included unless confirmed in writing before booking. Pickup area (including El Gouna, Makadi Bay and Sahl Hasheesh for Hurghada trips) and any park or island fees not listed above are confirmed in writing on WhatsApp ${PHONE} before booking — no hidden fees.</p>` +
          `<h2>Cancellation</h2><p>${CANCEL_TEXT}</p>` +
          `<h2>Frequently Asked Questions</h2>${tripFaqs(meta.trip).map(([q, a]) => `<h3>${escText(q)}</h3><p>${escText(a)}</p>`).join('')}`
        : '')
    : '';
  const guideFacts = meta.post?.sections?.length
    ? meta.post.sections.map(([h, body]) => `<h2>${escText(h)}</h2><p>${escText(body)}</p>`).join('')
      + (meta.post.table?.length ? `<table>${meta.post.table.map((row) => `<tr>${row.map((c) => `<td>${escText(c)}</td>`).join('')}</tr>`).join('')}</table>` : '')
      + (meta.post.faqs?.length ? `<h2>Frequently Asked Questions</h2>${meta.post.faqs.map(([q, a]) => `<h3>${escText(q)}</h3><p>${escText(a)}</p>`).join('')}` : '')
      + (meta.post.related?.length ? `<nav aria-label="Related guides">${meta.post.related.map(([href, label]) => `<a href="${href}">${escText(label)}</a>`).join(' ')}</nav>` : '')
    : '';
  const moneyGuides = [...blogPosts.entries()].filter(([, b]) => b.sections?.length);
  const faqBlock = `<h2>Frequently Asked Questions</h2>${faqPairs(lang).map(([q, a]) => `<h3>${escText(q)}</h3><p>${escText(a)}</p>`).join('')}`;
  const guideLinks = `<h2>Egypt price guides</h2><ul>${moneyGuides.map(([slug, b]) => `<li><a href="/blog/${slug}">${escText(b.title)}</a> — ${escText(b.excerpt)}</li>`).join('')}</ul>`;
  let pageFacts = '';
  if (path === '/') {
    const popular = ['orange-bay-snorkeling-trip-hurghada', 'paradise-island-snorkeling-trip-hurghada', 'dolphin-house-snorkeling-trip-hurghada', 'cairo-day-trip-hurghada-bus-pyramids-gem', 'luxor-sightseeing-day-trip-hurghada-bus', 'hurghada-super-safari-quad-buggy-jeep-bbq']
      .map((id) => trips.get(id)).filter(Boolean);
    pageFacts = `<h2>Popular Egypt trips with prices</h2><ul>${popular.map((t) => `<li><a href="/trip/${t.id}">${escText(t.title)}</a> — ${t.price} ${escText(t.currency)} per person, ${escText(t.duration)}, from ${escText(t.location)}.</li>`).join('')}</ul>`
      + guideLinks + faqBlock
      + `<h2>Visit KEMET VACATION in Hurghada</h2><p>El Kawthar, Front of Sindbad Hotel, 1st Floor, Hurghada, Red Sea Governorate, Egypt. WhatsApp and phone: ${PHONE}. Trip and transfer prices on this site are valid until June 2027.</p>`;
  } else if (path === '/faq') {
    pageFacts = faqBlock + guideLinks;
  } else if (path === '/transportation') {
    pageFacts = `<h2>Private transfer prices: ${transportRoutes.length} routes</h2><p>Per-vehicle prices in EUR for sedan, Hiace van and coaster on every route below (${transportRoutes.length} routes, ${transportRoutes.length * 3} prices). Prices are valid until June 2027; book and confirm on WhatsApp ${PHONE}.</p>`
      + `<table><thead><tr><th>From</th><th>To</th><th>Sedan</th><th>Hiace van</th><th>Coaster</th></tr></thead><tbody>${transportRoutes.map((r) => `<tr><td>${escText(r.from)}</td><td>${escText(r.to)}</td><td>${escText(r.sedan)}</td><td>${escText(r.hiace)}</td><td>${escText(r.coaster)}</td></tr>`).join('')}</tbody></table>`
      + `<h2>Frequently Asked Questions</h2><h3>How much is a private transfer from Hurghada Airport to Hurghada hotels?</h3><p>Sedan ${transportRoutes.find((r) => r.from === 'Hurghada Airport' && r.to === 'All Hurghada Hotels')?.sedan || ''} per vehicle; see the full price table above.</p><h3>How do I book?</h3><p>Message KEMET VACATION on WhatsApp ${PHONE} with route, date and passengers.</p>`;
  } else if (path === '/contact' || path === '/about') {
    pageFacts = `<h2>Office and contact</h2><p>KEMET VACATION, El Kawthar, Front of Sindbad Hotel, 1st Floor, Hurghada, Red Sea Governorate, Egypt (27.1919, 33.8305). WhatsApp and phone: ${PHONE}. We run Egypt trips from Hurghada, Cairo, Luxor, Aswan, Alexandria and Sharm El Sheikh, plus private transfers on ${transportRoutes.length} routes.</p>` + guideLinks;
  } else if (path === '/blog') {
    pageFacts = guideLinks + `<h2>All guides</h2><ul>${[...blogPosts.entries()].map(([slug, b]) => `<li><a href="/blog/${slug}">${escText(b.title)}</a> — ${escText(b.excerpt)}</li>`).join('')}</ul>`;
  } else if (meta.city) {
    const cityTrips = [...trips.values()].filter((t) => t.location === meta.city);
    pageFacts = `<h2>${escText(meta.city)} trips with prices</h2><ul>${cityTrips.map((t) => `<li><a href="/trip/${t.id}">${escText(t.title)}</a> — ${t.price} ${escText(t.currency)} per person, ${escText(t.duration)}.</li>`).join('')}</ul>` + guideLinks;
  }
  // Real prerendered text inside #root (React replaces it on mount; no-JS
  // and non-rendering extractors read the same facts). Home keeps the hero
  // shell as its single h1, so its prerender block starts at h2.
  const heading = path === '/' ? '' : `<h1>${escText(meta.h1)}</h1>`;
  const prerenderBlock = `<section id="kemet-prerender" style="background:#0B1C2C;color:#e2e8f0;padding:2rem 1rem;font-family:Inter,system-ui,sans-serif;line-height:1.6"><main style="max-width:64rem;margin:0 auto">${heading}<p>${escText(meta.description)} Contact: ${PHONE}.</p>${pageFacts}${tripFacts}${guideFacts}<nav aria-label="Key pages">${links}</nav></main></section>`;
  html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, '');
  if (html.includes('<!--/hero-shell-->')) {
    html = html.replace('<!--/hero-shell--></div>', `<!--/hero-shell-->${prerenderBlock}</div>`);
  } else {
    html = html.replace('<div id="root"></div>', `<div id="root">${prerenderBlock}</div>`);
  }

  return { html, meta, canonical };
}

// ---- routes: sitemap is the source of truth, data routes are unioned in ----
if (!existsSync(join(DIST, 'index.html'))) {
  console.error('prerender: dist/index.html not found - run vite build first');
  process.exit(1);
}
const template = readFileSync(join(DIST, 'index.html'), 'utf8');
const sitemapXml = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
const sitemapPaths = [...new Set([...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => (m[1].trim().replace(SITE, '').split('?')[0].replace(/^\/(ar|de|fr|es|ru)(?=\/|$)/, '').replace(/\/$/, '') || '/')))];
const derivedPaths = [
  ...Object.keys(STATIC_PAGES),
  ...Object.keys(CITY_NAMES).map((c) => `/city/${c}`),
  ...[...trips.keys()].map((id) => `/trip/${id}`),
  ...[...blogPosts.keys()].map((slug) => `/blog/${slug}`),
];
const routes = [...new Set([...sitemapPaths, ...derivedPaths])];
const missingFromSitemap = derivedPaths.filter((p) => !sitemapPaths.includes(p));
if (missingFromSitemap.length) {
  console.warn(`prerender: WARNING ${missingFromSitemap.length} data route(s) missing from sitemap.xml: ${missingFromSitemap.join(', ')}`);
}

// ---- write + verify ----
const errors = [];
const titles = new Map();
let filesWritten = 0;
const renderJobs = [];
for (const path of routes) {
  renderJobs.push([path, 'en']);
  if (isFolderRoute(path)) for (const l of FOLDER_LANGS) renderJobs.push([path, l]);
}
for (const [path, lang] of renderJobs) {
  const { html, meta, canonical } = renderRoute(template, path, lang);
  const prefix = lang === 'en' ? '' : `${lang}/`;
  const targets = path === '/'
    ? [join(DIST, prefix, 'index.html')]
    : [join(DIST, `${prefix}${path.slice(1)}.html`), join(DIST, prefix + path.slice(1), 'index.html')];
  for (const target of targets) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
    filesWritten += 1;
  }

  const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
  if (canonicals.length !== 1 || canonicals[0] !== canonical) errors.push(`${path}: canonical ${JSON.stringify(canonicals)} != ${canonical}`);
  const titleTags = [...html.matchAll(/<title>([\s\S]*?)<\/title>/g)];
  if (titleTags.length !== 1) errors.push(`${path}: ${titleTags.length} title tags`);
  const titleKey = lang + '|' + meta.title;
  if (titles.has(titleKey)) errors.push(`${path} (${lang}): duplicate title also used by ${titles.get(titleKey)}`);
  titles.set(titleKey, path);
  if (!html.includes(`<meta name="description" content="${escAttr(meta.description)}"`)) errors.push(`${path}: description meta missing`);
  const hreflangs = [...html.matchAll(/hreflang="([^"]*)"/g)].map((m) => m[1]);
  const expectedAlts = isFolderRoute(path) ? ['en', ...FOLDER_LANGS, 'x-default'] : ['en', 'x-default'];
  if (JSON.stringify([...hreflangs].sort()) !== JSON.stringify([...expectedAlts].sort())) errors.push(`${path}: hreflang ${JSON.stringify(hreflangs)} != ${JSON.stringify(expectedAlts)}`);
  if (/hreflang="[^"]*" href="[^"]*\?lang=/.test(html)) errors.push(`${path}: fake ?lang= alternate present`);
  const h1Count = [...html.matchAll(/<h1[ >]/g)].length;
  if (h1Count !== 1) errors.push(`${path} (${lang}): ${h1Count} h1 tags, expected 1`);
  if (!html.includes('id="kemet-prerender"')) errors.push(`${path}: prerender block missing`);
  if (path === '/transportation' && transportRoutes.length !== 183) errors.push(`transportation: ${transportRoutes.length} routes parsed, expected 183`);
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  try { JSON.parse(ld[1]); } catch { errors.push(`${path}: JSON-LD does not parse`); }
  if (!html.includes('href="/intro.webp"')) errors.push(`${path}: intro.webp preload missing`);
}

if (errors.length) {
  console.error(`prerender: FAILED verification (${errors.length} error(s)):\n  ${errors.slice(0, 20).join('\n  ')}`);
  process.exit(1);
}
console.log(`prerender: ${routes.length} routes + ${renderJobs.length - routes.length} localized folder variants (${sitemapPaths.length} in sitemap, ${trips.size} trips, ${blogPosts.size} blog posts, ${Object.keys(CITY_NAMES).length} cities) -> ${filesWritten} HTML files, unique titles, canonical + honest hreflang (en+ar/de/fr/es/ru folders, en-only trips/blog), 1 h1/page, JSON-LD valid`);
