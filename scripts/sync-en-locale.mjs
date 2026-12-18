// English UI strings are bundled for instant first paint (no key-flash, no
// fetch); keep the bundled copy identical to the served locale file.
import { copyFileSync } from 'node:fs';
copyFileSync('public/locales/en/translation.json', 'src/data/enLocale.json');
