// KEMET VACATION — trust (real-only), links, booking and security-header guards.
// Zero-dependency: node --test tests/   (also wired as `npm test`)
// These tests read source files only; they never touch prices or design.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const walk = (dir) =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
const srcFiles = walk('src').filter((f) => /\.(tsx|ts)$/.test(f));
const srcText = Object.fromEntries(srcFiles.map((f) => [f, read(f)]));
const allSrc = Object.values(srcText).join('\n');

const tripsBlock = read('src/data/trips.ts').split('export const trips')[1].split('\nexport const')[0];
const tripIds = new Set([...tripsBlock.matchAll(/\bid: "([^"]+)"/g)].map((m) => m[1]));

test('no fabricated social proof ships in source', () => {
  assert.equal(existsSync(join(root, 'src/components/LiveBookingTicker.tsx')), false,
    'fake live-booking ticker must stay deleted');
  const banned = [
    /Verified Reservation/, /Recent verified bookings/, /verified traveler reviews/,
    /5,000\+ verified/, /Read 500\+/, /Top Rated on TripAdvisor/, /Bank Grade/,
    /Real Guest Moments/, /Al-Maktoum/, /9\.8 \/ 10 Superb/,
    /aggregateRating/, /ratingValue/,
  ];
  const haystacks = { ...srcText, 'index.html': read('index.html'), 'scripts/prerender.mjs': read('scripts/prerender.mjs') };
  for (const [file, text] of Object.entries(haystacks)) {
    for (const re of banned) assert.doesNotMatch(text, re, `${file} must not contain ${re}`);
  }
});

test('trip/package ratings are not displayed or fed to RAM', () => {
  for (const [file, text] of Object.entries(srcText)) {
    if (file.startsWith('src/data/')) continue; // raw data fields may remain, unpublished
    assert.doesNotMatch(text, /\.(rating|reviews|reviewCount)\b/, `${file} displays a rating/review count`);
    assert.doesNotMatch(text, /trip\.discount|pkg\.originalPrice/, `${file} displays an unsourced discount/was-price`);
  }
  const ram = JSON.parse(read('public/ram-knowledge.json'));
  for (const item of [...ram.trips, ...ram.packages]) {
    assert.equal('rating' in item, false);
    assert.equal('reviews' in item, false);
    assert.equal('originalPrice' in item, false);
  }
  assert.doesNotMatch(read('scripts/build-ram-knowledge.mjs'), /'(rating|reviews|originalPrice)'/);
});

test('expired offers are never rendered', () => {
  const hot = read('src/sections/HotOffers.tsx');
  assert.match(hot, /activeOffers = hotOffers\.filter/);
  assert.match(hot, /new Date\(offer\.endDate\)\.getTime\(\) > Date\.now\(\)/);
  assert.match(hot, /if \(activeOffers\.length === 0\) return null/);
});

test('WhatsApp booking always uses +201131312402 and hello@ stays removed', () => {
  const files = [...srcFiles, 'index.html', 'public/llms.txt', 'scripts/build-ram-knowledge.mjs', 'scripts/prerender.mjs'];
  for (const f of files) {
    const text = read(f);
    for (const m of text.matchAll(/wa\.me\/(\d+)/g)) assert.equal(m[1], '201131312402', `${f} wa.me number`);
    for (const m of text.matchAll(/tel:\+(\d+)/g)) assert.equal(m[1], '201131312402', `${f} tel number`);
    assert.doesNotMatch(text, /hello@kemetvacation\.com/, `${f} hello@ must stay removed`);
    assert.doesNotMatch(text, /201065206833/, `${f} old/other-project number`);
    // Designer credit numbers (ROMERO order 2026-12-24) live ONLY in the
    // footer "DESIGNED BY ROMERO'S STUDIOS" credit — never as booking contact.
    if (f !== 'src/sections/Footer.tsx') {
      assert.doesNotMatch(text, /201203031230|201133619446/, `${f} designer number outside footer credit`);
    }
  }
  const footer = read('src/sections/Footer.tsx');
  assert.match(footer, /DESIGNED BY ROMERO'S STUDIOS/);
  assert.match(footer, /\+201203031230/);
  assert.match(footer, /\+201133619446/);
  assert.match(read('src/data/trips.ts'), /whatsappNumbers = \[\s*"\+201131312402"\s*\]/);
});

test('internal links resolve to real routes, anchors and trip ids', () => {
  const routes = new Set([...read('src/App.tsx').matchAll(/<Route path="([^"]+)"/g)].map((m) => m[1]));
  const sectionIds = new Set([...allSrc.matchAll(/\bid="([a-z][a-z0-9-]*)"/g)].map((m) => m[1]));
  const checkPath = (path, where) => {
    const [pathname, hash] = path.split('#');
    if (pathname === '' || pathname === '/') {
      if (hash) assert.ok(sectionIds.has(hash), `${where}: missing anchor #${hash}`);
      return;
    }
    const ok = [...routes].some((r) => {
      if (r === '*') return false;
      const re = new RegExp('^' + r.replace(/:[^/]+/g, '[^/]+') + '$');
      return re.test(pathname);
    });
    assert.ok(ok, `${where}: ${path} is not a route`);
    if (hash) assert.ok(sectionIds.has(hash), `${where}: missing anchor #${hash}`);
  };
  for (const [file, text] of Object.entries(srcText)) {
    for (const m of text.matchAll(/(?:to|href)="(\/[^"]*)"/g)) {
      if (/\.(png|jpg|webp|svg|xml|txt|json|mp4|mp3)$/.test(m[1])) continue;
      checkPath(m[1], file);
    }
    for (const m of text.matchAll(/navigate\('(\/[^']*)'\)/g)) checkPath(m[1], file);
    for (const m of text.matchAll(/(?:relatedTripId|tripId):\s*'([^']+)'/g)) {
      assert.ok(tripIds.has(m[1]), `${file}: unknown trip id ${m[1]}`);
    }
    for (const m of text.matchAll(/\/trip\/([a-z0-9-]+)/g)) {
      assert.ok(tripIds.has(m[1]), `${file}: literal /trip/${m[1]} unknown`);
    }
    assert.doesNotMatch(text, /(?:\bto=|\bhref=|navigate\()[^\n]*\/trips\//, `${file}: plural /trips/ route does not exist`);
  }
  // RAM page shortcuts
  for (const m of read('src/components/AIChat.tsx').matchAll(/\['[a-z]+',\s*'(\/[^']*)'\]/g)) {
    checkPath(m[1], 'AIChat PAGES');
  }
  // scroll-to-section targets (nav/footer), 'transport' is special-cased to a route
  for (const f of ['src/components/Navigation.tsx', 'src/sections/Footer.tsx']) {
    for (const m of read(f).matchAll(/id: '([a-z-]+)'/g)) {
      if (m[1] === 'transport' || m[1] === 'transportation') continue;
      assert.ok(sectionIds.has(m[1]), `${f}: scroll target #${m[1]} missing`);
    }
  }
});

test('sitemap trip URLs all exist in trip data', () => {
  const locs = [...read('public/sitemap.xml').matchAll(/<loc>https:\/\/kemetvacation\.com([^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 70, 'sitemap should list the site pages');
  for (const loc of locs.filter((l) => l.startsWith('/trip/'))) {
    assert.ok(tripIds.has(loc.split('/')[2]), `sitemap ${loc} unknown trip`);
  }
});

test('referenced local images exist in public/', () => {
  const refs = new Set();
  for (const text of [...Object.values(srcText), read('index.html')]) {
    for (const m of text.matchAll(/["'`](\/(?:images\/[^"'`$]+|[^"'`$/]+\.(?:webp|jpg|png|svg)))["'`]/g)) refs.add(m[1]);
  }
  // Wave 2 dedupe: 212 image files (151 exact duplicates) collapsed to
  // one canonical file per photo, so distinct refs drop below 100 while
  // every referenced image must still exist (asserted below).
  assert.ok(refs.size > 40, `expected >40 image refs, got ${refs.size}`);
  // srcSet attributes capture as one string: split into candidate URLs.
  const expanded = new Set();
  for (const ref of refs) {
    for (const part of ref.split(',')) expanded.add(part.trim().split(/\s+/)[0]);
  }
  for (const ref of expanded) {
    const decoded = decodeURIComponent(ref);
    // WebP display files are generated at build time by
    // scripts/optimize-images.mjs from the committed JPG original
    // (responsive -400/-800 variants and intro/hero/logo derivatives
    // likewise). The guard still fails if neither the file nor its
    // source original exists.
    const generated = decoded === '/apple-touch-icon.png'
      || (/\.webp$/i.test(decoded)
        && (existsSync(join(root, 'public', decoded.replace(/\.webp$/i, '.jpg')))
          || existsSync(join(root, 'public', decoded.replace(/-\d+\.webp$/i, '.jpg')))
          || existsSync(join(root, 'public', decoded.replace(/-\d+\.webp$/i, '.webp')))));
    assert.ok(existsSync(join(root, 'public', decoded)) || generated, `missing asset ${ref}`);
  }
});

test('security headers are complete and consistent across hosts', () => {
  const required = [
    'X-Content-Type-Options', 'Referrer-Policy', 'X-Frame-Options',
    'Strict-Transport-Security', 'Content-Security-Policy',
    'Permissions-Policy', 'Cross-Origin-Opener-Policy',
  ];
  const cspParts = ["default-src 'self'", "object-src 'none'", "frame-ancestors 'self'",
    "base-uri 'self'", 'upgrade-insecure-requests', 'https://marine-api.open-meteo.com'];
  // Cloudflare is the only host; netlify.toml was dead config (wave 2).
  for (const f of ['public/_headers']) {
    const text = read(f);
    for (const h of required) assert.ok(text.includes(h), `${f} missing ${h}`);
    for (const part of cspParts) assert.ok(text.includes(part), `${f} CSP missing ${part}`);
    assert.ok(text.includes('microphone=(self)'), `${f} must allow RAM voice microphone`);
    assert.doesNotMatch(text, /microphone=\(\)/, `${f} blocks RAM microphone`);
  }
});

test('sea temperature stays real and hourly (guard, do not regress)', () => {
  const ctx = read('src/context/AppContext.tsx');
  assert.match(ctx, /marine-api\.open-meteo\.com/);
  assert.match(ctx, /sea_surface_temperature/);
  assert.match(ctx, /setInterval\(\(\) => \{ fetchWeather\(\); fetchSeaTemp\(\); \}, 3600000\)/);
});

test('trip catalogue sanity: 52 trips, positive EUR prices', () => {
  assert.equal(tripIds.size, 52);
  const prices = [...tripsBlock.matchAll(/\n    price: (\d+)/g)].map((m) => Number(m[1]));
  assert.equal(prices.length, 52);
  assert.ok(prices.every((p) => p > 0 && p < 5000));
});

test('office address is El Kawthar everywhere, old Marina address gone', () => {
  const files = ['index.html', 'public/llms.txt', 'src/pages/ContactPage.tsx',
    'src/pages/AboutPage.tsx', 'src/sections/Footer.tsx', 'src/hooks/useSEO.tsx',
    'scripts/prerender.mjs', 'scripts/build-ram-knowledge.mjs'];
  for (const f of files) {
    const text = read(f);
    assert.match(text, /El Kawthar, Front of Sindbad Hotel, 1st Floor/, `${f} new address`);
    assert.doesNotMatch(text, /Marina Boulevard|84511|Sheraton Road, Sakala/, `${f} old address`);
  }
  assert.doesNotMatch(read('public/sitemap.xml'), /hreflang="he"/, 'no Hebrew hreflang');
});

test('office geo coordinates 27.1919, 33.8305 in schema and llms', () => {
  for (const f of ['index.html', 'src/hooks/useSEO.tsx', 'scripts/prerender.mjs']) {
    const text = read(f);
    assert.match(text, /GeoCoordinates/, f);
    assert.match(text, /27\.1919/, f);
    assert.match(text, /33\.8305/, f);
  }
  assert.match(read('public/llms.txt'), /Coordinates: 27\.1919, 33\.8305/);
});

test('guides: 3 price guides, real prices, no invented Mahmya price', () => {
  const trips = read('src/data/trips.ts');
  for (const slug of ['hurghada-excursion-prices-2026','orange-bay-vs-paradise-island-vs-mahmya','cairo-day-trip-from-hurghada-timeline-cost']) {
    assert.match(trips, new RegExp(slug), slug);
    assert.match(read('public/sitemap.xml'), new RegExp(slug), `sitemap ${slug}`);
    assert.match(read('public/llms.txt'), new RegExp(slug), `llms ${slug}`);
  }
  assert.match(trips, /Orange Bay is 35 EUR/);
  assert.match(trips, /Paradise Island is 39 EUR/);
  assert.match(trips, /95 EUR per person/);
  assert.match(trips, /does not list a Mahmya/);
  assert.doesNotMatch(trips, /Mahmya[^"]*\d+\s*EUR/);
  assert.match(trips, /El Kawthar, Front of Sindbad Hotel, 1st Floor/);
  assert.doesNotMatch(trips + read('public/llms.txt'), /hello@kemetvacation\.com/);
});


test('price validity: trip offers valid until 2027-06-30, no fake shipping/returns/rating', () => {
  for (const f of ['src/hooks/useSEO.tsx', 'scripts/prerender.mjs']) {
    const src = read(f);
    assert.match(src, /priceValidUntil["']?\s*:\s*["']2027-06-30["']/);
    assert.doesNotMatch(src, /shippingDetails|hasMerchantReturnPolicy|aggregateRating/);
  }
});

test('wave1: RAM/WhatsApp mount site-wide, honest price wording, dotfiles 404', () => {
  const app = read('src/App.tsx');
  assert.match(app, /<AIChat \/>/);
  assert.match(app, /<WhatsAppWidget \/>/);
  assert.doesNotMatch(read('src/pages/Home.tsx'), /<AIChat|<WhatsAppWidget|<FloatingButtons/);
  assert.doesNotMatch(read('src/pages/TransportationPage.tsx'), /<FloatingButtons/);
  assert.equal(existsSync(join(root, 'public/.htaccess')), false, '.htaccess must not ship');
  assert.ok(existsSync(join(root, 'public/.well-known/security.txt')));
  assert.ok(existsSync(join(root, 'functions/_middleware.js')));
  for (const f of ['src/components/BookingEngine.tsx', 'src/pages/TripPage.tsx', 'public/locales/en/translation.json']) {
    assert.doesNotMatch(read(f), /Guaranteed Price|Total Guaranteed|Best Price Guaranteed/, f);
  }
  assert.doesNotMatch(read('public/_headers'), /script-src 'self' 'unsafe-inline'/);
  assert.match(read('index.html'), /family=Outfit/);
});

test('wave 2 ponytail: no fake push, one phone constant, dead code stays dead', () => {
  // Fake push feature deleted; service worker is a self-unregistering
  // kill-switch with no invented offer.
  assert.equal(existsSync(join(root, 'src/components/PushPermission.tsx')), false);
  assert.equal(existsSync(join(root, 'src/components/LoadingScreen.tsx')), false);
  assert.equal(existsSync(join(root, 'netlify.toml')), false);
  const sw = read('public/sw.js');
  assert.doesNotMatch(sw, /Flash Deal|showNotification|addEventListener\('push'/);
  assert.match(sw, /registration\.unregister/);
  assert.doesNotMatch(read('public/js/sw-register.js'), /serviceWorker\.register/);
  assert.doesNotMatch(allSrc, /PushPermission|Flash Deal/);
  // One phone constant for code; trips.ts data copy must match it exactly.
  const contact = read('src/lib/contact.ts');
  assert.match(contact, /PHONE_DISPLAY = '\+20 113 131 2402'/);
  assert.match(contact, /WA_NUMBER = '201131312402'/);
  for (const [file, text] of Object.entries(srcText)) {
    if (file.startsWith('src/data/') || file === 'src/lib/contact.ts') continue;
    assert.doesNotMatch(text, /201131312402|113 131 2402/, `${file} hard-codes the phone; use src/lib/contact.ts`);
  }
  // Generated files are gitignored, not committed source.
  const ignore = read('.gitignore');
  for (const f of ['src/data/tripsCore.ts', 'public/ram-knowledge.json']) {
    assert.ok(ignore.includes(f), `.gitignore must cover generated ${f}`);
  }
});
