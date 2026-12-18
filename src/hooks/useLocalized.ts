import { useEffect, useSyncExternalStore } from 'react';
import {
  getLocalizedVersion,
  loadLocalized,
  subscribeLocalized,
} from '@/data/langData';

/**
 * Ensures the active language's localized strings are loading and
 * re-renders the component when they arrive (English renders meanwhile).
 */
export function useLocalized(lang?: string): number {
  const version = useSyncExternalStore(
    subscribeLocalized,
    getLocalizedVersion,
    getLocalizedVersion,
  );
  useEffect(() => {
    void loadLocalized(lang);
  }, [lang]);
  return version;
}
