// KEMET VACATION — per-language localized data registry.
// English is bundled (fallback); every other language is a separate lazy
// chunk downloaded only when that language is active, instead of shipping
// all 31 languages to every visitor. Strings are identical to the former
// monolithic localizedContent/longformContent tables.
export interface LangData {
  str: string[];
  long: string[];
  loc: Record<string, string>;
}

export const LOCALIZED_LANGS = ["en", "de", "fr", "ru", "ar", "it", "es", "zh", "ja", "ko", "nl", "pl", "tr", "pt", "sv", "cs", "uk", "hu", "ro", "sk", "da", "no", "fi", "sr", "bg", "hi", "id", "el", "vi", "kk", "lt"];

const EN: LangData = {"str": ["Privacy Policy", "Terms of Service", "1. Introduction", "2. The Data We Collect", "3. How We Use Your Data", "4. Data Security", "5. Cookie Policy", "6. Data Retention, Your Rights & Contact Us", "Welcome to KEMET VACATION. We respect your privacy and are committed to protecting your personal data. This policy explains how we look after your personal data when you visit our website, and tells you about your privacy rights and how the law protects you.", "Personal data means any information about an individual from which that person can be identified. We may collect, use, store and transfer: • Identity Data (first and last name) • Contact Data (email address, phone number) • Technical Data (IP address, browser type and version) • Usage Data (how you use our website).", "We will only use your personal data when the law allows us to. Most commonly, we use it to provide our services, manage our relationship with you, and improve our website and user experience.", "We have put in place appropriate security measures to prevent your personal data from being accidentally lost, used or accessed in an unauthorized way, altered or disclosed.", "We use cookies and similar technologies to improve your browsing experience. Cookies are small files stored on your device: • Essential Cookies: required for the website to function (language preferences, session management) • Analytics Cookies: help us understand how visitors interact with our website • Preference Cookies: remember your settings (currency, language choice). You can control cookies through your browser settings; disabling certain cookies may affect website functionality.", "We retain booking and inquiry records only as long as needed to fulfill your travel arrangements and comply with applicable Egyptian and international legal obligations. You may request access to, correction of, or deletion of your personal data at any time by contacting +20 113 131 2402.", "1. Acceptance of Terms", "2. Provision of Services", "3. User Obligations", "4. Payment, Deposits and Cancellations", "5. Limitation of Liability", "6. Governing Law", "By accessing and using KEMETVACATION.COM, you accept and agree to be bound by the terms and provisions of this agreement.", "KEMET VACATION provides luxury travel booking and concierge services. All bookings are subject to availability and confirmation by our team and relevant third-party providers.", "You agree to provide accurate, current, and complete information during the booking process and to update such information to keep it accurate, current, and complete.", "Confirmed bookings may require a deposit or full payment depending on the selected tour, Nile cruise, or private yacht charter. Standard day-trip cancellations made at least 24 hours before pickup are eligible for rescheduling or refund unless otherwise stated for domestic flights, Nile cruises, or bespoke charters. Specific deposit and cancellation windows are confirmed in writing at booking.", "KEMET VACATION shall not be liable for any indirect, incidental, special, consequential or punitive damages, or any loss of profits or revenues, whether incurred directly or indirectly.", "These terms shall be governed by and construed in accordance with the laws of Egypt.", "Discover hand-crafted luxury journeys, private Nile cruises, desert quad adventures, and ancient Pharaonic wonders.", "VIP Private Guidance & Flexibility", "Many trips include private transportation and licensed Egyptologist guides; see each trip for what is included. Itineraries can be tailored to your preferred start times and pacing.", "Price confirmed on WhatsApp — No hidden fees", "Instant confirmation on WhatsApp", "Have special requests or need custom arrangements?", "Speak with Egypt Concierge", "Explore More", "Photo {a} of {b}", "View Gallery ({n})", "Save {n}%", "Book Experience", "Desert Safari", "Snorkeling Trip", "Diving Trip", "Cruise", "Temple & History Tour", "City Day Tour", "Boat Trip", "Hot Air Balloon Ride", "An adventure through the desert with experienced local guides, Bedouin hospitality and unforgettable desert scenery.", "A day on the Red Sea with guided snorkeling stops at colourful coral reefs, swimming and time to relax on deck.", "Guided dives in the clear Red Sea with a professional dive guide, colourful coral reefs and rich marine life.", "Sail the Nile in comfort, waking each day to temples, palm-lined banks and timeless river scenery.", "Explore Egypt's ancient temples, tombs and sacred sites with a licensed guide who brings 5,000 years of history to life.", "Discover the city's defining landmarks in one comfortable, well-paced day with your own guide.", "A relaxing day on the water with swimming, beautiful coastal scenery and time to unwind.", "Float above ancient Thebes at sunrise for unforgettable panoramic views in the calm morning air.", "Licensed Egyptologist guide", "Lunch at a local restaurant", "Hotel pickup & drop-off transfers", "Entrance fees & tickets included in this trip", "Snorkeling equipment", "Buffet lunch on board", "Camel ride", "BBQ dinner", "Domestic flights", "Full board (breakfast, lunch & dinner)", "Full Day", "Half Day", "hours", "Days", "Nights", "Daily", "evening", "morning", "Private", "Small group", "Group", "people", "from", "Places"], "long": ["Leave the coast behind and cross the desert with experienced local guides: {places}. Expect golden dunes, rocky mountain scenery, Bedouin hospitality and time to slow down, take photos and enjoy the silence of the desert before returning to your hotel.", "Spend the day on the clear Red Sea, sailing to {places}. There is time to snorkel over colourful coral reefs, swim in turquoise water and relax on deck between stops, with the crew looking after you throughout the day.", "Dive into the clear Red Sea at {places} with a professional dive guide. Colourful coral gardens, reef fish and calm, warm water make every dive relaxed and memorable, whether it is your first dive or you are already certified.", "Sail the Nile in comfort and wake each day to a new view: {places}. Temples, palm-lined banks and timeless river scenery pass by as you travel, with guided visits ashore and full board on the ship.", "Walk through 5,000 years of history at {places} with a licensed guide. Your guide brings the sites and stories of Egypt to life and keeps the day comfortable, well paced and easy to follow.", "Discover the defining landmarks of the city in one comfortable, well-paced day: {places}. A private guide, air-conditioned transport and flexible pacing mean you see the highlights without rushing.", "Enjoy a relaxing day on the water at {places}, with swimming, beautiful coastal scenery and plenty of time to unwind on deck. It is an easy, gentle way to experience Egypt from the water.", "Float above ancient Thebes at sunrise, over {places}, in the calm morning air. The panoramic views of temples, the Nile and the green fields below are unforgettable, and the early start is worth every minute.", "Duration: {duration}. Location: {location}. Group: {group}. Availability: {availability}. Included: {included}.", "Booking is simple on WhatsApp: tell us your date, how many guests and your hotel name, and our team will confirm availability and the final price. No hidden fees — the price you agree is the price you pay.", "Exclusive Destination Guide", "Discover hand-crafted VIP journeys, private historical excursions and coastal retreats in {city}.", "{n} curated experiences", "Rating", "Confirmed on WhatsApp", "Mineral water and soft drinks", "Travel agent support throughout", "Full scuba diving equipment", "Professional certified dive guide", "All taxes and service charges", "approx.", "Pickup", "departure", "Departures", "sunrise", "Afternoon", "up to", "shared", "Family", "Individual", "Groups", "Training", "Certified Divers", "Cruise Ship", "mins", "flight", "show", "Mondays", "Tuesdays", "Wednesdays", "Fridays", "Saturdays", "Night", "available", "Single & double quads available", "subject to flight schedule", "Early", "Small", "boat", "bus", "baskets", "sailing", "5-star cruise vessel"], "loc": {}};

const cache = new Map<string, LangData>([['en', EN]]);
let tripMeta: Record<string, { core: string; act: string; places: string[]; feats: string[] }> | null = null;
let placeI18n: Record<string, string[]> | null = null;

export function getTripMeta() {
  return tripMeta;
}

export function getPlaceI18n() {
  return placeI18n;
}
const pending = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;

const loaders: Record<string, () => Promise<{ default: LangData }>> = {
  de: () => import('./lang/de.ts'),
  fr: () => import('./lang/fr.ts'),
  ru: () => import('./lang/ru.ts'),
  ar: () => import('./lang/ar.ts'),
  it: () => import('./lang/it.ts'),
  es: () => import('./lang/es.ts'),
  zh: () => import('./lang/zh.ts'),
  ja: () => import('./lang/ja.ts'),
  ko: () => import('./lang/ko.ts'),
  nl: () => import('./lang/nl.ts'),
  pl: () => import('./lang/pl.ts'),
  tr: () => import('./lang/tr.ts'),
  pt: () => import('./lang/pt.ts'),
  sv: () => import('./lang/sv.ts'),
  cs: () => import('./lang/cs.ts'),
  uk: () => import('./lang/uk.ts'),
  hu: () => import('./lang/hu.ts'),
  ro: () => import('./lang/ro.ts'),
  sk: () => import('./lang/sk.ts'),
  da: () => import('./lang/da.ts'),
  no: () => import('./lang/no.ts'),
  fi: () => import('./lang/fi.ts'),
  sr: () => import('./lang/sr.ts'),
  bg: () => import('./lang/bg.ts'),
  hi: () => import('./lang/hi.ts'),
  id: () => import('./lang/id.ts'),
  el: () => import('./lang/el.ts'),
  vi: () => import('./lang/vi.ts'),
  kk: () => import('./lang/kk.ts'),
  lt: () => import('./lang/lt.ts'),
};

export const langCode = (lang?: string) => (lang || 'en').split('-')[0].toLowerCase();

export function getLangData(lang?: string): LangData {
  return cache.get(langCode(lang)) || EN;
}

export function isLangLoaded(lang?: string): boolean {
  return cache.has(langCode(lang));
}

/** Load one language's strings (no-op for English/unknown/already loaded). */
export function loadLocalized(lang?: string): Promise<void> {
  const code = langCode(lang);
  if (cache.has(code) || !loaders[code]) return Promise.resolve();
  let p = pending.get(code);
  if (!p) {
    p = Promise.all([
      loaders[code](),
      tripMeta ? Promise.resolve(null) : import('./tripMeta.ts'),
    ])
      .then(([mod, metaMod]) => {
        if (metaMod) { tripMeta = metaMod.default; placeI18n = metaMod.PLACE_I18N || null; }
        cache.set(code, mod.default);
        version += 1;
        listeners.forEach((cb) => cb());
      })
      .catch(() => {
        // Offline/chunk failure: English fallback stays; retry next call.
        pending.delete(code);
      });
    pending.set(code, p);
  }
  return p;
}

export function subscribeLocalized(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export function getLocalizedVersion(): number {
  return version;
}
