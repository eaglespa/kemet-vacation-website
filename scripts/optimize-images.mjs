// Build-time image optimization (runs after `vite build`, before prerender).
//
// The repo keeps the original JPG/WebP photos in public/ (they stay the
// og:image / schema source and the design source of truth). This script
// derives the WebP files the UI actually displays into dist/:
//   photo.jpg        -> photo.webp (max 1200w), photo-800.webp, photo-400.webp
//   photo.webp       -> recompressed in place (only if smaller) + -800/-400
//   /intro.webp      -> max 1600w + intro-960.webp + intro-640.webp
//   /images/hero.webp-> max 1920w + hero-1280/800/400.webp
//   /logo.webp       -> max 480w (it is only ever shown small)
//   PWA/apple icons  -> generated square PNGs from logo.png (the committed
//                       icon-192/512 files were 59-byte 0x0 placeholders)
// Fails the build on any error so a broken deploy can never ship pages
// that reference WebP files which do not exist.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import sharp from 'sharp';

const DIST = 'dist';
if (!existsSync(join(DIST, 'index.html'))) {
  console.error('optimize-images: dist/index.html not found - run vite build first');
  process.exit(1);
}

let beforeBytes = 0;
let afterBytes = 0;
let filesWritten = 0;
const jobs = [];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

async function writeWebp(input, output, width, quality) {
  const buf = await sharp(input)
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality, effort: 3 })
    .toBuffer();
  writeFileSync(output, buf);
  afterBytes += buf.length;
  filesWritten += 1;
  return buf.length;
}

// Recompress in place only when the result is actually smaller.
async function recompressInPlace(path, width, quality) {
  const original = readFileSync(path);
  const buf = await sharp(original)
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality, effort: 3 })
    .toBuffer();
  if (buf.length < original.length) {
    writeFileSync(path, buf);
    afterBytes += buf.length;
    filesWritten += 1;
  } else {
    afterBytes += original.length;
  }
}

const imageFiles = walk(join(DIST, 'images')).filter((p) =>
  ['.jpg', '.jpeg', '.webp'].includes(extname(p).toLowerCase()),
);

for (const file of imageFiles) {
  beforeBytes += statSync(file).size;
  const ext = extname(file).toLowerCase();
  const base = file.slice(0, -ext.length);
  const isHero = file.endsWith(join('images', 'hero.webp'));
  jobs.push(async () => {
    if (ext === '.webp') {
      await recompressInPlace(file, isHero ? 1920 : 1600, isHero ? 70 : 72);
    } else {
      await writeWebp(file, `${base}.webp`, 1200, 72);
    }
    await writeWebp(file, `${base}-800.webp`, 800, 70);
    await writeWebp(file, `${base}-400.webp`, 400, 68);
    if (isHero) await writeWebp(file, `${base}-1280.webp`, 1280, 70);
  });
}

// Cinematic intro: responsive variants so phones stop downloading 1775px.
const intro = join(DIST, 'intro.webp');
if (existsSync(intro)) {
  beforeBytes += statSync(intro).size;
  jobs.push(async () => {
    await writeWebp(intro, join(DIST, 'intro-960.webp'), 960, 68);
    await writeWebp(intro, join(DIST, 'intro-640.webp'), 640, 66);
    await recompressInPlace(intro, 1600, 70);
  });
}

// Logo is displayed at <= ~180 CSS px everywhere in the UI.
const logoWebp = join(DIST, 'logo.webp');
if (existsSync(logoWebp)) {
  beforeBytes += statSync(logoWebp).size;
  // One sequential job: recompressInPlace rewrites logo.webp, so the
  // 320w variant must not read it concurrently (CI race -> sharp error).
  jobs.push(async () => {
    await writeWebp(logoWebp, join(DIST, 'logo-320.webp'), 320, 82);
    await recompressInPlace(logoWebp, 480, 82);
  });
}

// Real PWA + apple-touch icons from the committed logo (square, navy bg).
const logoPng = join(DIST, 'logo.png');
if (existsSync(logoPng)) {
  const iconJobs = [
    [join(DIST, 'images', 'icons', 'icon-192x192.png'), 192],
    [join(DIST, 'images', 'icons', 'icon-512x512.png'), 512],
    [join(DIST, 'apple-touch-icon.png'), 180],
  ];
  for (const [output, size] of iconJobs) {
    jobs.push(async () => {
      const inner = Math.round(size * 0.82);
      const resized = await sharp(logoPng)
        .resize({ width: inner, height: inner, fit: 'inside' })
        .png()
        .toBuffer();
      const buf = await sharp({
        create: { width: size, height: size, channels: 4, background: '#0B1C2C' },
      })
        .composite([{ input: resized, gravity: 'center' }])
        .png({ compressionLevel: 9 })
        .toBuffer();
      writeFileSync(output, buf);
      afterBytes += buf.length;
      filesWritten += 1;
    });
  }
}

// Small concurrency pool: sharp is CPU-bound, 6 keeps CI memory sane.
const CONCURRENCY = 6;
let cursor = 0;
async function worker() {
  while (cursor < jobs.length) {
    const job = jobs[cursor];
    cursor += 1;
    await job();
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

// OG share image: exactly 1200x630 from the existing Red Sea hero photo
// (was logo.jpg at 1600x592). Generated into dist/ at build time.
{
  const ogBuf = await sharp(join(DIST, 'images', 'hero-redsea.jpg'))
    .rotate()
    .resize({ width: 1200, height: 630, fit: 'cover', position: 'centre' })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  writeFileSync(join(DIST, 'og-image.jpg'), ogBuf);
  const meta = await sharp(ogBuf).metadata();
  if (meta.width !== 1200 || meta.height !== 630) {
    console.error(`optimize-images: og-image.jpg is ${meta.width}x${meta.height}, expected 1200x630`);
    process.exit(1);
  }
  console.log(`optimize-images: og-image.jpg 1200x630 (${Math.round(ogBuf.length / 1024)} KB)`);
}

const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`;
console.log(
  `optimize-images: ${imageFiles.length} source images, ${filesWritten} WebP/icon files written; ` +
    `displayed-image payload ${mb(beforeBytes)} originals -> ${mb(afterBytes)} optimized variants (JPG originals kept for og/schema)`,
);
