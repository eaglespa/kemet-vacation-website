// KEMET VACATION — SEO honesty guards (audit wave 3, items 4 + 7).
// Zero-dependency: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

test('hreflang declares only real folder locales, never ?lang= fakes', () => {
  const index = read('index.html');
  const langs = [...index.matchAll(/hreflang="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(langs, ['ar', 'de', 'en', 'es', 'fr', 'ru', 'x-default']);
  assert.ok(!index.includes('?lang='), 'index.html must not declare ?lang= alternates');
  for (const f of ['scripts/prerender.mjs', 'scripts/generate-seo.mjs', 'src/hooks/useSEO.tsx']) {
    const src = read(f);
    assert.ok(!src.includes('?lang=${'), `${f} must not build ?lang= hreflang alternates`);
  }
});

test('OG image is the generated 1200x630 og-image.jpg everywhere', () => {
  assert.ok(read('index.html').includes('https://kemetvacation.com/og-image.jpg'));
  assert.ok(read('src/lib/head.tsx').includes("OG_IMAGE = 'https://kemetvacation.com/og-image.jpg'"));
  const opt = read('scripts/optimize-images.mjs');
  assert.ok(opt.includes("width: 1200, height: 630"), 'og-image must be generated at 1200x630');
});

test('six money guides exist with prices matching trip data', () => {
  const trips = read('src/data/trips.ts');
  const slugs = [...trips.matchAll(/slug: "([^"]+)"/g)].map((m) => m[1]);
  assert.equal(slugs.length, 6, `expected 6 money guides, got ${slugs.join(', ')}`);
  const priceOf = (id) => {
    const block = trips.split(`id: "${id}"`)[1];
    return Number(block.match(/price: ([0-9.]+)/)[1]);
  };
  // Guide claims checked against the trip catalogue (single source).
  assert.equal(priceOf('orange-bay-snorkeling-trip-hurghada'), 35);
  assert.equal(priceOf('dolphin-house-snorkeling-trip-hurghada'), 39);
  assert.equal(priceOf('luxor-sightseeing-day-trip-hurghada-bus'), 99);
  assert.equal(priceOf('luxor-private-day-trip-hurghada-karnak-habu'), 135);
  assert.equal(priceOf('daily-diving-trip-hurghada'), 70);
  for (const claim of ['99 EUR', '135 EUR', '209 EUR', '39 EUR', '16 EUR', '58 EUR']) {
    assert.ok(trips.includes(claim), `guide price claim ${claim} missing`);
  }
});

test('transportation data really has 183 routes', () => {
  const routes = [...read('src/data/transportation.ts')
    .matchAll(/from: "([^"]+)",\s*\n\s*to: "([^"]+)"/g)];
  assert.equal(routes.length, 183);
});

test('llms.txt has no hype claims and states price validity', () => {
  const llms = read('public/llms.txt');
  for (const banned of ['live booking', 'Best answers', 'best Egypt tour company', 'VIP Cairo Pyramids access']) {
    assert.ok(!llms.toLowerCase().includes(banned.toLowerCase()), `llms.txt must not claim: ${banned}`);
  }
  assert.ok(llms.includes('valid until June 2027'));
  assert.ok(llms.includes('+20 113 131 2402'));
  assert.ok(llms.includes('El Kawthar, Front of Sindbad Hotel, 1st Floor, Hurghada'));
  assert.equal([...llms.matchAll(/kemetvacation\.com\/blog\//g)].length >= 6, true);
});

test('trip pages carry an answer-first block; no fake review schema', () => {
  const tripPage = read('src/pages/TripPage.tsx');
  assert.ok(tripPage.includes('Quick answer'));
  assert.ok(tripPage.includes('24 hours before pickup'));
  const all = tripPage + read('scripts/prerender.mjs') + read('src/hooks/useSEO.tsx');
  assert.ok(!all.includes('aggregateRating'), 'no aggregateRating until real reviews exist');
});

test('review-ask system doc exists with no-incentive rule', () => {
  const doc = read('docs/review-ask-system.md');
  assert.ok(doc.includes('Never offer money'));
  assert.ok(doc.includes('34883944'));
});

test('CRO 2026-12-26: EUR schema, honest languages, no absolute safety claim', () => {
  const all = read('index.html') + read('scripts/prerender.mjs') + read('src/hooks/useSEO.tsx');
  assert.ok(!all.includes('priceRange":"$$"') && !all.includes("priceRange: '$$'") && !all.includes('"priceRange": "$$"'));
  assert.ok(all.includes('€€'));
  const en = read('public/locales/en/translation.json');
  assert.ok(!en.includes('very safe') && !en.includes('5-Star Experiences'));
  assert.ok(en.includes('Egypt, planned around you.'));
  assert.ok(!read('index.html').includes('hello@kemetvacation.com'));
});
