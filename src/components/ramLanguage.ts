// RAM language helpers — pure logic, no React, unit-testable with plain Node.
// Detection + localized answer framing for every website language.
// Trip/package titles and place names stay exactly as on the website
// (proper names); duration, category, labels and price framing are
// presented in the guest's language. Prices are passed through unchanged.

export const norm = (s: string): string =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// ---------------------------------------------------------------------------
// Language detection
// ---------------------------------------------------------------------------

// Latin-script hints: [strong phrases, weak/shared words]. Strong = distinctive
// for that language; weak = shared with neighbours (cs/sk "cena", da/sv/no
// "pris") so neighbours are decided by their distinctive words, not order.
const LATIN_HINTS: Record<string, [string[], string[]]> = {
  en: [['how much', 'best prices', 'i want to book', 'recommend the best', 'how many guests'], ['price', 'prices', 'book a', 'trip', 'guests']],
  de: [['ich mochte', 'wie viel', 'ausflug', 'beste preise', 'empfehlen sie'], ['preis', 'preise', 'buchen', 'gaste']],
  es: [['quiero', 'cuanto', 'huespedes', 'mejores precios', 'recomiendeme'], ['precio', 'excursion', 'reservar']],
  fr: [['je veux', 'combien', 'meilleurs prix', 'recommandez'], ['prix', 'excursion', 'reserver', 'invites']],
  it: [['voglio', 'quanto', 'migliori prezzi', 'consigliami', 'transfer aeroporto'], ['prezzo', 'prezzi', 'escursione', 'prenotare', 'ospiti']],
  pt: [['quero', 'quanto custa', 'melhores precos', 'recomende', 'hospedes', 'do aeroporto'], ['preco', 'excursao', 'reservar']],
  nl: [['ik wil', 'hoeveel', 'beste prijzen', 'aanbevelen', 'beveel'], ['prijs', 'prijzen', 'boeken', 'gasten']],
  pl: [['chce', 'ile kosztuje', 'najlepsze ceny', 'polec mi', 'lotniskowego', 'lotnisko'], ['cena', 'ceny', 'wycieczka', 'zarezerwowac', 'gosci']],
  tr: [['istiyorum', 'ne kadar', 'en iyi fiyatlar'], ['fiyat', 'rezervasyon', 'onerin', 'misafir']],
  id: [['saya ingin', 'berapa', 'harga terbaik', 'rekomendasikan'], ['harga', 'memesan', 'tamu']],
  vi: [['toi muon', 'bao nhieu', 'gia tot nhat', 'goi y'], ['gia', 'dat tour', 'khach']],
  cs: [['chci', 'doporucte', 'nejlepsi ceny', 'kolik stoji', 'dekuji', 'letistniho', 'letiste'], ['cena', 'ceny', 'vylet', 'rezervovat', 'hostu']],
  sk: [['chcem', 'odporucte', 'najlepsie ceny', 'kolko stoji', 'ake su', 'dakujem', 'prosim vas', 'letiskoveho', 'letisko'], ['cena', 'ceny', 'vylet', 'rezervovat', 'hosti', 'hostia']],
  hu: [['szeretnek', 'mennyibe', 'legjobb arak', 'ajanlja', 'araik', 'legjobb'], ['kirandulas', 'foglalni', 'vendeg', 'arak']],
  ro: [['vreau', 'cele mai bune preturi', 'recomandati', 'cat costa'], ['pret', 'preturi', 'excursie', 'oaspeti']],
  da: [['hvor mange', 'hvor meget', 'bedste priser', 'jeg vil gerne', 'gaester', 'lufthavn'], ['pris', 'priser', 'booke', 'anbefal']],
  sv: [['jag vill', 'hur manga', 'hur mycket', 'basta priser', 'gaster', 'flygplats'], ['pris', 'priser', 'boka', 'rekommendera']],
  no: [['jeg vil bestille', 'hvor mye', 'beste priser', 'gjester', 'anbefal meg', 'hva er deres', 'tusen takk', 'flyplass'], ['pris', 'priser', 'bestille', 'turer']],
  fi: [['haluan', 'kuinka monta', 'kuinka paljon', 'paljonko', 'parhaat hinnat', 'suosittele'], ['hinta', 'hinnat', 'varata', 'vierasta', 'maksaa']],
  lt: [['noriu', 'kiek kainuoja', 'geriausios kainos', 'rekomenduokite', 'kokios', 'aciu', 'prasau'], ['kaina', 'kainos', 'rezervuoti', 'sveciu', 'kelione', 'ekskursija']],
  sr: [['zelim', 'koliko kosta', 'najbolje cene', 'preporucite', 'izlet'], ['cena', 'cene', 'rezervisite', 'gosti']],
};

// Cyrillic-script languages are scored, not defaulted to Russian: Bulgarian
// (ъ, искам, колко, цени, екскурзия…) must never come back as ru.
const CYRILLIC_WORDS: Record<string, string[]> = {
  bg: ['искам', 'колко', 'цени', 'екскурзи', 'благодаря', 'моля', 'най-добрите', 'най-добрата', 'препоръчайте', 'летище', 'почивка', 'резервирам', 'резервация', 'пътуване', 'здравейте', 'хотелът'],
  ru: ['хочу', 'сколько', 'цены', 'цена', 'экскурси', 'спасибо', 'пожалуйста', 'лучшие', 'лучшую', 'посоветуйте', 'аэропорт', 'отпуск', 'забронировать', 'отель', 'здравствуйте', 'путешествие'],
  uk: ['скільки', 'ціни', 'екскурсі', 'заброню', 'дякую', 'будь ласка', 'найкращі', 'найкращу', 'порадьте', 'аеропорт', 'відпустка', 'забронювати', 'готель', 'вітаю'],
  sr: ['желим', 'колико', 'цене', 'излет', 'хвала', 'молим', 'најбоље', 'препоручите', 'аеродром', 'одмор', 'резервишите'],
  kk: ['қалаймын', 'қанша', 'бағалар', 'баға', 'рахмет', 'ең жақсы', 'ұсыныңыз', 'әуежай', 'демалыс', 'брондау', 'бронда', 'келеді', 'қонақүй', 'сәлеметсіз'],
};
const CYRILLIC_LETTERS: Record<string, [RegExp, number]> = {
  uk: [/[їєґ]/i, 5], // і is shared with Kazakh
  kk: [/[әғқңөұүһ]/i, 5],
  sr: [/[ђћџљњ]/i, 5],
  bg: [/ъ/i, 5], // vowel in Bulgarian; only a rare hard sign in Russian
  ru: [/[ыэё]/i, 3], // absent from bg/uk/sr; ы also exists in Kazakh, so weaker
};

function detectCyrillic(text: string, fallback: string): string {
  const n = ' ' + norm(text) + ' ';
  const scores: Record<string, number> = {};
  for (const [lang, words] of Object.entries(CYRILLIC_WORDS)) {
    const letter = CYRILLIC_LETTERS[lang];
    let score = letter && letter[0].test(text) ? letter[1] : 0;
    for (const w of words) if (n.includes(' ' + norm(w))) score += 3;
    if (score > 0) scores[lang] = score;
  }
  // і exists in Ukrainian and Kazakh; credit Ukrainian only without Kazakh letters.
  if (/і/i.test(text) && !/[әғқңөұүһ]/i.test(text)) scores.uk = (scores.uk || 0) + 2;
  const best = Math.max(0, ...Object.values(scores));
  if (best === 0) {
    // Genuinely ambiguous Cyrillic (e.g. just "гости"): keep the site language
    // if it is a Cyrillic-script one, else Russian as before.
    return ['bg', 'sr', 'kk', 'uk', 'ru'].includes(fallback) ? fallback : 'ru';
  }
  const tied = Object.keys(scores).filter((l) => scores[l] === best);
  if (tied.includes(fallback)) return fallback;
  return tied[0];
}

export function detectLanguage(text: string, fallback: string): string {
  if (!RAM_LOCALES[fallback]) fallback = 'en'; // RAM carries 31 languages only
  if (/[\u0600-\u06FF]/.test(text)) return 'ar';
  // RAM carries no Hebrew (site pages are a separate decision): Hebrew
  // input falls back to the site language, or English on a Hebrew site.
  if (/[\u0590-\u05FF]/.test(text)) return fallback === 'he' ? 'en' : fallback;
  if (/[\u0370-\u03FF]/.test(text)) return 'el';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u3040-\u30FF]/.test(text)) return 'ja';
  if (/[\uAC00-\uD7AF]/.test(text)) return 'ko';
  // Kanji/hanzi alone cannot tell Japanese from Chinese: keep the site
  // language when it is ja/zh instead of always answering in Chinese.
  if (/[\u4E00-\u9FFF]/.test(text)) return fallback === 'ja' || fallback === 'zh' ? fallback : 'zh';
  if (/[\u0400-\u04FF]/.test(text)) return detectCyrillic(text, fallback);

  const n = ' ' + norm(text) + ' ';
  const scores: Record<string, number> = {};
  for (const [lang, [strong, weak]] of Object.entries(LATIN_HINTS)) {
    let score = 0;
    // Longer phrases outrank single words (pt "quanto custa" > it "quanto").
    for (const w of strong) if (n.includes(' ' + norm(w))) score += 2 + norm(w).split(' ').length;
    for (const w of weak) if (n.includes(' ' + norm(w))) score += 1;
    if (score > 0) scores[lang] = score;
  }
  const best = Math.max(0, ...Object.values(scores));
  if (best === 0) return fallback;
  const tied = Object.keys(scores).filter((l) => scores[l] === best);
  if (tied.includes(fallback)) return fallback;
  // A single weak shared word (e.g. "cena", "pris") is not enough to switch
  // away from a neighbouring site language.
  if (best < 3 && tied.length > 1) return fallback;
  return tied[0];
}

// ---------------------------------------------------------------------------
// Localized framing: labels, duration words, category names.
// Tuple: duration, location, category, openPage, fullDay, halfDay, hour,
// hours, day, days, night, nights, approx, morning, afternoon, evening.
// ---------------------------------------------------------------------------
const FRAME: Record<string, string[]> = {
  en: ['Duration', 'Location', 'Category', 'Open this page', 'Full day', 'Half day', 'hour', 'hours', 'day', 'days', 'night', 'nights', 'approx.', 'morning', 'afternoon', 'evening'],
  de: ['Dauer', 'Ort', 'Kategorie', 'Diese Seite öffnen', 'Ganzer Tag', 'Halber Tag', 'Stunde', 'Stunden', 'Tag', 'Tage', 'Nacht', 'Nächte', 'ca.', 'Morgen', 'Nachmittag', 'Abend'],
  es: ['Duración', 'Lugar', 'Categoría', 'Abrir esta página', 'Día completo', 'Medio día', 'hora', 'horas', 'día', 'días', 'noche', 'noches', 'aprox.', 'mañana', 'tarde', 'noche'],
  fr: ['Durée', 'Lieu', 'Catégorie', 'Ouvrir cette page', 'Journée complète', 'Demi-journée', 'heure', 'heures', 'jour', 'jours', 'nuit', 'nuits', 'env.', 'matin', 'après-midi', 'soir'],
  it: ['Durata', 'Luogo', 'Categoria', 'Apri questa pagina', 'Giornata intera', 'Mezza giornata', 'ora', 'ore', 'giorno', 'giorni', 'notte', 'notti', 'circa', 'mattina', 'pomeriggio', 'sera'],
  pt: ['Duração', 'Local', 'Categoria', 'Abrir esta página', 'Dia inteiro', 'Meio dia', 'hora', 'horas', 'dia', 'dias', 'noite', 'noites', 'aprox.', 'manhã', 'tarde', 'noite'],
  nl: ['Duur', 'Locatie', 'Categorie', 'Open deze pagina', 'Hele dag', 'Halve dag', 'uur', 'uur', 'dag', 'dagen', 'nacht', 'nachten', 'ca.', 'ochtend', 'middag', 'avond'],
  ru: ['Продолжительность', 'Место', 'Категория', 'Открыть эту страницу', 'Целый день', 'Полдня', 'час', 'часов', 'день', 'дней', 'ночь', 'ночей', 'ок.', 'утром', 'днём', 'вечером'],
  ar: ['المدة', 'المكان', 'الفئة', 'افتح هذه الصفحة', 'يوم كامل', 'نصف يوم', 'ساعة', 'ساعات', 'يوم', 'أيام', 'ليلة', 'ليالٍ', 'تقريبًا', 'صباحًا', 'بعد الظهر', 'مساءً'],
  pl: ['Czas trwania', 'Miejsce', 'Kategoria', 'Otwórz tę stronę', 'Cały dzień', 'Pół dnia', 'godzina', 'godzin', 'dzień', 'dni', 'noc', 'nocy', 'ok.', 'rano', 'popołudnie', 'wieczór'],
  tr: ['Süre', 'Konum', 'Kategori', 'Bu sayfayı açın', 'Tam gün', 'Yarım gün', 'saat', 'saat', 'gün', 'gün', 'gece', 'gece', 'yaklaşık', 'sabah', 'öğleden sonra', 'akşam'],
  uk: ['Тривалість', 'Місце', 'Категорія', 'Відкрити цю сторінку', 'Цілий день', 'Пів дня', 'година', 'годин', 'день', 'днів', 'ніч', 'ночей', 'бл.', 'вранці', 'вдень', 'ввечері'],
  cs: ['Doba trvání', 'Místo', 'Kategorie', 'Otevřít tuto stránku', 'Celý den', 'Půlden', 'hodina', 'hodin', 'den', 'dní', 'noc', 'nocí', 'cca', 'ráno', 'odpoledne', 'večer'],
  sk: ['Trvanie', 'Miesto', 'Kategória', 'Otvoriť túto stránku', 'Celý deň', 'Poldeň', 'hodina', 'hodín', 'deň', 'dní', 'noc', 'nocí', 'cca', 'ráno', 'popoludnie', 'večer'],
  hu: ['Időtartam', 'Helyszín', 'Kategória', 'Oldal megnyitása', 'Egész nap', 'Fél nap', 'óra', 'óra', 'nap', 'nap', 'éjszaka', 'éjszaka', 'kb.', 'reggel', 'délután', 'este'],
  ro: ['Durată', 'Locație', 'Categorie', 'Deschideți această pagină', 'Zi întreagă', 'Jumătate de zi', 'oră', 'ore', 'zi', 'zile', 'noapte', 'nopți', 'aprox.', 'dimineață', 'după-amiază', 'seară'],
  bg: ['Продължителност', 'Място', 'Категория', 'Отворете тази страница', 'Цял ден', 'Половин ден', 'час', 'часа', 'ден', 'дни', 'нощ', 'нощи', 'около', 'сутрин', 'следобед', 'вечер'],
  sr: ['Trajanje', 'Mesto', 'Kategorija', 'Otvorite ovu stranicu', 'Ceo dan', 'Pola dana', 'sat', 'sati', 'dan', 'dana', 'noć', 'noći', 'oko', 'ujutro', 'popodne', 'veče'],
  el: ['Διάρκεια', 'Τοποθεσία', 'Κατηγορία', 'Ανοίξτε αυτή τη σελίδα', 'Ολόκληρη ημέρα', 'Μισή ημέρα', 'ώρα', 'ώρες', 'ημέρα', 'ημέρες', 'νύχτα', 'νύχτες', 'περίπου', 'πρωί', 'απόγευμα', 'βράδυ'],
  da: ['Varighed', 'Sted', 'Kategori', 'Åbn denne side', 'Hel dag', 'Halv dag', 'time', 'timer', 'dag', 'dage', 'nat', 'nætter', 'ca.', 'morgen', 'eftermiddag', 'aften'],
  sv: ['Varaktighet', 'Plats', 'Kategori', 'Öppna den här sidan', 'Heldag', 'Halvdag', 'timme', 'timmar', 'dag', 'dagar', 'natt', 'nätter', 'ca', 'morgon', 'eftermiddag', 'kväll'],
  no: ['Varighet', 'Sted', 'Kategori', 'Åpne denne siden', 'Hel dag', 'Halv dag', 'time', 'timer', 'dag', 'dager', 'natt', 'netter', 'ca.', 'morgen', 'ettermiddag', 'kveld'],
  fi: ['Kesto', 'Sijainti', 'Kategoria', 'Avaa tämä sivu', 'Koko päivä', 'Puoli päivää', 'tunti', 'tuntia', 'päivä', 'päivää', 'yö', 'yötä', 'n.', 'aamu', 'iltapäivä', 'ilta'],
  lt: ['Trukmė', 'Vieta', 'Kategorija', 'Atidaryti šį puslapį', 'Visa diena', 'Pusė dienos', 'valanda', 'valandų', 'diena', 'dienų', 'naktis', 'naktų', 'apie', 'rytas', 'popietė', 'vakaras'],
  hi: ['अवधि', 'स्थान', 'श्रेणी', 'यह पृष्ठ खोलें', 'पूरा दिन', 'आधा दिन', 'घंटा', 'घंटे', 'दिन', 'दिन', 'रात', 'रातें', 'लगभग', 'सुबह', 'दोपहर', 'शाम'],
  id: ['Durasi', 'Lokasi', 'Kategori', 'Buka halaman ini', 'Sehari penuh', 'Setengah hari', 'jam', 'jam', 'hari', 'hari', 'malam', 'malam', 'sekitar', 'pagi', 'sore', 'malam'],
  ja: ['所要時間', '場所', 'カテゴリー', 'このページを開く', '終日', '半日', '時間', '時間', '日', '日', '泊', '泊', '約', '午前', '午後', '夕方'],
  kk: ['Ұзақтығы', 'Орны', 'Санаты', 'Бұл бетті ашу', 'Толық күн', 'Жарты күн', 'сағат', 'сағат', 'күн', 'күн', 'түн', 'түн', 'шамамен', 'таңертең', 'түстен кейін', 'кешке'],
  ko: ['소요 시간', '장소', '카테고리', '이 페이지 열기', '종일', '반나절', '시간', '시간', '일', '일', '박', '박', '약', '오전', '오후', '저녁'],
  vi: ['Thời lượng', 'Địa điểm', 'Danh mục', 'Mở trang này', 'Cả ngày', 'Nửa ngày', 'giờ', 'giờ', 'ngày', 'ngày', 'đêm', 'đêm', 'khoảng', 'buổi sáng', 'buổi chiều', 'buổi tối'],
  zh: ['时长', '地点', '类别', '打开此页面', '全天', '半天', '小时', '小时', '天', '天', '晚', '晚', '约', '上午', '下午', '晚上'],
};

// Category names in data order: Historical, Sea, Adventure, Relaxation,
// Luxury, Couples, Cruise, Wildlife.
const CATEGORY_KEYS = ['historical', 'sea', 'adventure', 'relaxation', 'luxury', 'couples', 'cruise', 'wildlife'];
const CATEGORIES: Record<string, string[]> = {
  en: ['Historical', 'Sea', 'Adventure', 'Relaxation', 'Luxury', 'Couples', 'Cruise', 'Wildlife'],
  de: ['Historisch', 'Meer', 'Abenteuer', 'Entspannung', 'Luxus', 'Paare', 'Kreuzfahrt', 'Tierwelt'],
  es: ['Histórico', 'Mar', 'Aventura', 'Relax', 'Lujo', 'Parejas', 'Crucero', 'Vida silvestre'],
  fr: ['Historique', 'Mer', 'Aventure', 'Détente', 'Luxe', 'Couples', 'Croisière', 'Faune'],
  it: ['Storico', 'Mare', 'Avventura', 'Relax', 'Lusso', 'Coppie', 'Crociera', 'Fauna selvatica'],
  pt: ['Histórico', 'Mar', 'Aventura', 'Relaxamento', 'Luxo', 'Casais', 'Cruzeiro', 'Vida selvagem'],
  nl: ['Historisch', 'Zee', 'Avontuur', 'Ontspanning', 'Luxe', 'Stellen', 'Cruise', 'Wilde dieren'],
  ru: ['Исторические', 'Море', 'Приключения', 'Отдых', 'Люкс', 'Для пар', 'Круиз', 'Дикая природа'],
  ar: ['تاريخي', 'بحر', 'مغامرات', 'استرخاء', 'فاخر', 'للأزواج', 'رحلة بحرية', 'حياة برية'],
  pl: ['Historyczne', 'Morze', 'Przygoda', 'Relaks', 'Luksus', 'Dla par', 'Rejs', 'Dzika przyroda'],
  tr: ['Tarihi', 'Deniz', 'Macera', 'Dinlenme', 'Lüks', 'Çiftler', 'Gemi turu', 'Yaban hayatı'],
  uk: ['Історичні', 'Море', 'Пригоди', 'Відпочинок', 'Люкс', 'Для пар', 'Круїз', 'Дика природа'],
  cs: ['Historické', 'Moře', 'Dobrodružství', 'Relax', 'Luxus', 'Pro páry', 'Plavba', 'Divoká příroda'],
  sk: ['Historické', 'More', 'Dobrodružstvo', 'Relax', 'Luxus', 'Pre páry', 'Plavba', 'Divoká príroda'],
  hu: ['Történelmi', 'Tenger', 'Kaland', 'Pihenés', 'Luxus', 'Pároknak', 'Hajóút', 'Vadon élő állatok'],
  ro: ['Istoric', 'Mare', 'Aventură', 'Relaxare', 'Lux', 'Pentru cupluri', 'Croazieră', 'Faună sălbatică'],
  bg: ['Исторически', 'Море', 'Приключение', 'Релакс', 'Лукс', 'За двойки', 'Круиз', 'Дива природа'],
  sr: ['Istorijski', 'More', 'Avantura', 'Opuštanje', 'Luksuz', 'Za parove', 'Krstarenje', 'Divlje životinje'],
  el: ['Ιστορικό', 'Θάλασσα', 'Περιπέτεια', 'Χαλάρωση', 'Πολυτέλεια', 'Για ζευγάρια', 'Κρουαζιέρα', 'Άγρια ζωή'],
  da: ['Historisk', 'Hav', 'Eventyr', 'Afslapning', 'Luksus', 'Par', 'Krydstogt', 'Dyreliv'],
  sv: ['Historiskt', 'Hav', 'Äventyr', 'Avkoppling', 'Lyx', 'Par', 'Kryssning', 'Djurliv'],
  no: ['Historisk', 'Hav', 'Eventyr', 'Avslapning', 'Luksus', 'Par', 'Cruise', 'Dyreliv'],
  fi: ['Historiallinen', 'Meri', 'Seikkailu', 'Rentoutuminen', 'Ylellisyys', 'Pariskunnat', 'Risteily', 'Villieläimet'],
  lt: ['Istorinė', 'Jūra', 'Nuotykiai', 'Poilsis', 'Prabanga', 'Poroms', 'Kruizas', 'Laukinė gamta'],
  hi: ['ऐतिहासिक', 'समुद्र', 'रोमांच', 'आराम', 'विलासिता', 'जोड़ों के लिए', 'क्रूज़', 'वन्यजीव'],
  id: ['Sejarah', 'Laut', 'Petualangan', 'Relaksasi', 'Mewah', 'Pasangan', 'Pesiar', 'Satwa liar'],
  ja: ['歴史', '海', '冒険', 'リラックス', 'ラグジュアリー', 'カップル', 'クルーズ', '野生動物'],
  kk: ['Тарихи', 'Теңіз', 'Шытырман оқиға', 'Демалыс', 'Люкс', 'Жұптарға', 'Круиз', 'Жабайы табиғат'],
  ko: ['역사', '바다', '모험', '휴식', '럭셔리', '커플', '크루즈', '야생동물'],
  vi: ['Lịch sử', 'Biển', 'Phiêu lưu', 'Thư giãn', 'Sang trọng', 'Cặp đôi', 'Du thuyền', 'Động vật hoang dã'],
  zh: ['历史', '大海', '探险', '放松', '奢华', '情侣', '游轮', '野生动物'],
};

export type RamFrame = {
  duration: string; location: string; category: string; openPage: string;
};

export function frameFor(lang: string): RamFrame | undefined {
  const f = FRAME[lang];
  if (!f) return undefined;
  return { duration: f[0], location: f[1], category: f[2], openPage: f[3] };
}

// Translate only the known duration words; numbers/times stay exact.
// Unknown fragments are left as-is rather than guessed.
export function localizeDuration(duration: string, lang: string): string {
  const f = FRAME[lang];
  if (!duration || !f || lang === 'en') return duration || '';
  let out = duration;
  out = out.replace(/full day/gi, f[4]).replace(/half day/gi, f[5]);
  out = out.replace(/approx\.?/gi, f[12]);
  const unit = (singular: string, plural: string) => (_m: string, num: string) =>
    `${num} ${Number(num) === 1 ? singular : plural}`;
  out = out.replace(/(\d+(?:\.\d+)?)\s*days?\b/gi, unit(f[8], f[9]));
  out = out.replace(/(\d+(?:\.\d+)?)\s*nights?\b/gi, unit(f[10], f[11]));
  out = out.replace(/(\d+(?:\.\d+)?)\s*hours?\b/gi, unit(f[6], f[7]));
  out = out.replace(/\bmorning\b/gi, f[13]).replace(/\bafternoon\b/gi, f[14]).replace(/\bevening\b/gi, f[15]);
  return out;
}

export function localizeCategory(category: string, lang: string): string {
  if (!category) return '';
  const key = norm(category).replace(/s$/, '');
  const idx = CATEGORY_KEYS.indexOf(key);
  if (idx < 0) return category;
  return CATEGORIES[lang]?.[idx] || category;
}

type PriceLabels = { from: string; perPerson: string; formatPrice: (eur: number) => string };

// Structured trip summary in the guest's language. Title/location are proper
// names kept verbatim; no description text is machine-invented.
export type TripLike = { title: string; duration?: string; location?: string; category?: string; rating?: number; price?: number };
export type PackageLike = { title: string; duration?: string; destinations?: string[]; rating?: number; price?: number; pricePerPerson?: number };
export type TransportLike = { from: string; to: string; sedanPrice?: string; hiacePrice?: string; coasterPrice?: string };

export function localizedTripSummary(trip: TripLike, lang: string, labels: PriceLabels): string {
  const frame = frameFor(lang);
  const parts: string[] = [trip.title];
  if (trip.duration) {
    const d = localizeDuration(trip.duration, lang);
    parts.push(frame ? `${frame.duration}: ${d}` : d);
  }
  if (trip.location) parts.push(frame ? `${frame.location}: ${trip.location}` : trip.location);
  if (trip.category) {
    const c = localizeCategory(trip.category, lang);
    parts.push(frame ? `${frame.category}: ${c}` : c);
  }
  if (trip.price && trip.price > 0) parts.push(`${labels.from} ${labels.formatPrice(trip.price)} ${labels.perPerson}`);
  return parts.filter(Boolean).join(' · ');
}

export function localizedPackageSummary(pkg: PackageLike, lang: string, labels: PriceLabels): string {
  const frame = frameFor(lang);
  const price = pkg.pricePerPerson || pkg.price;
  const parts: string[] = [pkg.title];
  if (pkg.duration) {
    const d = localizeDuration(pkg.duration, lang);
    parts.push(frame ? `${frame.duration}: ${d}` : d);
  }
  if (Array.isArray(pkg.destinations) && pkg.destinations.length) {
    parts.push(frame ? `${frame.location}: ${pkg.destinations.join(', ')}` : pkg.destinations.join(', '));
  }
  if (price && price > 0) parts.push(`${labels.from} ${labels.formatPrice(price)} ${labels.perPerson}`);
  return parts.filter(Boolean).join(' · ');
}

// Vehicle names are proper names; prices are the exact strings from the data.
export function transportLine(item: TransportLike): string {
  const vehicles = [
    ['Sedan', item.sedanPrice], ['Hiace', item.hiacePrice], ['Coaster', item.coasterPrice],
  ].filter(([, price]) => price).map(([name, price]) => `${name}: ${price}`);
  return `• ${item.from} → ${item.to}${vehicles.length ? ' · ' + vehicles.join(' · ') : ''}`;
}

// ---------------------------------------------------------------------------
// Voice picking (speechSynthesis). Browsers load voices asynchronously and
// Norwegian voices report nb/nn, not "no" — both handled here + in AIChat's
// voiceschanged listener.
// ---------------------------------------------------------------------------
export type VoiceLike = { lang: string; name?: string; default?: boolean; localService?: boolean };

const VOICE_ALIASES: Record<string, string[]> = {
  no: ['no', 'nb', 'nn'],
  zh: ['zh', 'cmn'], // no 'yue': Mandarin text must not get a Cantonese voice
  sr: ['sr', 'sh'],
  pt: ['pt'],
  id: ['id', 'in'],
};

export function pickVoice<T extends VoiceLike>(voices: T[], lang: string, locale: string): T | undefined {
  if (!voices.length) return undefined;
  const normLang = (v: T) => (v.lang || '').toLowerCase().replace('_', '-');
  const exact = voices.filter((v) => normLang(v) === locale.toLowerCase());
  const aliases = VOICE_ALIASES[lang] || [lang];
  const byAlias = voices.filter((v) => aliases.includes(normLang(v).split('-')[0]));
  const pool = exact.length ? exact : byAlias;
  if (!pool.length) return undefined;
  return pool.find((v) => v.default) || pool.find((v) => v.localService) || pool[0];
}

// ---------------------------------------------------------------------------
// Voice guards (pure, unit-tested): recognition locale choice, TTS text
// cleaning/chunking, and speech-error classification.
// ---------------------------------------------------------------------------

export const RAM_LOCALES: Record<string, string> = {
  ar: 'ar-EG', bg: 'bg-BG', cs: 'cs-CZ', da: 'da-DK', de: 'de-DE', el: 'el-GR',
  en: 'en-US', es: 'es-ES', fi: 'fi-FI', fr: 'fr-FR', hi: 'hi-IN',
  hu: 'hu-HU', id: 'id-ID', it: 'it-IT', ja: 'ja-JP', kk: 'kk-KZ', ko: 'ko-KR',
  lt: 'lt-LT', nl: 'nl-NL', no: 'nb-NO', pl: 'pl-PL', pt: 'pt-PT', ro: 'ro-RO',
  ru: 'ru-RU', sk: 'sk-SK', sr: 'sr-RS', sv: 'sv-SE', tr: 'tr-TR', uk: 'uk-UA',
  vi: 'vi-VN', zh: 'zh-CN',
};

// Recognition follows the conversation language (what the guest last wrote /
// RAM last answered), not only the site language. Unknown or Hebrew input
// falls back to the site language, then English — RAM carries no Hebrew.
export function recognitionLocale(conversationLang?: string | null, siteLang?: string): string {
  const conv = (conversationLang || '').split('-')[0].toLowerCase();
  if (RAM_LOCALES[conv]) return RAM_LOCALES[conv];
  const site = (siteLang || '').split('-')[0].toLowerCase();
  return RAM_LOCALES[site] || 'en-US';
}

export function cleanSpeechText(text: string): string {
  return (text || '')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\b[\w-]+\.(com|net|org|vip)(\/\S*)?/gi, ' ')
    .replace(/[•→·|]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, ' ')
    .replace(/[*_`#>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Chunk long answers: Chrome cuts a single utterance after ~15 seconds.
// Splits on sentence ends first, then on spaces; never mid-word unless a
// single token is longer than the limit.
export function chunkSpeechText(text: string, max = 140): string[] {
  const clean = cleanSpeechText(text);
  if (!clean) return [];
  const chunks: string[] = [];
  for (const part of clean.split(/(?<=[.!?。！？])\s+/)) {
    let rest = part.trim();
    while (rest.length > max) {
      const cut = rest.lastIndexOf(' ', max);
      const at = cut > 60 ? cut : max;
      chunks.push(rest.slice(0, at).trim());
      rest = rest.slice(at).trim();
    }
    if (rest) chunks.push(rest);
  }
  return chunks.filter(Boolean);
}

// True only when a loaded voice list actually has a voice for the language.
// An empty list means "not loaded yet" — callers may still try utter.lang.
export function hasVoiceFor<T extends VoiceLike>(voices: T[], lang: string, locale: string): boolean {
  return voices.length > 0 && pickVoice(voices, lang, locale) !== undefined;
}

export const isMicDeniedError = (error?: string): boolean =>
  error === 'not-allowed' || error === 'service-not-allowed';

// Errors that need no message: the guest said nothing, or we stopped it.
export const isIgnorableSpeechError = (error?: string): boolean =>
  error === 'no-speech' || error === 'aborted';
