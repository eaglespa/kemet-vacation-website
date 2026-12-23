// The KEMET song MP3 is stored as base64 text (assets-src/) so it can be
// pushed through the text-only GitHub connector. At build time we decode it
// into dist/audio/ so the live site serves a real MP3 at /audio/kemet-song.mp3.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const b64Path = join(root, 'assets-src', 'kemet-song.mp3.b64');
const outPath = join(root, 'dist', 'audio', 'kemet-song.mp3');

if (!existsSync(b64Path)) {
  console.error(`decode-audio: missing ${b64Path}`);
  process.exit(1);
}
const buf = Buffer.from(readFileSync(b64Path, 'utf8').replace(/\s+/g, ''), 'base64');
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, buf);
console.log(`decode-audio: wrote ${outPath} (${buf.length} bytes)`);
