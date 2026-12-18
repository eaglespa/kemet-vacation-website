// Long-form i18n checks (no deps; Node >= 22 type-stripping).
// Run: node scripts/test-i18n-longform.mjs
// Covers the 31 website languages (Hebrew is never added or tested here):
// locale key parity, long-form trip text, practical-fact localization,
// price/category/image invariance, and placeholder resolution.
import { readFileSync } from 'node:fs';
import { trips } from '../src/data/trips.ts';
import { localizeTrip, legalText, loadLocalized } from '../src/data/localizedContent.ts';
import { longformText, LONGFORM_KEYS, LONGFORM_LANGS } from '../src/data/longformContent.ts';

// Language strings are lazy chunks now: load every language before asserting.
await Promise.all('en ar bg cs da de el es fi fr hi hu id it ja kk ko lt nl no pl pt ro ru sk sr sv tr uk vi zh'.split(' ').map(loadLocalized));
const LANGS = 'en ar bg cs da de el es fi fr hi hu id it ja kk ko lt nl no pl pt ro ru sk sr sv tr uk vi zh'.split(' ');
let fails = 0;
const eq = (got, want, label) => { if (got !== want) { console.log('FAIL', label, 'want', want, 'got', got); fails++; } };
const ok = (cond, label) => { if (!cond) { console.log('FAIL', label); fails++; } };

eq(LANGS.length, 31, '31 languages');
eq([...LONGFORM_LANGS].sort().join(','), [...LANGS].sort().join(','), 'longform language set = 31 site languages');
ok(!LONGFORM_LANGS.includes('he'), 'no Hebrew in longform');

// Locale files: identical key sets, no empty strings, no mojibake.
const flat = (d, p = '', out = {}) => {
  for (const [k, v] of Object.entries(d)) {
    const key = p ? `${p}.${k}` : k;
    if (v && typeof v === 'object') flat(v, key, out); else out[key] = v;
  }
  return out;
};
const en = flat(JSON.parse(readFileSync(new URL('../public/locales/en/translation.json', import.meta.url), 'utf8')));
for (const lang of LANGS) {
  const d = flat(JSON.parse(readFileSync(new URL(`../public/locales/${lang}/translation.json`, import.meta.url), 'utf8')));
  eq(Object.keys(d).sort().join(','), Object.keys(en).sort().join(','), `locale keys ${lang}`);
  for (const [k, v] of Object.entries(d)) {
    ok(typeof v === 'string' && v.trim().length > 0, `locale ${lang} ${k} non-empty`);
    ok(!/â€|�/.test(String(v)), `locale ${lang} ${k} no mojibake`);
  }
}

// Every longform string exists and placeholders resolve.
for (const lang of LANGS) {
  for (const key of LONGFORM_KEYS) {
    const s = longformText(lang, key, { places: 'X', duration: 'D', location: 'L', group: 'G', availability: 'A', included: 'I', city: 'Cairo', n: 3 });
    ok(s.trim().length > 0 && !/\{[a-z]+\}/.test(s), `longform ${lang} ${key}`);
  }
  const legal = legalText(lang);
  const minLegal = ['zh', 'ja', 'ko'].includes(lang) ? 10 : 20; // CJK chars carry more per char
  ok(legal.pB.every((s) => s.length > minLegal) && legal.tB.every((s) => s.length > minLegal), `legal ${lang}`);
  ok(!/hello@/.test(JSON.stringify(legal)), `legal ${lang} no removed email`);
}

// All trips x all non-English languages: real long-form, facts localized,
// price/category/image/rating untouched, no leftover English fact words.
const RESIDUAL = /\b(Full Day|Half Day|Small group|people|Daily|Days|Nights|approx\.|Pickup|Mondays|Tuesdays|Wednesdays|Fridays|Saturdays|shared|baskets|sailing|up to)\b/;
let combos = 0;
for (const lang of LANGS.filter((l) => l !== 'en')) {
  for (const trip of trips) {
    const lt = localizeTrip(trip, lang);
    combos++;
    eq(lt.price, trip.price, `price ${lang} ${trip.id}`);
    eq(lt.category, trip.category, `category ${lang} ${trip.id}`);
    eq(lt.image, trip.image, `image ${lang} ${trip.id}`);
    eq(lt.rating, trip.rating, `rating ${lang} ${trip.id}`);
    ok(lt.longDescription.split('\n\n').length >= 3, `longform paragraphs ${lang} ${trip.id}`);
    ok(lt.longDescription.length >= (['zh', 'ja', 'ko'].includes(lang) ? 200 : 240), `longform length ${lang} ${trip.id} (${lt.longDescription.length})`);
    ok(!/\{[a-z]+\}/.test(lt.longDescription), `longform placeholders ${lang} ${trip.id}`);
    ok(!/â€|�|hello@/.test(lt.longDescription + lt.description), `no mojibake/email ${lang} ${trip.id}`);
    ok(lt.included.length >= 1 && lt.highlights.length >= 2, `included/highlights ${lang} ${trip.id}`);
    const facts = [lt.duration, lt.groupSize, lt.availability].join(' | ');
    ok(!RESIDUAL.test(facts), `fact words localized ${lang} ${trip.id}: ${facts}`);
  }
}
// English is the source of truth and stays byte-identical.
for (const trip of trips) eq(localizeTrip(trip, 'en'), trip, `en unchanged ${trip.id}`);

console.log(`trip/language combos checked: ${combos}`);
console.log(fails ? `FAILURES: ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
