// RAM — KEMET AI Concierge (free, no paid API, no secrets).

// Knowledge: trips / packages / transportation / pages data from this
// website's own code, plus a generated index (public/ram-knowledge.json)
// rebuilt at build time and twice daily by GitHub Actions, and refreshed
// at runtime from the sitemap + index with a 12-hour cache.
// Languages: mirrors the selected website language (and the language the
// guest writes in) for every language the website offers.
// Voice: Web Speech recognition in + speechSynthesis out, in the selected
// language where the browser supports it, with graceful text fallback.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@/lib/router';
import { Mic, MicOff, Send, Volume2, VolumeX, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { trips as tripsCore } from '@/data/tripsCore';
import { withTripDetail } from '@/data/tripsDetail';
import { withCardDetail } from '@/data/tripsCardDetail';

const trips = tripsCore.map((t) => withTripDetail(withCardDetail(t)));
import {
  chunkSpeechText, detectLanguage, frameFor, hasVoiceFor, isIgnorableSpeechError,
  isMicDeniedError, localizeDuration, localizedPackageSummary,
  localizedTripSummary, norm, pickVoice, recognitionLocale, transportLine,
} from './ramLanguage';
import * as packagesModule from '@/data/packages';
import * as transportModule from '@/data/transportation';

const firstArray = (mod: any): any[] =>
  (Object.values(mod).find((v) => Array.isArray(v) && v.length > 0) as any[]) || [];
const packagesList: any[] = firstArray(packagesModule);
const transportList: any[] = firstArray(transportModule);
// RAM bookings go to this number only: +201131312402.
const WA_NUMBER = '201131312402';

const LOCALES: Record<string, string> = {
  ar: 'ar-EG', bg: 'bg-BG', cs: 'cs-CZ', da: 'da-DK', de: 'de-DE', el: 'el-GR',
  en: 'en-US', es: 'es-ES', fi: 'fi-FI', fr: 'fr-FR', hi: 'hi-IN',
  hu: 'hu-HU', id: 'id-ID', it: 'it-IT', ja: 'ja-JP', kk: 'kk-KZ', ko: 'ko-KR',
  lt: 'lt-LT', nl: 'nl-NL', no: 'nb-NO', pl: 'pl-PL', pt: 'pt-PT', ro: 'ro-RO',
  ru: 'ru-RU', sk: 'sk-SK', sr: 'sr-RS', sv: 'sv-SE', tr: 'tr-TR', uk: 'uk-UA',
  vi: 'vi-VN', zh: 'zh-CN',
};

// UI strings for every website language.
// 0 subtitle 1 welcome 2 placeholder 3 book 4 view 5 askLead 6 ready 7 from
// 8 perPerson 9 recommend 10 transport 11 fallback 12 listening
// 13 voiceUnsupported 14 listen 15 stop 16 total 17 date 18 guests 19 hotel
// 20 quickPrice 21 quickBest 22 quickTransport 23 quickBook 24 askDate
// 25 askGuests 26 askHotel 27 packages 28 online
const STR: Record<string, string[]> = {
  en: ["AI Concierge · KEMET","Hello, I am RAM, your KEMET AI Concierge. Tell me what you love — sea, history, desert or relaxation — and I will find the best trip and price for you.","Ask RAM about trips, prices, transport…","Book on WhatsApp","View details","Shall I reserve it for you? Tell me your date, how many guests, and your hotel name.","Perfect — your request is ready. Tap WhatsApp and our team will confirm availability and the final price.","from","per person","These are my best matches for you:","Here are the best transportation options I found:","I searched all our trips, packages and transport, but I need a little more detail. Try a destination (Cairo, Luxor, Orange Bay), an activity (snorkeling, safari) or your budget.","Listening… speak now","Voice is not supported in this browser — please type your message and I will still help you.","Listen","Stop","Estimated total","Date","Guests","Hotel","What are your best prices?","Recommend the best trip for me","Airport transfer prices","I want to book a trip","What date would you like to go?","How many guests will join?","What is your hotel name?","Here are our best holiday packages:","Online"],
  de: ["KI-Concierge · KEMET","Hallo, ich bin RAM, Ihr KEMET KI-Concierge. Sagen Sie mir, was Sie lieben — Meer, Geschichte, Wüste oder Entspannung — und ich finde die beste Tour zum besten Preis.","Fragen Sie RAM nach Touren, Preisen, Transport…","Per WhatsApp buchen","Details ansehen","Soll ich für Sie reservieren? Nennen Sie mir Ihr Datum, die Gästezahl und Ihren Hotelnamen.","Perfekt — Ihre Anfrage ist bereit. Tippen Sie auf WhatsApp, unser Team bestätigt Verfügbarkeit und Endpreis.","ab","pro Person","Das sind meine besten Empfehlungen für Sie:","Hier sind die besten Transportmöglichkeiten:","Ich habe alle Touren, Pakete und Transporte durchsucht, brauche aber etwas mehr Detail. Nennen Sie ein Ziel (Kairo, Luxor, Orange Bay), eine Aktivität (Schnorcheln, Safari) oder Ihr Budget.","Ich höre zu… sprechen Sie jetzt","Sprache wird in diesem Browser nicht unterstützt — bitte schreiben Sie mir, ich helfe Ihnen trotzdem.","Anhören","Stopp","Geschätzter Gesamtpreis","Datum","Gäste","Hotel","Was sind Ihre besten Preise?","Empfehlen Sie mir die beste Tour","Preise für Flughafentransfer","Ich möchte eine Tour buchen","An welchem Datum möchten Sie fahren?","Wie viele Gäste kommen mit?","Wie heißt Ihr Hotel?","Hier sind unsere besten Urlaubspakete:","Online"],
  es: ["Conserje IA · KEMET","Hola, soy RAM, su conserje IA de KEMET. Dígame qué le gusta — mar, historia, desierto o relax — y encontraré la mejor excursión al mejor precio.","Pregunte a RAM por excursiones, precios, transporte…","Reservar por WhatsApp","Ver detalles","¿Se lo reservo? Dígame su fecha, cuántos huéspedes y el nombre de su hotel.","Perfecto, su solicitud está lista. Toque WhatsApp y nuestro equipo confirmará disponibilidad y precio final.","desde","por persona","Estas son mis mejores recomendaciones:","Estas son las mejores opciones de transporte:","Busqué en todas las excursiones, paquetes y transportes, pero necesito más detalle. Pruebe un destino (El Cairo, Luxor, Orange Bay), una actividad (snorkel, safari) o su presupuesto.","Escuchando… hable ahora","La voz no es compatible con este navegador; escriba su mensaje y le ayudaré igual.","Escuchar","Parar","Total estimado","Fecha","Huéspedes","Hotel","¿Cuáles son sus mejores precios?","Recomiéndeme la mejor excursión","Precios de traslado al aeropuerto","Quiero reservar una excursión","¿En qué fecha quiere ir?","¿Cuántos huéspedes vendrán?","¿Cuál es el nombre de su hotel?","Estos son nuestros mejores paquetes:","En línea"],
  fr: ["Concierge IA · KEMET","Bonjour, je suis RAM, votre concierge IA KEMET. Dites-moi ce que vous aimez — mer, histoire, désert ou détente — et je trouverai la meilleure excursion au meilleur prix.","Demandez à RAM excursions, prix, transport…","Réserver sur WhatsApp","Voir les détails","Je vous le réserve ? Dites-moi votre date, le nombre d'invités et le nom de votre hôtel.","Parfait, votre demande est prête. Touchez WhatsApp et notre équipe confirmera la disponibilité et le prix final.","à partir de","par personne","Voici mes meilleures recommandations :","Voici les meilleures options de transport :","J'ai cherché parmi toutes nos excursions, forfaits et transports, mais il me faut plus de détails. Essayez une destination (Le Caire, Louxor, Orange Bay), une activité (snorkeling, safari) ou votre budget.","J'écoute… parlez maintenant","La voix n'est pas prise en charge par ce navigateur — écrivez votre message, je vous aiderai quand même.","Écouter","Arrêter","Total estimé","Date","Invités","Hôtel","Quels sont vos meilleurs prix ?","Recommandez-moi la meilleure excursion","Prix des transferts aéroport","Je veux réserver une excursion","À quelle date voulez-vous partir ?","Combien d'invités viendront ?","Quel est le nom de votre hôtel ?","Voici nos meilleurs forfaits vacances :","En ligne"],
  it: ["Concierge IA · KEMET","Ciao, sono RAM, il tuo concierge IA KEMET. Dimmi cosa ami — mare, storia, deserto o relax — e troverò la migliore escursione al miglior prezzo.","Chiedi a RAM escursioni, prezzi, trasporti…","Prenota su WhatsApp","Vedi dettagli","Te lo prenoto? Dimmi la data, quanti ospiti e il nome del tuo hotel.","Perfetto, la tua richiesta è pronta. Tocca WhatsApp e il nostro team confermerà disponibilità e prezzo finale.","da","a persona","Ecco le mie migliori proposte per te:","Ecco le migliori opzioni di trasporto:","Ho cercato tra escursioni, pacchetti e trasporti, ma mi serve qualche dettaglio in più. Prova una destinazione (Cairo, Luxor, Orange Bay), un'attività (snorkeling, safari) o il tuo budget.","Ascolto… parla ora","La voce non è supportata in questo browser: scrivi il messaggio e ti aiuterò comunque.","Ascolta","Stop","Totale stimato","Data","Ospiti","Hotel","Quali sono i vostri migliori prezzi?","Consigliami la migliore escursione","Prezzi transfer aeroporto","Voglio prenotare un'escursione","In che data vuoi partire?","Quanti ospiti verranno?","Qual è il nome del tuo hotel?","Ecco i nostri migliori pacchetti vacanza:","Online"],
  pt: ["Concierge IA · KEMET","Olá, sou RAM, o seu concierge IA da KEMET. Diga-me o que gosta — mar, história, deserto ou relaxamento — e encontrarei a melhor excursão ao melhor preço.","Pergunte ao RAM sobre excursões, preços, transporte…","Reservar no WhatsApp","Ver detalhes","Reservo para si? Diga-me a data, quantos hóspedes e o nome do hotel.","Perfeito, o seu pedido está pronto. Toque no WhatsApp e a nossa equipa confirmará disponibilidade e preço final.","desde","por pessoa","Estas são as minhas melhores recomendações:","Estas são as melhores opções de transporte:","Pesquisei excursões, pacotes e transportes, mas preciso de mais detalhes. Tente um destino (Cairo, Luxor, Orange Bay), uma atividade (snorkeling, safari) ou o seu orçamento.","A ouvir… fale agora","A voz não é suportada neste navegador — escreva a mensagem e ajudarei na mesma.","Ouvir","Parar","Total estimado","Data","Hóspedes","Hotel","Quais são os vossos melhores preços?","Recomende-me a melhor excursão","Preços de transfer do aeroporto","Quero reservar uma excursão","Em que data quer ir?","Quantos hóspedes vêm?","Qual é o nome do seu hotel?","Estes são os nossos melhores pacotes:","Online"],
  nl: ["AI-conciërge · KEMET","Hallo, ik ben RAM, uw KEMET AI-conciërge. Vertel me waar u van houdt — zee, geschiedenis, woestijn of ontspanning — en ik vind de beste trip voor de beste prijs.","Vraag RAM naar trips, prijzen, vervoer…","Boeken via WhatsApp","Details bekijken","Zal ik het voor u reserveren? Geef uw datum, aantal gasten en hotelnaam.","Perfect, uw aanvraag is klaar. Tik op WhatsApp en ons team bevestigt beschikbaarheid en eindprijs.","vanaf","per persoon","Dit zijn mijn beste aanbevelingen:","Dit zijn de beste vervoersopties:","Ik heb alle trips, pakketten en vervoer doorzocht, maar heb iets meer detail nodig. Probeer een bestemming (Caïro, Luxor, Orange Bay), activiteit (snorkelen, safari) of uw budget.","Ik luister… spreek nu","Spraak wordt niet ondersteund in deze browser — typ uw bericht en ik help u toch.","Luisteren","Stop","Geschat totaal","Datum","Gasten","Hotel","Wat zijn uw beste prijzen?","Beveel mij de beste trip aan","Prijzen luchthaventransfer","Ik wil een trip boeken","Op welke datum wilt u gaan?","Hoeveel gasten gaan mee?","Wat is uw hotelnaam?","Dit zijn onze beste vakantiepakketten:","Online"],
  ru: ["ИИ-консьерж · KEMET","Здравствуйте, я RAM, ваш ИИ-консьерж KEMET. Расскажите, что вы любите — море, историю, пустыню или отдых — и я найду лучшую экскурсию по лучшей цене.","Спросите RAM об экскурсиях, ценах, трансфере…","Забронировать в WhatsApp","Подробнее","Забронировать для вас? Укажите дату, число гостей и название отеля.","Отлично, ваш запрос готов. Нажмите WhatsApp, и наша команда подтвердит наличие и итоговую цену.","от","за человека","Вот мои лучшие рекомендации:","Вот лучшие варианты трансфера:","Я проверил все экскурсии, пакеты и трансферы, но нужно чуть больше деталей. Укажите направление (Каир, Луксор, Orange Bay), активность (снорклинг, сафари) или бюджет.","Слушаю… говорите","Голос не поддерживается в этом браузере — напишите сообщение, я всё равно помогу.","Слушать","Стоп","Примерная сумма","Дата","Гости","Отель","Какие у вас лучшие цены?","Посоветуйте лучшую экскурсию","Цены трансфера из аэропорта","Я хочу забронировать экскурсию","На какую дату вы хотите поехать?","Сколько будет гостей?","Как называется ваш отель?","Вот наши лучшие пакеты отдыха:","Онлайн"],
  ar: ["كونسيرج ذكاء اصطناعي · KEMET","مرحبًا، أنا RAM، كونسيرج KEMET الذكي. أخبرني بما تحب — البحر أو التاريخ أو الصحراء أو الاسترخاء — وسأجد لك أفضل رحلة بأفضل سعر.","اسأل RAM عن الرحلات والأسعار والنقل…","احجز عبر واتساب","عرض التفاصيل","هل أحجز لك؟ أخبرني بالتاريخ وعدد الضيوف واسم الفندق.","ممتاز، طلبك جاهز. اضغط واتساب وسيؤكد فريقنا التوفر والسعر النهائي.","ابتداءً من","للشخص","هذه أفضل ترشيحاتي لك:","هذه أفضل خيارات النقل التي وجدتها:","بحثت في كل الرحلات والباقات والنقل، لكن أحتاج تفاصيل أكثر. جرّب وجهة (القاهرة، الأقصر، أورانج باي) أو نشاطًا (سنوركلينج، سفاري) أو ميزانيتك.","أستمع… تحدث الآن","الصوت غير مدعوم في هذا المتصفح — اكتب رسالتك وسأساعدك على أي حال.","استمع","إيقاف","الإجمالي التقديري","التاريخ","الضيوف","الفندق","ما هي أفضل أسعاركم؟","رشّح لي أفضل رحلة","أسعار نقل المطار","أريد حجز رحلة","في أي تاريخ تريد الذهاب؟","كم عدد الضيوف؟","ما اسم فندقك؟","هذه أفضل باقات العطلات لدينا:","متصل"],
  pl: ["Konsjerż AI · KEMET","Cześć, jestem RAM, Twój konsjerż AI KEMET. Powiedz, co lubisz — morze, historię, pustynię czy relaks — a znajdę najlepszą wycieczkę w najlepszej cenie.","Zapytaj RAM o wycieczki, ceny, transport…","Rezerwuj przez WhatsApp","Zobacz szczegóły","Zarezerwować? Podaj datę, liczbę gości i nazwę hotelu.","Świetnie, Twoje zgłoszenie jest gotowe. Dotknij WhatsApp, a nasz zespół potwierdzi dostępność i cenę końcową.","od","za osobę","Oto moje najlepsze propozycje:","Oto najlepsze opcje transportu:","Przeszukałem wycieczki, pakiety i transport, ale potrzebuję więcej szczegółów. Podaj cel (Kair, Luksor, Orange Bay), aktywność (snorkeling, safari) lub budżet.","Słucham… mów teraz","Głos nie jest obsługiwany w tej przeglądarce — napisz wiadomość, a i tak pomogę.","Słuchaj","Stop","Szacunkowa suma","Data","Goście","Hotel","Jakie są Wasze najlepsze ceny?","Poleć mi najlepszą wycieczkę","Ceny transferu lotniskowego","Chcę zarezerwować wycieczkę","W jakim terminie chcesz jechać?","Ilu gości pojedzie?","Jak nazywa się Twój hotel?","Oto nasze najlepsze pakiety wakacyjne:","Online"],
  tr: ["Yapay Zeka Konsiyerj · KEMET","Merhaba, ben RAM, KEMET yapay zeka konsiyerjiniz. Neyi sevdiğinizi söyleyin — deniz, tarih, çöl veya dinlenme — size en iyi turu en iyi fiyata bulayım.","RAM'a turlar, fiyatlar, ulaşım sorun…","WhatsApp ile rezervasyon","Detayları gör","Sizin için ayırayım mı? Tarihinizi, kaç misafir olduğunu ve otel adını söyleyin.","Harika, talebiniz hazır. WhatsApp'a dokunun, ekibimiz müsaitliği ve son fiyatı onaylasın.","başlangıç","kişi başı","İşte sizin için en iyi önerilerim:","İşte bulduğum en iyi ulaşım seçenekleri:","Tüm turları, paketleri ve ulaşımı aradım ama biraz daha detaya ihtiyacım var. Bir varış noktası (Kahire, Luksor, Orange Bay), aktivite (şnorkel, safari) veya bütçenizi deneyin.","Dinliyorum… şimdi konuşun","Bu tarayıcıda ses desteklenmiyor — mesajınızı yazın, yine de yardımcı olurum.","Dinle","Dur","Tahmini toplam","Tarih","Misafirler","Otel","En iyi fiyatlarınız neler?","Bana en iyi turu önerin","Havalimanı transfer fiyatları","Bir tur rezervasyonu yapmak istiyorum","Hangi tarihte gitmek istersiniz?","Kaç misafir katılacak?","Otelinizin adı nedir?","İşte en iyi tatil paketlerimiz:","Çevrimiçi"],
  uk: ["ШІ-консьєрж · KEMET","Вітаю, я RAM, ваш ШІ-консьєрж KEMET. Розкажіть, що ви любите — море, історію, пустелю чи відпочинок — і я знайду найкращу екскурсію за найкращою ціною.","Запитайте RAM про екскурсії, ціни, трансфер…","Забронювати у WhatsApp","Детальніше","Забронювати для вас? Вкажіть дату, кількість гостей і назву готелю.","Чудово, ваш запит готовий. Натисніть WhatsApp, і наша команда підтвердить наявність та кінцеву ціну.","від","за особу","Ось мої найкращі рекомендації:","Ось найкращі варіанти трансферу:","Я перевірив усі екскурсії, пакети й трансфери, але потрібно трохи більше деталей. Вкажіть напрямок (Каїр, Луксор, Orange Bay), активність (снорклінг, сафарі) або бюджет.","Слухаю… говоріть","Голос не підтримується в цьому браузері — напишіть повідомлення, я все одно допоможу.","Слухати","Стоп","Орієнтовна сума","Дата","Гості","Готель","Які у вас найкращі ціни?","Порадьте найкращу екскурсію","Ціни трансферу з аеропорту","Я хочу забронювати екскурсію","На яку дату ви хочете поїхати?","Скільки буде гостей?","Як називається ваш готель?","Ось наші найкращі пакети відпочинку:","Онлайн"],
  cs: ["AI concierge · KEMET","Dobrý den, jsem RAM, váš AI concierge KEMET. Řekněte mi, co máte rádi — moře, historii, poušť nebo relax — a najdu nejlepší výlet za nejlepší cenu.","Zeptejte se RAM na výlety, ceny, dopravu…","Rezervovat přes WhatsApp","Zobrazit detaily","Mám vám to rezervovat? Uveďte datum, počet hostů a název hotelu.","Skvělé, vaše poptávka je připravena. Klepněte na WhatsApp a náš tým potvrdí dostupnost a konečnou cenu.","od","za osobu","Toto jsou mé nejlepší tipy:","Zde jsou nejlepší možnosti dopravy:","Prohledal jsem výlety, balíčky i dopravu, ale potřebuji více detailů. Zkuste destinaci (Káhira, Luxor, Orange Bay), aktivitu (šnorchlování, safari) nebo rozpočet.","Poslouchám… mluvte","Hlas není v tomto prohlížeči podporován — napište zprávu a stejně vám pomohu.","Poslechnout","Stop","Odhadovaný celkem","Datum","Hosté","Hotel","Jaké jsou vaše nejlepší ceny?","Doporučte mi nejlepší výlet","Ceny letištního transferu","Chci si rezervovat výlet","Na jaké datum chcete jet?","Kolik hostů pojede?","Jak se jmenuje váš hotel?","Zde jsou naše nejlepší dovolenkové balíčky:","Online"],
  sk: ["AI concierge · KEMET","Dobrý deň, som RAM, váš AI concierge KEMET. Povedzte mi, čo máte radi — more, históriu, púšť alebo relax — a nájdem najlepší výlet za najlepšiu cenu.","Opýtajte sa RAM na výlety, ceny, dopravu…","Rezervovať cez WhatsApp","Zobraziť detaily","Mám vám to rezervovať? Uveďte dátum, počet hostí a názov hotela.","Skvelé, vaša požiadavka je pripravená. Klepnite na WhatsApp a náš tím potvrdí dostupnosť a konečnú cenu.","od","na osobu","Toto sú moje najlepšie tipy:","Tu sú najlepšie možnosti dopravy:","Prehľadal som výlety, balíčky aj dopravu, ale potrebujem viac detailov. Skúste destináciu (Káhira, Luxor, Orange Bay), aktivitu (šnorchlovanie, safari) alebo rozpočet.","Počúvam… hovorte","Hlas nie je v tomto prehliadači podporovaný — napíšte správu a aj tak vám pomôžem.","Počúvať","Stop","Odhadovaný celkom","Dátum","Hostia","Hotel","Aké sú vaše najlepšie ceny?","Odporučte mi najlepší výlet","Ceny letiskového transferu","Chcem si rezervovať výlet","Na aký dátum chcete ísť?","Koľko hostí pôjde?","Ako sa volá váš hotel?","Tu sú naše najlepšie dovolenkové balíčky:","Online"],
  hu: ["AI concierge · KEMET","Üdvözlöm, RAM vagyok, a KEMET AI concierge-e. Mondja el, mit szeret — tenger, történelem, sivatag vagy pihenés — és megtalálom a legjobb kirándulást a legjobb áron.","Kérdezze RAM-ot kirándulásokról, árakról, közlekedésről…","Foglalás WhatsAppon","Részletek","Lefoglaljam önnek? Adja meg a dátumot, a vendégek számát és a hotel nevét.","Tökéletes, kérése elkészült. Koppintson a WhatsAppra, csapatunk megerősíti a szabad helyet és a végárat.","-tól","főnként","Íme a legjobb ajánlataim:","Íme a legjobb közlekedési lehetőségek:","Átnéztem a kirándulásokat, csomagokat és közlekedést, de több részletre van szükségem. Adjon meg úti célt (Kairó, Luxor, Orange Bay), tevékenységet (snorkeling, szafari) vagy költségkeretet.","Hallgatom… beszéljen","A hang nem támogatott ebben a böngészőben — írja le üzenetét, így is segítek.","Meghallgatás","Stop","Becsült végösszeg","Dátum","Vendégek","Hotel","Mik a legjobb áraik?","Ajánlja a legjobb kirándulást","Reptéri transzfer árak","Kirándulást szeretnék foglalni","Melyik dátumon szeretne menni?","Hány vendég jön?","Mi a hotel neve?","Íme legjobb nyaralócsomagjaink:","Online"],
  ro: ["Concierge AI · KEMET","Bună, sunt RAM, concierge-ul AI KEMET. Spuneți-mi ce vă place — mare, istorie, deșert sau relaxare — și voi găsi cea mai bună excursie la cel mai bun preț.","Întrebați RAM despre excursii, prețuri, transport…","Rezervați pe WhatsApp","Vezi detalii","Să vă rezerv? Spuneți-mi data, câți oaspeți și numele hotelului.","Perfect, cererea dvs. este gata. Atingeți WhatsApp și echipa noastră va confirma disponibilitatea și prețul final.","de la","pe persoană","Iată cele mai bune recomandări:","Iată cele mai bune opțiuni de transport:","Am căutat în excursii, pachete și transport, dar am nevoie de mai multe detalii. Încercați o destinație (Cairo, Luxor, Orange Bay), o activitate (snorkeling, safari) sau bugetul.","Ascult… vorbiți acum","Vocea nu este acceptată în acest browser — scrieți mesajul și vă voi ajuta oricum.","Ascultă","Stop","Total estimat","Dată","Oaspeți","Hotel","Care sunt cele mai bune prețuri?","Recomandați-mi cea mai bună excursie","Prețuri transfer aeroport","Vreau să rezerv o excursie","În ce dată doriți să mergeți?","Câți oaspeți vor veni?","Cum se numește hotelul dvs.?","Iată cele mai bune pachete de vacanță:","Online"],
  bg: ["AI консиерж · KEMET","Здравейте, аз съм RAM, вашият AI консиерж на KEMET. Кажете ми какво обичате — море, история, пустиня или релакс — и ще намеря най-добрата екскурзия на най-добра цена.","Попитайте RAM за екскурзии, цени, транспорт…","Резервирайте в WhatsApp","Вижте детайли","Да резервирам ли за вас? Кажете дата, брой гости и име на хотела.","Чудесно, заявката ви е готова. Натиснете WhatsApp и екипът ни ще потвърди наличност и крайна цена.","от","на човек","Ето най-добрите ми препоръки:","Ето най-добрите транспортни опции:","Проверих екскурзии, пакети и транспорт, но ми трябват повече детайли. Опитайте дестинация (Кайро, Луксор, Orange Bay), дейност (шнорхелинг, сафари) или бюджет.","Слушам… говорете","Гласът не се поддържа в този браузър — напишете съобщение и пак ще помогна.","Слушай","Стоп","Приблизителна сума","Дата","Гости","Хотел","Кои са най-добрите ви цени?","Препоръчайте ми най-добрата екскурзия","Цени за летищен трансфер","Искам да резервирам екскурзия","На коя дата искате да отидете?","Колко гости ще дойдат?","Как се казва хотелът ви?","Ето най-добрите ни ваканционни пакети:","Онлайн"],
  sr: ["AI konsijerž · KEMET","Zdravo, ja sam RAM, vaš KEMET AI konsijerž. Recite mi šta volite — more, istoriju, pustinju ili opuštanje — i pronaći ću najbolji izlet po najboljoj ceni.","Pitajte RAM o izletima, cenama, prevozu…","Rezervišite na WhatsApp","Pogledajte detalje","Da rezervišem za vas? Recite datum, broj gostiju i naziv hotela.","Savršeno, vaš zahtev je spreman. Dodirnite WhatsApp i naš tim će potvrditi dostupnost i konačnu cenu.","od","po osobi","Evo mojih najboljih preporuka:","Evo najboljih opcija prevoza:","Pretražio sam izlete, pakete i prevoz, ali mi treba više detalja. Pokušajte destinaciju (Kairo, Luksor, Orange Bay), aktivnost (snorkeling, safari) ili budžet.","Slušam… govorite","Glas nije podržan u ovom pregledaču — napišite poruku i ipak ću pomoći.","Slušaj","Stop","Procenjeni ukupno","Datum","Gosti","Hotel","Koje su vaše najbolje cene?","Preporučite mi najbolji izlet","Cene aerodromskog transfera","Želim da rezervišem izlet","Kog datuma želite da idete?","Koliko gostiju dolazi?","Kako se zove vaš hotel?","Evo naših najboljih paketa odmora:","Na mreži"],
  el: ["AI Concierge · KEMET","Γεια σας, είμαι ο RAM, ο AI concierge της KEMET. Πείτε μου τι αγαπάτε — θάλασσα, ιστορία, έρημο ή χαλάρωση — και θα βρω την καλύτερη εκδρομή στην καλύτερη τιμή.","Ρωτήστε τον RAM για εκδρομές, τιμές, μεταφορές…","Κράτηση στο WhatsApp","Δείτε λεπτομέρειες","Να σας το κρατήσω; Πείτε μου ημερομηνία, αριθμό επισκεπτών και όνομα ξενοδοχείου.","Τέλεια, το αίτημά σας είναι έτοιμο. Πατήστε WhatsApp και η ομάδα μας θα επιβεβαιώσει διαθεσιμότητα και τελική τιμή.","από","ανά άτομο","Αυτές είναι οι καλύτερες προτάσεις μου:","Αυτές είναι οι καλύτερες επιλογές μεταφοράς:","Έψαξα εκδρομές, πακέτα και μεταφορές, αλλά χρειάζομαι περισσότερες λεπτομέρειες. Δοκιμάστε προορισμό (Κάιρο, Λούξορ, Orange Bay), δραστηριότητα (snorkeling, σαφάρι) ή προϋπολογισμό.","Ακούω… μιλήστε τώρα","Η φωνή δεν υποστηρίζεται σε αυτό το πρόγραμμα περιήγησης — γράψτε το μήνυμά σας και θα βοηθήσω ούτως ή άλλως.","Ακούστε","Στοπ","Εκτιμώμενο σύνολο","Ημερομηνία","Επισκέπτες","Ξενοδοχείο","Ποιες είναι οι καλύτερες τιμές σας;","Προτείνετέ μου την καλύτερη εκδρομή","Τιμές μεταφοράς αεροδρομίου","Θέλω να κλείσω εκδρομή","Ποια ημερομηνία θέλετε να πάτε;","Πόσοι επισκέπτες θα έρθουν;","Πώς λέγεται το ξενοδοχείο σας;","Αυτά είναι τα καλύτερα πακέτα διακοπών μας:","Συνδεδεμένος"],
  da: ["AI-concierge · KEMET","Hej, jeg er RAM, din KEMET AI-concierge. Fortæl mig, hvad du elsker — hav, historie, ørken eller afslapning — så finder jeg den bedste tur til den bedste pris.","Spørg RAM om ture, priser, transport…","Book på WhatsApp","Se detaljer","Skal jeg reservere til dig? Angiv dato, antal gæster og hotelnavn.","Perfekt, din forespørgsel er klar. Tryk på WhatsApp, så bekræfter vores team ledighed og slutpris.","fra","pr. person","Her er mine bedste anbefalinger:","Her er de bedste transportmuligheder:","Jeg søgte i ture, pakker og transport, men har brug for flere detaljer. Prøv en destination (Cairo, Luxor, Orange Bay), aktivitet (snorkling, safari) eller dit budget.","Lytter… tal nu","Stemme understøttes ikke i denne browser — skriv din besked, så hjælper jeg alligevel.","Lyt","Stop","Anslået total","Dato","Gæster","Hotel","Hvad er jeres bedste priser?","Anbefal mig den bedste tur","Priser på lufthavnstransfer","Jeg vil booke en tur","Hvilken dato vil du tage afsted?","Hvor mange gæster kommer med?","Hvad hedder dit hotel?","Her er vores bedste feriepakker:","Online"],
  sv: ["AI-concierge · KEMET","Hej, jag är RAM, din KEMET AI-concierge. Berätta vad du älskar — hav, historia, öken eller avkoppling — så hittar jag den bästa utflykten till bästa pris.","Fråga RAM om utflykter, priser, transport…","Boka på WhatsApp","Visa detaljer","Ska jag reservera åt dig? Ange datum, antal gäster och hotellnamn.","Perfekt, din förfrågan är klar. Tryck på WhatsApp så bekräftar vårt team tillgänglighet och slutpris.","från","per person","Här är mina bästa rekommendationer:","Här är de bästa transportalternativen:","Jag sökte bland utflykter, paket och transport men behöver fler detaljer. Prova en destination (Kairo, Luxor, Orange Bay), aktivitet (snorkling, safari) eller din budget.","Lyssnar… tala nu","Röst stöds inte i den här webbläsaren — skriv ditt meddelande så hjälper jag ändå.","Lyssna","Stopp","Uppskattad total","Datum","Gäster","Hotell","Vilka är era bästa priser?","Rekommendera den bästa utflykten","Priser för flygplatstransfer","Jag vill boka en utflykt","Vilket datum vill du åka?","Hur många gäster kommer?","Vad heter ditt hotell?","Här är våra bästa semesterpaket:","Online"],
  no: ["AI-concierge · KEMET","Hei, jeg er RAM, din KEMET AI-concierge. Fortell meg hva du elsker — hav, historie, ørken eller avslapning — så finner jeg den beste turen til beste pris.","Spør RAM om turer, priser, transport…","Bestill på WhatsApp","Se detaljer","Skal jeg reservere for deg? Oppgi dato, antall gjester og hotellnavn.","Perfekt, forespørselen din er klar. Trykk på WhatsApp, så bekrefter teamet vårt tilgjengelighet og sluttpris.","fra","per person","Her er mine beste anbefalinger:","Her er de beste transportalternativene:","Jeg søkte i turer, pakker og transport, men trenger flere detaljer. Prøv en destinasjon (Kairo, Luxor, Orange Bay), aktivitet (snorkling, safari) eller budsjettet ditt.","Lytter… snakk nå","Stemme støttes ikke i denne nettleseren — skriv meldingen din, så hjelper jeg likevel.","Lytt","Stopp","Estimert total","Dato","Gjester","Hotell","Hva er deres beste priser?","Anbefal meg den beste turen","Priser på flyplasstransfer","Jeg vil bestille en tur","Hvilken dato vil du dra?","Hvor mange gjester kommer?","Hva heter hotellet ditt?","Her er våre beste feriepakker:","På nett"],
  fi: ["AI-concierge · KEMET","Hei, olen RAM, KEMET AI-conciergesi. Kerro, mistä pidät — merestä, historiasta, aavikosta tai rentoutumisesta — niin löydän parhaan retken parhaaseen hintaan.","Kysy RAM:lta retkistä, hinnoista, kuljetuksista…","Varaa WhatsAppissa","Katso tiedot","Varaanko sinulle? Kerro päivämäärä, vieraiden määrä ja hotellin nimi.","Hienoa, pyyntösi on valmis. Napauta WhatsAppia, tiimimme vahvistaa saatavuuden ja lopullisen hinnan.","alkaen","henkilöltä","Tässä parhaat suositukseni:","Tässä parhaat kuljetusvaihtoehdot:","Hain retkiä, paketteja ja kuljetuksia, mutta tarvitsen lisää tietoja. Kokeile kohdetta (Kairo, Luxor, Orange Bay), aktiviteettia (snorklaus, safari) tai budjettiasi.","Kuuntelen… puhu nyt","Ääntä ei tueta tässä selaimessa — kirjoita viestisi, autan silti.","Kuuntele","Pysäytä","Arvioitu yhteensä","Päivämäärä","Vieraat","Hotelli","Mitkä ovat parhaat hintanne?","Suosittele minulle paras retki","Lentokenttäkuljetuksen hinnat","Haluan varata retken","Minä päivänä haluat lähteä?","Kuinka monta vierasta tulee?","Mikä on hotellisi nimi?","Tässä parhaat lomapakettimme:","Verkossa"],
  lt: ["AI konsjeržas · KEMET","Sveiki, aš RAM, jūsų KEMET AI konsjeržas. Pasakykite, ką mėgstate — jūrą, istoriją, dykumą ar poilsį — ir rasiu geriausią ekskursiją už geriausią kainą.","Klauskite RAM apie ekskursijas, kainas, transportą…","Rezervuoti WhatsApp","Žiūrėti detales","Rezervuoti jums? Nurodykite datą, svečių skaičių ir viešbučio pavadinimą.","Puiku, jūsų užklausa paruošta. Bakstelėkite WhatsApp, komanda patvirtins prieinamumą ir galutinę kainą.","nuo","asmeniui","Štai geriausios mano rekomendacijos:","Štai geriausi transporto variantai:","Ieškojau ekskursijų, paketų ir transporto, bet reikia daugiau detalių. Nurodykite kryptį (Kairas, Luksoras, Orange Bay), veiklą (nardymas su vamzdeliu, safaris) arba biudžetą.","Klausau… kalbėkite","Balsas šioje naršyklėje nepalaikomas — parašykite žinutę, vis tiek padėsiu.","Klausyti","Stop","Apytikslė suma","Data","Svečiai","Viešbutis","Kokios geriausios jūsų kainos?","Rekomenduokite geriausią ekskursiją","Oro uosto pervežimo kainos","Noriu rezervuoti ekskursiją","Kurią datą norite vykti?","Kiek svečių atvyks?","Kaip vadinasi jūsų viešbutis?","Štai geriausi mūsų atostogų paketai:","Prisijungęs"],
  hi: ["AI कंसीयर्ज · KEMET","नमस्ते, मैं RAM हूँ, आपका KEMET AI कंसीयर्ज। बताइए आपको क्या पसंद है — समुद्र, इतिहास, रेगिस्तान या आराम — और मैं सबसे अच्छी यात्रा सबसे अच्छे दाम पर खोजूँगा।","RAM से यात्राओं, कीमतों, परिवहन के बारे में पूछें…","WhatsApp पर बुक करें","विवरण देखें","क्या मैं आपके लिए बुक करूँ? तारीख, मेहमानों की संख्या और होटल का नाम बताइए।","बढ़िया, आपका अनुरोध तैयार है। WhatsApp दबाएँ, हमारी टीम उपलब्धता और अंतिम कीमत की पुष्टि करेगी।","से शुरू","प्रति व्यक्ति","ये मेरी सबसे अच्छी सिफ़ारिशें हैं:","ये सबसे अच्छे परिवहन विकल्प हैं:","मैंने यात्राएँ, पैकेज और परिवहन खोजे, पर थोड़ी और जानकारी चाहिए। गंतव्य (काहिरा, लक्सर, Orange Bay), गतिविधि (स्नॉर्कलिंग, सफ़ारी) या बजट बताइए।","सुन रहा हूँ… अब बोलिए","इस ब्राउज़र में आवाज़ समर्थित नहीं है — संदेश लिखिए, मैं फिर भी मदद करूँगा।","सुनें","रोकें","अनुमानित कुल","तारीख","मेहमान","होटल","आपकी सबसे अच्छी कीमतें क्या हैं?","मुझे सबसे अच्छी यात्रा सुझाइए","एयरपोर्ट ट्रांसफ़र की कीमतें","मैं यात्रा बुक करना चाहता हूँ","आप किस तारीख को जाना चाहेंगे?","कितने मेहमान आएँगे?","आपके होटल का नाम क्या है?","ये हमारे सबसे अच्छे हॉलिडे पैकेज हैं:","ऑनलाइन"],
  id: ["Concierge AI · KEMET","Halo, saya RAM, concierge AI KEMET Anda. Beri tahu saya yang Anda sukai — laut, sejarah, gurun, atau relaksasi — dan saya akan menemukan tur terbaik dengan harga terbaik.","Tanya RAM tentang tur, harga, transportasi…","Pesan via WhatsApp","Lihat detail","Saya pesankan untuk Anda? Beri tahu tanggal, jumlah tamu, dan nama hotel.","Sempurna, permintaan Anda siap. Ketuk WhatsApp dan tim kami akan mengonfirmasi ketersediaan dan harga akhir.","mulai","per orang","Ini rekomendasi terbaik saya:","Ini pilihan transportasi terbaik:","Saya mencari tur, paket, dan transportasi, tetapi perlu detail lebih. Coba tujuan (Kairo, Luxor, Orange Bay), aktivitas (snorkeling, safari), atau anggaran Anda.","Mendengarkan… silakan bicara","Suara tidak didukung di browser ini — ketik pesan Anda, saya tetap membantu.","Dengarkan","Berhenti","Perkiraan total","Tanggal","Tamu","Hotel","Berapa harga terbaik Anda?","Rekomendasikan tur terbaik untuk saya","Harga transfer bandara","Saya ingin memesan tur","Tanggal berapa Anda ingin pergi?","Berapa tamu yang ikut?","Apa nama hotel Anda?","Ini paket liburan terbaik kami:","Online"],
  ja: ["AIコンシェルジュ · KEMET","こんにちは、RAMです。KEMETのAIコンシェルジュです。海、歴史、砂漠、リラックスなどお好みを教えてください。最高のツアーを最良の価格でお探しします。","RAMにツアー、料金、送迎について聞く…","WhatsAppで予約","詳細を見る","ご予約しましょうか？日付、人数、ホテル名を教えてください。","完璧です。リクエストの準備ができました。WhatsAppをタップすると、チームが空き状況と最終料金を確認します。","〜から","1名あたり","おすすめはこちらです：","最適な送迎オプションはこちらです：","ツアー、パッケージ、送迎を検索しましたが、もう少し詳しく教えてください。目的地（カイロ、ルクソール、Orange Bay）、アクティビティ（シュノーケリング、サファリ）、または予算をお試しください。","聞いています…話してください","このブラウザでは音声がサポートされていません。メッセージを入力してください。お手伝いします。","聞く","停止","推定合計","日付","ゲスト","ホテル","最良の料金を教えてください","最高のツアーをおすすめしてください","空港送迎の料金","ツアーを予約したいです","いつ行きたいですか？","何名様ですか？","ホテル名を教えてください","最高のホリデーパッケージはこちらです：","オンライン"],
  kk: ["AI консьерж · KEMET","Сәлеметсіз бе, мен RAM, сіздің KEMET AI консьержіңізбін. Нені ұнататыныңызды айтыңыз — теңіз, тарих, шөл немесе демалыс — ең жақсы турды ең жақсы бағамен табамын.","RAM-нан турлар, бағалар, көлік туралы сұраңыз…","WhatsApp арқылы брондау","Толығырақ","Сізге брондайын ба? Күнді, қонақтар санын және қонақүй атын айтыңыз.","Тамаша, сұранысыңыз дайын. WhatsApp-ты басыңыз, командамыз қолжетімділік пен соңғы бағаны растайды.","бастап","адам басына","Міне, ең жақсы ұсыныстарым:","Міне, ең жақсы көлік нұсқалары:","Турларды, пакеттерді және көлікті іздедім, бірақ көбірек мәлімет керек. Бағытты (Каир, Луксор, Orange Bay), белсенділікті (снорклинг, сафари) немесе бюджетті айтыңыз.","Тыңдап тұрмын… сөйлеңіз","Бұл браузерде дауыс қолдау көрсетілмейді — хабарлама жазыңыз, бәрібір көмектесемін.","Тыңдау","Тоқтату","Болжамды жиынтық","Күн","Қонақтар","Қонақүй","Ең жақсы бағаларыңыз қандай?","Маған ең жақсы турды ұсыныңыз","Әуежай трансферінің бағалары","Тур брондағым келеді","Қай күні барғыңыз келеді?","Қанша қонақ келеді?","Қонақүйіңіздің аты қандай?","Міне, ең жақсы демалыс пакеттеріміз:","Онлайн"],
  ko: ["AI 컨시어지 · KEMET","안녕하세요, 저는 RAM, KEMET AI 컨시어지입니다. 바다, 역사, 사막, 휴식 중 좋아하는 것을 알려주시면 최고의 투어를 최고의 가격에 찾아드리겠습니다.","RAM에게 투어, 가격, 교통을 물어보세요…","WhatsApp으로 예약","자세히 보기","예약해 드릴까요? 날짜, 인원, 호텔 이름을 알려주세요.","완벽합니다. 요청이 준비됐습니다. WhatsApp을 누르면 팀이 가능 여부와 최종 가격을 확인해 드립니다.","부터","1인당","최고의 추천입니다:","최고의 교통 옵션입니다:","투어, 패키지, 교통을 검색했지만 조금 더 자세한 정보가 필요합니다. 목적지(카이로, 룩소르, Orange Bay), 활동(스노클링, 사파리) 또는 예산을 알려주세요.","듣고 있습니다… 말씀하세요","이 브라우저에서는 음성이 지원되지 않습니다. 메시지를 입력하시면 도와드리겠습니다.","듣기","중지","예상 총액","날짜","인원","호텔","최고의 가격을 알려주세요","최고의 투어를 추천해 주세요","공항 픽업 가격","투어를 예약하고 싶습니다","언제 가고 싶으세요?","몇 명이 함께하나요?","호텔 이름이 무엇인가요?","최고의 휴가 패키지입니다:","온라인"],
  vi: ["Concierge AI · KEMET","Xin chào, tôi là RAM, concierge AI của KEMET. Hãy cho tôi biết bạn thích gì — biển, lịch sử, sa mạc hay thư giãn — tôi sẽ tìm tour tốt nhất với giá tốt nhất.","Hỏi RAM về tour, giá, phương tiện…","Đặt qua WhatsApp","Xem chi tiết","Tôi đặt cho bạn nhé? Cho tôi biết ngày, số khách và tên khách sạn.","Hoàn hảo, yêu cầu của bạn đã sẵn sàng. Nhấn WhatsApp, đội ngũ sẽ xác nhận tình trạng và giá cuối.","từ","mỗi người","Đây là gợi ý tốt nhất của tôi:","Đây là lựa chọn phương tiện tốt nhất:","Tôi đã tìm tour, gói và phương tiện nhưng cần thêm chi tiết. Thử điểm đến (Cairo, Luxor, Orange Bay), hoạt động (lặn ống thở, safari) hoặc ngân sách.","Đang nghe… hãy nói","Giọng nói không được hỗ trợ trên trình duyệt này — hãy nhập tin nhắn, tôi vẫn giúp bạn.","Nghe","Dừng","Tổng ước tính","Ngày","Khách","Khách sạn","Giá tốt nhất của bạn là bao nhiêu?","Gợi ý tour tốt nhất cho tôi","Giá đưa đón sân bay","Tôi muốn đặt tour","Bạn muốn đi ngày nào?","Bao nhiêu khách sẽ đi?","Tên khách sạn của bạn là gì?","Đây là gói kỳ nghỉ tốt nhất của chúng tôi:","Trực tuyến"],
  zh: ["AI 礼宾 · KEMET","您好，我是 RAM，您的 KEMET AI 礼宾。告诉我您喜欢什么——大海、历史、沙漠或放松——我会为您找到最佳行程和最优价格。","向 RAM 询问行程、价格、交通…","通过 WhatsApp 预订","查看详情","需要我为您预订吗？请告诉我日期、人数和酒店名称。","太好了，您的请求已准备好。点击 WhatsApp，我们的团队将确认名额和最终价格。","起","每人","这是我为您精选的最佳推荐：","这是我找到的最佳交通选项：","我搜索了所有行程、套餐和交通，但需要更多细节。请尝试目的地（开罗、卢克索、Orange Bay）、活动（浮潜、沙漠探险）或您的预算。","正在聆听…请说话","此浏览器不支持语音——请打字留言，我仍会帮助您。","收听","停止","预估总价","日期","人数","酒店","你们的最优价格是多少？","为我推荐最佳行程","机场接送价格","我想预订行程","您想哪天出发？","有多少位客人？","您的酒店叫什么名字？","这是我们最佳的度假套餐：","在线"],
};
// Distinct from "voice unsupported": the browser has voice, the mic is blocked.
const MIC_DENIED: Record<string, string> = {
  en: 'Microphone permission was denied — please allow the microphone, or type your message.',
  de: 'Mikrofonzugriff wurde verweigert — bitte erlauben Sie das Mikrofon oder schreiben Sie Ihre Nachricht.',
  es: 'Permiso de micrófono denegado: permita el micrófono o escriba su mensaje.',
  fr: "Autorisation du microphone refusée — autorisez le microphone ou écrivez votre message.",
  it: 'Permesso microfono negato: consenti il microfono o scrivi il tuo messaggio.',
  pt: 'Permissão do microfone negada — permita o microfone ou escreva a sua mensagem.',
  nl: 'Microfoontoegang geweigerd — sta de microfoon toe of typ uw bericht.',
  ru: 'Доступ к микрофону запрещён — разрешите микрофон или напишите сообщение.',
  ar: 'تم رفض إذن الميكروفون — اسمح بالميكروفون أو اكتب رسالتك.',
  pl: 'Odmówiono dostępu do mikrofonu — zezwól na mikrofon lub napisz wiadomość.',
  tr: 'Mikrofon izni reddedildi — mikrofona izin verin veya mesajınızı yazın.',
  uk: 'Доступ до мікрофона заборонено — дозвольте мікрофон або напишіть повідомлення.',
  cs: 'Přístup k mikrofonu byl odepřen — povolte mikrofon, nebo napište zprávu.',
  sk: 'Prístup k mikrofónu bol odmietnutý — povoľte mikrofón, alebo napíšte správu.',
  hu: 'A mikrofonhozzáférés megtagadva — engedélyezze a mikrofont, vagy írja le üzenetét.',
  ro: 'Accesul la microfon a fost refuzat — permiteți microfonul sau scrieți mesajul.',
  bg: 'Достъпът до микрофона е отказан — разрешете микрофона или напишете съобщение.',
  sr: 'Pristup mikrofonu je odbijen — dozvolite mikrofon ili napišite poruku.',
  el: 'Η πρόσβαση στο μικρόφωνο απορρίφθηκε — επιτρέψτε το μικρόφωνο ή γράψτε το μήνυμά σας.',
  da: 'Mikrofonadgang blev afvist — tillad mikrofonen, eller skriv din besked.',
  sv: 'Mikrofonåtkomst nekades — tillåt mikrofonen eller skriv ditt meddelande.',
  no: 'Mikrofontilgang ble avvist — tillat mikrofonen, eller skriv meldingen din.',
  fi: 'Mikrofonin käyttö estettiin — salli mikrofoni tai kirjoita viestisi.',
  lt: 'Prieiga prie mikrofono atmesta — leiskite mikrofoną arba parašykite žinutę.',
  hi: 'माइक्रोफ़ोन की अनुमति अस्वीकार हुई — कृपया माइक्रोफ़ोन की अनुमति दें या संदेश लिखें।',
  id: 'Izin mikrofon ditolak — izinkan mikrofon, atau ketik pesan Anda.',
  ja: 'マイクの許可が拒否されました。マイクを許可するか、メッセージを入力してください。',
  kk: 'Микрофонға рұқсат берілмеді — микрофонды рұқсат етіңіз немесе хабарлама жазыңыз.',
  ko: '마이크 권한이 거부되었습니다. 마이크를 허용하거나 메시지를 입력하세요.',
  vi: 'Quyền micro bị từ chối — hãy cho phép micro hoặc nhập tin nhắn.',
  zh: '麦克风权限被拒绝——请允许使用麦克风，或打字留言。',
};
const stringsFor = (lang: string) => STR[lang] || STR.en;

const PAGES: Array<[string, string]> = [
  ['home', '/'], ['trips', '/#trips'], ['packages', '/#vip-packages'],
  ['transportation', '/transportation'], ['gallery', '/#gallery'],
  ['blog', '/blog'], ['about', '/about'], ['contact', '/contact'], ['faq', '/faq'],
];

const tokens = (s: string) => norm(s).split(' ').filter((w) => w.length > 2);
// Intent regexes run on raw text AND accent-stripped norm(q): accents
// (pl "poleć", fr "aéroport", cs "letiště") must not kill an intent.
const intentTest = (re: RegExp, q: string) => re.test(q) || re.test(norm(q));

// Multilingual concept keywords -> words used in the website data.
const CONCEPTS: Record<string, string[]> = {
  snorkel: ['snorkel', 'snorkeling', 'schnorcheln', 'esnorquel', 'снорклинг', 'سنوركل', 'snorkelen', 'šnorchlování', 'sznorkelezés', 'snorklare', 'šnorchlovanie', 'nardymas su vamzdeliu', 'snorkling', 'шнорхелинг', 'снорклінг', 'シュノーケリング', '浮潜', '스노클링', 'स्नॉर्कलिंग', 'σνόρκελινγκ', 'şnorkel'],
  diving: ['diving', 'dive', 'tauchen', 'buceo', 'plongee', 'дайвинг', 'غوص', 'duiken', 'potápění', 'nurkování', 'potápanie', 'nardymas', 'dykking', 'гмуркане', 'дайвінг', 'ダイビング', '潜水', '다이빙', 'गोताखोरी', 'κατάδυση', 'сүңгу'],
  safari: ['safari', 'desert', 'wuste', 'desierto', 'desert', 'пустыня', 'صحراء', 'woestijn', 'poušť', 'sivatag', 'quad', 'buggy', 'camel', 'kamel', 'púšť', 'dykuma', 'ørken', 'пустиня', 'ťava', 'kupra', 'сафарі', 'サファリ', '사파리', 'सफ़ारी', 'σαφάρι', '沙漠'],
  culture: ['culture', 'history', 'historical', 'pyramid', 'pyramiden', 'piramides', 'museum', 'temple', 'tempel', 'история', 'пирамиды', 'أهرامات', 'تاريخ', 'geschiedenis', 'historia', 'storia', 'história', 'pyramídy', 'istorija', 'piramides', 'historie', 'pyramider', 'история', 'пирамиди', 'храм'],
  cruise: ['cruise', 'nile', 'nil', 'crucero', 'croisiere', 'круиз', 'нил', 'رحلة نيلية', 'crociera', 'rejs'],
  island: ['island', 'insel', 'isla', 'ile', 'остров', 'جزيرة', 'eiland', 'ostrov', 'sziget', 'boat', 'boot', 'barco', 'bateau', 'yacht', 'sala', 'øy', 'остров', 'loď', 'valtis', 'båt', 'лодка'],
  beach: ['beach', 'strand', 'playa', 'plage', 'пляж', 'شاطئ', 'spiaggia', 'praia', 'pláž', 'part', 'papludimys', 'strand', 'плаж'],
  family: ['family', 'familie', 'familia', 'famille', 'семья', 'عائلة', 'gezin', 'rodzina', 'rodina', 'család', 'kids', 'children', 'kinder', 'ninos', 'enfants', 'дети', 'أطفال', 'rodina', 'deti', 'šeima', 'vaikai', 'familie', 'barn', 'семейство', 'деца'],
  romantic: ['romantic', 'romantisch', 'romantico', 'romantique', 'романтика', 'رومانسي', 'honeymoon', 'flitterwochen', 'luna de miel'],
  luxury: ['luxury', 'luxus', 'lujo', 'luxe', 'люкс', 'فاخر', 'vip', 'private', 'privat', 'privado', 'prive', 'частный', 'خاص'],
  cheap: ['cheap', 'budget', 'gunstig', 'barato', 'pas cher', 'дешево', 'бюджет', 'رخيص', 'goedkoop', 'tani', 'levný', 'olcsó', 'economico', 'lacný', 'pigus', 'billig', 'евтин', 'rozpočet', 'biudžetas', 'budsjett', 'бюджет'],
  adventure: ['adventure', 'abenteuer', 'aventura', 'aventure', 'приключения', 'مغامرة', 'avontuur', 'przygoda', 'dobrodružství'],
  relaxation: ['relax', 'relaxation', 'entspannung', 'relajacion', 'detente', 'отдых', 'استرخاء', 'ontspanning', 'relaks', 'spa', 'massage'],
  airport: ['airport', 'flughafen', 'aeropuerto', 'aeroport', 'аэропорт', 'مطار', 'luchthaven', 'lotnisko', 'letiště', 'reptér', 'transfer', 'transfert', 'трансфер', 'نقل', 'letisko', 'oro uostas', 'flyplass', 'летище', 'prevoz', 'pervežimas', 'транспорт'],
};
const expand = (q: string) => {
  const n = ' ' + norm(q) + ' ';
  const extra: string[] = [];
  for (const [concept, words] of Object.entries(CONCEPTS)) {
    if (words.some((w) => n.includes(' ' + norm(w)) || n.includes(norm(w)))) extra.push(concept);
  }
  return [...tokens(q), ...extra];
};

type Lead = { item?: string; price?: number; date?: string; guests?: number; hotel?: string };
type Msg = {
  id: number; role: 'user' | 'bot'; text: string; lang: string;
  trips?: any[]; links?: Array<{ label: string; href: string; primary?: boolean }>;
};

const parseGuests = (q: string) => {
  const m = q.match(/(\d{1,2})\s*(guests?|people|persons?|adults?|pax|gäste|gaste|huéspedes|huespedes|invités|invites|ospiti|hóspedes|hospedes|gasten|гостей|гости|ضيوف|أشخاص|gości|gosci|misafir|hostů|hostu|hostí|hosti|hostia|svečių|sveciu|svečiai|sveciai|vendég|vendeg|oaspeți|oaspeti|гости|gosti|επισκέπτες|gæster|gaester|gäster|gaster|gjester|vierasta|svečių|sveciu|मेहमान|tamu|ゲスト|қонақ|명|khách|人)/i)
    || q.match(/(?:for|für|fur|para|pour|per|voor|для|لـ|dla|için|icin|pro|számára|pentru|за|για|til|för|for|varten|dėl|del|के लिए|untuk|名|үшін|cho|位)\s*(\d{1,2})\b/i);
  const n = m ? Number(m[1]) : 0;
  return n >= 1 ? Math.min(20, n) : undefined; // guests bounded 1-20
};
const parseDate = (q: string) => {
  const iso = q.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];
  const dmy = q.match(/\b(\d{1,2})[./](\d{1,2})(?:[./](20\d{2}))?\b/);
  if (dmy) return `${dmy[1]}.${dmy[2]}${dmy[3] ? '.' + dmy[3] : ''}`;
  const months = ['january','february','march','april','may','june','july','august','september','october','november','december','januar','februar','märz','marz','mai','juni','juli','oktober','dezember','enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre','janvier','février','fevrier','mars','avril','juin','juillet','août','aout','septembre','octobre','novembre','décembre','decembre','gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre','января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря','januára','februára','marca','apríla','mája','júna','júla','augusta','septembra','októbra','novembra','decembra','sausio','vasario','kovo','balandžio','gegužės','birželio','liepos','rugpjūčio','rugsėjo','spalio','lapkričio','gruodžio','januar','februar','mars','april','mai','juni','juli','august','september','oktober','november','desember','януари','февруари','март','април','май','юни','юли','август','септември','октомври','ноември','декември','يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const n = q.toLowerCase();
  for (const mo of months) {
    const idx = n.indexOf(mo);
    if (idx >= 0) {
      const before = n.slice(Math.max(0, idx - 4), idx).match(/(\d{1,2})\s*$/);
      const after = n.slice(idx + mo.length, idx + mo.length + 6).match(/^\s*(\d{1,2})/);
      const day = before?.[1] || after?.[1] || '';
      return `${day ? day + ' ' : ''}${mo}`;
    }
  }
  const tomorrow = q.match(/tomorrow|morgen|mañana|manana|demain|domani|amanhã|amanha|завтра|غدًا|غدا|jutro|yarın|yarin|zítra|zitra|zajtra|holnap|mâine|maine|утре|сутра|αύριο|i morgen|imorgon|huomenna|rytoj|कल|besok|明日|ертең|내일|ngày mai|明天/i);
  if (tomorrow) return tomorrow[0];
  return undefined;
};
const parseHotel = (q: string) => {
  const m = q.match(/(?:hotel|hôtel|отель|فندق|hotelul|хотел|ξενοδοχείο|hotell|hotelli|viešbutis|होटल|ホテル|қонақүй|호텔|khách sạn|酒店)\s*[:\-]?\s+(.{2,60})$/i)
    || q.match(/(?:staying at|stay at|wohne im|alojado en|logé à|alloggio al|hospedado no|verblijf in|жив[уё]м? в|نقيم في|mieszkam w|kalıyorum|bydlím v|bývam v|byvam v|lakom|stau la|отседнали в|настанени в|apsistoję|apsistojau|boravim u|μένω στο|bor på|bor på|asun|apsistoję|रह रहे हैं|menginap di|滞在|тұрамын|숙박|ở tại|住在)\s+(.{2,60})$/i);
  return m ? m[1].replace(/[.!?]+$/, '').trim() : undefined;
};
const parseBudget = (q: string) => {
  const m = q.match(/(?:under|below|max|maximum|budget|up to|najviac|daugiausiai|maks|най-много|bis|unter|hasta|jusqu|fino a|até|ate|tot|до|حتى|do|en fazla|do|alatt|până la|pana la|до|μέχρι|op til|upp till|inntil|alle|iki|तक|hingga|まで|дейін|까지|dưới|以下)\s*€?\s*(\d{2,4})/i)
    || q.match(/€\s*(\d{2,4})/) || q.match(/(\d{2,4})\s*(€|eur|euro)/i);
  return m ? Number(m[1]) : undefined;
};

function scoreItem(item: any, words: string[]) {
  const hay = norm([item.title, item.category, item.location, item.description, item.from, item.to,
    ...(item.highlights || []), ...(item.included || []), ...(item.destinations || []), ...(item.privileges || []), item.tagline].filter(Boolean).join(' '));
  let score = 0;
  for (const w of words) {
    if (w.length < 3) continue;
    if (norm(item.title || '').includes(w)) score += 6;
    else if (norm(item.location || item.from || '').includes(w) || norm(item.to || '').includes(w)) score += 5;
    else if (norm(item.category || '').includes(w)) score += 4;
    else if (hay.includes(w)) score += 2;
  }
  if (item.hot) score += 1;
  return score;
}

const waLink = (text: string) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

export default function AIChat() {
  const app: any = useApp();
  const language: string = app?.language || 'en'; const isOpen: boolean = !!app?.isChatOpen; const onClose = () => app?.setIsChatOpen?.(false);
  const t = stringsFor(language);
  const rtl = language === 'ar';
  // Exact EUR price from the website data — never converted or rounded in RAM.
  const fmt = (eur: number) => `€${eur}`;
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [listening, setListeningState] = useState(false);
  const listeningRef = useRef(false);
  const recogCancelledRef = useRef(false);
  const setListening = (v: boolean) => { listeningRef.current = v; setListeningState(v); };
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const [lead, setLead] = useState<Lead>({});
  const [awaiting, setAwaiting] = useState<'date' | 'guests' | 'hotel' | null>(null);
  const [pages, setPages] = useState<string[]>(PAGES.map((p) => p[1]));
  const idRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recogRef = useRef<any>(null);
  const voiceModeRef = useRef(false);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const speakingRef = useRef<number | null>(null);
  const speakTokenRef = useRef(0);
  const leadRef = useRef<Lead>({});
  const leadLangRef = useRef<string | null>(null);
  const lastLangRef = useRef<string | null>(null); // conversation language for mic/TTS
  const recogTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const awaitingRef = useRef<typeof awaiting>(null);
  leadRef.current = lead;
  awaitingRef.current = awaiting;

  const ttsSupported = useMemo(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined',
    [],
  );
  const speechSupported = useMemo(
    () => typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition),
    [],
  );

  // Runtime knowledge refresh: sitemap + generated index, cached 12 hours.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const cached = JSON.parse(localStorage.getItem('ram-knowledge-cache') || 'null');
        if (cached && Date.now() - cached.ts < 12 * 60 * 60 * 1000 && Array.isArray(cached.pages)) {
          if (!cancelled && cached.pages.length) setPages(cached.pages);
          return;
        }
        const [indexRes, sitemapRes] = await Promise.allSettled([
          fetch('/ram-knowledge.json'), fetch('/sitemap.xml'),
        ]);
        let found: string[] = [];
        if (indexRes.status === 'fulfilled' && indexRes.value.ok) {
          const data = await indexRes.value.json();
          if (Array.isArray(data.pages)) found = data.pages.map((u: string) => { try { return new URL(u).pathname; } catch { return u; } });
        }
        if (sitemapRes.status === 'fulfilled' && sitemapRes.value.ok) {
          const xml = await sitemapRes.value.text();
          const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => { try { return new URL(m[1]).pathname; } catch { return m[1]; } });
          if (locs.length) found = [...new Set([...found, ...locs])];
        }
        if (found.length) {
          localStorage.setItem('ram-knowledge-cache', JSON.stringify({ ts: Date.now(), pages: found }));
          if (!cancelled) setPages(found);
        }
      } catch { /* offline: bundled website data still answers */ }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    setMessages((prev) =>
      prev.length <= 1
        ? [{ id: 0, role: 'bot', text: stringsFor(language)[1], lang: STR[language] ? language : 'en' }]
        : prev,
    );
  }, [language]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing, isOpen]);

  // Browsers load speech voices asynchronously: preload them and keep the
  // list fresh via voiceschanged, or the first Listen tap gets no voice.
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const tokenRef = speakTokenRef;
    const load = () => { voicesRef.current = synth.getVoices(); };
    load();
    synth.addEventListener?.('voiceschanged', load);
    return () => {
      synth.removeEventListener?.('voiceschanged', load);
      tokenRef.current++;
      synth.cancel();
      recogCancelledRef.current = true;
      try { recogRef.current?.stop(); } catch { /* already ended */ }
    };
  }, []);

  const setSpeaking = (id: number | null) => { speakingRef.current = id; setSpeakingId(id); };

  const speak = (msg: Msg) => {
    try {
      const synth = window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return;
      if (speakingRef.current === msg.id) { speakTokenRef.current++; synth.cancel(); setSpeaking(null); return; }
      const token = ++speakTokenRef.current;
      synth.cancel();
      const locale = LOCALES[msg.lang] || 'en-US';
      // Chunk long answers: Chrome cuts a single utterance after ~15s.
      const chunks = chunkSpeechText(msg.text);
      if (!chunks.length) return;
      const start = () => {
        if (token !== speakTokenRef.current) return;
        const voices = voicesRef.current.length ? voicesRef.current : synth.getVoices();
        // A loaded voice list with no voice for this language would speak in
        // the wrong voice (gibberish): say so in text instead. An empty list
        // means voices are still loading, so utter.lang gets its chance.
        if (voices.length && !hasVoiceFor(voices, msg.lang, locale)) {
          voiceModeRef.current = false;
          setSpeaking(null);
          setMessages((prev) => prev.some((m) => m.id === msg.id + 0.5)
            ? prev
            : [...prev, { id: msg.id + 0.5, role: 'bot' as const, text: stringsFor(msg.lang)[13], lang: msg.lang }]);
          return;
        }
        const voice = pickVoice(voices, msg.lang, locale);
        setSpeaking(msg.id);
        chunks.forEach((chunk, i) => {
          const utter = new SpeechSynthesisUtterance(chunk);
          utter.lang = locale;
          utter.rate = 0.98;
          if (voice) utter.voice = voice as SpeechSynthesisVoice;
          if (i === chunks.length - 1) {
            utter.onend = () => { if (token === speakTokenRef.current) setSpeaking(null); };
          }
          // Only the last chunk ends the speaking state; an interrupted
          // middle chunk must not clear it while later chunks still play.
          if (i === chunks.length - 1) {
            utter.onerror = () => { if (token === speakTokenRef.current) setSpeaking(null); };
          }
          synth.speak(utter);
        });
      };
      const loaded = synth.getVoices();
      if (loaded.length) { voicesRef.current = loaded; start(); return; }
      // No voices yet: wait for voiceschanged once, with a 1s fallback so
      // speech still starts (utter.lang alone) if the event never fires.
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        synth.removeEventListener?.('voiceschanged', finish);
        voicesRef.current = synth.getVoices();
        start();
      };
      synth.addEventListener?.('voiceschanged', finish);
      setTimeout(finish, 1000);
    } catch { setSpeaking(null); }
  };
  const pushBot = (text: string, lang: string, extra?: Partial<Msg>) => {
    const msg: Msg = { id: idRef.current++, role: 'bot', text, lang, ...extra };
    setMessages((p) => [...p, msg]);
    if (voiceModeRef.current) setTimeout(() => speak(msg), 60);
    return msg;
  };

  const leadSummary = (l: Lead, s: string[]) =>
    [l.item, l.date ? `${s[17]}: ${l.date}` : '', l.guests ? `${s[18]}: ${l.guests}` : '',
     l.hotel ? `${s[19]}: ${l.hotel}` : '',
     l.price && l.guests ? `${s[16]}: ${fmt(l.price * l.guests)} (${fmt(l.price)} ${s[8]})` : '']
      .filter(Boolean).join('\n');

  const askNextLead = (l: Lead, s: string[], lang: string, prefix = '') => {
    leadLangRef.current = lang;
    if (!l.date) { setAwaiting('date'); pushBot(`${prefix}${s[24]}`, lang); return; }
    if (!l.guests) { setAwaiting('guests'); pushBot(`${prefix}${s[25]}`, lang); return; }
    if (!l.hotel) { setAwaiting('hotel'); pushBot(`${prefix}${s[26]}`, lang); return; }
    setAwaiting(null);
    const summary = leadSummary(l, s);
    pushBot(`${prefix}${s[6]}\n\n${summary}`, lang, {
      links: [{ label: s[3], href: waLink(`RAM / KEMET\n${summary}`), primary: true }],
    });
  };

  const answer = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    // Mid lead-flow, keep RAM's questions in the conversation language even
    // if a hotel name scores as another language.
    const lang = awaitingRef.current && leadLangRef.current ? leadLangRef.current : detectLanguage(q, language);
    const s = stringsFor(lang);
    const words = expand(q);
    const n = ' ' + norm(q) + ' ';
    const current: Lead = { ...leadRef.current };
    const parsedDate = parseDate(q);
    const parsedGuests = parseGuests(q);
    const parsedHotel = parseHotel(q);
    if (parsedDate) current.date = parsedDate;
    if (parsedGuests) current.guests = parsedGuests;
    if (parsedHotel) current.hotel = parsedHotel;

    // Lead capture: the guest is answering RAM's date / guests / hotel question.
    if (awaitingRef.current) {
      const field = awaitingRef.current;
      if (field === 'date' && !current.date) current.date = q;
      if (field === 'guests' && !current.guests) {
        const num = q.match(/\d{1,2}/);
        if (num && Number(num[0]) >= 1) current.guests = Math.min(20, Number(num[0]));
      }
      if (field === 'hotel' && !current.hotel) current.hotel = q;
      setLead(current);
      askNextLead(current, s, lang);
      return;
    }

    const wantsTransport = intentTest(/transport|transfer|airport|flughafen|aeropuerto|aeroport|трансфер|аэропорт|مطار|نقل|luchthaven|lotnisko|letiste|letisko|reptér|aeroport|летище|oro uostas|flyplass|aerodrom|prevoz|pervezimas|αεροδρόμιο|αεροδρομ|μεταφορά|lufthavn|flygplats|flyplass|lentokenttä|oro uostas|oro uost|pervež|pervez|aéroport|letišt|letist|letisk|аеропорт|lotnisk|एयरपोर्ट|bandara|空港|әуежай|공항|sân bay|机场|taxi|bus|car hire|private car/i, q);
    const wantsPackage = intentTest(/package|paket|paquete|forfait|pacchetto|pacote|pakket|пакет|باقة|pakiet|paket|balíček|balicek|csomag|pachet|пакет|πακέτο|pakke|paket|paketti|paketas|feriepakke|atostogu paketas|पैकेज|paket|パッケージ|пакет|패키지|gói|套餐|holiday|urlaub|vacaciones|vacances|vacanza|ferias|vakantie|отпуск|عطلة|wakacje|tatil|dovolená|nyaralás|vacanță|почивка|odmor|διακοπές|ferie|semester|ferie|loma|atostogos|छुट्टी|liburan|休暇|демалыс|휴가|kỳ nghỉ|假期/i, q);
    const wantsBook = intentTest(/book|reserve|reserv|buchen|reservar|réserver|reserver|prenot|reservar|boeken|забронир|бронь|احجز|حجز|rezerw|rezervasyon|rezervovat|rezervovať|rezervuoti|bestill|foglal|rezerv|резервир|rezerviš|želim|zelim|κράτηση|booke|boka|bestill|varaa|varata|varaan|rezervuoti|заброню|κλείσ|κρατήσ|बुक|pesan|memesan|予約|брондау|бронда|예약|đặt|预订/i, q);
    const wantsPrice = intentTest(/price|cost|how much|preis|kosten|wie viel|precio|cuanto|cuánto|prix|combien|prezzo|prezzi|quanto|custa|quanto custa|prijs|hoeveel|цена|цены|цену|сколько|стоит|سعر|كم|cena|ile|fiyat|ne kadar|cena|kolik|koľko|kolko|ár|mennyibe|preț|pret|cât|cat|цена|цени|колко|cena|cene|koliko|kaina|kainos|kiek|hvor mye|τιμή|πόσο|pris|hvor meget|pris|hur mycket|pris|hvor mye|hinta|paljonko|kaina|kiek|कीमत|कितना|harga|berapa|料金|いくら|баға|қанша|가격|얼마|giá|bao nhiêu|价格|多少钱|preços|preco|prijzen|ceny|cenę|ціни|ціна|скільки|τιμ|أسعار|السعر/i, q);
    const budget = parseBudget(q);

    if (wantsTransport) {
      const ranked = transportList
        .map((item) => ({ item, score: scoreItem(item, words) }))
        .sort((a, b) => b.score - a.score);
      // Generic "airport transfer" matches no place: show airport routes,
      // not whatever routes happen to be first in the data.
      const airportRoutes = ranked.filter((r) => /airport/i.test(`${r.item.from} ${r.item.to}`));
      const best = (ranked[0]?.score > 0
        ? ranked.filter((r) => r.score > 0)
        : airportRoutes.length ? airportRoutes : ranked).slice(0, 4);
      const lines = best.map(({ item }) => transportLine(item));
      const first = best[0]?.item;
      if (first) { current.item = `${first.from} → ${first.to}`; setLead(current); }
      pushBot(`${s[10]}\n${lines.join('\n')}\n\n${s[5]}`, lang, {
        links: [
          { label: s[3], href: waLink(`RAM / KEMET\n${current.item || 'Transportation'}\n${leadSummary(current, s)}`), primary: true },
          { label: s[4], href: '/transportation' },
        ],
      });
      return;
    }

    if (wantsPackage) {
      const ranked = packagesList
        .map((item) => ({ item, score: scoreItem(item, words) + (budget && item.pricePerPerson <= budget ? 3 : 0) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);
      const lines = ranked.map(({ item }) =>
        `• ${localizedPackageSummary(item, lang, { from: s[7], perPerson: s[8], formatPrice: fmt })}`);
      const first = ranked[0]?.item;
      if (first) { current.item = first.title; current.price = first.pricePerPerson || first.price; setLead(current); }
      pushBot(`${s[27]}\n${lines.join('\n')}\n\n${s[5]}`, lang, {
        links: [
          { label: s[3], href: waLink(`RAM / KEMET\n${leadSummary(current, s)}`), primary: true },
          { label: s[4], href: '/#vip-packages' },
        ],
      });
      return;
    }

    if (wantsBook && current.item && (parsedDate || parsedGuests || parsedHotel)) { setLead(current); askNextLead(current, s, lang); return; } // Trip search over the full website trip data.
    let ranked = (trips as any[])
      .map((item) => ({ item, score: scoreItem(item, words) }))
      .sort((a, b) => b.score - a.score || (a.item.price || 0) - (b.item.price || 0));
    if (budget) {
      const within = ranked.filter((r) => r.item.price <= budget);
      if (within.length) ranked = within;
    }
    const matched = ranked.filter((r) => r.score > 1.5);
    const isCheapAsk = words.includes('cheap') || intentTest(/best price|cheapest|lowest|günstig|gunstig|barato|pas cher|дешев|أرخص|goedkoop|najtań|nejlevn|najlacn|legolcsó|cel mai ieftin|най-евтин|najjeftin|pigiausi|billigste|φθην|billig|billigast|billigst|halvin|pigiausi|सस्ता|termurah|最安|ең арзан|가장 저렴|rẻ nhất|最便宜/i, q);
    let chosen = matched.slice(0, 3).map((r) => r.item);
    if (!chosen.length && (wantsPrice || isCheapAsk)) {
      chosen = [...(trips as any[])].sort((a, b) => a.price - b.price).slice(0, 3);
    }
    if (!chosen.length && intentTest(/best|recommend|top|popular|beliebt|empfehl|recom|conseil|consigl|aanbevel|рекоменд|أفضل|رشح|polec|öner|doporuč|odporúč|odporuc|ajánl|recomand|препоръч|preporuč|προτείν|anbefal|rekommender|suosit|rekomendu|rekomenduokite|सिफ़ारिश|सुझा|rekomendasi|おすすめ|ұсын|추천|gợi ý|推荐|посоветуйте|лучш|poleć|najlepsz|порадьте|найкращ|beveel/i, q)) {
      chosen = [...(trips as any[])].sort((a, b) => Number(b.hot || false) - Number(a.hot || false) || (a.price || 0) - (b.price || 0)).slice(0, 3);
    }

    if (chosen.length) {
      const top = chosen[0];
      current.item = top.title;
      current.price = top.price;
      setLead(current);
      const summary = localizedTripSummary(top, lang, { from: s[7], perPerson: s[8], formatPrice: fmt });
      const detail = lang === 'en' && top.description && !wantsPrice && !budget
        ? `${summary}\n${top.description}`
        : `${summary}${current.guests ? ` · ${s[16]}: ${fmt(top.price * current.guests)}` : ''}`;
      pushBot(`${s[9]}\n${detail}\n\n${s[5]}`, lang, {
        trips: chosen,
        links: [{ label: s[3], href: waLink(`RAM / KEMET\n${leadSummary(current, s)}`), primary: true }],
      });
      // In voice mode let the recommendation finish speaking before the
      // date question cancels it mid-sentence.
      if (wantsBook) setTimeout(() => askNextLead(current, s, lang), voiceModeRef.current ? 6000 : 500);
      return;
    }

    // Page / contact questions, answered from the site map knowledge.
    const pageHit = PAGES.find(([key]) => n.includes(' ' + key)) ||
      (pages.some((p) => p.includes('contact')) && intentTest(/contact|kontakt|contacto|контакт|تواصل|iletişim|kapcsolat|επικοινωνία|yhteys|kontaktai|kontaktai|kontakt|контакт|संपर्क|kontak|連絡|байланыс|연락|liên hệ|联系/i, q) ? PAGES[7] : undefined);
    if (pageHit) {
      pushBot(`${frameFor(lang)?.openPage || s[4]}: kemetvacation.com${pageHit[1]}`, lang, {
        links: [
          { label: s[4], href: pageHit[1] },
          { label: s[3], href: waLink('RAM / KEMET'), primary: true },
        ],
      });
      return;
    }

    if (wantsBook) { setLead(current); askNextLead(current, s, lang); return; }
    pushBot(s[11], lang, {
      links: [{ label: s[3], href: waLink(`RAM / KEMET\n${q}`), primary: true }],
    });
  };

  const send = (text?: string, fromVoice = false) => {
    const value = (text ?? input).trim();
    if (!value) return;
    if (!fromVoice) voiceModeRef.current = false; // typed = no auto-speak
    setInput('');
    const detected = detectLanguage(value, language);
    if (!awaitingRef.current) lastLangRef.current = detected;
    setMessages((p) => [...p, { id: idRef.current++, role: 'user', text: value, lang: detected }]);
    setTyping(true);
    setTimeout(() => { setTyping(false); answer(value); }, 450);
  };

  const stopVoice = () => {
    recogCancelledRef.current = true; // a late final transcript must not send
    if (recogTimerRef.current) { clearTimeout(recogTimerRef.current); recogTimerRef.current = null; }
    try { recogRef.current?.stop(); } catch { /* already ended */ }
    setListening(false);
  };

  const startVoice = () => {
    if (listeningRef.current) return; // double-tap guard: never run two recognizers
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Ctor) { voiceModeRef.current = false; const micLang = lastLangRef.current || language; pushBot(stringsFor(micLang)[13], STR[micLang] ? micLang : 'en'); return; }
    try {
      const recog = new Ctor();
      recogRef.current = recog;
      // Follow the conversation language, not only the site language: a
      // guest writing German on the English site is heard in German.
      recog.lang = recognitionLocale(lastLangRef.current, language);
      recog.interimResults = true;
      recog.continuous = false;
      recog.maxAlternatives = 1;
      voiceModeRef.current = true;
      recogCancelledRef.current = false;
      let sentFinal = false; // duplicate guard: repeated final events send once
      // Stuck-mic guard: no result and no end event within 15s -> reset, so
      // the mic button never stays red forever.
      recogTimerRef.current = setTimeout(() => {
        if (!sentFinal) { voiceModeRef.current = false; stopVoice(); }
      }, 15000);
      recog.onresult = (event: any) => {
        if (recogCancelledRef.current) return;
        let transcript = '';
        let final = false;
        for (const result of event.results) {
          transcript += result[0].transcript;
          if (result.isFinal) final = true;
        }
        setInput(transcript);
        if (final && transcript.trim() && !sentFinal) {
          sentFinal = true;
          if (recogTimerRef.current) { clearTimeout(recogTimerRef.current); recogTimerRef.current = null; }
          setListening(false);
          try { recog.stop(); } catch { /* already ended */ }
          send(transcript, true);
        }
      };
      recog.onerror = (event: { error?: string }) => {
        if (recogTimerRef.current) { clearTimeout(recogTimerRef.current); recogTimerRef.current = null; }
        setListening(false);
        if (isMicDeniedError(event?.error)) {
          voiceModeRef.current = false;
          const micLang = lastLangRef.current || language;
          pushBot(MIC_DENIED[micLang] || MIC_DENIED.en, micLang);
        } else if (!isIgnorableSpeechError(event?.error)) {
          voiceModeRef.current = false;
          const micLang = lastLangRef.current || language;
          pushBot(stringsFor(micLang)[13], STR[micLang] ? micLang : 'en');
        } else {
          voiceModeRef.current = false;
        }
      };
      recog.onend = () => {
        if (recogTimerRef.current) { clearTimeout(recogTimerRef.current); recogTimerRef.current = null; }
        setListening(false);
      };
      setListening(true);
      recog.start();
    } catch {
      voiceModeRef.current = false;
      setListening(false);
      const micLang = lastLangRef.current || language;
      pushBot(stringsFor(micLang)[13], STR[micLang] ? micLang : 'en');
    }
  };

  if (!isOpen) return null;
  const quick = [t[20], t[21], t[22], t[23]];

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="fixed bottom-24 end-4 z-[90] flex h-[min(640px,calc(100dvh-7rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-amber-400/40 bg-[#0b0b10] text-white shadow-2xl shadow-black/60">
      <div className="flex items-center gap-3 border-b border-amber-400/20 bg-gradient-to-r from-black via-[#171207] to-black px-4 py-3">
        <img src="/logo.webp" alt="RAM" className="h-12 w-12 shrink-0 rounded-full border border-amber-400/60 bg-black object-contain p-1" />
        <div className="min-w-0 flex-1">
          <div className="text-lg font-bold tracking-[0.2em] text-amber-300">RAM</div>
          <div className="truncate text-xs text-white/70">{t[0]} · <span className="text-emerald-400">● {t[28]}</span></div>
        </div>
        <button type="button" onClick={() => { speakTokenRef.current++; window.speechSynthesis?.cancel(); setSpeaking(null); stopVoice(); onClose(); }} aria-label="RAM" className="rounded-full p-2 text-white/70 transition hover:bg-white/10 hover:text-white">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.map((msg) => (
          <div key={msg.id} className={msg.role === 'user' ? 'flex justify-end' : 'flex items-start gap-2'}>
            {msg.role === 'bot' && (
              <img src="/logo.webp" alt="RAM" className="mt-1 h-8 w-8 shrink-0 rounded-full border border-amber-400/50 bg-black object-contain p-0.5" />
            )}
            <div dir={msg.lang === 'ar' ? 'rtl' : 'ltr'} lang={LOCALES[msg.lang] || msg.lang} className={msg.role === 'user'
              ? 'max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-amber-400 px-3.5 py-2.5 text-sm font-medium text-black'
              : 'max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-white/10 px-3.5 py-2.5 text-sm leading-relaxed text-white'}>
              {msg.text}
              {msg.trips?.map((trip: any) => (
                <div key={trip.id} className="mt-3 overflow-hidden rounded-xl bg-black/50">
                  {trip.image && <img src={trip.image} alt={trip.title} className="h-28 w-full object-cover" loading="lazy" />}
                  <div className="p-3">
                    <div className="font-semibold text-amber-200">{trip.title}</div>
                    <div className="mt-1 text-xs text-white/70">{localizeDuration(trip.duration, msg.lang)} · {trip.location}</div>
                    <div className="mt-1 text-sm font-bold text-amber-300">{stringsFor(msg.lang)[7]} {fmt(trip.price)} <span className="text-xs font-normal text-white/60">{stringsFor(msg.lang)[8]}</span></div>
                    <div className="mt-2 flex gap-2">
                      <Link to={`/trip/${trip.id}`} onClick={onClose} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20">{stringsFor(msg.lang)[4]}</Link>
                      <a href={waLink(`RAM / KEMET\n${trip.title} · ${fmt(trip.price)} ${stringsFor(msg.lang)[8]}`)} target="_blank" rel="noreferrer" className="rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-400">{stringsFor(msg.lang)[3]}</a>
                    </div>
                  </div>
                </div>
              ))}
              {!!msg.links?.length && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {msg.links.map((link) => link.href.startsWith('http') ? (
                    <a key={link.label + link.href} href={link.href} target="_blank" rel="noreferrer"
                      className={link.primary
                        ? 'rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-400'
                        : 'rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20'}>{link.label}</a>
                  ) : (
                    <Link key={link.label + link.href} to={link.href} onClick={onClose}
                      className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20">{link.label}</Link>
                  ))}
                </div>
              )}
              {msg.role === 'bot' && ttsSupported && (
                <button type="button" onClick={() => speak(msg)} aria-label={speakingId === msg.id ? stringsFor(msg.lang)[15] : stringsFor(msg.lang)[14]}
                  className="mt-2 flex items-center gap-1 text-xs text-amber-300/90 transition hover:text-amber-200">
                  {speakingId === msg.id ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  {speakingId === msg.id ? stringsFor(msg.lang)[15] : stringsFor(msg.lang)[14]}
                </button>
              )}
            </div>
          </div>
        ))}
        {typing && <div className="ps-10 text-sm text-amber-300">RAM …</div>}
        {listening && <div className="ps-10 text-sm text-emerald-400">🎙 {t[12]}</div>}
      </div>

      <div className="flex gap-2 overflow-x-auto px-4 pb-2">
        {quick.map((label) => (
          <button key={label} type="button" onClick={() => send(label)}
            className="shrink-0 rounded-full border border-amber-400/40 px-3 py-1.5 text-xs text-amber-200 transition hover:bg-amber-400 hover:text-black">
            {label}
          </button>
        ))}
      </div>

      <form className="flex items-center gap-2 border-t border-white/10 p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <button type="button" onClick={listening ? stopVoice : startVoice} aria-pressed={listening}
          aria-label={speechSupported ? t[12] : t[13]} title={speechSupported ? t[12] : t[13]}
          className={listening
            ? 'shrink-0 rounded-full bg-red-500 p-3 text-white'
            : 'shrink-0 rounded-full bg-white/10 p-3 text-amber-300 transition hover:bg-white/20'}>
          {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t[2]}
          className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-3 text-sm text-white outline-none placeholder:text-white/40 focus:ring-2 focus:ring-amber-400/60" />
        <button type="submit" aria-label="RAM" className="shrink-0 rounded-full bg-amber-400 p-3 text-black transition hover:bg-amber-300">
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
