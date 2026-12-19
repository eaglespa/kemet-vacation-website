import { useSyncExternalStore } from 'react';
import { loadLocalized } from './data/langData';
import enLocale from './data/enLocale.json';

// Tiny i18n runtime replacing i18next + react-i18next + http-backend +
// language-detector (~70KB of initial JS combined). Behaviour preserved:
// flat dotted keys, English fallback bundled for instant paint, other
// languages fetched from /locales/<lng>/translation.json on demand,
// {{var}} interpolation, t(key, 'default') and t(key, { var }) forms,
// ?lang= > saved choice > browser language detection, RTL direction.

export const supportedLngs = [
  'en', 'de', 'fr', 'ru', 'ar', 'it', 'es', 'zh', 'ja', 'ko',
  'nl', 'pl', 'tr', 'pt', 'sv', 'cs', 'uk', 'hu', 'ro', 'sk',
  'da', 'no', 'fi', 'sr', 'bg', 'hi', 'id', 'el', 'vi', 'he', 'kk', 'lt'
];

const rtlLanguages = ['ar', 'he'];
type Bundle = Record<string, string>;

const bundles = new Map<string, Bundle>([['en', enLocale as Bundle]]);
const pending = new Map<string, Promise<void>>();
const listeners = new Set<(lng: string) => void>();
const subscribers = new Set<() => void>();
let version = 0;

export const folderLangs = ['ar', 'de', 'fr', 'es', 'ru'];
const folderRoutes = ['/', '/transportation', '/about', '/contact', '/faq', '/blog', '/privacy', '/terms'];
export const isFolderRoute = (path: string) => folderRoutes.includes(path) || path.startsWith('/city/');

function detectLanguage(): string {
  try {
    const fromPath = window.location.pathname.split('/')[1]?.toLowerCase();
    const fromQuery = new URLSearchParams(window.location.search).get('lang');
    // Upgrade legacy ?lang=xx on folder routes to the clean /xx/ URL.
    if (fromQuery && folderLangs.includes(fromQuery) && isFolderRoute(window.location.pathname)) {
      const target = '/' + fromQuery + (window.location.pathname === '/' ? '/' : window.location.pathname) + window.location.hash;
      window.history.replaceState(null, '', target);
    }
    const candidates = [
      folderLangs.includes(fromPath) ? fromPath : null,
      fromQuery,
      localStorage.getItem('kemetvacation-language'),
      ...(navigator.languages || [navigator.language]),
    ];
    for (const c of candidates) {
      const code = (c || '').split('-')[0].toLowerCase();
      if (supportedLngs.includes(code)) return code;
    }
  } catch {
    // storage/URL unavailable: fall through to English
  }
  return 'en';
}

let language = typeof window !== 'undefined' ? detectLanguage() : 'en';

function notify() {
  version += 1;
  subscribers.forEach((cb) => cb());
  listeners.forEach((cb) => cb(language));
}

export const applyDocumentDirection = (lng?: string) => {
  if (typeof document === 'undefined') return;
  const code = (lng || language || 'en').split('-')[0].toLowerCase();
  const isRtl = rtlLanguages.includes(code);
  document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
  document.documentElement.lang = code;
  document.documentElement.classList.toggle('rtl', isRtl);
  document.documentElement.classList.toggle('ltr', !isRtl);
};

export function ensureLocale(lng?: string): Promise<void> {
  const code = (lng || 'en').split('-')[0].toLowerCase();
  if (!supportedLngs.includes(code) || bundles.has(code)) return Promise.resolve();
  let p = pending.get(code);
  if (!p) {
    p = fetch(`/locales/${code}/translation.json`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((bundle: Bundle) => {
        bundles.set(code, bundle);
        if (language === code) notify();
      })
      .catch(() => {
        pending.delete(code);
      });
    pending.set(code, p);
  }
  return p;
}

type TOptions = Record<string, string | number> & { defaultValue?: string };

function translate(key: string, options?: string | TOptions): string {
  const bundle = bundles.get(language);
  let text = bundle?.[key] ?? bundles.get('en')?.[key];
  if (text === undefined) {
    if (typeof options === 'string') return options;
    return options?.defaultValue ?? key;
  }
  if (options && typeof options === 'object') {
    for (const [k, v] of Object.entries(options)) {
      if (k === 'defaultValue') continue;
      text = text.split(`{{${k}}}`).join(String(v));
    }
  }
  return text;
}

const i18n = {
  get language() {
    return language;
  },
  t: translate,
  changeLanguage(lng: string): Promise<void> {
    const code = (lng || 'en').split('-')[0].toLowerCase();
    language = supportedLngs.includes(code) ? code : 'en';
    applyDocumentDirection(language);
    try {
      localStorage.setItem('kemetvacation-language', language);
    } catch {
      // ignore
    }
    notify();
    void loadLocalized(language);
    return ensureLocale(language);
  },
  on(event: string, cb: (lng: string) => void) {
    if (event === 'languageChanged') listeners.add(cb);
  },
  off(event: string, cb: (lng: string) => void) {
    if (event === 'languageChanged') listeners.delete(cb);
  },
};

export function useTranslation() {
  useSyncExternalStore(
    (cb) => {
      subscribers.add(cb);
      return () => {
        subscribers.delete(cb);
      };
    },
    () => version,
    () => version,
  );
  return { t: translate, i18n };
}

// Load the active language (and its localized trip strings) in parallel
// with first paint; English is already bundled.
applyDocumentDirection(language);
void ensureLocale(language);
void loadLocalized(language);

export default i18n;
