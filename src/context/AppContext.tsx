import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useTranslation } from '@/i18n';
import { currencies } from '@/data/tripsMeta';

interface AppContextType {
  language: string;
  setLanguage: (lang: string) => void;
  currency: string;
  setCurrency: (curr: string) => void;
  exchangeRate: number;
  formatPrice: (price: number) => string;
  t: (key: string, options?: any) => string;
  isChatOpen: boolean;
  setIsChatOpen: (open: boolean) => void;
  isWhatsAppOpen: boolean;
  setIsWhatsAppOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  selectedTrip: string | null;
  setSelectedTrip: (trip: string | null) => void;
  weather: { temp: number; condition: string; seaTemp: number | null; seaTempUpdated: string | null; windSpeed: number; seaStatus: string };
  wishlist: string[];
  toggleWishlist: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { t: i18nT, i18n } = useTranslation();
  const [language, setLanguageState] = useState<string>(() => (i18n.language?.split('-')[0] || 'en'));
  const [currency, setCurrencyState] = useState('EUR');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<string | null>(null);
  const [weather, setWeather] = useState<{ temp: number; condition: string; seaTemp: number | null; seaTempUpdated: string | null; windSpeed: number; seaStatus: string }>({
    temp: 28,
    condition: 'Sunny',
    seaTemp: null,
    seaTempUpdated: null,
    windSpeed: 14,
    seaStatus: 'Crystal Calm'
  });
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [liveRates, setLiveRates] = useState<Record<string, number>>({});

  useEffect(() => {
    const savedCurr = localStorage.getItem('kemetvacation-currency');
    const savedWishlist = localStorage.getItem('kemetvacation-wishlist');
    if (savedCurr) {
      setCurrencyState(savedCurr);
    } else {
      setCurrencyState('EUR');
      localStorage.setItem('kemetvacation-currency', 'EUR');
    }
    if (savedWishlist) {
      try { setWishlist(JSON.parse(savedWishlist)); } catch (e) {
        console.warn('Failed to parse wishlist from localStorage:', e);
        localStorage.removeItem('kemetvacation-wishlist');
      }
    }

    // Fetch real weather from Open-Meteo for Hurghada (updates every 1 hour)
    const fetchWeather = async () => {
      try {
        const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=27.2574&longitude=33.8129&current_weather=true');
        const data = await res.json();
        if (data && data.current_weather) {
          const w = data.current_weather;
          let conditionStr = 'Clear';
          if (w.weathercode === 1 || w.weathercode === 2) conditionStr = 'Partly Cloudy';
          else if (w.weathercode === 3) conditionStr = 'Cloudy';
          else if (w.weathercode >= 51 && w.weathercode <= 67) conditionStr = 'Rainy';
          else if (w.weathercode >= 71) conditionStr = 'Windy';

          const wind = Math.round(w.windspeed || 14);
          let seaCond = 'Crystal Calm & Smooth';
          if (wind > 25 || w.weathercode >= 51) {
            seaCond = 'Choppy & Rough Waves';
          } else if (wind > 17) {
            seaCond = 'Moderate Swell';
          }

          setWeather(prev => ({
            ...prev,
            temp: Math.round(w.temperature),
            condition: conditionStr,
            windSpeed: wind,
            seaStatus: seaCond
          }));
        }
      } catch (e) {
        console.error('Failed to fetch weather', e);
      }
    };

    // Real Red Sea surface temperature (Open-Meteo Marine, hourly).
    // Cached for 1 hour; stale cache is shown with its real time if fetch fails.
    const SEA_CACHE_KEY = 'kemetvacation-sea-temp';
    const applySea = (value: number, timeIso: string) => {
      setWeather(prev => ({ ...prev, seaTemp: value, seaTempUpdated: timeIso }));
    };
    const fetchSeaTemp = async () => {
      try {
        const cachedRaw = localStorage.getItem(SEA_CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (typeof cached?.value === 'number' && cached?.time) {
            applySea(cached.value, cached.time);
            if (Date.now() - new Date(cached.time).getTime() < 3600000) return;
          }
        }
      } catch { void 0; /* ignore bad cache */ }
      try {
        const res = await fetch('https://marine-api.open-meteo.com/v1/marine?latitude=27.2579&longitude=33.8116&hourly=sea_surface_temperature&timezone=Africa%2FCairo&forecast_days=2');
        const data = await res.json();
        const times: string[] = data?.hourly?.time || [];
        const values: (number | null)[] = data?.hourly?.sea_surface_temperature || [];
        const nowCairo = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Cairo' }));
        let idx = -1;
        for (let i = 0; i < times.length; i++) {
          if (new Date(times[i]) <= nowCairo && typeof values[i] === 'number') idx = i;
        }
        if (idx >= 0 && typeof values[idx] === 'number') {
          const value = Math.round((values[idx] as number) * 10) / 10;
          const time = times[idx];
          applySea(value, time);
          try { localStorage.setItem(SEA_CACHE_KEY, JSON.stringify({ value, time })); } catch { void 0; /* storage unavailable */ }
        }
      } catch (e) {
        console.error('Failed to fetch sea temperature', e);
      }
    };

    // First fetch on idle so it never competes with intro/hero/LCP;
    // hourly refresh (incl. real sea temperature) is unchanged.
    const kickoff = setTimeout(() => { fetchWeather(); fetchSeaTemp(); }, 5200);
    const weatherInterval = setInterval(() => { fetchWeather(); fetchSeaTemp(); }, 3600000); // 1 hour in ms

    return () => { clearTimeout(kickoff); clearInterval(weatherInterval); };
  }, []);

  // Fetch Live Exchange Rates Every Hour (EUR Base)
  useEffect(() => {
    const fetchRates = async () => {
      try {
        // Fetching from a free, reliable public API that updates frequently
        const response = await fetch('https://open.er-api.com/v6/latest/EUR');
        const data = await response.json();
        if (data && data.rates) {
          setLiveRates(data.rates);
        }
      } catch (error) {
        console.error('Failed to fetch exchange rates:', error);
      }
    };

    const kickoff = setTimeout(fetchRates, 5600);
    const interval = setInterval(fetchRates, 3600000); // 1 hour in ms
    return () => { clearTimeout(kickoff); clearInterval(interval); };
  }, []);

  // Note: Google Translate removed — the i18n runtime handles all languages natively

  useEffect(() => {
    const handleLangChange = (lng: string) => {
      setLanguageState((lng || 'en').split('-')[0]);
    };
    i18n.on('languageChanged', handleLangChange);
    return () => {
      i18n.off('languageChanged', handleLangChange);
    };
  }, [i18n]);

  const setLanguage = useCallback((lang: string) => {
    i18n.changeLanguage(lang);
    setLanguageState(lang);
    try {
      localStorage.setItem('kemetvacation-language', lang);
    } catch { void 0; /* storage unavailable */ }
  }, [i18n]);

  const setCurrency = useCallback((curr: string) => {
    setCurrencyState(curr);
    localStorage.setItem('kemetvacation-currency', curr);
  }, []);

  const toggleWishlist = useCallback((id: string) => {
    setWishlist(prev => {
      const newList = prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id];
      localStorage.setItem('kemetvacation-wishlist', JSON.stringify(newList));
      return newList;
    });
  }, []);

  const fallbackRate = currencies.find(c => c.code === currency)?.rate || 1;
  const exchangeRate = liveRates[currency] || fallbackRate;
  const currencySymbol = currencies.find(c => c.code === currency)?.symbol || '€';

  const formatPrice = useCallback((price: number) => {
    const converted = Math.round(price * exchangeRate);
    return `${currencySymbol}${converted.toLocaleString()}`;
  }, [exchangeRate, currencySymbol]);

  const t = useCallback((key: string, options?: any) => {
    return i18nT(key, options) as string;
  }, [i18nT]);

  return (
    <AppContext.Provider value={{
      language, setLanguage,
      currency, setCurrency,
      exchangeRate, formatPrice, t,
      isChatOpen, setIsChatOpen,
      isWhatsAppOpen, setIsWhatsAppOpen,
      isSearchOpen, setIsSearchOpen,
      selectedTrip, setSelectedTrip,
      weather, wishlist, toggleWishlist
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
