// RAM language unit checks (no deps; Node >= 22 type-stripping).
// Run: node scripts/test-ram-language.mjs
import { readFileSync } from 'node:fs';
import {
  chunkSpeechText, cleanSpeechText, detectLanguage, hasVoiceFor,
  isIgnorableSpeechError, isMicDeniedError, localizeCategory, localizeDuration,
  localizedPackageSummary, norm, localizedTripSummary, pickVoice,
  RAM_LOCALES, recognitionLocale, transportLine,
} from '../src/components/ramLanguage.ts';

let fails = 0;
const eq = (got, want, label) => {
  if (got !== want) { console.log('FAIL', label, 'want', want, 'got', got); fails++; }
};

// Every website language's own quick prompts must detect as that language
// (site language = en, so detection has to do the work alone).
const src = readFileSync(new URL('../src/components/AIChat.tsx', import.meta.url), 'utf8');
const strBlock = src.slice(src.indexOf('const STR'), src.indexOf('\n};', src.indexOf('const STR')));
let quickCount = 0;
const intentRe = (name) => {
  const m = src.match(new RegExp(`const ${name} = intentTest\\(/(.+?)/i, q\\);`));
  if (!m) { console.log('FAIL missing intent regex', name); fails++; return /$^/; }
  return new RegExp(m[1], 'i');
};
const recMatch = src.match(/intentTest\(\/(best\|recommend.+?)\/i, q\)/);
const intents = {
  20: intentRe('wantsPrice'),
  21: recMatch ? new RegExp(recMatch[1], 'i') : /$^/,
  22: intentRe('wantsTransport'),
  23: intentRe('wantsBook'),
};
const intentTest = (re, q) => re.test(q) || re.test(norm(q));
const langsSeen = [];
for (const m of strBlock.matchAll(/^  ([a-z]{2}): (\[.*\]),$/gm)) {
  const lang = m[1];
  langsSeen.push(lang);
  const arr = JSON.parse(m[2]);
  eq(arr.length, 29, `STR ${lang} length`);
  for (const i of [20, 21, 22, 23]) {
    eq(detectLanguage(arr[i], 'en'), lang, `quick ${lang}[${i}] detect`);
    eq(intentTest(intents[i], arr[i]), true, `quick ${lang}[${i}] intent: ${arr[i]}`);
    quickCount++;
  }
}
eq(langsSeen.length, 31, 'RAM language count');
eq(langsSeen.includes('he'), false, 'RAM has no Hebrew strings');
// CJK-only text keeps a ja/zh site language; Hebrew input falls back.
eq(detectLanguage('東京', 'ja'), 'ja', 'kanji-only on ja site');
eq(detectLanguage('東京', 'zh'), 'zh', 'kanji-only on zh site');
eq(detectLanguage('東京', 'en'), 'zh', 'kanji-only on en site');
eq(detectLanguage('שלום', 'en'), 'en', 'Hebrew input falls back to en');
eq(detectLanguage('שלום', 'ar'), 'ar', 'Hebrew input falls back to site ar');
eq(detectLanguage('שלום', 'he'), 'en', 'Hebrew input on he site falls back to en');

// Neighbour disambiguation: sk/cs, lt, no/da/sv, bg vs ru.
const cases = [
  ['Aké sú vaše najlepšie ceny?', 'en', 'sk'],
  ['Chcem si rezervovať výlet, koľko to stojí?', 'cs', 'sk'],
  ['Chci si rezervovat výlet, kolik stojí?', 'sk', 'cs'],
  ['Kokios geriausios jūsų kainos?', 'en', 'lt'],
  ['Noriu rezervuoti ekskursiją, kiek kainuoja?', 'en', 'lt'],
  ['Hva er deres beste priser?', 'en', 'no'],
  ['Jeg vil bestille en tur, hvor mye koster det?', 'da', 'no'],
  ['Hvad er jeres bedste priser?', 'no', 'da'],
  ['Vilka är era bästa priser?', 'no', 'sv'],
  ['Кои са най-добрите ви цени?', 'en', 'bg'],
  ['Искам да резервирам екскурзия, колко струва?', 'ru', 'bg'],
  ['Благодаря, искам почивка', 'en', 'bg'],
  ['Хочу забронировать экскурсию, сколько стоит?', 'bg', 'ru'],
  ['Спасибо, лучшие цены пожалуйста', 'bg', 'ru'],
  ['Koje su vaše najbolje cene?', 'en', 'sr'],
  ['Ең жақсы бағаларыңыз қандай?', 'ru', 'kk'],
  ['Які у вас найкращі ціни?', 'ru', 'uk'],
  ['How much is the best trip for 2 guests?', 'sk', 'en'],
  ['cena', 'sk', 'sk'], // single shared word keeps site language
  ['pris', 'no', 'no'],
  ['гости', 'bg', 'bg'], // ambiguous Cyrillic keeps site language
  ['гости', 'en', 'ru'],
];
for (const [text, fb, want] of cases) eq(detectLanguage(text, fb), want, text);

// Localized framing: duration/category words translated, numbers/prices exact.
eq(localizeDuration('Full Day (8-10 Hours)', 'sk'), 'Celý deň (8-10 hodín)', 'duration sk');
eq(localizeDuration('4 Days / 3 Nights', 'lt'), '4 dienų / 3 naktų', 'duration lt');
eq(localizeDuration('Half Day (approx. 4 hours)', 'no'), 'Halv dag (ca. 4 timer)', 'duration no');
eq(localizeDuration('6-7 hours (Afternoon & Evening)', 'bg'), '6-7 часа (следобед & вечер)', 'duration bg');
eq(localizeCategory('Historical', 'bg'), 'Исторически', 'category bg');
eq(localizeCategory('Cruises', 'sk'), 'Plavba', 'category sk');
eq(
  localizedTripSummary(
    { title: 'Orange Bay', duration: 'Full Day', location: 'Hurghada', category: 'Sea', rating: 4.9, price: 35 },
    'sk', { from: 'od', perPerson: 'na osobu', formatPrice: (e) => `€${e}` },
  ),
  'Orange Bay · Trvanie: Celý deň · Miesto: Hurghada · Kategória: More · od €35 na osobu',
  'trip summary sk',
);
eq(
  localizedPackageSummary(
    { title: 'Grand Odyssey', duration: '10 Days / 9 Nights', destinations: ['Cairo', 'Luxor'], rating: 4.98, price: 3450 },
    'bg', { from: 'от', perPerson: 'на човек', formatPrice: (e) => `€${e}` },
  ),
  'Grand Odyssey · Продължителност: 10 дни / 9 нощи · Място: Cairo, Luxor · от €3450 на човек',
  'package summary bg',
);
eq(
  transportLine({ from: 'Cairo', to: 'Hurghada', sedanPrice: '€137', hiacePrice: '€179', coasterPrice: '€305' }),
  '• Cairo → Hurghada · Sedan: €137 · Hiace: €179 · Coaster: €305',
  'transport line exact prices',
);

// Voice picking: Norwegian voices report nb/nn; exact locale wins.
eq(pickVoice([{ lang: 'da-DK' }, { lang: 'nb-NO' }, { lang: 'en-US' }], 'no', 'nb-NO')?.lang, 'nb-NO', 'voice no');
eq(pickVoice([{ lang: 'nn-NO' }], 'no', 'nb-NO')?.lang, 'nn-NO', 'voice nn');
eq(pickVoice([{ lang: 'bg_BG' }], 'bg', 'bg-BG')?.lang, 'bg_BG', 'voice bg underscore');
eq(pickVoice([{ lang: 'en-US' }], 'sk', 'sk-SK'), undefined, 'voice none for sk');

// Voice guards: recognition locale follows the conversation, all 31 mapped.
eq(Object.keys(RAM_LOCALES).length, 31, 'RAM locales = 31');
eq('he' in RAM_LOCALES, false, 'RAM locales have no Hebrew');
eq(recognitionLocale('de', 'en'), 'de-DE', 'mic follows conversation de');
eq(recognitionLocale(null, 'ar'), 'ar-EG', 'mic falls back to site ar');
eq(recognitionLocale('he', 'en'), 'en-US', 'mic Hebrew input falls back to en');
eq(recognitionLocale('he', 'fr'), 'fr-FR', 'mic Hebrew input falls back to site fr');
eq(recognitionLocale('xx', 'yy'), 'en-US', 'mic unknown falls back to en');
eq(recognitionLocale('no', 'en'), 'nb-NO', 'mic Norwegian nb-NO');
for (const [lang, locale] of Object.entries(RAM_LOCALES)) {
  eq(recognitionLocale(lang, 'en'), locale, `mic locale ${lang}`);
}
// TTS cleaning/chunking: no URLs/emoji/markdown, bounded chunks, no loss.
eq(cleanSpeechText('Hello **RAM** https://kemetvacation.com/x \u{1F600} world'), 'Hello RAM world', 'clean speech');
eq(chunkSpeechText('').length, 0, 'chunk empty');
eq(chunkSpeechText('   ').length, 0, 'chunk blank');
const longText = Array.from({ length: 12 }, (_, i) => `Sentence number ${i} about the Red Sea and coral reefs.`).join(' ');
const chunks = chunkSpeechText(longText);
okChunks(chunks);
function okChunks(list) {
  if (!list.length) { console.log('FAIL chunks empty'); fails++; }
  for (const c of list) if (c.length > 180) { console.log('FAIL chunk too long', c.length); fails++; }
  eq(list.join(' '), longText, 'chunks reassemble without loss');
}
const noSpaces = chunkSpeechText('x'.repeat(500));
eq(noSpaces.every((c) => c.length <= 180), true, 'chunk single token bounded');
// Voice availability + mic error classification.
eq(hasVoiceFor([], 'de', 'de-DE'), false, 'hasVoice empty list');
eq(hasVoiceFor([{ lang: 'en-US' }], 'de', 'de-DE'), false, 'hasVoice wrong language only');
eq(hasVoiceFor([{ lang: 'de-DE' }], 'de', 'de-DE'), true, 'hasVoice de');
eq(hasVoiceFor([{ lang: 'nb-NO' }], 'no', 'nb-NO'), true, 'hasVoice no/nb');
eq(isMicDeniedError('not-allowed'), true, 'mic denied not-allowed');
eq(isMicDeniedError('service-not-allowed'), true, 'mic denied service');
eq(isMicDeniedError('no-speech'), false, 'mic no-speech not denied');
eq(isIgnorableSpeechError('no-speech'), true, 'ignorable no-speech');
eq(isIgnorableSpeechError('aborted'), true, 'ignorable aborted');
eq(isIgnorableSpeechError('network'), false, 'network not ignorable');

console.log(`quick prompts checked: ${quickCount}, cases: ${cases.length}`);
console.log(fails ? `FAILURES: ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
