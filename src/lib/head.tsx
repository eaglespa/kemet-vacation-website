/* eslint-disable react-refresh/only-export-components -- tiny runtime modules export hooks/helpers with components by design */
// Tiny document-head manager replacing react-helmet-async (~10KB+ in the
// entry chunk). The prerendered static HTML already carries correct
// title/meta/canonical/hreflang/JSON-LD for crawlers; this only keeps the
// head in sync during SPA navigation and language switches by upserting
// the existing tags in place (no duplicates).

// One default share image for every page (was hard-coded in 9 files).
export const OG_IMAGE = 'https://kemetvacation.com/og-image.jpg'; // 1200x630, generated at build (optimize-images.mjs)

function upsert(selector: string, create: () => HTMLElement): HTMLElement {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
}

export function setTitle(title: string) {
  document.title = title;
}

export function setMeta(attr: 'name' | 'property', key: string, content: string) {
  const el = upsert(`meta[${attr}="${key}"]`, () => {
    const m = document.createElement('meta');
    m.setAttribute(attr, key);
    return m;
  });
  el.setAttribute('content', content);
}

export function setCanonical(href: string) {
  const el = upsert('link[rel="canonical"]', () => {
    const l = document.createElement('link');
    l.setAttribute('rel', 'canonical');
    return l;
  });
  el.setAttribute('href', href);
}

export function setAlternate(hreflang: string, href: string) {
  const el = upsert(`link[rel="alternate"][hreflang="${hreflang}"]`, () => {
    const l = document.createElement('link');
    l.setAttribute('rel', 'alternate');
    l.setAttribute('hreflang', hreflang);
    return l;
  });
  el.setAttribute('href', href);
}

export function removeAlternatesExcept(keep: string[]) {
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => {
    if (!keep.includes(el.getAttribute('hreflang') || '')) el.remove();
  });
}

export function setJsonLd(id: string, data: unknown) {
  const el = upsert(`script[type="application/ld+json"][data-kemet="${id}"]`, () => {
    const s = document.createElement('script');
    s.setAttribute('type', 'application/ld+json');
    s.setAttribute('data-kemet', id);
    return s;
  });
  el.textContent = JSON.stringify(data);
}

import { Children, isValidElement, useEffect, useId, type ReactElement, type ReactNode } from 'react';

/**
 * Drop-in replacement for react-helmet-async's <Helmet> covering exactly
 * the tags this site uses (title/meta/link/script/html). Tags are upserted
 * into the existing prerendered head instead of duplicated.
 */
export function Helmet({ children }: { children: ReactNode }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const entries: [string, string, string][] = [];
  let scriptIdx = 0;
  const walk = (node: ReactNode) => {
    Children.forEach(node, (child) => {
      if (!isValidElement(child)) return;
      const el = child as ReactElement<Record<string, unknown>>;
      const props = el.props;
      const text = Array.isArray(props.children)
        ? props.children.filter((c) => typeof c === 'string' || typeof c === 'number').join('')
        : typeof props.children === 'string' ? props.children : '';
      switch (el.type) {
        case 'title':
          entries.push(['title', '', text]);
          break;
        case 'meta':
          if (props.name) entries.push(['meta-name', String(props.name), String(props.content ?? '')]);
          else if (props.property) entries.push(['meta-property', String(props.property), String(props.content ?? '')]);
          break;
        case 'link':
          if (props.rel === 'canonical') entries.push(['canonical', '', String(props.href ?? '')]);
          else if (props.rel === 'alternate' && props.hrefLang) {
            entries.push(['alternate', String(props.hrefLang), String(props.href ?? '')]);
          }
          break;
        case 'script':
          if (props.type === 'application/ld+json') {
            entries.push(['jsonld', `${uid}-${scriptIdx++}`, text]);
          }
          break;
        case 'html':
          if (props.lang) entries.push(['html-lang', '', String(props.lang)]);
          if (props.dir) entries.push(['html-dir', '', String(props.dir)]);
          break;
        default:
          break;
      }
    });
  };
  walk(children);
  const key = JSON.stringify(entries);

  useEffect(() => {
    for (const [kind, a, b] of entries) {
      if (kind === 'title') setTitle(b);
      else if (kind === 'meta-name') setMeta('name', a, b);
      else if (kind === 'meta-property') setMeta('property', a, b);
      else if (kind === 'canonical') setCanonical(b);
      else if (kind === 'alternate') setAlternate(a, b);
      else if (kind === 'jsonld') {
        try { setJsonLd(a, JSON.parse(b)); } catch { /* keep static schema */ }
      } else if (kind === 'html-lang') document.documentElement.lang = b;
      else if (kind === 'html-dir') document.documentElement.dir = b;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}
