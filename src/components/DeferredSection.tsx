import { useEffect, useRef, useState, type ReactNode } from 'react';

interface Props {
  /** Anchor id the section carries once mounted; placeholder holds it meanwhile. */
  id?: string;
  /** Placeholder sizing classes so scroll position/CLS stay close to final. */
  placeholderClassName?: string;
  /** How far before entering the viewport to mount (px). */
  rootMargin?: string;
  children: ReactNode;
}

/**
 * Mounts below-fold sections only when they approach the viewport, so their
 * JS, DOM, layout and paint never compete with the hero/intro/LCP. The
 * placeholder keeps the anchor id and approximate height, so #section links
 * and scroll position keep working; a matching URL hash mounts immediately.
 */
export default function DeferredSection({
  id,
  placeholderClassName = 'min-h-[480px]',
  rootMargin = '350px 0px',
  children,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // During the cinematic intro the overlay covers everything: mounting
  // near-viewport sections then only competes with LCP. Open the gate on
  // intro-done, first scroll, hash target, repeat visit, or 6s fallback.
  const [gateOpen, setGateOpen] = useState(
    () =>
      typeof window !== 'undefined' &&
      (!!id && window.location.hash === `#${id}` ||
        (() => {
          try {
            return !!(window as unknown as { __kemetIntroFading?: boolean }).__kemetIntroFading ||
              window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          } catch { return false; }
        })()),
  );
  useEffect(() => {
    if (gateOpen) return;
    const open = () => setGateOpen(true);
    window.addEventListener('kemet:intro-done', open);
    window.addEventListener('scroll', open, { once: true, passive: true });
    const fallback = setTimeout(open, 6000);
    return () => {
      window.removeEventListener('kemet:intro-done', open);
      window.removeEventListener('scroll', open);
      clearTimeout(fallback);
    };
  }, [gateOpen]);
  const [mounted, setMounted] = useState(
    () =>
      typeof window !== 'undefined' &&
      (typeof IntersectionObserver === 'undefined' ||
        (!!id && window.location.hash === `#${id}`)),
  );

  useEffect(() => {
    if (!gateOpen) return;
    if (mounted) {
      // Below-fold utilities live in the full sheet: make sure it loads.
      (window as unknown as { __kemetLoadCss?: () => void }).__kemetLoadCss?.();
      return;
    }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    const onHash = () => {
      if (id && window.location.hash === `#${id}`) setMounted(true);
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      observer.disconnect();
      window.removeEventListener('hashchange', onHash);
    };
  }, [mounted, id, rootMargin, gateOpen]);

  if (mounted) return <>{children}</>;
  return <div ref={ref} id={id} aria-hidden="true" className={placeholderClassName} />;
}
