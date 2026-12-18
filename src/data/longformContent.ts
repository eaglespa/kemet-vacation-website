// KEMET VACATION — long-form trip text + city-page strings, 31 languages.
// Compositional like localizedContent.ts: place names stay exact (proper
// nouns), the long-form prose around them is translated per language.
// No Hebrew additions; unknown languages fall back to English.
// Strings live per-language in ./lang/<code>.ts (lazy, see langData.ts).
import { getLangData, langCode, LOCALIZED_LANGS } from './langData.ts';

export const LONGFORM_KEYS = ["long_safari", "long_snorkel", "long_dive", "long_cruise", "long_temple", "long_city", "long_boat", "long_balloon", "practical", "booking", "cityGuide", "cityDiscover", "cityCurated", "cityRating", "cityInstant", "f_water", "f_support", "f_diveGear", "f_diveGuide", "f_taxes", "w_approx", "w_pickup", "w_departure", "w_departures", "w_sunrise", "w_afternoon", "w_upTo", "w_shared", "w_family", "w_individual", "w_groups", "w_training", "w_certifiedDivers", "w_cruiseShip", "w_mins", "w_flight", "w_show", "w_mon", "w_tue", "w_wed", "w_fri", "w_sat", "w_night", "w_available", "w_quads", "w_subjectFlight", "w_early", "w_small", "w_boat", "w_bus", "w_baskets", "w_sailing", "w_cruiseVessel"] as const;
export type LongformKey = typeof LONGFORM_KEYS[number];

export function longformText(
  lang: string | undefined,
  key: LongformKey,
  vars: Record<string, string | number> = {},
): string {
  const idx = LONGFORM_KEYS.indexOf(key);
  let text = getLangData(lang).long[idx] || getLangData('en').long[idx];
  for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
  return text;
}

export const LONGFORM_LANGS = [...LOCALIZED_LANGS];
