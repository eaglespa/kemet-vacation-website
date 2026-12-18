// KEMET VACATION — localized trip & legal content (31 languages, no Hebrew additions).
// Compositional system: proper-noun places stay exact; activity, features, legal
// and UI strings are translated per language. English long-form copy in trips.ts
// remains the source of truth; non-English pages render the localized overview
// below instead of unreadable English. Prices, categories (filter/theme keys),
// images and design classes are never touched here.
// Per-language strings live in ./lang/<code>.ts and load lazily via langData;
// until a language chunk arrives, English fallback renders, then components
// re-render via useLocalized (src/hooks/useLocalized.ts).
import type { Trip } from './trips';
import { longformText } from './longformContent.ts';
import { getLangData, getPlaceI18n, getTripMeta, isLangLoaded, langCode } from './langData.ts';

export { loadLocalized, LOCALIZED_LANGS } from './langData.ts';

const KEYS = ["privacyTitle", "termsTitle", "pH1", "pH2", "pH3", "pH4", "pH5", "pH6", "pB1", "pB2", "pB3", "pB4", "pB5", "pB6", "tH1", "tH2", "tH3", "tH4", "tH5", "tH6", "tB1", "tB2", "tB3", "tB4", "tB5", "tB6", "tripsIntro", "vipTitle", "vipBody", "noHidden", "instantWA", "specialReq", "speakConcierge", "exploreMore", "photoOf", "viewGallery", "savePct", "bookExp", "act_safari", "act_snorkel", "act_dive", "act_cruise", "act_temple", "act_city", "act_boat", "act_balloon", "desc_safari", "desc_snorkel", "desc_dive", "desc_cruise", "desc_temple", "desc_city", "desc_boat", "desc_balloon", "f_guide", "f_lunch", "f_transfers", "f_entrance", "f_snorkelGear", "f_buffet", "f_camel", "f_bbq", "f_flights", "f_fullBoard", "w_fullDay", "w_halfDay", "w_hours", "w_days", "w_nights", "w_daily", "w_evening", "w_morning", "w_private", "w_smallGroup", "w_group", "w_people", "w_from", "w_places"] as const;
type Key = typeof KEYS[number];

const code = langCode;
const row = (lang?: string) => getLangData(lang).str;
const s = (lang: string | undefined, key: Key) => row(lang)[KEYS.indexOf(key)];

export function legalText(lang?: string) {
  const g = (k: Key) => s(lang, k);
  return {
    privacyTitle: g('privacyTitle'), termsTitle: g('termsTitle'),
    pH: [g('pH1'), g('pH2'), g('pH3'), g('pH4'), g('pH5'), g('pH6')],
    pB: [g('pB1'), g('pB2'), g('pB3'), g('pB4'), g('pB5'), g('pB6')],
    tH: [g('tH1'), g('tH2'), g('tH3'), g('tH4'), g('tH5'), g('tH6')],
    tB: [g('tB1'), g('tB2'), g('tB3'), g('tB4'), g('tB5'), g('tB6')],
  };
}

export function tripUiText(lang: string | undefined, key: Key, vars: Record<string, string | number> = {}) {
  let out = s(lang, key);
  for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, String(v));
  return out;
}

function words(lang: string, text: string) {
  const lf = (key: Parameters<typeof longformText>[1]) => longformText(lang, key);
  // Whole phrases first, then single words (longest match wins by order).
  const phrases: [string, string][] = [
    ['Single & Double Quads available', lf('w_quads')],
    ['5-Star Cruise Vessel', lf('w_cruiseVessel')],
    ['subject to flight schedule', lf('w_subjectFlight')],
    ['Full Day', s(lang, 'w_fullDay')], ['Half Day', s(lang, 'w_halfDay')],
    ['Small group', s(lang, 'w_smallGroup')], ['Small Group', s(lang, 'w_smallGroup')],
    ['Cruise Ship', lf('w_cruiseShip')], ['Certified Divers', lf('w_certifiedDivers')],
    ['up to', lf('w_upTo')], ['approx.', lf('w_approx')], ['approx', lf('w_approx')],
    ['Pickup', lf('w_pickup')], ['Departures', lf('w_departures')],
    ['Departure', lf('w_departure')], ['departure', lf('w_departure')],
    ['Afternoon', lf('w_afternoon')], ['afternoon', lf('w_afternoon')],
    ['sunrise', lf('w_sunrise')], ['Sunrise', lf('w_sunrise')],
    ['Mondays', lf('w_mon')], ['Tuesdays', lf('w_tue')], ['Wednesdays', lf('w_wed')],
    ['Fridays', lf('w_fri')], ['Saturdays', lf('w_sat')],
    ['Individual', lf('w_individual')], ['Groups', lf('w_groups')],
    ['Training', lf('w_training')], ['Family', lf('w_family')],
    ['shared', lf('w_shared')], ['Early', lf('w_early')],
    ['Private', s(lang, 'w_private')], ['Group', s(lang, 'w_group')],
    ['people', s(lang, 'w_people')], ['Daily', s(lang, 'w_daily')],
    ['Days', s(lang, 'w_days')], ['Nights', s(lang, 'w_nights')],
    ['Night', lf('w_night')], ['Day', s(lang, 'w_days')],
    ['hours', s(lang, 'w_hours')], ['Hours', s(lang, 'w_hours')],
    ['mins', lf('w_mins')], ['flight', lf('w_flight')], ['show', lf('w_show')],
    ['evening', s(lang, 'w_evening')], ['Evening', s(lang, 'w_evening')],
    ['morning', s(lang, 'w_morning')], ['Morning', s(lang, 'w_morning')],
    ['group', s(lang, 'w_group')], ['Small', lf('w_small')],
    ['boat', lf('w_boat')], ['bus', lf('w_bus')], ['baskets', lf('w_baskets')],
    ['sailing', lf('w_sailing')], [' at ', ' '],
    ['available', lf('w_available')],
  ];
  let out = text;
  for (const [en, local] of phrases) out = out.split(en).join(local);
  return out;
}

// Extra "included" labels derived from the trip's own English included list,
// so richer inclusions (water, support, dive gear…) are not lost in
// translation. Only labels the data actually claims are added.
function extraIncluded(lang: string, trip: Trip): string[] {
  const hay = (trip.included || []).join(' | ').toLowerCase();
  const out: string[] = [];
  if (/mineral water|bottled water|soft drinks|refreshments/.test(hay)) out.push(longformText(lang, 'f_water'));
  if (/travel agent support|support from our travel agents|support throughout/.test(hay)) out.push(longformText(lang, 'f_support'));
  if (/scuba diving equipment|diving equipment/.test(hay)) out.push(longformText(lang, 'f_diveGear'));
  if (/dive guide|diving guide/.test(hay)) out.push(longformText(lang, 'f_diveGuide'));
  if (/taxes and service charges/.test(hay)) out.push(longformText(lang, 'f_taxes'));
  return out;
}

export function localizeTrip(trip: Trip, lang?: string): Trip {
  const c = code(lang);
  const meta = getTripMeta()?.[trip.id];
  if (c === 'en' || !meta || !isLangLoaded(c)) return trip;
  const featLabels = [...new Set([
    ...meta.feats.map((f) => s(c, `f_${f}` as Key)),
    ...extraIncluded(c, trip),
  ])];
  // Generic place descriptors are translated for de/ru/pl/cs/nl/fr/it/es/ar
  // (exact match, lazy tripMeta chunk); proper nouns stay exact.
  const placeIdx = ['de', 'ru', 'pl', 'cs', 'nl', 'fr', 'it', 'es', 'ar'].indexOf(c);
  const places = meta.places.map((p) => (placeIdx >= 0 ? getPlaceI18n()?.[p]?.[placeIdx] || p : p));
  const description = `${s(c, `desc_${meta.act}` as Key)} ${s(c, 'w_places')}: ${places.join(', ')}. ${featLabels.join(', ')}.`;
  const duration = words(c, trip.duration);
  const location = getLangData(c).loc[trip.location] || trip.location;
  const groupSize = words(c, trip.groupSize);
  const availability = words(c, trip.availability);
  // Long-form: activity prose with the trip's real places, then the practical
  // facts (duration/location/group/availability/included from the data), then
  // how booking works. Prices are never written into the prose.
  const longDescription = [
    longformText(c, `long_${meta.act}` as Parameters<typeof longformText>[1], { places: places.join(', ') }),
    longformText(c, 'practical', {
      duration, location, group: groupSize, availability,
      included: featLabels.join(', '),
    }),
    longformText(c, 'booking'),
  ].join('\n\n');
  return {
    ...trip,
    title: `${meta.core} — ${s(c, `act_${meta.act}` as Key)}`,
    description,
    longDescription,
    duration,
    location,
    groupSize,
    availability,
    highlights: [...places, ...featLabels],
    included: featLabels,
    // category intentionally unchanged: it is the filter/theme key;
    // components render its label via existing trips.filter.* locale keys.
  };
}
