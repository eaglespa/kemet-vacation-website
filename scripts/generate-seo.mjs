import { readFileSync, writeFileSync } from 'node:fs';

// Regenerates public/sitemap.xml at build time with hreflang alternates
// for every supported language (no Hebrew additions) plus x-default and
// image-sitemap entries for trip/blog pages (Google Images discovery).
// changefreq/priority are omitted: search engines ignore them.
// Idempotent and fail-safe: never break the production build.
try {
  const LANGS = ['en','ar','de','fr','es','it','pt','ru','zh','ja','ko','tr','nl','pl','sv','cs','uk','hu','ro','sk','da','no','fi','sr','bg','hi','id','el','vi','kk','lt'];
  const SITE = 'https://kemetvacation.com';
  const NL = String.fromCharCode(10);
  const file = 'public/sitemap.xml';
  const xml = readFileSync(file, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const bases = [...new Set(locs.map((u) => u.split('?')[0].replace(/\/$/, '') || SITE))].filter((u) => u.startsWith(SITE));
  if (!bases.length) throw new Error('no URLs found in sitemap');
  const today = new Date().toISOString().slice(0, 10);
  // Real lastmod: preserve each URL's existing date; only routes changed
  // in the 2026-12-19 address/SEO update get today's date, instead of
  // stamping every URL with the build date on every deploy.
  const prevLastmod = new Map([...xml.matchAll(/<loc>([^<]+)<\/loc>[\s\S]*?<lastmod>([^<]+)<\/lastmod>/g)]
    .map((m) => [m[1].trim().split('?')[0].replace(/\/$/, '') || SITE, m[2].trim()]));
  const CHANGED = new Set(['', '/', '/about', '/contact', '/blog', '/blog/hurghada-excursion-prices-2026', '/blog/orange-bay-vs-paradise-island-vs-mahmya', '/blog/cairo-day-trip-from-hurghada-timeline-cost']);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Trip/blog images + titles from the same data file the app renders.
  const ogPath = (img) => img && img.startsWith('/images/') && /\.webp$/i.test(img)
    && !/\/(HM|SP|VISA|Saqqara|hero|blob[^/]*)\.webp$/i.test(img)
    ? img.replace(/\.webp$/i, '.jpg') : img;
  const imagesByPath = new Map();
  try {
    const tripsSrc = readFileSync('src/data/trips.ts', 'utf8');
    const tripsSection = (tripsSrc.split('export const trips')[1] || '').split('export const categories')[0];
    for (const m of tripsSection.matchAll(/\n  \{\n    id: "([^"]+)",([\s\S]*?)\n  \},?/g)) {
      const title = m[2].match(/title: "((?:[^"\\]|\\.)*)"/)?.[1] || '';
      const image = m[2].match(/image: "([^"]+)"/)?.[1] || '';
      if (image) imagesByPath.set(`/trip/${m[1]}`, { image: ogPath(image), title });
    }
    const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const blogSection = tripsSrc.split('export const blogPosts')[1] || '';
    for (const m of blogSection.matchAll(/title: "((?:[^"\\]|\\.)*)",\s*\n\s*excerpt: "(?:[^"\\]|\\.)*",\s*\n\s*image: "([^"]*)"/g)) {
      if (m[2]) imagesByPath.set(`/blog/${slugify(m[1])}`, { image: ogPath(m[2]), title: m[1] });
    }
    for (const m of blogSection.matchAll(/slug: "([^"]+)",\s*\n\s*title: "((?:[^"\\]|\\.)*)",\s*\n\s*excerpt: "(?:[^"\\]|\\.)*",\s*\n\s*image: "([^"]*)"/g)) {
      if (m[3]) imagesByPath.set(`/blog/${m[1]}`, { image: ogPath(m[3]), title: m[2] });
    }
  } catch { /* image entries are best-effort */ }

  let imageCount = 0;
  const entries = bases.map((base) => {
    const folderLangs = ['ar','de','fr','es','ru'];
    const folderRoute = ['/','/transportation','/about','/contact','/faq','/blog','/privacy','/terms'].includes(base.replace(SITE,'') || '/') || (base.replace(SITE,'')).startsWith('/city/');
    const alts = LANGS.map((l) => {
      const href = l === 'en' ? base : (folderRoute && folderLangs.includes(l) ? SITE + '/' + l + (base === SITE ? '/' : base.replace(SITE,'')) : base + '?lang=' + l);
      return '    <xhtml:link rel="alternate" hreflang="' + l + '" href="' + esc(href) + '"/>';
    }).join(NL);
    const path = base.replace(SITE, '') || '/';
    const img = imagesByPath.get(path);
    const imageEntry = img
      ? NL + '    <image:image><image:loc>' + esc(SITE + img.image) + '</image:loc>'
        + (img.title ? '<image:title>' + esc(img.title) + '</image:title>' : '')
        + '</image:image>'
      : '';
    if (img) imageCount += 1;
    const lastmod = CHANGED.has(base.replace(SITE, '')) ? today : (prevLastmod.get(base) || today);
    return ['  <url>', '    <loc>' + esc(base) + '</loc>', alts, '    <xhtml:link rel="alternate" hreflang="x-default" href="' + esc(base) + '"/>', '    <lastmod>' + lastmod + '</lastmod>' + imageEntry, '  </url>'].join(NL);
  });
  const out = '<?xml version="1.0" encoding="UTF-8"?>' + NL + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' + NL + entries.join(NL) + NL + '</urlset>' + NL;
  writeFileSync(file, out);
  console.log('generate-seo: sitemap.xml regenerated with ' + bases.length + ' URLs x ' + LANGS.length + ' languages + x-default, ' + imageCount + ' image entries, lastmod ' + today);
} catch (err) {
  console.error('generate-seo: skipped, sitemap unchanged:', err.message);
}
