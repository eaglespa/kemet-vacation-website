/* eslint-disable react-refresh/only-export-components -- tiny runtime modules export hooks/helpers with components by design */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

// Tiny router replacing react-router (~80KB minified in the initial
// bundle) with exactly the API this site uses: BrowserRouter, Routes,
// Route, Link, useLocation, useNavigate, useParams. Behaviour preserved:
// history pushState navigation, popstate handling, :param segments,
// '*' fallback, hash links (App scrolls to the section), modified-click
// and external-link passthrough, no scroll restoration (pages that need
// scroll-to-top already do it themselves).

export interface RouterLocation {
  pathname: string;
  search: string;
  hash: string;
}

interface RouterState {
  location: RouterLocation;
  navigate: (to: string) => void;
  params: Record<string, string>;
}

const RouterContext = createContext<RouterState | null>(null);

function readLocation(): RouterLocation {
  return {
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash,
  };
}

export function BrowserRouter({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<RouterLocation>(readLocation);

  useEffect(() => {
    const onPop = () => setLocation(readLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    const next = url.pathname + url.search + url.hash;
    const current = window.location.pathname + window.location.search + window.location.hash;
    if (next !== current) {
      window.history.pushState(null, '', next);
    }
    setLocation(readLocation());
  }, []);

  const value = useMemo<RouterState>(
    () => ({ location, navigate, params: {} }),
    [location, navigate],
  );
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

function useRouter(): RouterState {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('router hooks must be used within BrowserRouter');
  return ctx;
}

export function useLocation(): RouterLocation {
  return useRouter().location;
}

export function useNavigate(): (to: string) => void {
  return useRouter().navigate;
}

export function useParams<T extends Record<string, string> = Record<string, string>>(): T {
  return useRouter().params as T;
}

export function Route(_props: { path: string; element: ReactNode }): null {
  void _props;
  return null;
}

function matchPath(pattern: string, pathname: string): Record<string, string> | null {
  if (pattern === '*') return {};
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = pathname.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i++) {
    const part = patternParts[i];
    if (part.startsWith(':')) {
      params[part.slice(1)] = decodeURIComponent(pathParts[i]);
    } else if (part !== pathParts[i]) {
      return null;
    }
  }
  return params;
}

export function Routes({ children }: { children: ReactNode }) {
  const router = useRouter();
  const routes = (Array.isArray(children) ? children : [children]) as ReactElement<{
    path: string;
    element: ReactNode;
  }>[];
  for (const route of routes) {
    if (!route || typeof route !== 'object' || !('props' in route)) continue;
    const stripped = router.location.pathname.replace(/^\/(ar|de|fr|es|ru)(?=\/|$)/, '') || '/';
    const params = matchPath(route.props.path, stripped);
    if (params) {
      return (
        <RouterContext.Provider value={{ ...router, params }}>
          {route.props.element}
        </RouterContext.Provider>
      );
    }
  }
  return null;
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  children: ReactNode;
}

export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const { navigate } = useRouter();
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    // Let the browser handle new-tab/window/download/external clicks.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (rest.target && rest.target !== '_self') return;
    if (/^(https?:)?\/\//.test(to) || to.startsWith('mailto:') || to.startsWith('tel:')) return;
    e.preventDefault();
    navigate(to);
  };
  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
