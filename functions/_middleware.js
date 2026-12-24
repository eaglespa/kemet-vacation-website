// True 404 for dotfiles/config paths (audit 2026-12-24 security F7).
// Without this, the SPA fallback serves homepage HTML (200) for /.env,
// /.git/config etc., and public/.htaccess was served verbatim.
// /.well-known/security.txt stays public. Everything else passes through.
export async function onRequest(context) {
  const { pathname } = new URL(context.request.url);
  const isDotfile =
    pathname.startsWith('/.') && pathname !== '/.well-known/security.txt';
  const isConfig =
    pathname === '/.htaccess' ||
    pathname.startsWith('/.git/') ||
    pathname === '/package.json' ||
    pathname === '/package-lock.json';
  if (isDotfile || isConfig) {
    return new Response('Not found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  return context.next();
}
