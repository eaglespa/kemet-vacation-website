// Speed architecture guards (950 slice): keep the initial bundle lean.
// These fail if a future edit reintroduces the monoliths that made mobile
// Lighthouse 25: all-languages upfront, all sections mounted, heavy deps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('localized strings are per-language lazy chunks, not a monolith', () => {
  const langs = readdirSync(new URL('../src/data/lang', import.meta.url));
  assert.equal(langs.length, 30, '30 non-English language chunks');
  assert.ok(!langs.some((f) => f.startsWith('he.')), 'no Hebrew chunk added');
  const localized = read('src/data/localizedContent.ts');
  assert.ok(localized.length < 30000, 'localizedContent stays lean');
  assert.match(read('src/data/langData.ts'), /import\('\.\/lang\//);
});

test('below-fold home sections mount lazily, trips grid batches', () => {
  const home = read('src/pages/Home.tsx');
  assert.match(home, /DeferredSection/);
  assert.ok((home.match(/DeferredSection/g) || []).length >= 10);
  const trips = read('src/sections/Trips.tsx');
  assert.match(trips, /visibleTrips/);
  assert.match(trips, /content-visibility/);
});

test('heavy runtime deps stay out of the initial bundle', () => {
  const pkg = JSON.parse(read('package.json'));
  for (const dep of ['react-router', 'i18next', 'react-i18next', 'react-helmet-async',
    'i18next-http-backend', 'i18next-browser-languagedetector']) {
    assert.ok(!pkg.dependencies[dep], `${dep} must not return`);
  }
});

test('instant intro/hero shells ship in index.html', () => {
  const html = read('index.html');
  assert.match(html, /kemet-intro-shell/);
  assert.match(html, /kemet-hero-shell/);
  assert.match(html, /Luxury Private Tours of Egypt/);
});

test('trips data split: core is card-level, detail is separate', () => {
  assert.ok(existsSync(new URL('../src/data/tripsCore.ts', import.meta.url)));
  assert.ok(existsSync(new URL('../src/data/tripsCardDetail.ts', import.meta.url)));
  assert.ok(existsSync(new URL('../src/data/tripsDetail.ts', import.meta.url)));
  assert.ok(read('src/data/tripsCore.ts').length < 40000, 'core stays lean');
});

test('hero card/red-sea images and full CSS wait for intro fade', () => {
  assert.match(read('src/App.tsx'), /kemet:intro-fading/);
  assert.match(read('src/sections/Hero.tsx'), /introFading && \(/);
  assert.match(read('src/pages/Home.tsx'), /introFading && <img src="\/images\/hero-redsea/);
  const crit = read('scripts/critical-css.mjs');
  assert.match(crit, /kemet:intro-fading/);
  assert.doesNotMatch(crit, /FloatingButtons|ScrollProgress\.tsx/);
  assert.match(crit, /ScrollProgress\|useSEO\|images/);
  assert.match(read('src/components/DeferredSection.tsx'), /gateOpen/);
  assert.match(read('public/_headers'), /static\.cloudflareinsights\.com/);
});
