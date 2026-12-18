/**
 * Responsive WebP variants generated at build time by
 * scripts/optimize-images.mjs: for every /images/... photo the build emits
 * `<name>.webp` (max 1200w), `<name>-800.webp` and `<name>-400.webp`.
 * The original JPG stays in place for og:image / schema use.
 */
export function webpVariant(path: string, width: 400 | 800): string {
  return path.replace(/\.webp$/i, `-${width}.webp`);
}

export function imageSrcSet(path: string): string | undefined {
  if (!path.startsWith('/images/') || !/\.webp$/i.test(path)) return undefined;
  return `${webpVariant(path, 400)} 400w, ${webpVariant(path, 800)} 800w, ${path} 1200w`;
}

// Assets that only ever existed as WebP (no JPG original to point og at).
const WEBP_ONLY = /\/(HM|SP|VISA|Saqqara|hero|blob[^/]*)\.webp$/i;

/** og:image / schema path: social crawlers handle the original JPG best. */
export function ogImagePath(path: string): string {
  if (path.startsWith('/images/') && /\.webp$/i.test(path) && !WEBP_ONLY.test(path)) {
    return path.replace(/\.webp$/i, '.jpg');
  }
  return path;
}
