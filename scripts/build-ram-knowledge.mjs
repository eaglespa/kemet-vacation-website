// RAM knowledge index generator (free, no API keys).
// Reads the website data in this repo and writes public/ram-knowledge.json.
// Run at build time and twice daily by .github/workflows/ram-refresh.yml.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : '');

function field(chunk, name) {
  const m = chunk.match(new RegExp(name + ":\\s*'([^']*)'"));
  if (m) return m[1];
  const n = chunk.match(new RegExp(name + ':\\s*([0-9]+(?:\\.[0-9]+)?)'));
  return n ? Number(n[1]) : undefined;
}

function entries(file, fields) {
  const src = read(file);
  const out = [];
  const re = /id:\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const chunk = src.slice(m.index, m.index + 900);
    const item = { id: m[1] };
    for (const f of fields) {
      const v = field(chunk, f);
      if (v !== undefined) item[f] = v;
    }
    if (item.title || item.from) out.push(item);
  }
  return out;
}

const sitemap = read('public/sitemap.xml');
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]);
const languages = existsSync(join(root, 'src/locales'))
  ? readdirSync(join(root, 'src/locales')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).sort()
  : [];

const index = {
  name: 'RAM',
  generatedAt: new Date().toISOString(),
  refresh: 'twice daily (GitHub Action cron + build-time regeneration + 12h runtime cache)',
  languages,
  pages,
  trips: entries('src/data/trips.ts', ['title', 'category', 'duration', 'price', 'rating', 'location']),
  packages: entries('src/data/packages.ts', ['title', 'duration', 'pricePerPerson', 'category']),
  transportation: entries('src/data/transportation.ts', ['from', 'to', 'duration', 'vehicleType', 'price', 'category']),
};
index.counts = {
  trips: index.trips.length,
  packages: index.packages.length,
  transportation: index.transportation.length,
  pages: pages.length,
  languages: languages.length,
};
writeFileSync(join(root, 'public/ram-knowledge.json'), JSON.stringify(index, null, 2) + '\n');
console.log('RAM knowledge index:', index.counts, index.generatedAt);
