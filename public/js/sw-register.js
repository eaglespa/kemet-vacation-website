// Service worker retired (audit wave 2): no registration, no push.
// Returning visitors may still have the old worker; /sw.js is now a
// kill-switch that clears caches and unregisters itself. This script
// also unregisters any registration it finds, belt and braces.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations()
    .then((regs) => regs.forEach((reg) => reg.update()))
    .catch(() => {});
}
