// Inline critical CSS + async-load the full stylesheet.
//
// The full Tailwind sheet (~140KB, utilities for every route/section) used
// to block first paint. Now the utilities used above the fold (intro,
// navigation, hero, floating buttons) are inlined into the HTML, and the
// complete sheet downloads after first paint (idle/scroll/interaction,
// immediately on non-home routes, or when a deferred section mounts via
// window.__kemetLoadCss) so its 140KB never competes with LCP. Runs after `vite build`, before prerender
// (which copies dist/index.html to every route).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import { transform } from 'esbuild';
import baseConfig from '../tailwind.config.js';

const CRITICAL_CONTENT = [
  './index.html',
  './src/App.tsx',
  './src/pages/Home.tsx',
  './src/components/CinematicIntro.tsx',
  './src/components/Navigation.tsx',
  './src/components/DeferredSection.tsx',
  './src/components/ErrorBoundary.tsx',
  './src/sections/Hero.tsx',
];

const config = { ...baseConfig, content: CRITICAL_CONTENT };
const css = readFileSync('src/index.css', 'utf8');
const result = await postcss([tailwindcss(config), autoprefixer]).process(css, {
  from: 'src/index.css',
});
const { code: critical } = await transform(result.css, {
  loader: 'css',
  minify: true,
});

const htmlPath = 'dist/index.html';
let html = readFileSync(htmlPath, 'utf8');
const sheetRe = /<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/;
const match = html.match(sheetRe);
if (!match) {
  console.error('critical-css: stylesheet link not found in dist/index.html');
  process.exit(1);
}
const href = match[1];
// Loader ships as an external hashed file (not inline) so CSP script-src
// needs no 'unsafe-inline'. Name carries the CSS hash: /assets/* is cached
// immutable for a year, so a fixed name would go stale.
const loaderFile = `kemet-load-css-${href.split('/').pop().replace(/\.css$/, '')}.js`;
const loaderCode =
  `window.__kemetLoadCss=function(){if(window.__kemetCssLoaded)return;` +
  `window.__kemetCssLoaded=1;var l=document.createElement('link');l.rel='stylesheet';` +
  `l.crossOrigin='anonymous';l.href='${href}';document.head.appendChild(l);};` +
  // Home: full sheet waits until the intro is done (critical CSS covers
  // intro/nav/hero) or the visitor scrolls/taps/keys or arrives with a
  // hash; 7s safety fallback. It must not compete with LCP during intro.
  `if(location.pathname!=='/'||location.hash){window.__kemetLoadCss();}else{` +
  `addEventListener('kemet:intro-fading',window.__kemetLoadCss,{once:true});` +
  `addEventListener('kemet:intro-done',window.__kemetLoadCss,{once:true});` +
  `addEventListener('scroll',window.__kemetLoadCss,{once:true,passive:true});` +
  `addEventListener('pointerdown',window.__kemetLoadCss,{once:true,passive:true});` +
  `addEventListener('keydown',window.__kemetLoadCss,{once:true});` +
  `setTimeout(window.__kemetLoadCss,7000);}`;
writeFileSync(`dist/assets/${loaderFile}`, loaderCode);
const loader = `<script src="/assets/${loaderFile}"></script>`;
html = html.replace(
  sheetRe,
  `<style id="kemet-critical">${critical}</style>\n    ${loader}\n` +
    `    <noscript><link rel="stylesheet" crossorigin href="${href}" /></noscript>`,
);
// Preload the home route chunk + its static deps so
// they download in parallel with the entry instead of after it executes
// (one less request-chain level before the hero can render). Prerender
// strips these on non-home routes.
const assetFiles = readdirSync('dist/assets');
const homeFile = assetFiles.find((f) => /^Home-.*\.js$/.test(f));
if (homeFile) {
  const homeCode = readFileSync(`dist/assets/${homeFile}`, 'utf8');
  const deps = new Set([homeFile]);
  for (const m of homeCode.matchAll(/from"\.\/([^"]+\.js)"/g)) deps.add(m[1]);
  // ScrollProgress/useSEO/images are not needed for first paint: let them
  // load with the Home chunk instead of competing in the preload chain.
  const preloads = [...deps]
    .filter((f) => !/^(ScrollProgress|useSEO|images)-/.test(f))
    .filter((f) => !html.includes(`/assets/${f}"`))
    .map((f) => `    <link rel="modulepreload" crossorigin data-home-preload href="/assets/${f}" />`)
    .join('\n');
  if (preloads) html = html.replace('</head>', `${preloads}\n  </head>`);
  console.log(`critical-css: preloading ${deps.size} home chunks`);
}
writeFileSync(htmlPath, html);
console.log(
  `critical-css: inlined ${(critical.length / 1024).toFixed(1)}KB critical, ` +
    `full sheet ${href} now async`,
);
