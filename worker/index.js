// KEMET VACATION Worker: true 404 for dotfiles/config paths.
// Static assets serve everything else (run_worker_first only routes
// dotfile/config paths here — see wrangler.jsonc). /.well-known/
// security.txt stays public. Audit 2026-12-24 security F7: without this,
// the SPA fallback answers /.env, /.git/config etc. with homepage HTML 200.
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const isDotfile =
      pathname.startsWith('/.') && pathname !== '/.well-known/security.txt';
    const isConfig =
      pathname === '/package.json' || pathname === '/package-lock.json';
    if (isDotfile || isConfig) {
      return new Response('Not found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
