import { readFileSync, writeFileSync } from 'node:fs';

// Regenerates public/sitemap.xml at build time — SEO honesty (wave 3):
// only real URLs are <loc> entries. English routes plus the real
// ar/de/fr/es/ru folder variants of home/city/static routes. Hreflang
// alternates mirror prerender.mjs exactly (folder cluster on folder
// routes, en + x-default elsewhere; never fake ?lang= alternates).
// lastmod is honest: preserved per URL, with a fixed date for routes
// actually changed in wave 3 — never "today" on every build.
// changefreq/priority omitted: search engines ignore them.
// Idempotent and fail-safe: never break the production build.
try {
  const SITE = 'https://kemetvacation.com';
  const NL = String.fromCharCode(10);
  const FOLDER_LANGS = ['ar', 'de', 'fr', 'es', 'ru'];
  const FOLDER_ROUTES = ['/', '/transportation', '/about', '/contact', '/faq', '/blog', '/privacy', '/terms'];
  const isFolderRoute = (path) => FOLDER_ROUTES.includes(path) || path.startsWith('/city/');
  const WAVE3_DATE = '2026-12-26'; // CRO text/schema update date
  const CHANGED = new Set(['/', '/faq']); // hero + FAQ copy changed 2026-12-26; trip schema changed too
  const file = 'public/sitemap.xml';
  const xml = readFileSync(file, 'utf8');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const toPath = (u) => u.replace(SITE, '').split('?')[0]
    .replace(/^\/(ar|de|fr|es|ru)(?=\/|$)/, '').replace(/\/$/, '') || '/';

  const prevLastmod = new Map();
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>[\s\S]*?<lastmod>([^<]+)<\/lastmod>/g)) {
    const path = toPath(m[1].trim());
    if (!prevLastmod.has(path)) prevLastmod.set(path, m[2].trim());
  }
  const seedPaths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => toPath(m[1].trim()));

  const ogPath = (img) => img && img.startsWith('/images/') && /\.webp$/i.test(img)
    && !/\/(HM|SP|VISA|Saqqara|hero|blob[^/]*)\.webp$/i.test(img)
    ? img.replace(/\.webp$/i, '.jpg') : img;
  const imagesByPath = new Map();
  const dataPaths = [];
  const tripsSrc = readFileSync('src/data/trips.ts', 'utf8');
  try {
    const tripsSection = (tripsSrc.split('export const trips')[1] || '').split('export const categories')[0];
    for (const m of tripsSection.matchAll(/\n  \{\n    id: "([^"]+)",([\s\S]*?)\n  \},?/g)) {
      dataPaths.push(`/trip/${m[1]}`);
      const title = m[2].match(/title: "((?:[^"\\]|\\.)*)"/)?.[1] || '';
      const image = m[2].match(/image: "([^"]+)"/)?.[1] || '';
      if (image) imagesByPath.set(`/trip/${m[1]}`, { image: ogPath(image), title });
    }
    const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const blogSection = tripsSrc.split('export const blogPosts')[1] || '';
    for (const m of blogSection.matchAll(/title: "((?:[^"\\]|\\.)*)",\s*\n\s*excerpt: "(?:[^"\\]|\\.)*",\s*\n\s*image: "([^"]*)"/g)) {
      dataPaths.push(`/blog/${slugify(m[1])}`);
      if (m[2]) imagesByPath.set(`/blog/${slugify(m[1])}`, { image: ogPath(m[2]), title: m[1] });
    }
    for (const m of blogSection.matchAll(/slug: "([^"]+)",\s*\n\s*title: "((?:[^"\\]|\\.)*)",\s*\n\s*excerpt: "(?:[^"\\]|\\.)*",\s*\n\s*image: "([^"]*)"/g)) {
      dataPaths.push(`/blog/${m[1]}`);
      if (m[3]) imagesByPath.set(`/blog/${m[1]}`, { image: ogPath(m[3]), title: m[2] });
    }
  } catch { /* image/data entries are best-effort */ }

  const guideSlugs = new Set([...tripsSrc.matchAll(/slug: "([^"]+)"/g)]
    .map((m) => `/blog/${m[1]}`));
  const paths = [...new Set([...seedPaths, ...dataPaths])].filter((p) => p.startsWith('/'));
  if (!paths.length) throw new Error('no URLs found in sitemap');
  // A blog path is real if it is in the seed or is a money-guide slug
  // (slugify(title) duplicates of guides are not real routes).
  const realPaths = paths.filter((p) => !p.startsWith('/blog/')
    || seedPaths.includes(p) || guideSlugs.has(p));

  const lastmodFor = (path) => (CHANGED.has(path) || path.startsWith('/trip/')
    || !prevLastmod.has(path))
    ? WAVE3_DATE
    : prevLastmod.get(path);

  let imageCount = 0;
  const entries = [];
  for (const path of realPaths) {
    const enUrl = path === '/' ? `${SITE}/` : SITE + path;
    const alts = isFolderRoute(path)
      ? [['en', enUrl], ...FOLDER_LANGS.map((l) => [l, `${SITE}/${l}${path === '/' ? '/' : path}`])]
      : [['en', enUrl]];
    const altXml = alts.map(([l, href]) =>
      `    <xhtml:link rel="alternate" hreflang="${l}" href="${esc(href)}"/>`).join(NL)
      + NL + `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(enUrl)}"/>`;
    const img = imagesByPath.get(path);
    const imageEntry = img
      ? NL + '    <image:image><image:loc>' + esc(SITE + img.image) + '</image:loc>'
        + (img.title ? '<image:title>' + esc(img.title) + '</image:title>' : '')
        + '</image:image>'
      : '';
    if (img) imageCount += 1;
    const locs = isFolderRoute(path)
      ? [enUrl, ...FOLDER_LANGS.map((l) => `${SITE}/${l}${path === '/' ? '/' : path}`)]
      : [enUrl];
    for (const loc of locs) {
      entries.push(['  <url>', '    <loc>' + esc(loc) + '</loc>', altXml,
        '    <lastmod>' + lastmodFor(path) + '</lastmod>' + (loc === enUrl ? imageEntry : ''),
        '  </url>'].join(NL));
    }
  }
  const out = '<?xml version="1.0" encoding="UTF-8"?>' + NL
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'
    + NL + entries.join(NL) + NL + '</urlset>' + NL;
  writeFileSync(file, out);
  console.log(`generate-seo: sitemap.xml ${entries.length} URLs (${realPaths.length} English routes + folder locales), honest hreflang, ${imageCount} image entries`);
} catch (err) {
  console.error('generate-seo: skipped, sitemap unchanged:', err.message);
}
