import { readFileSync, writeFileSync } from 'node:fs';

// Regenerates public/sitemap.xml at build time with hreflang alternates
// for every supported language (no Hebrew additions) plus x-default.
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
  const esc = (s) => s.replace(/&/g, '&amp;');
  const prio = (u) => u === SITE ? '1.0' : /\/(trip|blog)\//.test(u) ? '0.8' : '0.9';
  const freq = (u) => u === SITE ? 'daily' : 'weekly';
  const entries = bases.map((base) => {
    const alts = LANGS.map((l) => {
      const href = l === 'en' ? base : base + '?lang=' + l;
      return '    <xhtml:link rel="alternate" hreflang="' + l + '" href="' + esc(href) + '"/>';
    }).join(NL);
    return ['  <url>', '    <loc>' + esc(base) + '</loc>', alts, '    <xhtml:link rel="alternate" hreflang="x-default" href="' + esc(base) + '"/>', '    <lastmod>' + today + '</lastmod>', '    <changefreq>' + freq(base) + '</changefreq>', '    <priority>' + prio(base) + '</priority>', '  </url>'].join(NL);
  });
  const out = '<?xml version="1.0" encoding="UTF-8"?>' + NL + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' + NL + entries.join(NL) + NL + '</urlset>' + NL;
  writeFileSync(file, out);
  console.log('generate-seo: sitemap.xml regenerated with ' + bases.length + ' URLs x ' + LANGS.length + ' languages + x-default, lastmod ' + today);
} catch (err) {
  console.error('generate-seo: skipped, sitemap unchanged:', err.message);
}
