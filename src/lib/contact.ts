// Single source of truth for the KEMET VACATION phone / WhatsApp number.
// ROMERO's order: this number only, everywhere. src/data/trips.ts keeps a
// data copy (whatsappNumbers) because build scripts parse it as plain data;
// tests/trust-and-links.test.mjs asserts the two never drift apart.
export const PHONE_DISPLAY = '+20 113 131 2402';
export const PHONE_E164 = '+201131312402';
export const WA_NUMBER = '201131312402';
export const TEL_HREF = `tel:${PHONE_E164}`;
export const WA_HREF = `https://wa.me/${WA_NUMBER}`;
export const waLink = (text: string) => `${WA_HREF}?text=${encodeURIComponent(text)}`;
