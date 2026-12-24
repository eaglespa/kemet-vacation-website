// RAM knowledge index generator (free, no API keys).
// Reads the website data in this repo and writes public/ram-knowledge.json.
// Run at build time and twice daily by .github/workflows/ram-refresh.yml.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : '');

// Field value inside one item block: earliest quoted string or number wins,
// so a later field in the same block can never shadow the real one.
function field(chunk, name) {
  const re = new RegExp(name + ":\\s*(?:'([^']*)'|\"([^\"]*)\"|([0-9]+(?:\\.[0-9]+)?))");
  const m = chunk.match(re);
  if (!m) return undefined;
  if (m[3] !== undefined) return Number(m[3]);
  return m[1] !== undefined ? m[1] : m[2];
}

function entries(file, fields) {
  const src = read(file);
  const out = [];
  const seen = new Set();
  const starts = [...src.matchAll(/id:\s*['"]([^'"]+)['"]/g)];
  starts.forEach((m, i) => {
    if (seen.has(m[1])) return;
    seen.add(m[1]);
    // Bound the block at the next item so fields never bleed across items
    // (long descriptions used to push price/rating out of a fixed window).
    const end = i + 1 < starts.length ? starts[i + 1].index : src.length;
    const chunk = src.slice(m.index, end);
    const item = { id: m[1] };
    for (const f of fields) {
      const v = field(chunk, f);
      if (v !== undefined) item[f] = v;
    }
    if (item.title || item.from) out.push(item);
  });
  return out;
}

const sitemap = read('public/sitemap.xml');
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]);
// Website languages = the locale folders actually shipped in public/locales.
const languages = existsSync(join(root, 'public/locales'))
  ? readdirSync(join(root, 'public/locales'), { withFileTypes: true })
      .filter((d) => d.isDirectory()).map((d) => d.name).sort()
  : ['en', 'de', 'fr', 'ru', 'it', 'es', 'ar', 'zh', 'ja', 'ko', 'nl', 'pl', 'tr', 'pt', 'sv', 'cs', 'uk', 'hu', 'ro', 'sk', 'da', 'no', 'fi', 'sr', 'bg', 'hi', 'id', 'el', 'vi', 'he', 'kk', 'lt'];

const index = {
  name: 'RAM',
  generatedAt: new Date().toISOString(),
  refresh: 'twice daily (GitHub Action cron + build-time regeneration + 12h runtime cache)',
  whatsapp: '+201131312402',
  priceValidUntil: '2027-06-30',
  cancellation: 'Standard day-trip cancellations at least 24 hours before pickup are eligible for rescheduling or refund unless otherwise stated for domestic flights, Nile cruises or bespoke charters; specific windows confirmed in writing at booking.',
  reviewAsk: 'After a real trip, politely ask the guest on WhatsApp for an honest review. Never offer incentives, never write or buy reviews, never claim ratings that do not exist. See docs/review-ask-system.md.',
  address: 'El Kawthar, Front of Sindbad Hotel, 1st Floor, Hurghada, Red Sea Governorate, Egypt',
  languages,
  pages,
  trips: entries('src/data/trips.ts', ['title', 'description', 'category', 'duration', 'price', 'location', 'groupSize', 'availability']),
  packages: entries('src/data/packages.ts', ['title', 'tagline', 'duration', 'price']),
  transportation: entries('src/data/transportation.ts', ['origin', 'from', 'to', 'distance', 'sedanPrice', 'hiacePrice', 'coasterPrice']),
  guides: [...read('src/data/trips.ts').matchAll(/slug: "([^"]+)",\s*\n\s*title: "([^"]+)",\s*\n\s*excerpt: "([^"]+)"/g)]
    .map((m) => ({ slug: m[1], title: m[2], excerpt: m[3], url: `https://kemetvacation.com/blog/${m[1]}` })),
};
index.counts = {
  trips: index.trips.length,
  packages: index.packages.length,
  transportation: index.transportation.length,
  pages: pages.length,
  guides: index.guides.length,
  languages: languages.length,
};
if (!index.trips.length && !index.packages.length && !index.transportation.length) {
  throw new Error('RAM knowledge index is empty — website data files not found or unparsable');
}
writeFileSync(join(root, 'public/ram-knowledge.json'), JSON.stringify(index, null, 2) + '\n');
console.log('RAM knowledge index:', index.counts, index.generatedAt);
