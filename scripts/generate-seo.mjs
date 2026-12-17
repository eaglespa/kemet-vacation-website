import { readFileSync, writeFileSync } from 'node:fs';

// Regenerates public/sitemap.xml at build time with hreflang alternates
// for every supported language (no Hebrew additions) plus x-default.
// Idempotent: base URLs are read from existing <loc> entries.
const LANGS = ['en','ar','de','fr','es','it','pt','ru','zh','ja','ko','tr','nl','pl','sv','cs','uk','hu','ro','sk','da','no','fi','sr','bg','hi','id','el','vi','kk','lt'];
const SITE = 'https://kemetvacation.com';
const path = 'public/sitemap.xml';
const xml = readFileSync(path, 'utf8');
const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
const bases = [...new Set(locs.map((u) => u.split('?')[0].replace(/\/$/, '') || SITE))]
  .filter((u) => u.startsWith(SITE));
if (!bases.length) { console.error('generate-seo: no URLs found, sitemap unchanged'); process.exit(0); }
const today = new Date().toISOString().slice(0, 10);
const esc = (s) => s.replace(/&/g, '&amp;');
const prio = (u) => u === SITE ? '1.0' : /\/(trip|blog)\//.test(u) ? '0.8' : '0.9';
const freq = (u) => u === SITE ? 'daily' : 'weekly';
const entries = bases.map((base) => {
  const alts = LANGS.map((l) => {
    const href = l === 'en' ? base : `${base}?lang=${l}`;
    return `    <xhtml:link rel="alternate" hreflang="${l}" href="${esc(href)}"/>`;
  }).join('\n');
  return `  <url>\n    <loc>${esc(base)}</loc>\n${alts}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(base)}"/>\n    <lastmod>${today}</lastmod>\n    <changefreq>${freq(base)}</changefreq>\n    <priority>${prio(base)}</priority>\n  </url>`;
});
const out = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`;
writeFileSync(path, out);
console.log(`generate-seo: sitemap.xml regenerated with ${bases.length} URLs x ${LANGS.length} languages + x-default, lastmod ${today}`);
