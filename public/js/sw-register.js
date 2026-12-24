// Service worker registration (external file so CSP needs no unsafe-inline).
window.addEventListener('load', function () {
  if (navigator.serviceWorker) navigator.serviceWorker.register('/sw.js');
});
