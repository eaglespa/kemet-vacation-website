// Instant intro shell cleanup (external file so CSP needs no unsafe-inline).
(function () {
  var s = document.getElementById('kemet-intro-shell');
  if (!s) return;
  try {
    if (sessionStorage.getItem('hasSeenIntro') ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.remove();
      return;
    }
  } catch (e) { /* fall through to timed removal */ }
  setTimeout(function () { s.remove(); }, 4000);
})();
