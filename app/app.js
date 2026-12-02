/* Grannmat — clickable prototype. Vanilla JS + GSAP. Swedish first, English second. */
(() => {
'use strict';

/* ------------------------------------------------------------------ utils */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dur = (s) => (RM ? 0.15 : s);
const haptic = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const store = {
  get(k, d) { try { const v = localStorage.getItem('gm.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('gm.' + k, JSON.stringify(v)); } catch (e) {} },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rubber = (over, dim, c = 0.55) => (over * dim * c) / (dim + c * Math.abs(over));
const project = (v, d = 0.99) => (v / 1000) * d / (1 - d);

/** Critically-ish damped spring that starts from the live value and carries velocity. */
function spring({ from, to, velocity = 0, stiffness = 260, damping = 28, onUpdate, onComplete }) {
  if (RM) { onUpdate(to); onComplete && onComplete(); return { stop() {} }; }
  let x = from, v = velocity, last = performance.now(), id, alive = true;
  const step = (now) => {
    if (!alive) return;
    const dt = Math.min(0.032, (now - last) / 1000); last = now;
    for (let i = 0; i < 4; i++) { const h = dt / 4; const a = -stiffness * (x - to) - damping * v; v += a * h; x += v * h; }
    if (Math.abs(v) < 4 && Math.abs(x - to) < 0.4) { onUpdate(to); alive = false; onComplete && onComplete(); return; }
    onUpdate(x); id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return { stop() { alive = false; cancelAnimationFrame(id); } };
}

/* velocity tracker */
function tracker() {
  const h = [];
  return {
    add(x, y) { h.push({ x, y, t: performance.now() }); if (h.length > 6) h.shift(); },
    v() {
      const n = h.length; if (n < 2) return { x: 0, y: 0 };
      const a = h.find(p => h[n - 1].t - p.t < 90) || h[0], b = h[n - 1];
      const dt = Math.max(0.008, (b.t - a.t) / 1000);
      return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
    },
  };
}

/* ------------------------------------------------------------------ icons */
const P = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  life: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m5.6 5.6 3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  chev: '<path d="m9 18 6-6-6-6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  flip: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 15h18"/>',
  replay: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/>',
  key: '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 11h.01M11 11h.01M15 11h.01M8 15h8"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  warn: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14z"/><path d="M5 19 13 11"/>',
  locate: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>',
  hide: '<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a15.6 15.6 0 0 1-2.6 3.1M6.6 6.6C4.3 8.1 3 12 3 12s4 6 9 6c1.6 0 3-.4 4.3-1"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  minus: '<path d="M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
};
const ic = (n, s = 22, w = 1.75, fill = false) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const logo = (s = 28, c = '#FBF6EC', bg = '#C2352F') =>
  `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="27" r="13" fill="none" stroke="${c}" stroke-width="3.6"/><path d="M13 19.5 24 9l11 10.5" fill="none" stroke="${bg}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 19.5 24 9l11 10.5" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="27" r="3.2" fill="${c}"/></svg>`;

/* ------------------------------------------------------------------ i18n */
const T = {
  sv: {
    lead: 'Hemlagad mat från grannar – och mat som räddas i stället för att slängas. En webbapp som känns som en iPhone-app.',
    hint: 'Prova: dra i listan, håll in den röda tallriken, svep tallriken uppåt, svep ett kort åt sidan, svep från vänsterkanten för att gå tillbaka.',
    kbd: 'Kortkommandon', k_search: 'Sök', k_back: 'Tillbaka / stäng', k_tabs: 'Flikar', k_sell: 'Sälj mat', k_lang: 'Svenska / English', k_theme: 'Ljust / mörkt', k_sheet: 'Lista upp / ner', k_help: 'Visa kortkommandon',
    t_home: 'Upptäck', t_rada: 'Rädda', t_act: 'Aktivitet', t_prof: 'Profil', sell: 'Sälj',
    searchPh: 'Sök rätter, grannar…', near: (n) => `${n} rätter nära dig`, map: 'Karta',
    f_all: 'Allt', f_rada: 'Rädda maten', f_vegan: 'Vegansk', f_halal: 'Halal', f_gf: 'Glutenfri', f_cheap: 'Under 60 kr', f_near: 'Inom 500 m',
    free: 'Gratis', left: (n) => `${n} kvar`, portions: (n) => `${n} portioner`, kr: (p) => `${p} kr`,
    ends: 'Slutar om', pickup: 'Hämtning', remaining: 'Kvar', distance: 'Avstånd', priceL: 'Pris',
    about: 'Om rätten', allergens: 'Allergener', noAllergens: 'Inga av de 14 vanliga allergenerna', reviews: 'Omdömen', showAll: (n) => `Visa alla ${n}`,
    allergyNote: 'Har du allergi? Fråga säljaren innan du beställer. Säljaren ansvarar för att uppgifterna stämmer.',
    addrNote: 'Exakt adress visas när säljaren bekräftat din beställning. Innan dess ser du bara området.',
    verified: 'BankID-verifierad', profile: 'Visa profil', verifiedBuy: 'Verifierat köp',
    addCart: 'Lägg i korg', reserve: 'Reservera', toCheckout: 'Till kassan', inCart: 'i korgen',
    yourOrder: 'Din beställning', payWith: 'Betalning', swish: 'Swish', card: 'Kort', soon: 'Snart',
    allergyOk: 'Jag har läst allergeninformationen och kontaktar säljaren vid frågor.',
    pay: (p) => `Betala ${p} kr med Swish`, reserveFree: 'Reservera – gratis', total: 'Totalt',
    swishWait: 'Öppna Swish och godkänn betalningen', swishTitle: 'Väntar på Swish…', paid: 'Klart!',
    ordered: 'Beställningen är skickad', confirmed: (n) => `${n} bekräftade din beställning`,
    live: (n, t) => `Hämta hos ${n} · ${t}`,
    follow: 'Följ grannen', following: 'Följer', sold: 'portioner sålda', saved: 'måltider räddade', since: 'medlem sedan',
    dishes: 'Rätter just nu', member: 'Medlem sedan',
    radaTitle: 'Rädda maten', radaSub: 'Överbliven mat från grannar – billigt eller gratis, innan den slängs.',
    impact: (n) => `måltider räddade i Möllevången den här veckan`, co2: (k) => `≈ ${k} kg CO₂e sparat`,
    actTitle: 'Aktivitet', actSub: 'Dina beställningar och hämtningar.', active: 'Pågående', past: 'Tidigare',
    st: ['Beställd', 'Bekräftad', 'Klar att hämta', 'Hämtad'], code: 'Hämtkod', chat: 'Chatta', markPicked: 'Jag har hämtat',
    noOrders: 'Inga beställningar än. Din granne lagar säkert något gott i kväll.',
    rate: 'Hur var maten?', rateSub: (n) => `Ditt omdöme hjälper andra grannar. Bara verifierade köp kan betygsätta ${n}.`,
    rTags: ['Supergott', 'Bra portion', 'Snyggt förpackat', 'Punktlig', 'Som hemma'], rPh: 'Berätta gärna mer (valfritt)', sendReview: 'Skicka omdöme', thanks: 'Tack! Ditt omdöme är publicerat.',
    profTitle: 'Profil', you: 'Du', area: 'Möllevången, Malmö', verify: 'Verifiera med BankID', verifiedYou: 'Verifierad med BankID',
    settings: 'Inställningar', lang: 'Språk', theme: 'Utseende', auto: 'Auto', light: 'Ljust', dark: 'Mörkt', simple: 'Enkel navigering', simpleSub: 'Vanlig flikrad utan gester',
    replay: 'Visa introduktionen igen', shortcuts: 'Kortkommandon', aboutApp: 'Om prototypen', aboutTxt: 'Exempelbilder är AI-genererade (Higgsfield). Riktiga annonser visar bara säljarens egna foton.',
    yourImpact: 'Din påverkan', mealsSaved: 'räddade', bought: 'köpta', sells: 'sålda',
    camHint: 'Fota rätten i dagsljus – hela tallriken i bild', sellTitle: 'Ny annons', title: 'Vad har du lagat?', titlePh: 't.ex. Kycklinggryta med ris',
    descL: 'Beskrivning', descPh: 'Ingredienser, hur den värms, storlek på portion…', radaToggle: 'Rädda maten', radaToggleSub: 'Överskott som annars slängs – visas i Rädda-flödet',
    price: 'Pris per portion', portionsL: 'Portioner', pickupL: 'Hämtningstid', slots: ['Idag 17–19', 'Idag 19–21', 'Imorgon 12–14'],
    allergensL: 'Innehåller (EU:s 14 allergener)', publish: 'Publicera', published: 'Din rätt är publicerad!', foodNote: 'Du ansvarar för att maten hanteras säkert. Säljer du ofta kan du behöva registrera dig hos kommunen (Livsmedelsverket).',
    onb: [
      ['Middag från grannen', 'Hemlagad mat från folk i ditt kvarter. Riktiga människor, riktiga betyg.'],
      ['Rädda maten', 'Har du lagat för mycket? Sälj eller ge bort det – i stället för att slänga det.'],
      ['Området, inte adressen', 'Vi visar bara ungefär var du bor. Exakt adress delas först när en beställning är bekräftad.'],
    ],
    next: 'Fortsätt', start: 'Visa mat nära mig', skip: 'Hoppa över',
    saved_t: 'Sparad i favoriter', hidden_t: 'Dold – du ser den inte igen', chatSoon: 'Chatten kommer i nästa version', qrSoon: 'QR-skanning öppnas här', areaSoon: 'Byt område – kommer snart',
    save: 'Spara', hide: 'Dölj', exampleImg: 'Exempelbild',
    r_sell: 'Sälj', r_rada: 'Rädda', r_search: 'Sök', r_qr: 'Skanna',
  },
  en: {
    lead: 'Home-cooked food from neighbours – and food rescued instead of thrown away. A web app that feels like an iPhone app.',
    hint: 'Try: drag the list, press and hold the red plate, swipe the plate up, swipe a card sideways, swipe from the left edge to go back.',
    kbd: 'Keyboard shortcuts', k_search: 'Search', k_back: 'Back / close', k_tabs: 'Tabs', k_sell: 'Sell food', k_lang: 'Svenska / English', k_theme: 'Light / dark', k_sheet: 'List up / down', k_help: 'Show shortcuts',
    t_home: 'Discover', t_rada: 'Rescue', t_act: 'Activity', t_prof: 'Profile', sell: 'Sell',
    searchPh: 'Search dishes, neighbours…', near: (n) => `${n} dishes near you`, map: 'Map',
    f_all: 'All', f_rada: 'Rescue food', f_vegan: 'Vegan', f_halal: 'Halal', f_gf: 'Gluten-free', f_cheap: 'Under 60 kr', f_near: 'Within 500 m',
    free: 'Free', left: (n) => `${n} left`, portions: (n) => `${n} portions`, kr: (p) => `${p} kr`,
    ends: 'Ends in', pickup: 'Pickup', remaining: 'Left', distance: 'Distance', priceL: 'Price',
    about: 'About the dish', allergens: 'Allergens', noAllergens: 'None of the 14 common allergens', reviews: 'Reviews', showAll: (n) => `Show all ${n}`,
    allergyNote: 'Have an allergy? Ask the seller before ordering. The seller is responsible for this information.',
    addrNote: 'The exact address appears once the seller confirms your order. Until then you only see the area.',
    verified: 'BankID verified', profile: 'View profile', verifiedBuy: 'Verified purchase',
    addCart: 'Add to bag', reserve: 'Reserve', toCheckout: 'Checkout', inCart: 'in bag',
    yourOrder: 'Your order', payWith: 'Payment', swish: 'Swish', card: 'Card', soon: 'Soon',
    allergyOk: 'I have read the allergen information and will contact the seller with questions.',
    pay: (p) => `Pay ${p} kr with Swish`, reserveFree: 'Reserve – free', total: 'Total',
    swishWait: 'Open Swish and approve the payment', swishTitle: 'Waiting for Swish…', paid: 'Done!',
    ordered: 'Your order is sent', confirmed: (n) => `${n} confirmed your order`,
    live: (n, t) => `Pick up at ${n}'s · ${t}`,
    follow: 'Follow neighbour', following: 'Following', sold: 'portions sold', saved: 'meals rescued', since: 'member since',
    dishes: 'Dishes right now', member: 'Member since',
    radaTitle: 'Rescue food', radaSub: 'Leftover food from neighbours – cheap or free, before it is thrown away.',
    impact: (n) => `meals rescued in Möllevången this week`, co2: (k) => `≈ ${k} kg CO₂e saved`,
    actTitle: 'Activity', actSub: 'Your orders and pickups.', active: 'In progress', past: 'Earlier',
    st: ['Ordered', 'Confirmed', 'Ready for pickup', 'Picked up'], code: 'Pickup code', chat: 'Chat', markPicked: 'I picked it up',
    noOrders: 'No orders yet. Your neighbour is surely cooking something good tonight.',
    rate: 'How was the food?', rateSub: (n) => `Your review helps other neighbours. Only verified purchases can rate ${n}.`,
    rTags: ['Delicious', 'Good portion', 'Nicely packed', 'On time', 'Like home'], rPh: 'Tell us more (optional)', sendReview: 'Send review', thanks: 'Thanks! Your review is published.',
    profTitle: 'Profile', you: 'You', area: 'Möllevången, Malmö', verify: 'Verify with BankID', verifiedYou: 'Verified with BankID',
    settings: 'Settings', lang: 'Language', theme: 'Appearance', auto: 'Auto', light: 'Light', dark: 'Dark', simple: 'Simple navigation', simpleSub: 'Plain tab bar without gestures',
    replay: 'Show the intro again', shortcuts: 'Keyboard shortcuts', aboutApp: 'About the prototype', aboutTxt: 'Example images are AI-generated (Higgsfield). Real listings only show the seller\'s own photos.',
    yourImpact: 'Your impact', mealsSaved: 'rescued', bought: 'bought', sells: 'sold',
    camHint: 'Shoot the dish in daylight – whole plate in frame', sellTitle: 'New listing', title: 'What did you cook?', titlePh: 'e.g. Chicken stew with rice',
    descL: 'Description', descPh: 'Ingredients, how to reheat, portion size…', radaToggle: 'Rescue food', radaToggleSub: 'Surplus that would be thrown away – shown in the Rescue feed',
    price: 'Price per portion', portionsL: 'Portions', pickupL: 'Pickup time', slots: ['Today 17–19', 'Today 19–21', 'Tomorrow 12–14'],
    allergensL: 'Contains (EU 14 allergens)', publish: 'Publish', published: 'Your dish is live!', foodNote: 'You are responsible for handling the food safely. If you sell often you may need to register with your municipality (Swedish Food Agency).',
    onb: [
      ['Dinner from next door', 'Home-cooked food from people on your block. Real people, real ratings.'],
      ['Rescue food', 'Cooked too much? Sell it or give it away – instead of throwing it out.'],
      ['Your area, not your address', 'We only show roughly where you live. The exact address is shared once an order is confirmed.'],
    ],
    next: 'Continue', start: 'Show food near me', skip: 'Skip',
    saved_t: 'Saved to favourites', hidden_t: 'Hidden – you will not see it again', chatSoon: 'Chat arrives in the next version', qrSoon: 'QR scanning opens here', areaSoon: 'Change area – coming soon',
    save: 'Save', hide: 'Hide', exampleImg: 'Example image',
    r_sell: 'Sell', r_rada: 'Rescue', r_search: 'Search', r_qr: 'Scan',
  },
};
const ALG = { gluten: ['Gluten', 'Gluten'], milk: ['Mjölk', 'Milk'], egg: ['Ägg', 'Egg'], fish: ['Fisk', 'Fish'], crust: ['Kräftdjur', 'Crustaceans'], peanut: ['Jordnötter', 'Peanuts'], soy: ['Soja', 'Soy'], nuts: ['Nötter', 'Tree nuts'], celery: ['Selleri', 'Celery'], mustard: ['Senap', 'Mustard'], sesame: ['Sesam', 'Sesame'], sulphite: ['Sulfiter', 'Sulphites'], lupin: ['Lupin', 'Lupin'], mollusc: ['Blötdjur', 'Molluscs'] };
const TAGS = { vegan: ['Vegansk', 'Vegan'], halal: ['Halal', 'Halal'], gf: ['Glutenfri', 'Gluten-free'], husman: ['Husmanskost', 'Swedish classic'], fika: ['Fika', 'Fika'] };

/* ------------------------------------------------------------------ data (Malmö beta) */
const now = Date.now(), MIN = 60000;
const SELLERS = {
  lars: { name: 'Lars E.', area: 'Södervärn', since: 2025, sold: 412, saved: 38, bars: [82, 13, 3, 1, 1], av: '#1F5E46' },
  sanna: { name: 'Sanna L.', area: 'Rörsjöstaden', since: 2025, sold: 630, saved: 51, bars: [90, 8, 1, 1, 0], av: '#B7791F' },
  amira: { name: 'Amira H.', area: 'Möllevången', since: 2024, sold: 980, saved: 120, bars: [91, 7, 1, 1, 0], av: '#C2352F' },
  fatima: { name: 'Fatima K.', area: 'Möllevången', since: 2025, sold: 301, saved: 44, bars: [76, 18, 4, 1, 1], av: '#5A554A' },
  nour: { name: 'Nour A.', area: 'Värnhem', since: 2026, sold: 158, saved: 12, bars: [84, 12, 2, 1, 1], av: '#1F5E46' },
  erik: { name: 'Erik J.', area: 'Lugnet', since: 2025, sold: 220, saved: 96, bars: [70, 22, 5, 2, 1], av: '#8C5A2B' },
  johan: { name: 'Johan P.', area: 'Södervärn', since: 2026, sold: 64, saved: 31, bars: [68, 24, 6, 1, 1], av: '#2F5C8A' },
  birgitta: { name: 'Birgitta S.', area: 'Kirseberg', since: 2026, sold: 40, saved: 40, bars: [100, 0, 0, 0, 0], av: '#7A3E6B' },
  me: { name: 'Du', area: 'Möllevången', since: 2026, sold: 0, saved: 0, bars: [0, 0, 0, 0, 0], av: '#C2352F' },
};
const DISHES = [
  { id: 'pasta', img: 'f7', seller: 'johan', price: 0, was: 60, rada: true, exp: now + 82 * MIN, portions: 3, rating: 4.5, count: 19, dist: 250, x: 610, y: 690, slot: '18:00–20:00', tags: [], alg: ['gluten', 'milk', 'egg'],
    name: ['Pastagratäng – blev över', 'Pasta bake – leftovers'], desc: ['Lagade till ett kalas som blev mindre än tänkt. Kyld direkt, gjord idag. Ta med egen låda om du kan.', 'Made for a party that turned out smaller. Chilled straight away, made today. Bring your own box if you can.'] },
  { id: 'kottbullar', img: 'f1', seller: 'lars', price: 89, portions: 4, rating: 4.8, count: 52, dist: 350, x: 600, y: 790, slot: '17:30–19:00', tags: ['husman'], alg: ['milk', 'egg', 'gluten'],
    name: ['Köttbullar med potatismos & lingon', 'Meatballs with mash & lingonberries'], desc: ['Mormors recept: nötfärs och fläsk, gräddsås, pressgurka och rårörda lingon. Värm i ugn 10 min.', 'Grandma\'s recipe: beef and pork, cream gravy, pickled cucumber and fresh-stirred lingonberries. Reheat in the oven 10 min.'] },
  { id: 'falafel', img: 'f3', seller: 'amira', price: 75, portions: 6, rating: 4.9, count: 120, dist: 450, x: 420, y: 720, slot: '17:00–20:00', tags: ['vegan', 'halal'], alg: ['sesame', 'gluten'],
    name: ['Falafeltallrik med tabbouleh', 'Falafel plate with tabbouleh'], desc: ['Krispiga falafel friterade samma eftermiddag, hummus, tabbouleh med mycket persilja och nybakat bröd.', 'Crispy falafel fried the same afternoon, hummus, parsley-heavy tabbouleh and fresh flatbread.'] },
  { id: 'surdeg', img: 'f6', seller: 'erik', price: 20, was: 55, rada: true, exp: now + 125 * MIN, portions: 2, rating: 4.6, count: 33, dist: 800, x: 330, y: 540, slot: '16:00–21:00', tags: ['vegan'], alg: ['gluten'],
    name: ['Surdegsbröd från i går', 'Yesterday\'s sourdough'], desc: ['Två limpor från gårdagens bak. Perfekta att rosta.', 'Two loaves from yesterday\'s bake. Perfect for toasting.'] },
  { id: 'linssoppa', img: 'f4', seller: 'fatima', price: 55, portions: 5, rating: 4.7, count: 64, dist: 300, x: 480, y: 590, slot: '12:00–19:00', tags: ['vegan', 'gf'], alg: ['celery'],
    name: ['Röd linssoppa med citron', 'Red lentil soup with lemon'], desc: ['Mättande soppa med spiskummin och färsk koriander. 5 dl per portion.', 'Filling soup with cumin and fresh coriander. 500 ml per portion.'] },
  { id: 'kanelbullar', img: 'f2', seller: 'sanna', price: 45, portions: 4, rating: 4.9, count: 88, dist: 600, x: 720, y: 470, slot: '10:00–15:00', tags: ['fika'], alg: ['gluten', 'milk', 'egg'],
    name: ['Kanelbullar, 6 st', 'Cinnamon buns, 6 pcs'], desc: ['Bakade i morse med kardemumma i degen och pärlsocker på toppen.', 'Baked this morning with cardamom in the dough and pearl sugar on top.'] },
  { id: 'dolma', img: 'f5', seller: 'nour', price: 95, portions: 3, rating: 4.8, count: 41, dist: 1200, x: 800, y: 340, slot: '18:00–20:00', tags: ['vegan', 'halal', 'gf'], alg: [],
    name: ['Dolma – fyllda vinblad', 'Dolma – stuffed vine leaves'], desc: ['Vinblad fyllda med ris, tomat, mynta och citron. 12 st per portion, serveras rumsvarma.', 'Vine leaves filled with rice, tomato, mint and lemon. 12 per portion, served at room temperature.'] },
  { id: 'apples', img: 'f8', seller: 'birgitta', price: 0, was: 0, rada: true, exp: now + 300 * MIN, portions: 6, rating: 5.0, count: 12, dist: 2100, x: 870, y: 230, slot: '09:00–18:00', tags: ['vegan', 'gf'], alg: [],
    name: ['Äpplen från trädgården', 'Apples from the garden'], desc: ['Fula men goda Ingrid Marie. Ta en kasse, lämna gärna ett hej.', 'Ugly but tasty Ingrid Marie apples. Take a bag, say hi.'] },
];
const REVIEWS = [
  ['Maja', 5, ['Precis som hemma. Varm och god, och Lars var supertrevlig vid dörren.', 'Just like home. Warm and tasty, and the seller was lovely at the door.']],
  ['Ahmed', 5, ['Stor portion och snyggt förpackat. Beställer igen!', 'Big portion and nicely packed. Ordering again!']],
  ['Elin', 4, ['Jättegott, lite sent vid hämtningen men hen hörde av sig.', 'Really good, a bit late at pickup but they messaged.']],
  ['Oskar', 5, ['Bästa jag ätit på länge. Tack för att du lagar för grannarna.', 'Best I have had in ages. Thanks for cooking for the neighbours.']],
];
const AREAS = [['Möllevången', 400, 650], ['Södervärn', 650, 850], ['Rörsjöstaden', 760, 520], ['Värnhem', 820, 290], ['Lugnet', 280, 470], ['Kirseberg', 900, 150], ['Folkets park', 520, 760]];
const ME = { x: 530, y: 650 };

/* ------------------------------------------------------------------ state */
const S = {
  lang: store.get('lang', 'sv'), theme: store.get('theme', 'auto'), simple: store.get('simple', false),
  tab: 'home', filters: new Set(), query: '', searching: false, selected: null,
  cart: null, order: null, past: [{ id: 'kanelbullar', rated: 5 }], saved: new Set(), hidden: new Set(),
  verified: false, following: new Set(), myReviews: {}, collapsed: false, onboarded: store.get('onb', false),
  bought: 4, rescued: 2, newId: null, user: store.get('user', null),
};
const t = (k, ...a) => { const v = T[S.lang][k]; return typeof v === 'function' ? v(...a) : v; };
const L = (pair) => pair[S.lang === 'sv' ? 0 : 1];
const dish = (id) => DISHES.find(d => d.id === id);
const fmtDist = (m) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace('.', S.lang === 'sv' ? ',' : '.')} km`);
const fmtPrice = (p) => (p === 0 ? t('free') : t('kr', p));
const cd = (exp) => { const s = Math.max(0, Math.round((exp - Date.now()) / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m}:${String(x).padStart(2, '0')}`; };
const sellerRating = (id) => { const ds = DISHES.filter(d => d.seller === id); return ds.length ? Math.max(...ds.map(d => d.rating)) : 0; };
const sellerCount = (id) => DISHES.filter(d => d.seller === id).reduce((a, d) => a + d.count, 0) + (S.myReviews[id] ? 1 : 0);

const IMGFALL = { f1: 'K', f2: 'K', f3: 'F', f4: 'L', f5: 'D', f6: 'S', f7: 'P', f8: 'Ä', o1: '', o2: '', o3: '' };
window.__imgFail = (el) => { const d = document.createElement('div'); const g = el.dataset.g || ''; d.className = 'ph ' + g; d.textContent = el.dataset.l || ''; el.replaceWith(d); };
const img = (key, g = '') => `<img src="assets/${key}.webp" alt="" loading="lazy" decoding="async" data-l="${IMGFALL[key] || ''}" data-g="${g}" onerror="__imgFail(this)">`;
const stars = (r, s = 13) => `<span class="star">${ic('star', s, 0, true).replace('fill="currentColor"', 'fill="#E3A008"')}${r.toFixed(1).replace('.', S.lang === 'sv' ? ',' : '.')}</span>`;

/* ------------------------------------------------------------------ shell */
const app = $('#app');
const screen = $('#screen');
const phone = $('#phone');
let W = 402, H = 874, SAT = 59;
const scale = () => screen.getBoundingClientRect().width / screen.offsetWidth || 1;
const local = (e) => { const r = screen.getBoundingClientRect(), k = scale(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };

function applyTheme() {
  const root = document.documentElement;
  if (S.theme === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', S.theme);
  document.documentElement.lang = S.lang;
}

function shell() {
  app.innerHTML = `
    <section id="home" class="layer">
      <div class="map" id="map"><div class="map-canvas" id="mapc">${mapSVG()}<div class="me-area" style="left:${ME.x}px;top:${ME.y}px"></div><div class="me" style="left:${ME.x}px;top:${ME.y}px"></div><div id="pins"></div></div></div>
      <div class="mapbar">
        <button class="searchpill glass" data-act="search">${ic('search', 20)}<span id="sp">${t('searchPh')}</span></button>
        <button class="areapill glass" data-act="area" aria-label="Område"><span class="logo-dot">${logo(24)}</span><span>Möllevången</span></button>
      </div>
      <button class="glass" data-act="locate" aria-label="Centrera" style="position:absolute;right:16px;top:calc(var(--sat) + 64px);width:44px;height:44px;border-radius:22px;display:grid;place-items:center;z-index:5">${ic('locate', 20)}</button>
      <div class="sheet" id="sheet" role="region" aria-label="Lista">
        <div class="sheet-head" id="sheetHead">
          <div class="grabber"></div>
          <div class="sheet-title"><h2 id="nearTitle"></h2><button class="link" data-act="sheetToggle" id="sheetToggle"></button></div>
          <div class="chips" id="chips"></div>
        </div>
        <div class="sheet-list" id="list"></div>
      </div>
    </section>
    <section id="v-rada" class="tabview" hidden><div class="scroll" data-collapse></div></section>
    <section id="v-act" class="tabview" hidden><div class="scroll" data-collapse></div></section>
    <section id="v-prof" class="tabview" hidden><div class="scroll" data-collapse></div></section>
    <div id="pages"></div>
    <button class="live glass" id="live" data-act="openOrder" hidden></button>
    <nav class="dock glass" id="dock" aria-label="Huvudmeny">
      <div class="ds ds-tabs" data-s="tabs"></div>
      <div class="ds ds-collapsed" data-s="collapsed"></div>
      <div class="ds ds-buy" data-s="buy"></div>
      <div class="ds ds-cart" data-s="cart"></div>
      <div class="ds ds-pay" data-s="pay"></div>
      <div class="ds ds-search" data-s="search"></div>
      <div class="ds ds-camera" data-s="camera"></div>
      <div class="ds ds-publish" data-s="publish"></div>
      <div class="ds ds-seller" data-s="seller"></div>
    </nav>
    <div class="radial" id="radial" hidden></div>
    <div class="toast glass" id="toast" role="status"></div>
    <div id="probe" style="position:absolute;height:var(--sat);width:0;visibility:hidden"></div>`;
  screen.classList.toggle('simple', S.simple);
}

/* ------------------------------------------------------------------ map */
function mapSVG() {
  let s = `<svg width="1100" height="1300" viewBox="0 0 1100 1300" aria-hidden="true">`;
  const cell = 92, road = 14;
  for (let gx = 0; gx < 12; gx++) for (let gy = 0; gy < 14; gy++) {
    const x = gx * cell + road / 2, y = gy * cell + road / 2, w = cell - road, h = cell - road;
    const park = (gx === 5 && gy === 8) || (gx === 6 && gy === 8) || (gx === 2 && gy === 4) || (gx === 9 && gy === 2) || (gx === 8 && gy === 11);
    if (park) { s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="var(--map-park)"/>`; continue; }
    const split = (gx * 7 + gy * 3) % 3;
    if (split === 0) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="var(--map-block)"/>`;
    else if (split === 1) s += `<rect x="${x}" y="${y}" width="${w}" height="${h / 2 - 3}" rx="5" fill="var(--map-block)"/><rect x="${x}" y="${y + h / 2 + 3}" width="${w}" height="${h / 2 - 3}" rx="5" fill="var(--map-block)"/>`;
    else s += `<rect x="${x}" y="${y}" width="${w / 2 - 3}" height="${h}" rx="5" fill="var(--map-block)"/><rect x="${x + w / 2 + 3}" y="${y}" width="${w / 2 - 3}" height="${h}" rx="5" fill="var(--map-block)"/>`;
  }
  s += `<path d="M-20 360 C 200 300, 300 420, 470 380 S 760 250, 1120 300" stroke="var(--map-water)" stroke-width="46" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M0 1010 L 1100 620" stroke="var(--map-road)" stroke-width="22"/><path d="M250 0 L 560 1300" stroke="var(--map-road)" stroke-width="18"/>`;
  for (const [n, x, y] of AREAS) s += `<text x="${x}" y="${y}" text-anchor="middle" font-family="Inter, system-ui" font-size="13" font-weight="700" letter-spacing="1.4" fill="var(--ink-3)" opacity=".75">${n.toUpperCase()}</text>`;
  return s + '</svg>';
}
function renderPins() {
  const list = visibleDishes();
  $('#pins').innerHTML = DISHES.filter(d => !S.hidden.has(d.id)).map(d => {
    const on = list.includes(d);
    return `<button class="pin ${d.rada ? 'rada' : ''} ${S.selected === d.id ? 'sel' : ''} ${on ? '' : 'dim'}" style="left:${d.x}px;top:${d.y}px" data-act="pin" data-id="${d.id}" aria-label="${L(d.name)}">${img(d.img, d.rada ? 'g3' : '')}<span class="tag num">${fmtPrice(d.price)}</span></button>`;
  }).join('');
}
const mapPos = { x: 0, y: 0 };
let mapAnim = null;
function setMap(x, y) { mapPos.x = x; mapPos.y = y; $('#mapc').style.transform = `translate3d(${x}px,${y}px,0)`; }
function centerMap(animated) {
  const tx = -(ME.x - W / 2), ty = -(ME.y - H * 0.3);
  if (!animated) return setMap(tx, ty);
  const fx = mapPos.x, fy = mapPos.y;
  gsap.to({ p: 0 }, { p: 1, duration: dur(0.6), ease: 'power3.out', onUpdate() { const p = this.targets()[0].p; setMap(fx + (tx - fx) * p, fy + (ty - fy) * p); } });
}
function mapBounds() { return { minX: W - 1100, maxX: 0, minY: H - 1300, maxY: 0 }; }
function bindMap() {
  const map = $('#map');
  let st = null; const tr = tracker();
  map.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.pin')) return;
    mapAnim && mapAnim(); const p = local(e);
    st = { x: p.x, y: p.y, mx: mapPos.x, my: mapPos.y, moved: false, id: e.pointerId };
    tr.add(p.x, p.y);
  });
  map.addEventListener('pointermove', (e) => {
    if (!st) return; const p = local(e); const dx = p.x - st.x, dy = p.y - st.y;
    if (!st.moved && Math.hypot(dx, dy) < 6) return;
    if (!st.moved) { st.moved = true; map.setPointerCapture(st.id); if (sheetState.y < detents().peek - 4) snapSheetTo('peek'); }
    const b = mapBounds(); let x = st.mx + dx, y = st.my + dy;
    if (x > b.maxX) x = b.maxX + rubber(x - b.maxX, W); if (x < b.minX) x = b.minX - rubber(b.minX - x, W);
    if (y > b.maxY) y = b.maxY + rubber(y - b.maxY, H); if (y < b.minY) y = b.minY - rubber(b.minY - y, H);
    setMap(x, y); tr.add(p.x, p.y);
  });
  const end = () => {
    if (!st) return; const moved = st.moved; st = null; if (!moved) return;
    let { x: vx, y: vy } = tr.v(); let last = performance.now(), alive = true;
    mapAnim = () => { alive = false; };
    const b = mapBounds();
    const step = (n) => {
      if (!alive) return; const dt = (n - last) / 1000; last = n;
      let x = mapPos.x + vx * dt, y = mapPos.y + vy * dt; const f = Math.pow(0.94, dt * 60); vx *= f; vy *= f;
      const cx = clamp(x, b.minX, b.maxX), cy = clamp(y, b.minY, b.maxY);
      x += (cx - x) * 0.22; y += (cy - y) * 0.22; if (cx !== x) vx *= 0.5; if (cy !== y) vy *= 0.5;
      setMap(x, y);
      if (Math.hypot(vx, vy) < 12 && Math.abs(cx - x) < 0.5 && Math.abs(cy - y) < 0.5) { setMap(cx, cy); return; }
      requestAnimationFrame(step);
    };
    if (!RM) requestAnimationFrame(step); else setMap(clamp(mapPos.x, b.minX, b.maxX), clamp(mapPos.y, b.minY, b.maxY));
  };
  map.addEventListener('pointerup', end); map.addEventListener('pointercancel', end);
  map.addEventListener('dblclick', () => toast(S.lang === 'sv' ? 'Zoom kommer med riktig karta (MapLibre)' : 'Zoom arrives with the real map (MapLibre)'));
}

/* ------------------------------------------------------------------ sheet */
const sheetState = { y: 600, anim: null, at: 'peek' };
function detents() {
  const dock = $('#dock'); const dockTop = dock.offsetTop;
  return { full: SAT + 8, half: Math.round(H * 0.46), peek: dockTop - 132 };
}
function setSheet(y) {
  sheetState.y = y; const sh = $('#sheet'); sh.style.transform = `translate3d(0,${y}px,0)`;
  const d = detents(); sh.classList.toggle('full', y <= d.full + 2);
  sh.style.height = (H - Math.max(y, d.full)) + 'px';
}
function snapSheetTo(name, v = 0) {
  const d = detents(); sheetState.anim && sheetState.anim.stop(); sheetState.at = name;
  sheetState.anim = spring({ from: sheetState.y, to: d[name], velocity: v, stiffness: 260, damping: v ? 25 : 30, onUpdate: setSheet });
  $('#sheetToggle').textContent = name === 'full' ? t('map') : (S.lang === 'sv' ? 'Visa alla' : 'Show all');
  if (name !== 'full') { const l = $('#list'); l.scrollTop = 0; }
}
function bindSheet() {
  const sh = $('#sheet'), list = $('#list'); const tr = tracker();
  let st = null, suppressClick = false;
  sh.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return; const p = local(e);
    st = { x: p.x, y: p.y, sy: sheetState.y, mode: null, id: e.pointerId, head: !!e.target.closest('.sheet-head'), card: e.target.closest('.swipe-wrap'), chips: !!e.target.closest('.chips') };
    tr.add(p.x, p.y);
  });
  sh.addEventListener('pointermove', (e) => {
    if (!st) return; const p = local(e), dx = p.x - st.x, dy = p.y - st.y;
    if (!st.mode) {
      if (Math.hypot(dx, dy) < 8) return;
      const full = sh.classList.contains('full');
      if (Math.abs(dy) > Math.abs(dx)) {
        if (!full || st.head || (list.scrollTop <= 0 && dy > 0)) { st.mode = 'sheet'; sheetState.anim && sheetState.anim.stop(); st.sy = sheetState.y - dy * 0; }
        else st.mode = 'scroll';
      } else st.mode = st.card && !st.chips ? 'card' : 'h';
      if (st.mode === 'sheet' || st.mode === 'card') { try { sh.setPointerCapture(st.id); } catch (er) {} }
    }
    if (st.mode === 'sheet') {
      const d = detents(); let y = st.sy + dy;
      if (y < d.full) y = d.full - rubber(d.full - y, H); if (y > d.peek) y = d.peek + rubber(y - d.peek, H);
      setSheet(y); tr.add(p.x, p.y);
    } else if (st.mode === 'card') {
      const c = st.card.querySelector('.card'); c.style.transform = `translateX(${dx > 0 ? Math.min(dx, 140) + rubber(Math.max(0, dx - 140), 200) : Math.max(dx, -140) - rubber(Math.max(0, -dx - 140), 200)}px)`;
      st.card.dataset.dx = dx;
    }
  });
  const end = () => {
    if (!st) return; const s = st; st = null;
    if (s.mode === 'sheet') {
      suppressClick = true; const v = tr.v().y; const d = detents();
      const proj = sheetState.y + project(v);
      const pts = [['full', d.full], ['half', d.half], ['peek', d.peek]];
      let best = pts.reduce((a, b) => (Math.abs(b[1] - proj) < Math.abs(a[1] - proj) ? b : a));
      snapSheetTo(best[0], v); haptic(5);
    } else if (s.mode === 'card') {
      suppressClick = true; const dx = +s.card.dataset.dx || 0; const c = s.card.querySelector('.card'); const id = s.card.dataset.id;
      if (dx > 90) { S.saved.add(id); toast(t('saved_t'), 'heart'); haptic(10); }
      if (dx < -90) { gsap.to(c, { x: -W, duration: dur(0.25), onComplete: () => { S.hidden.add(id); gsap.to(s.card, { height: 0, opacity: 0, duration: dur(0.25), onComplete: () => { renderList(); renderPins(); } }); } }); toast(t('hidden_t'), 'hide'); return; }
      gsap.fromTo(c, { x: 0 }, { x: 0, duration: 0 }); c.style.transition = 'transform .35s var(--ease-ios)'; c.style.transform = ''; setTimeout(() => { c.style.transition = ''; }, 360);
    }
    setTimeout(() => { suppressClick = false; }, 0);
  };
  sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
  sh.addEventListener('click', (e) => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);
  // touch: pull down at top of a full list hands off to the sheet
  let ty = 0;
  list.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  list.addEventListener('touchmove', (e) => { if (sh.classList.contains('full') && list.scrollTop <= 0 && e.touches[0].clientY > ty) e.preventDefault(); }, { passive: false });
}
function visibleDishes() {
  const f = S.filters, q = S.query.trim().toLowerCase();
  return DISHES.filter(d => !S.hidden.has(d.id)).filter(d =>
    (!f.has('rada') || d.rada) && (!f.has('vegan') || d.tags.includes('vegan')) && (!f.has('halal') || d.tags.includes('halal')) && (!f.has('gf') || d.tags.includes('gf') || !d.alg.includes('gluten')) &&
    (!f.has('cheap') || d.price < 60) && (!f.has('near') || d.dist <= 500) &&
    (!q || (d.name.join(' ') + ' ' + SELLERS[d.seller].name + ' ' + SELLERS[d.seller].area + ' ' + d.tags.map(x => TAGS[x].join(' ')).join(' ')).toLowerCase().includes(q)));
}
function cardHTML(d) {
  const s = SELLERS[d.seller];
  return `<div class="swipe-wrap" data-id="${d.id}">
    <div class="swipe-act" aria-hidden="true"><span class="l">${ic('heart', 18)} ${t('save')}</span><span class="r">${t('hide')} ${ic('hide', 18)}</span></div>
    <button class="card" data-act="dish" data-id="${d.id}" ${S.selected === d.id ? 'style="background:color-mix(in srgb,var(--primary) 6%,var(--bg))"' : ''}>
      <div class="thumb">${img(d.img, d.rada ? 'g3' : '')}${d.rada ? `<span class="badge">${t('t_rada').toUpperCase()}</span>` : ''}${S.newId === d.id ? `<span class="badge new">${S.lang === 'sv' ? 'NY' : 'NEW'}</span>` : ''}</div>
      <div>
        <h3>${L(d.name)}</h3>
        <div class="meta">${stars(d.rating)} <span>(${d.count})</span> · <span>${s.name}</span></div>
        <div class="meta">${ic('pin', 13)} ${fmtDist(d.dist)} · ${s.area}</div>
        ${d.rada ? `<div class="tags"><span class="countdown num">${ic('clock', 12, 2.2)} <span data-cd="${d.exp}">${cd(d.exp)}</span></span></div>` : d.tags.length ? `<div class="tags">${d.tags.slice(0, 2).map(x => `<span class="tag-s">${L(TAGS[x])}</span>`).join('')}</div>` : ''}
        <div class="price num">${d.price === 0 ? `<span class="free">${t('free')}</span>` : t('kr', d.price)}${d.was ? `<s>${t('kr', d.was)}</s>` : ''}</div>
      </div>
    </button></div>`;
}
function renderList() {
  let ds = visibleDishes();
  if (S.selected) ds = [...ds.filter(d => d.id === S.selected), ...ds.filter(d => d.id !== S.selected)];
  $('#nearTitle').textContent = t('near', ds.length);
  $('#list').innerHTML = ds.length ? ds.map(cardHTML).join('') : `<div class="empty">${img('o3')}<p>${S.lang === 'sv' ? 'Inget matchar just nu. Prova att ta bort ett filter.' : 'Nothing matches right now. Try removing a filter.'}</p></div>`;
}
function renderChips() {
  const fs = [['all', 'f_all'], ['rada', 'f_rada'], ['vegan', 'f_vegan'], ['halal', 'f_halal'], ['gf', 'f_gf'], ['cheap', 'f_cheap'], ['near', 'f_near']];
  $('#chips').innerHTML = fs.map(([k, l]) => `<button class="chip ${k === 'rada' ? 'rada' : ''}" data-act="filter" data-f="${k}" aria-pressed="${k === 'all' ? S.filters.size === 0 : S.filters.has(k)}">${k === 'rada' ? ic('life', 15, 2) : ''}${t(l)}</button>`).join('');
}

/* ------------------------------------------------------------------ dock */
let dockState = null;
function dockSize(s) {
  const full = Math.min(W - 32, 420), tabs = Math.min(W - 44, 380);
  return ({ tabs: [tabs, 64], collapsed: [148, 52], buy: [full, 64], cart: [full, 64], pay: [full, 64], search: [full, 64], camera: [268, 92], publish: [full, 64], seller: [full, 64] })[s];
}
const DR = {
  tabs() {
    const tb = (k, icon, label) => `<button class="tab" data-act="tab" data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${ic(icon, 23)}<span>${label}</span></button>`;
    return `<i class="tab-ind" aria-hidden="true"></i>${tb('home', 'compass', t('t_home'))}${tb('rada', 'life', t('t_rada'))}
      <button class="plate" id="plate" aria-label="${t('sell')} – ${S.lang === 'sv' ? 'håll in för fler val' : 'hold for more'}">${ic('plus', 26, 2.4)}</button>
      ${tb('act', 'receipt', t('t_act'))}${tb('prof', 'user', t('t_prof'))}`;
  },
  collapsed() { return `<span class="dot"></span><button class="plate" id="plate" aria-label="${t('sell')}">${ic('plus', 20, 2.4)}</button><span class="dot"></span>`; },
  buy() {
    const d = dish(top().data.id); const q = S.qtyDraft || 1;
    return `<div class="stepper"><button data-act="qty" data-d="-1" aria-label="-">${ic('minus', 18, 2.2)}</button><b class="num">${q}</b><button data-act="qty" data-d="1" aria-label="+">${ic('plus', 18, 2.2)}</button></div>
      <button class="dbtn primary num" data-act="addcart" id="addBtn">${d.price === 0 ? t('reserve') : `${t('addCart')} · ${t('kr', d.price * q)}`}</button>`;
  },
  cart() {
    const d = dish(S.cart.id);
    return `<button class="dbtn round" data-act="clearCart" aria-label="Töm">${ic('bag', 20)}</button><span style="flex:1;font-size:14px;font-weight:600" class="num">${S.cart.qty} ${t('inCart')} · ${fmtPrice(d.price * S.cart.qty)}</span>
      <button class="dbtn primary" style="flex:none" data-act="checkout">${t('toCheckout')} ${ic('arrow', 18, 2.2)}</button>`;
  },
  pay() {
    const d = dish(S.cart.id), sum = d.price * S.cart.qty, ok = !d.alg.length || S.algOk;
    return sum === 0 ? `<button class="dbtn primary" style="background:var(--skog)" data-act="pay" ${ok ? '' : 'disabled'}>${t('reserveFree')}</button>`
      : `<button class="dbtn swish num" data-act="pay" ${ok ? '' : 'disabled'}>${t('pay', sum)}</button>`;
  },
  search() { return `<span class="sicon">${ic('search', 20)}</span><input id="q" type="search" enterkeyhint="search" placeholder="${t('searchPh')}" value="${S.query.replace(/"/g, '&quot;')}" aria-label="${t('k_search')}"><button class="dbtn round" data-act="closeSearch" aria-label="Stäng">${ic('x', 20)}</button>`; },
  camera() { return `<button class="dbtn round" data-act="back" aria-label="Stäng">${ic('x', 22)}</button><button class="shutter" data-act="shutter" aria-label="Ta bild"><i></i></button><button class="dbtn round" data-act="flip" aria-label="Vänd">${ic('flip', 22)}</button>`; },
  publish() {
    const k = top() && top().name;
    if (k === 'rate') return `<button class="dbtn primary" data-act="sendReview" ${S.rateDraft && S.rateDraft.stars ? '' : 'disabled'}>${t('sendReview')}</button>`;
    return `<button class="dbtn primary" data-act="publish" ${S.draft && S.draft.title.trim() ? '' : 'disabled'}>${t('publish')}</button>`;
  },
  seller() {
    const id = top().data.id; const on = S.following.has(id);
    return `<button class="dbtn round" data-act="chat" aria-label="${t('chat')}">${ic('chat', 20)}</button><button class="dbtn primary" data-act="follow" data-id="${id}" ${on ? 'style="background:var(--skog)"' : ''}>${on ? ic('check', 18, 2.4) + ' ' + t('following') : t('follow')}</button>`;
  },
};
function wantedDock() {
  const tp = top();
  if (tp) {
    if (tp.name === 'dish') return S.cart && S.cart.id === tp.data.id ? 'cart' : 'buy';
    return ({ seller: 'seller', checkout: 'pay', camera: 'camera', sellform: 'publish', rate: 'publish' })[tp.name] || 'tabs';
  }
  if (S.searching) return 'search';
  return S.collapsed && !S.simple ? 'collapsed' : 'tabs';
}
function syncDock(force) {
  const dock = $('#dock'), next = wantedDock(), prev = dockState;
  const el = dock.querySelector(`[data-s="${next}"]`);
  el.innerHTML = DR[next]();
  dock.classList.toggle('rada', next === 'tabs' && S.tab === 'rada' || next === 'collapsed' && S.tab === 'rada');
  dock.classList.toggle('cam', next === 'camera');
  bindPlate();
  if (prev === next && !force) { moveInd(false); return; }
  dockState = next;
  const [w, h] = dockSize(next);
  const old = prev && dock.querySelector(`[data-s="${prev}"]`);
  if (S.simple) { $$('.ds', dock).forEach(x => x.classList.toggle('on', x === el)); gsap.set(dock, { clearProps: 'width,height' }); moveInd(false); return; }
  gsap.to(dock, { width: w, height: h, borderRadius: h / 2, duration: dur(prev ? 0.46 : 0), ease: 'power4.out' });
  // every non-target state fades out and hands its opacity back to CSS, so fast successive morphs never leave a state visible
  $$('.ds', dock).forEach(x => {
    if (x === el) return; gsap.killTweensOf(x);
    if (x.classList.contains('on') || x === old) { x.classList.remove('on'); gsap.fromTo(x, { opacity: 1 }, { opacity: 0, filter: RM ? 'none' : 'blur(6px)', duration: dur(0.16), clearProps: 'opacity,filter' }); }
    else gsap.set(x, { clearProps: 'opacity,filter,transform' });
  });
  gsap.killTweensOf(el); el.classList.add('on');
  gsap.fromTo(el, { opacity: 0, filter: RM ? 'none' : 'blur(6px)', scale: RM ? 1 : 0.96 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: dur(0.28), delay: prev ? dur(0.08) : 0, ease: 'power2.out', clearProps: 'opacity,filter,transform' });
  dock.setAttribute('aria-label', next);
  if (next === 'search') { const q = $('#q'); q && q.focus({ preventScroll: true }); }
  requestAnimationFrame(() => moveInd(false));
  syncLive();
}
function moveInd(animate = true) {
  const ind = $('.tab-ind'), cur = $('.ds-tabs .tab[aria-current="page"]');
  if (!ind || !cur) return;
  gsap.to(ind, { x: cur.offsetLeft, duration: animate ? dur(0.42) : 0, ease: 'power3.out' });
}
function syncLive() {
  const live = $('#live'); const show = S.order && S.order.stage < 3 && !top() && !S.searching && S.tab !== 'act';
  if (!show) { live.hidden = true; return; }
  const d = dish(S.order.id), s = SELLERS[d.seller];
  live.innerHTML = `<span class="pulse">${ic('bag', 14, 2.2)}</span><span>${t('live', s.name.split(' ')[0], d.slot.split('–')[0])}</span><span class="eta num">· ${T[S.lang].st[S.order.stage]}</span>`;
  if (live.hidden) { live.hidden = false; gsap.fromTo(live, { y: 20, opacity: 0, xPercent: -50, x: 0 }, { y: 0, opacity: 1, duration: dur(0.4), ease: 'power3.out' }); }
}

/* plate: tap = sell, hold = radial menu, swipe up = camera */
function bindPlate() {
  const plate = $('#dock .ds.on #plate') || $(`#dock [data-s="${wantedDock()}"] #plate`);
  if (!plate || plate.__b) return; plate.__b = true;
  let st = null;
  plate.addEventListener('pointerdown', (e) => {
    e.preventDefault(); const p = local(e); st = { x: p.x, y: p.y, radial: false, swiped: false, hot: null };
    try { plate.setPointerCapture(e.pointerId); } catch (er) {}
    if (!S.simple) st.timer = setTimeout(() => { st.radial = true; openRadial(plate); haptic(12); }, 400);
  });
  plate.addEventListener('pointermove', (e) => {
    if (!st) return; const p = local(e);
    if (st.radial) { st.hot = hotRadial(p); return; }
    if (!S.simple && p.y - st.y < -34 && !st.swiped) { st.swiped = true; clearTimeout(st.timer); gsap.fromTo(plate, { y: -10 }, { y: 0, duration: dur(0.35), ease: 'power3.out' }); openCamera(); }
    else if (Math.hypot(p.x - st.x, p.y - st.y) > 12) clearTimeout(st.timer);
  });
  const up = () => {
    if (!st) return; clearTimeout(st.timer); const s = st; st = null;
    if (s.radial) { closeRadial(s.hot); return; }
    if (!s.swiped) { haptic(); if (dockState === 'collapsed') { S.collapsed = false; syncDock(); } else openCamera(); }
  };
  plate.addEventListener('pointerup', up);
  plate.addEventListener('pointercancel', () => { if (st) { clearTimeout(st.timer); if (st.radial) closeRadial(null); st = null; } });
  plate.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCamera(); } if (e.key === 'ContextMenu' || (e.key === 'Enter' && e.shiftKey)) openRadial(plate, true); });
}
const RADIAL = [['sell', 'camera', 'r_sell'], ['rada', 'life', 'r_rada'], ['search', 'search', 'r_search'], ['qr', 'qr', 'r_qr']];
let radialCenter = null;
function openRadial(plate, keyboard) {
  const r = plate.getBoundingClientRect(), sr = screen.getBoundingClientRect(), k = scale();
  const cx = (r.left + r.width / 2 - sr.left) / k, cy = (r.top + r.height / 2 - sr.top) / k; radialCenter = { cx, cy };
  const rad = $('#radial'); rad.hidden = false;
  rad.innerHTML = `<div class="scrim" data-act="radialClose"></div>` + RADIAL.map(([k2, icn, lbl], i) => {
    const a = (-150 + i * 40) * Math.PI / 180, R = 112;
    return `<button class="rbtn" data-r="${k2}" style="left:${cx + Math.cos(a) * R - 30}px;top:${cy + Math.sin(a) * R - 26}px"><i>${ic(icn, 22)}</i>${t(lbl)}</button>`;
  }).join('');
  gsap.to($('.scrim', rad), { opacity: 1, duration: dur(0.25) });
  $$('.rbtn', rad).forEach((b, i) => {
    gsap.fromTo(b, { x: cx - (parseFloat(b.style.left) + 30), y: cy - (parseFloat(b.style.top) + 26), scale: 0.3, opacity: 0 }, { x: 0, y: 0, scale: 1, opacity: 1, duration: dur(0.42), delay: RM ? 0 : i * 0.03, ease: 'back.out(1.6)' });
    b.addEventListener('click', () => closeRadial(b.dataset.r));
  });
  if (keyboard) $('.rbtn', rad).focus();
}
function hotRadial(p) {
  let hot = null;
  $$('#radial .rbtn').forEach(b => { const x = parseFloat(b.style.left) + 30, y = parseFloat(b.style.top) + 26; const on = Math.hypot(p.x - x, p.y - y) < 40; b.classList.toggle('hot', on); if (on) hot = b.dataset.r; });
  return hot;
}
function closeRadial(choice) {
  const rad = $('#radial'); if (rad.hidden) return;
  gsap.to($$('.rbtn', rad), { scale: 0.4, opacity: 0, duration: dur(0.18), stagger: 0.02 });
  gsap.to($('.scrim', rad), { opacity: 0, duration: dur(0.2), onComplete: () => { rad.hidden = true; rad.innerHTML = ''; } });
  if (!choice) return; haptic(10);
  if (choice === 'sell') openCamera();
  if (choice === 'rada') setTab('rada');
  if (choice === 'search') openSearch();
  if (choice === 'qr') toast(t('qrSoon'), 'qr');
}

/* ------------------------------------------------------------------ tabs */
const TABS = ['home', 'rada', 'act', 'prof'];
function setTab(k) {
  if (top()) popAll(true);
  if (S.searching) closeSearch();
  const prev = S.tab; if (prev === k) { if (k === 'home') snapSheetTo(sheetState.at === 'peek' ? 'half' : 'peek'); else { const sc = $(`#v-${k} .scroll`); sc && sc.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); } return; }
  S.tab = k; S.collapsed = false; haptic(6);
  const dir = TABS.indexOf(k) > TABS.indexOf(prev) ? 1 : -1;
  const from = prev === 'home' ? $('#home') : $(`#v-${prev}`), to = k === 'home' ? $('#home') : $(`#v-${k}`);
  if (k !== 'home') renderTab(k);
  to.hidden = false; to.style.zIndex = 2; from.style.zIndex = 1;
  gsap.fromTo(to, { opacity: 0, x: RM ? 0 : dir * 24 }, { opacity: 1, x: 0, duration: dur(0.32), ease: 'power3.out', clearProps: 'transform' });
  gsap.to(from, { opacity: 0, x: RM ? 0 : -dir * 24, duration: dur(0.24), ease: 'power2.in', onComplete: () => { if (prev !== 'home') from.hidden = true; gsap.set(from, { clearProps: 'all' }); if (prev === 'home') from.style.visibility = 'hidden'; } });
  if (k === 'home') { to.style.visibility = ''; }
  syncDock(); moveInd(true); syncLive();
  $('#statusbar').classList.remove('light');
}
function renderTab(k) {
  const sc = $(`#v-${k} .scroll`);
  if (k === 'rada') {
    const ds = DISHES.filter(d => d.rada && !S.hidden.has(d.id));
    sc.innerHTML = `<h1 class="ltitle">${t('radaTitle')}</h1><p class="lsub">${t('radaSub')}</p>
      <div class="impact"><svg class="ring" width="160" height="160" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">${P.life}</svg><b class="num" id="impactN">0</b><span>${t('impact')}</span><div style="font-size:13px;margin-top:6px;opacity:.85">${t('co2', 412)}</div></div>
      ${ds.map(cardHTML).join('')}`;
    const n = { v: 0 }; gsap.to(n, { v: 312, duration: dur(1.1), ease: 'power2.out', onUpdate: () => { const el = $('#impactN'); if (el) el.textContent = Math.round(n.v); } });
  }
  if (k === 'act') {
    const o = S.order;
    let h = `<h1 class="ltitle">${t('actTitle')}</h1><p class="lsub">${t('actSub')}</p>`;
    if (o) {
      const d = dish(o.id), s = SELLERS[d.seller];
      h += `<p class="gl">${t('active')}</p><div class="order" id="orderCard"><div class="hd">${img(d.img)}<div style="flex:1"><b>${L(d.name)}</b><div class="meta">${s.name} · ${s.area} · ${o.qty} st</div></div></div>
        <div class="steps">${[0, 1, 2, 3].map(i => `<i class="${i <= o.stage ? 'on' : ''}"></i>`).join('')}</div>
        <div class="meta" style="justify-content:space-between"><b style="color:var(--skog)">${T[S.lang].st[o.stage]}</b><span>${t('pickup')} ${d.slot}</span></div>
        ${o.stage >= 1 && o.stage < 3 ? `<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;padding:14px;border-radius:16px;background:var(--bg-grp)"><div><small style="color:var(--ink-3);font-weight:600">${t('code')}</small><div class="code num">${o.code}</div></div><div style="text-align:right;font-size:13px;color:var(--ink-2)">${ic('pin', 14)} ${S.lang === 'sv' ? 'Bergsgatan 14B, port 2' : 'Bergsgatan 14B, door 2'}</div></div>` : ''}
        ${o.stage < 3 ? `<div style="display:flex;gap:8px;margin-top:14px"><button class="dbtn round" data-act="chat" style="width:auto;padding:0 16px">${ic('chat', 18)} ${t('chat')}</button><button class="dbtn primary" data-act="picked">${t('markPicked')}</button></div>` : ''}
      </div>`;
    }
    h += `<p class="gl" style="margin-top:18px">${t('past')}</p>` + (S.past.length ? S.past.map(p => { const d = dish(p.id), s = SELLERS[d.seller]; return `<button class="order" style="display:block;width:100%;text-align:left" data-act="dish" data-id="${d.id}"><div class="hd">${img(d.img)}<div style="flex:1"><b>${L(d.name)}</b><div class="meta">${s.name} · ${p.rated ? stars(p.rated) + ' ' + (S.lang === 'sv' ? 'ditt betyg' : 'your rating') : ''}</div></div>${ic('chev', 18)}</div></button>`; }).join('')
      : `<div class="empty">${img('o1')}<p>${t('noOrders')}</p></div>`);
    sc.innerHTML = h;
  }
  if (k === 'prof') {
    sc.innerHTML = `<h1 class="ltitle">${t('profTitle')}</h1>
      <div style="display:flex;gap:14px;align-items:center;margin:8px 0 18px"><div class="av lg" style="width:64px;height:64px;font-size:26px;background:var(--primary)">${logo(34)}</div><div><b style="font-size:20px">${t('you')}</b><div class="meta">${ic('pin', 13)} ${t('area')}</div>${S.verified ? `<div class="bankid">${ic('shield', 14, 2)} ${t('verifiedYou')}</div>` : ''}</div></div>
      <div class="stats" style="margin-bottom:22px"><div><b class="num">${S.bought}</b><small>${t('bought')}</small></div><div><b class="num">${S.rescued}</b><small>${t('mealsSaved')}</small></div><div><b class="num">${DISHES.filter(d => d.seller === 'me').length}</b><small>${t('sells')}</small></div></div>
      ${S.verified ? '' : `<div class="group"><button class="row" data-act="bankid"><span class="ico" style="background:#183E4F">${ic('shield', 18, 2)}</span><span class="grow">${t('verify')}</span>${ic('chev', 18)}</button></div>`}
      <p class="gl">${t('settings')}</p>
      <div class="group">
        <div class="row"><span class="ico" style="background:#2F7DE1">${ic('globe', 18, 2)}</span><span class="grow">${t('lang')}</span><span class="seg"><button data-act="lang" data-v="sv" aria-pressed="${S.lang === 'sv'}">Svenska</button><button data-act="lang" data-v="en" aria-pressed="${S.lang === 'en'}">English</button></span></div>
        <div class="row"><span class="ico" style="background:#5A554A">${ic('moon', 18, 2)}</span><span class="grow">${t('theme')}</span><span class="seg">${['auto', 'light', 'dark'].map(v => `<button data-act="theme" data-v="${v}" aria-pressed="${S.theme === v}">${t(v)}</button>`).join('')}</span></div>
        <button class="row" data-act="simple" role="switch" aria-checked="${S.simple}"><span class="ico" style="background:var(--skog)">${ic('layout', 18, 2)}</span><span class="grow">${t('simple')}<div style="font-size:12px;color:var(--ink-3)">${t('simpleSub')}</div></span><span class="switch" aria-checked="${S.simple}"></span></button>
        <button class="row" data-act="replay"><span class="ico" style="background:var(--primary)">${ic('replay', 18, 2)}</span><span class="grow">${t('replay')}</span>${ic('chev', 18)}</button>
        <button class="row" data-act="logout"><span class="ico" style="background:#5A554A">${ic('back', 18, 2)}</span><span class="grow">${A[S.lang].logout}</span>${ic('chev', 18)}</button>
        <button class="row" data-act="help"><span class="ico" style="background:#8C8576">${ic('key', 18, 2)}</span><span class="grow">${t('shortcuts')}</span>${ic('chev', 18)}</button>
      </div>
      <p class="gl">${t('aboutApp')}</p><div class="group"><div class="row" style="padding:14px 16px;font-size:14px;color:var(--ink-2);line-height:1.45">${t('aboutTxt')}</div></div>
      <div style="display:flex;justify-content:center;gap:8px;align-items:center;color:var(--ink-3);font:600 13px var(--font);margin-top:10px">${logo(20, 'var(--ink-3)', 'var(--bg)')} Grannmat · prototyp 0.1</div>`;
  }
  bindCollapse(sc);
}
function bindCollapse(sc) {
  if (!sc || sc.__c) return; sc.__c = true; let last = 0;
  sc.addEventListener('scroll', () => {
    const y = sc.scrollTop, d = y - last; last = y;
    if (top() || S.simple) return;
    if (d > 4 && y > 24 && !S.collapsed) { S.collapsed = true; syncDock(); }
    else if (d < -6 && S.collapsed) { S.collapsed = false; syncDock(); }
  }, { passive: true });
}

/* ------------------------------------------------------------------ pages (stack) */
const stack = [];
const top = () => stack[stack.length - 1];
const below = () => (stack.length > 1 ? stack[stack.length - 2].el : (S.tab === 'home' ? $('#home') : $(`#v-${S.tab}`)));

const PAGES = {
  dish(d0) {
    const d = dish(d0.id), s = SELLERS[d.seller];
    const revs = REVIEWS.slice(0, 2);
    return `<button class="backbtn glass" data-act="back" aria-label="Tillbaka">${ic('back', 22, 2.2)}</button>
      <div class="topright"><button class="glass" data-act="saveDish" data-id="${d.id}" aria-label="${t('save')}" style="color:${S.saved.has(d.id) ? 'var(--primary)' : 'inherit'}">${ic('heart', 20, 2, S.saved.has(d.id))}</button></div>
      <div class="scroll" data-scroll>
        <div class="hero" data-hero>${img(d.img, d.rada ? 'g3' : '')}<span style="position:absolute;right:12px;bottom:40px;z-index:2;font-size:11px;font-weight:600;color:#fff;background:rgba(0,0,0,.35);padding:4px 8px;border-radius:8px">${t('exampleImg')}</span></div>
        <div class="pbody">
          ${d.rada ? `<span class="countdown num" style="margin-bottom:10px">${ic('life', 13, 2)} ${t('t_rada')} · ${t('ends')} <span data-cd="${d.exp}">${cd(d.exp)}</span></span>` : ''}
          <h1>${L(d.name)}</h1>
          <div class="meta">${stars(d.rating, 15)} <span>(${d.count})</span> · ${ic('pin', 13)} ${fmtDist(d.dist)} · ${s.area}</div>
          ${d.tags.length ? `<div class="tags">${d.tags.map(x => `<span class="tag-s">${L(TAGS[x])}</span>`).join('')}</div>` : ''}
          <button class="sellerrow" data-act="seller" data-id="${d.seller}"><span class="av" style="background:${s.av}">${s.name[0]}</span><span style="flex:1"><b>${s.name}</b><br><span class="bankid">${ic('shield', 13, 2)} ${t('verified')}</span></span><span style="color:var(--ink-3);font-size:14px">${t('profile')}</span>${ic('chev', 18)}</button>
          <div class="grid2">
            <div class="info"><small>${t('pickup')}</small><b class="num">${d.slot}</b></div>
            <div class="info"><small>${t('remaining')}</small><b>${t('portions', d.portions)}</b></div>
            <div class="info"><small>${t('distance')}</small><b>${fmtDist(d.dist)}</b></div>
            <div class="info"><small>${t('priceL')}</small><b class="num" style="color:var(--primary)">${fmtPrice(d.price)}</b>${d.was ? ` <s style="color:var(--ink-3);font-size:13px">${t('kr', d.was)}</s>` : ''}</div>
          </div>
          <h2 class="sec">${t('about')}</h2><p class="desc">${L(d.desc)}</p>
          <h2 class="sec">${t('allergens')}</h2>
          <div class="allergen">${d.alg.length ? d.alg.map(a => `<span class="al">${ic('warn', 14, 2)} ${L(ALG[a])}</span>`).join('') : `<span class="al none">${ic('check', 14, 2.4)} ${t('noAllergens')}</span>`}</div>
          <p class="note">${t('allergyNote')}</p>
          <h2 class="sec">${t('reviews')} · ${stars(d.rating, 16)}</h2>
          ${revs.map(reviewHTML).join('')}
          <button class="sellerrow" style="justify-content:center;color:var(--primary);font-weight:600" data-act="seller" data-id="${d.seller}">${t('showAll', d.count)}</button>
          <p class="note">${ic('info', 14)} ${t('addrNote')}</p>
        </div>
      </div>`;
  },
  seller(d0) {
    const id = d0.id, s = SELLERS[id], r = sellerRating(id) || 5, n = sellerCount(id);
    const mine = S.myReviews[id];
    return `<button class="backbtn glass" data-act="back" aria-label="Tillbaka">${ic('back', 22, 2.2)}</button>
      <div class="scroll" data-scroll style="padding:0 20px calc(var(--sab) + 120px)">
        <div class="seller-head"><div class="av lg" style="margin:0 auto;background:${s.av}">${s.name[0]}</div><h1>${s.name}</h1>
          <div class="meta" style="justify-content:center">${ic('pin', 13)} ${s.area} · ${t('member')} ${s.since}</div>
          <div class="bankid" style="margin-top:6px">${ic('shield', 14, 2)} ${t('verified')}</div></div>
        <div class="ratingbig"><div><div class="n num">${r.toFixed(1).replace('.', S.lang === 'sv' ? ',' : '.')}</div><div class="meta">${n} ${t('reviews').toLowerCase()}</div></div>
          <div class="bars">${s.bars.map((b, i) => `<div class="bar"><span>${5 - i}</span><i style="--w:${b}%"></i></div>`).join('')}</div></div>
        <div class="stats"><div><b class="num">${s.sold}</b><small>${t('sold')}</small></div><div><b class="num">${s.saved}</b><small>${t('saved')}</small></div><div><b class="num">${s.since}</b><small>${t('since')}</small></div></div>
        <h2 class="sec">${t('dishes')}</h2>
        ${DISHES.filter(d => d.seller === id).map(cardHTML).join('')}
        <h2 class="sec">${t('reviews')}</h2>
        ${mine ? reviewHTML([S.lang === 'sv' ? 'Du' : 'You', mine.stars, [mine.text || mine.tags.join(', '), mine.text || mine.tags.join(', ')]]) : ''}
        ${REVIEWS.map(reviewHTML).join('')}
      </div>`;
  },
  checkout() {
    const d = dish(S.cart.id), s = SELLERS[d.seller], sum = d.price * S.cart.qty;
    return `<div class="scroll" data-scroll style="padding:14px 20px calc(var(--sab) + 120px)">
      <div class="grabber" style="margin:0 auto 14px"></div>
      <div style="display:flex;justify-content:space-between;align-items:center"><h1 class="ltitle" style="font-size:28px">${t('yourOrder')}</h1><button class="dbtn round" data-act="back" aria-label="Stäng">${ic('x', 20)}</button></div>
      <div class="order" style="margin-top:10px"><div class="hd">${img(d.img)}<div style="flex:1"><b>${L(d.name)}</b><div class="meta">${s.name} · ${s.area}</div></div><b class="num">${S.cart.qty} × ${fmtPrice(d.price)}</b></div></div>
      <p class="gl">${t('pickup')}</p>
      <div class="chips" style="margin:0 -20px 8px;padding:0 20px">${[d.slot, ...T[S.lang].slots.slice(0, 2)].map((x, i) => `<button class="chip num" data-act="slot" data-i="${i}" aria-pressed="${(S.slot || 0) === i}">${ic('clock', 15, 2)} ${x}</button>`).join('')}</div>
      <p class="note" style="margin:0 0 18px">${ic('info', 13)} ${t('addrNote')}</p>
      <p class="gl">${t('payWith')}</p>
      <div class="group">
        <div class="row"><span class="ico" style="background:var(--swish)">${ic('check', 18, 2.6)}</span><span class="grow"><b>${t('swish')}</b></span><span style="width:22px;height:22px;border-radius:50%;border:6px solid var(--swish)"></span></div>
        <div class="row" style="opacity:.45"><span class="ico" style="background:#5A554A">${ic('layout', 18, 2)}</span><span class="grow">${t('card')}</span><span class="val">${t('soon')}</span></div>
      </div>
      ${d.alg.length ? `<button class="chk" data-act="algOk" role="checkbox" aria-checked="${!!S.algOk}"><span class="box">${ic('check', 16, 3)}</span><span><b>${t('allergens')}: ${d.alg.map(a => L(ALG[a])).join(', ')}</b><br>${t('allergyOk')}</span></button>` : ''}
      <div style="display:flex;justify-content:space-between;font-size:20px;font-weight:700;margin:22px 4px 0"><span>${t('total')}</span><span class="num">${fmtPrice(sum)}</span></div>
    </div>`;
  },
  camera() {
    return `<div class="camera">${img('f7')}<div class="frame"></div><p class="hint">${t('camHint')}</p></div><div class="flash" id="flash"></div>
      <button class="backbtn" data-act="back" aria-label="Stäng" style="background:rgba(0,0,0,.35);color:#fff">${ic('x', 22, 2.2)}</button>`;
  },
  sellform() {
    const dr = S.draft;
    return `<button class="backbtn glass" data-act="back" aria-label="Tillbaka">${ic('back', 22, 2.2)}</button>
      <div class="scroll" data-scroll style="padding:calc(var(--sat) + 60px) 20px calc(var(--sab) + 120px)">
        <h1 class="ltitle">${t('sellTitle')}</h1>
        <div style="display:flex;gap:12px;margin:10px 0 18px"><div class="thumb" style="width:120px;height:140px">${img('f7')}</div>
          <button class="thumb" data-act="openCamera" style="width:90px;height:140px;display:grid;place-items:center;color:var(--ink-3);box-shadow:inset 0 0 0 1.5px var(--sep)">${ic('camera', 26)}</button></div>
        <label class="field"><span>${t('title')}</span><input data-in="title" value="${dr.title.replace(/"/g, '&quot;')}" placeholder="${t('titlePh')}" maxlength="60"></label>
        <label class="field"><span>${t('descL')}</span><textarea data-in="desc" rows="3" placeholder="${t('descPh')}">${dr.desc}</textarea></label>
        <button class="toggle-card" data-act="draftRada" role="switch" aria-checked="${dr.rada}"><span style="flex:1"><b style="display:flex;gap:6px;align-items:center">${ic('life', 16, 2)} ${t('radaToggle')}</b><div style="font-size:13px;color:var(--ink-2);margin-top:2px">${t('radaToggleSub')}</div></span><span class="switch" aria-checked="${dr.rada}"></span></button>
        <div class="grid2">
          <div class="info"><small>${t('price')}</small><div class="stepper" style="height:40px;background:none;justify-content:space-between"><button data-act="draftNum" data-k="price" data-d="-5" aria-label="-">${ic('minus', 16, 2.2)}</button><b class="num">${fmtPrice(dr.price)}</b><button data-act="draftNum" data-k="price" data-d="5" aria-label="+">${ic('plus', 16, 2.2)}</button></div></div>
          <div class="info"><small>${t('portionsL')}</small><div class="stepper" style="height:40px;background:none;justify-content:space-between"><button data-act="draftNum" data-k="portions" data-d="-1" aria-label="-">${ic('minus', 16, 2.2)}</button><b class="num">${dr.portions}</b><button data-act="draftNum" data-k="portions" data-d="1" aria-label="+">${ic('plus', 16, 2.2)}</button></div></div>
        </div>
        <p class="gl">${t('pickupL')}</p>
        <div class="chips" style="margin:0 -20px 18px;padding:0 20px">${T[S.lang].slots.map((x, i) => `<button class="chip" data-act="draftSlot" data-i="${i}" aria-pressed="${dr.slot === i}">${x}</button>`).join('')}</div>
        <p class="gl">${t('allergensL')}</p>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px">${Object.keys(ALG).map(a => `<button class="chip" data-act="draftAlg" data-a="${a}" aria-pressed="${dr.alg.includes(a)}">${L(ALG[a])}</button>`).join('')}</div>
        <p class="note">${ic('info', 13)} ${t('foodNote')}</p>
      </div>`;
  },
  rate() {
    const o = S.rateFor, d = dish(o.id), s = SELLERS[d.seller], r = S.rateDraft;
    return `<button class="backbtn glass" data-act="back" aria-label="Tillbaka">${ic('back', 22, 2.2)}</button>
      <div class="scroll" data-scroll style="padding:calc(var(--sat) + 70px) 20px calc(var(--sab) + 120px);text-align:center">
        <div class="av lg" style="margin:0 auto 14px;background:${s.av}">${s.name[0]}</div>
        <h1 class="ltitle" style="font-size:30px">${t('rate')}</h1><p class="lsub">${L(d.name)} · ${s.name}</p>
        <div style="display:flex;justify-content:center;gap:6px;margin:10px 0 20px" role="radiogroup" aria-label="Betyg">${[1, 2, 3, 4, 5].map(i => `<button data-act="star" data-v="${i}" role="radio" aria-checked="${r.stars === i}" aria-label="${i}" style="color:${i <= r.stars ? '#E3A008' : 'var(--sep)'}">${ic('star', 44, 0, true)}</button>`).join('')}</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:16px">${T[S.lang].rTags.map(x => `<button class="chip" data-act="rtag" data-v="${x}" aria-pressed="${r.tags.includes(x)}">${x}</button>`).join('')}</div>
        <label class="field" style="text-align:left"><textarea data-in="rtext" rows="3" placeholder="${t('rPh')}">${r.text}</textarea></label>
        <p class="note">${ic('shield', 13)} ${t('rateSub', s.name)}</p>
      </div>`;
  },
};
function reviewHTML([n, st, txt]) {
  return `<div class="review"><div class="top"><span>${n}</span><span style="color:#E3A008;display:flex">${Array.from({ length: 5 }, (_, i) => `<span style="opacity:${i < st ? 1 : .2}">${ic('star', 13, 0, true)}</span>`).join('')}</span></div><p>${L(txt)}</p><span class="verified">${ic('check', 12, 2.6)} ${t('verifiedBuy')}</span></div>`;
}

function push(name, data = {}, opts = {}) {
  const el = document.createElement('section'); el.className = 'page'; el.dataset.page = name;
  el.innerHTML = PAGES[name](data); $('#pages').appendChild(el);
  const entry = { name, data, el, opts }; const under = below(); stack.push(entry);
  el.style.zIndex = 20 + stack.length;
  bindPage(entry);
  if (opts.modal) {
    el.style.borderRadius = '28px 28px 0 0'; el.style.top = (SAT - 8) + 'px'; el.style.boxShadow = '0 -10px 40px rgba(0,0,0,.25)';
    gsap.fromTo(el, { y: H }, { y: 0, duration: dur(0.48), ease: 'power4.out' });
    gsap.to(under, { scale: RM ? 1 : 0.94, borderRadius: 24, duration: dur(0.48), ease: 'power4.out', transformOrigin: '50% 0%' });
  } else if (opts.from && !RM) {
    sharedIn(entry, opts.from);
  } else if (opts.fade) {
    gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: dur(0.3) });
  } else {
    gsap.fromTo(el, { x: RM ? 0 : W, opacity: RM ? 0 : 1 }, { x: 0, opacity: 1, duration: dur(0.44), ease: 'power4.out' });
    gsap.to(under, { x: RM ? 0 : -W * 0.3, duration: dur(0.44), ease: 'power4.out' });
  }
  statusTone(); syncDock(); syncLive();
  return entry;
}
function sharedIn(entry, fromEl) {
  const el = entry.el, hero = $('[data-hero]', el); const src = fromEl.querySelector('img');
  const r = fromEl.getBoundingClientRect(), sr = screen.getBoundingClientRect(), k = scale();
  const from = { x: (r.left - sr.left) / k, y: (r.top - sr.top) / k, w: r.width / k, h: r.height / k };
  entry.origin = fromEl;
  const clone = document.createElement('div');
  clone.style.cssText = `position:absolute;left:0;top:0;width:${from.w}px;height:${from.h}px;border-radius:18px;overflow:hidden;z-index:60;will-change:transform,width,height`;
  clone.innerHTML = src ? `<img src="${src.src}" style="width:100%;height:100%;object-fit:cover">` : '<div class="ph"></div>';
  app.appendChild(clone);
  gsap.set(clone, { x: from.x, y: from.y });
  hero.style.visibility = 'hidden';
  gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
  gsap.to(clone, { x: 0, y: 0, width: W, height: 380, borderRadius: 0, duration: 0.5, ease: 'power4.out', onComplete: () => { hero.style.visibility = ''; clone.remove(); } });
}
function pop(opts = {}) {
  const e = stack.pop(); if (!e) return; const under = below();
  const done = () => { e.el.remove(); statusTone(); };
  if (e.opts.modal) {
    gsap.to(e.el, { y: H, duration: dur(0.36), ease: 'power3.in', onComplete: done });
    gsap.to(under, { scale: 1, borderRadius: 0, duration: dur(0.4), ease: 'power3.out', clearProps: 'transform,borderRadius' });
  } else if (opts.instant) { done(); gsap.set(under, { x: 0, clearProps: 'transform' }); }
  else if (e.origin && document.body.contains(e.origin) && !RM && !opts.slide && $('[data-scroll]', e.el).scrollTop < 40) {
    const r = e.origin.getBoundingClientRect(), sr = screen.getBoundingClientRect(), k = scale();
    const hero = $('[data-hero]', e.el), src = hero.querySelector('img');
    const clone = document.createElement('div');
    clone.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:380px;overflow:hidden;z-index:60`;
    clone.innerHTML = src ? `<img src="${src.src}" style="width:100%;height:100%;object-fit:cover">` : '<div class="ph"></div>';
    app.appendChild(clone); hero.style.visibility = 'hidden';
    gsap.set(under, { x: 0 });
    gsap.to(e.el, { opacity: 0, duration: 0.25, onComplete: done });
    gsap.to(clone, { x: (r.left - sr.left) / k, y: (r.top - sr.top) / k, width: r.width / k, height: r.height / k, borderRadius: 18, duration: 0.42, ease: 'power3.inOut', onComplete: () => clone.remove() });
  } else {
    gsap.to(e.el, { x: RM ? 0 : W, opacity: RM ? 0 : 1, duration: dur(0.36), ease: 'power3.out', onComplete: done });
    gsap.to(under, { x: 0, duration: dur(0.36), ease: 'power3.out', clearProps: 'transform' });
  }
  if (e.name === 'dish') S.qtyDraft = 1;
  syncDock(); syncLive();
}
function popAll(instant) { while (stack.length) pop({ instant }); gsap.set([$('#home'), ...$$('.tabview')], { clearProps: 'transform,borderRadius' }); }
function statusTone() {
  const tp = top(); const sb = $('#statusbar');
  sb.classList.toggle('light', !!tp && (tp.name === 'camera' || (tp.name === 'dish' && ($('[data-scroll]', tp.el) || {}).scrollTop < 300)));
}
function refreshTop() { const tp = top(); if (!tp) return; const sc = $('[data-scroll]', tp.el); const y = sc ? sc.scrollTop : 0; tp.el.innerHTML = PAGES[tp.name](tp.data); bindPage(tp); const sc2 = $('[data-scroll]', tp.el); if (sc2) sc2.scrollTop = y; }
function bindPage(entry) {
  const el = entry.el, sc = $('[data-scroll]', el);
  if (sc) sc.addEventListener('scroll', statusTone, { passive: true });
  $$('[data-in]', el).forEach(inp => inp.addEventListener('input', () => {
    const k = inp.dataset.in;
    if (k === 'rtext') S.rateDraft.text = inp.value; else S.draft[k] = inp.value;
    if (k === 'title') syncDock(true);
  }));
  if (entry.opts.modal) return;
  // interactive edge-swipe back
  let st = null; const tr = tracker();
  el.addEventListener('pointerdown', (e) => { const p = local(e); if (p.x > 24 || stack.length === 0) return; st = { x: p.x, id: e.pointerId }; el.setPointerCapture(e.pointerId); tr.add(p.x, 0); });
  el.addEventListener('pointermove', (e) => { if (!st) return; const p = local(e); const dx = Math.max(0, p.x - st.x); gsap.set(el, { x: dx }); gsap.set(below(), { x: -W * 0.3 * (1 - dx / W) }); tr.add(p.x, 0); });
  const end = (e) => {
    if (!st) return; st = null; const v = tr.v().x; const x = gsap.getProperty(el, 'x');
    if (v > 500 || x + project(v) > W / 2) { pop({ slide: true }); haptic(6); }
    else { gsap.to(el, { x: 0, duration: dur(0.35), ease: 'power3.out' }); gsap.to(below(), { x: -W * 0.3, duration: dur(0.35), ease: 'power3.out' }); }
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}

/* ------------------------------------------------------------------ flows */
function openDish(id, fromEl) { S.qtyDraft = 1; push('dish', { id }, { from: fromEl && fromEl.querySelector('.thumb, .hd, .pin') }); }
function openCamera() {
  if (top() && top().name === 'camera') return;
  if (S.searching) closeSearch();
  S.draft = S.draft || { title: '', desc: '', rada: false, price: 60, portions: 3, slot: 0, alg: [] };
  push('camera', {}, { fade: true });
}
function openSearch() {
  if (top()) popAll(true);
  if (S.tab !== 'home') setTab('home');
  S.searching = true; syncDock(); snapSheetTo('full');
}
function closeSearch() { S.searching = false; S.query = ''; const q = $('#q'); q && q.blur(); renderList(); renderPins(); syncDock(); }
function addToCart(btn) {
  const tp = top(); const d = dish(tp.data.id); const q = S.qtyDraft || 1; S.cart = { id: d.id, qty: q }; S.algOk = false; haptic(14);
  const hero = $('[data-hero] img', tp.el), dock = $('#dock');
  if (hero && !RM) {
    const sr = screen.getBoundingClientRect(), k = scale(), dr = dock.getBoundingClientRect();
    const fly = document.createElement('div'); fly.style.cssText = 'position:absolute;left:0;top:0;width:64px;height:64px;border-radius:50%;overflow:hidden;z-index:70;box-shadow:0 8px 20px rgba(0,0,0,.3)';
    fly.innerHTML = `<img src="${hero.src}" style="width:100%;height:100%;object-fit:cover">`; app.appendChild(fly);
    const sx = W / 2 - 32, sy = 160, ex = (dr.left - sr.left) / k + 30, ey = (dr.top - sr.top) / k + 6;
    gsap.set(fly, { x: sx, y: sy });
    gsap.to(fly, { x: ex, duration: 0.55, ease: 'power1.inOut' });
    gsap.to(fly, { y: ey, duration: 0.55, ease: 'power2.in' });
    gsap.to(fly, { scale: 0.35, opacity: 0.2, duration: 0.55, ease: 'power2.in', onComplete: () => { fly.remove(); gsap.fromTo(dock, { scale: 1 }, { scale: 1.04, duration: 0.12, yoyo: true, repeat: 1 }); } });
    setTimeout(() => syncDock(), 380);
  } else syncDock();
}
function pay() {
  const d = dish(S.cart.id), sum = d.price * S.cart.qty;
  const ov = document.createElement('div'); ov.className = 'swishov';
  ov.innerHTML = sum ? `<div><div class="spinner"></div><b style="font-size:20px">${t('swishTitle')}</b><p style="color:var(--ink-2);margin:6px 0 0">${t('swishWait')}</p><p class="num" style="font:700 28px var(--font);margin:14px 0 0">${t('kr', sum)}</p></div>` : `<div><div class="spinner" style="border-top-color:var(--skog)"></div></div>`;
  app.appendChild(ov); gsap.fromTo(ov, { opacity: 0 }, { opacity: 1, duration: dur(0.25) });
  setTimeout(() => {
    ov.innerHTML = `<div><div style="width:64px;height:64px;border-radius:50%;background:var(--skog);color:#fff;display:grid;place-items:center;margin:0 auto 14px">${ic('check', 34, 3)}</div><b style="font-size:22px">${t('paid')}</b></div>`;
    haptic(20);
    setTimeout(() => {
      S.order = { id: d.id, qty: S.cart.qty, stage: 0, code: String(1000 + Math.floor(Math.random() * 9000)) };
      if (d.rada) S.rescued += S.cart.qty; S.bought += S.cart.qty; S.cart = null;
      popAll(true); if (S.tab !== 'home') { S.tab = 'home'; showOnly('home'); }
      gsap.to(ov, { opacity: 0, duration: dur(0.25), onComplete: () => ov.remove() });
      syncDock(true); signature();
      setTimeout(() => { if (S.order && S.order.stage === 0) { S.order.stage = 1; syncLive(); toast(t('confirmed', SELLERS[d.seller].name.split(' ')[0]), 'check'); if (S.tab === 'act') renderTab('act'); } }, 5000);
    }, 700);
  }, sum ? 1700 : 700);
}
function showOnly(k) {
  $('#home').style.visibility = k === 'home' ? '' : 'hidden';
  TABS.slice(1).forEach(x => { $(`#v-${x}`).hidden = x !== k; gsap.set($(`#v-${x}`), { clearProps: 'all' }); });
  if (k !== 'home') renderTab(k);
  syncDock(); moveInd(false);
}

/* the one signature moment: “Tallriken landar” */
function signature() {
  const plate = $('#plate'); if (!plate) return;
  if (RM) { toast(t('ordered'), 'check'); return; }
  const r = plate.getBoundingClientRect(), sr = screen.getBoundingClientRect(), k = scale();
  const cx = (r.left + r.width / 2 - sr.left) / k, cy = (r.top + r.height / 2 - sr.top) / k;
  const sig = document.createElement('div'); sig.className = 'sig';
  const colors = ['#C2352F', '#F2A93B', '#1F5E46', '#C2352F', '#F2A93B', '#1F5E46'];
  sig.innerHTML = `<div class="p" style="left:${cx}px;top:${cy}px"><svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="none" stroke="var(--skog)" stroke-width="3" stroke-dasharray="95" stroke-dashoffset="95" stroke-linecap="round" transform="rotate(-90 20 20)"/><path d="M13 20.5l5 5 9-10" fill="none" stroke="var(--skog)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="24" stroke-dashoffset="24"/></svg></div>` +
    colors.map((c, i) => `<i class="dot" style="left:${cx}px;top:${cy}px;background:${c}" data-i="${i}"></i>`).join('');
  app.appendChild(sig);
  const p = $('.p', sig), ring = $('circle', sig), chk = $('path', sig), dots = $$('.dot', sig);
  gsap.set(plate, { opacity: 0 });
  const tl = gsap.timeline({ onComplete: () => { sig.remove(); gsap.set(plate, { opacity: 1 }); gsap.fromTo(plate, { scale: 0.8 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1,0.5)' }); toast(t('ordered'), 'check'); syncLive(); } });
  tl.fromTo(p, { y: -cy - 60, rotate: -30 }, { y: 0, rotate: 0, duration: 0.5, ease: 'power2.in' })
    .to(p, { scaleX: 1.14, scaleY: 0.84, duration: 0.08, ease: 'power1.out', onStart: () => haptic(18) })
    .to(p, { scaleX: 1, scaleY: 1, duration: 0.42, ease: 'elastic.out(1,0.45)' })
    .to(ring, { strokeDashoffset: 0, duration: 0.32, ease: 'power2.out' }, '-=0.38')
    .to(chk, { strokeDashoffset: 0, duration: 0.22, ease: 'power2.out' }, '-=0.12');
  dots.forEach((d, i) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; tl.fromTo(d, { x: 0, y: 0, scale: 1, opacity: 1 }, { x: Math.cos(a) * 64, y: Math.sin(a) * 64, scale: 0.4, opacity: 0, duration: 0.55, ease: 'power3.out' }, 0.56); });
  tl.to(p, { scale: 56 / 76, opacity: 0, duration: 0.25, ease: 'power2.in' }, '+=0.12');
}

function toast(msg, icon = 'info') {
  const el = $('#toast'); el.innerHTML = `${ic(icon, 18, 2.2)}<span>${msg}</span>`;
  gsap.killTweensOf(el);
  gsap.timeline().to(el, { y: 0, duration: dur(0.45), ease: 'back.out(1.4)' }).to(el, { y: -120, duration: dur(0.3), ease: 'power2.in' }, '+=2.2');
}

/* ------------------------------------------------------------------ actions (event delegation) */
const ACT = {
  dish: (b) => openDish(b.dataset.id, b),
  pin: (b) => {
    S.selected = b.dataset.id; renderPins(); renderList(); snapSheetTo('half'); haptic(6);
    const d = dish(b.dataset.id); const tx = -(d.x - W / 2), ty = -(d.y - H * 0.24); const fx = mapPos.x, fy = mapPos.y;
    gsap.to({ p: 0 }, { p: 1, duration: dur(0.5), ease: 'power3.out', onUpdate() { const p = this.targets()[0].p; setMap(fx + (tx - fx) * p, fy + (ty - fy) * p); } });
  },
  seller: (b) => push('seller', { id: b.dataset.id }),
  back: () => pop(),
  tab: (b) => setTab(b.dataset.tab),
  filter: (b) => {
    const f = b.dataset.f; if (f === 'all') S.filters.clear(); else S.filters.has(f) ? S.filters.delete(f) : S.filters.add(f);
    S.selected = null; renderChips(); renderList(); renderPins(); haptic(4);
  },
  sheetToggle: () => snapSheetTo(sheetState.at === 'full' ? 'peek' : 'full'),
  search: () => openSearch(), closeSearch: () => closeSearch(),
  locate: () => { centerMap(true); S.selected = null; renderPins(); },
  area: () => toast(t('areaSoon'), 'pin'),
  qty: (b) => { const d = dish(top().data.id); S.qtyDraft = clamp((S.qtyDraft || 1) + +b.dataset.d, 1, d.portions); syncDock(true); haptic(4); },
  addcart: (b) => addToCart(b),
  clearCart: () => { S.cart = null; syncDock(); },
  checkout: () => push('checkout', {}, { modal: true }),
  slot: (b) => { S.slot = +b.dataset.i; refreshTop(); },
  algOk: () => { S.algOk = !S.algOk; refreshTop(); syncDock(true); haptic(4); },
  pay: () => pay(),
  saveDish: (b) => { const id = b.dataset.id; S.saved.has(id) ? S.saved.delete(id) : (S.saved.add(id), toast(t('saved_t'), 'heart')); refreshTop(); haptic(8); },
  follow: (b) => { const id = b.dataset.id; S.following.has(id) ? S.following.delete(id) : S.following.add(id); syncDock(true); haptic(8); },
  chat: () => toast(t('chatSoon'), 'chat'),
  openOrder: () => setTab('act'),
  picked: () => { S.order.stage = 3; S.rateFor = S.order; S.rateDraft = { stars: 0, tags: [], text: '' }; renderTab('act'); syncLive(); push('rate'); },
  star: (b) => { S.rateDraft.stars = +b.dataset.v; refreshTop(); syncDock(true); haptic(6); },
  rtag: (b) => { const v = b.dataset.v, a = S.rateDraft.tags; a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v); refreshTop(); },
  sendReview: () => {
    const o = S.rateFor, d = dish(o.id); S.myReviews[d.seller] = { ...S.rateDraft };
    S.past.unshift({ id: o.id, rated: S.rateDraft.stars }); S.order = null; pop(); renderTab('act'); syncLive(); toast(t('thanks'), 'check');
  },
  shutter: () => {
    const fl = $('#flash'); haptic(15);
    gsap.fromTo(fl, { opacity: 0.9 }, { opacity: 0, duration: dur(0.45), onComplete: () => { const cam = stack.pop(); cam.el.remove(); push('sellform', {}, {}); } });
  },
  flip: () => toast(S.lang === 'sv' ? 'Kameran vänds (demo)' : 'Camera flipped (demo)', 'flip'),
  openCamera: () => toast(S.lang === 'sv' ? 'Lägg till fler bilder (demo)' : 'Add more photos (demo)', 'camera'),
  draftRada: () => { S.draft.rada = !S.draft.rada; if (S.draft.rada) S.draft.price = Math.min(S.draft.price, 30); refreshTop(); haptic(6); },
  draftNum: (b) => { const k = b.dataset.k; S.draft[k] = clamp(S.draft[k] + +b.dataset.d, k === 'price' ? 0 : 1, k === 'price' ? 300 : 20); refreshTop(); haptic(3); },
  draftSlot: (b) => { S.draft.slot = +b.dataset.i; refreshTop(); },
  draftAlg: (b) => { const a = b.dataset.a, arr = S.draft.alg; arr.includes(a) ? arr.splice(arr.indexOf(a), 1) : arr.push(a); refreshTop(); },
  publish: () => {
    const dr = S.draft; const id = 'mine' + Date.now();
    DISHES.unshift({ id, img: 'f7', seller: 'me', price: dr.price, was: dr.rada ? Math.max(dr.price, 60) : 0, rada: dr.rada, exp: Date.now() + 180 * MIN, portions: dr.portions, rating: 5, count: 0, dist: 40, x: ME.x + 30, y: ME.y - 40,
      slot: T.sv.slots[dr.slot].replace(/^\S+\s/, '') .replace('–', ':00–') + ':00', tags: [], alg: [...dr.alg], name: [dr.title, dr.title], desc: [dr.desc || '—', dr.desc || '—'] });
    S.newId = id; S.draft = null; popAll(true); if (S.tab !== 'home') { S.tab = 'home'; showOnly('home'); }
    renderList(); renderPins(); snapSheetTo('half'); syncDock(true); toast(t('published'), 'check'); haptic(20);
  },
  lang: (b) => setLang(b.dataset.v),
  theme: (b) => { S.theme = b.dataset.v; store.set('theme', S.theme); applyTheme(); renderTab('prof'); },
  simple: () => { S.simple = !S.simple; store.set('simple', S.simple); screen.classList.toggle('simple', S.simple); S.collapsed = false; renderTab('prof'); dockState = null; syncDock(true); requestAnimationFrame(() => snapSheetTo(sheetState.at)); },
  replay: () => onboarding(),
  logout: () => { S.user = null; store.set('user', null); showAuth('login'); },
  help: () => toast(S.lang === 'sv' ? '/ sök · 1–4 flikar · N sälj · L språk · D tema · Esc tillbaka' : '/ search · 1–4 tabs · N sell · L language · D theme · Esc back', 'key'),
  bankid: () => { const ov = document.createElement('div'); ov.className = 'swishov'; ov.innerHTML = `<div><div class="spinner" style="border-top-color:#183E4F"></div><b>BankID</b><p style="color:var(--ink-2)">${S.lang === 'sv' ? 'Öppnar BankID (demo)…' : 'Opening BankID (demo)…'}</p></div>`; app.appendChild(ov);
    setTimeout(() => { ov.remove(); S.verified = true; renderTab('prof'); toast(t('verifiedYou'), 'shield'); }, 1400); },
  radialClose: () => closeRadial(null),
};
function setLang(l) {
  if (S.lang === l) return; S.lang = l; store.set('lang', l); applyTheme(); haptic(4);
  const ov = $('#app'); gsap.fromTo(ov, { opacity: 0.4 }, { opacity: 1, duration: dur(0.22), ease: 'power1.inOut' });
  $('#sp').textContent = t('searchPh'); renderChips(); renderList(); renderPins();
  if (S.tab !== 'home') renderTab(S.tab);
  stack.forEach(e => { e.el.innerHTML = PAGES[e.name](e.data); bindPage(e); });
  syncDock(true); syncLive(); snapSheetTo(sheetState.at); side();
}

/* ------------------------------------------------------------------ keyboard */
function bindKeys() {
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName);
    if (e.key === 'Escape') { if (!$('#radial').hidden) return closeRadial(null); if (typing) document.activeElement.blur(); if (top()) return pop(); if (S.searching) return closeSearch(); if ($('.onb')) return; return; }
    if (typing || S.searching || e.metaKey || e.ctrlKey || e.altKey || $('.onb')) return;
    if (e.key === '/') { e.preventDefault(); openSearch(); }
    else if (/^[1-4]$/.test(e.key)) setTab(TABS[+e.key - 1]);
    else if (e.key.toLowerCase() === 'n') openCamera();
    else if (e.key.toLowerCase() === 'l') setLang(S.lang === 'sv' ? 'en' : 'sv');
    else if (e.key.toLowerCase() === 'd') { const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); S.theme = dark ? 'light' : 'dark'; store.set('theme', S.theme); applyTheme(); if (S.tab === 'prof') renderTab('prof'); }
    else if (e.key === '?') ACT.help();
    else if (!top() && S.tab === 'home' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault(); const order = ['peek', 'half', 'full']; const i = order.indexOf(sheetState.at);
      snapSheetTo(order[clamp(i + (e.key === 'ArrowUp' ? 1 : -1), 0, 2)]);
    }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'q') { S.query = e.target.value; renderList(); renderPins(); } });
}

/* ------------------------------------------------------------------ onboarding */
function onboarding() {
  let i = 0; const el = document.createElement('div'); el.className = 'onb'; app.appendChild(el);
  const imgs = ['o1', 'o2', 'o3'];
  const draw = (dir = 0) => {
    const [h, p] = T[S.lang].onb[i];
    el.innerHTML = `<div class="onb-art">${img(imgs[i], i === 1 ? 'g3' : 'g2')}</div>
      <div class="onb-logo glass">${logo(28, '#FBF6EC', '#C2352F').replace('<svg', '<svg style="background:#C2352F;border-radius:50%;padding:2px"')}Grannmat</div>
      <div class="onb-lang"><span class="seg glass" style="border-radius:12px;padding:3px"><button data-l="sv" aria-pressed="${S.lang === 'sv'}">SV</button><button data-l="en" aria-pressed="${S.lang === 'en'}">EN</button></span></div>
      <div class="onb-text"><h1>${h}</h1><p>${p}</p></div>
      <div class="onb-foot"><div class="dots">${[0, 1, 2].map(k => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
        <div style="display:flex;gap:6px;align-items:center">${i < 2 ? `<button data-o="skip" style="padding:0 14px;height:56px;color:var(--ink-2);font-weight:600">${t('skip')}</button>` : ''}<button class="bigbtn" data-o="next">${i < 2 ? t('next') : t('start')} ${ic(i < 2 ? 'arrow' : 'pin', 20, 2.2)}</button></div></div>`;
    if (dir) { gsap.fromTo($('.onb-art img, .onb-art .ph', el), { scale: 1.08, opacity: 0.4 }, { scale: 1, opacity: 1, duration: dur(0.7), ease: 'power3.out' }); gsap.fromTo($$('.onb-text > *', el), { x: dir * 40, opacity: 0 }, { x: 0, opacity: 1, duration: dur(0.45), stagger: 0.05, ease: 'power3.out' }); }
  };
  const go = (d) => { const n = clamp(i + d, 0, 2); if (n === i) return; i = n; draw(d); haptic(4); };
  const finish = () => {
    S.onboarded = true; store.set('onb', true); haptic(12);
    if (!S.user) { showAuth('login', intro); gsap.to(el, { opacity: 0, duration: dur(0.35), delay: 0.25, onComplete: () => el.remove() }); return; }
    gsap.to(el, { opacity: 0, scale: RM ? 1 : 1.04, duration: dur(0.45), ease: 'power2.in', onComplete: () => el.remove() });
    intro();
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.l) { setLang(b.dataset.l); draw(0); }
    if (b.dataset.o === 'next') i < 2 ? go(1) : finish();
    if (b.dataset.o === 'skip') finish();
  });
  let sx = null;
  el.addEventListener('pointerdown', (e) => { sx = local(e).x; });
  el.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = local(e).x - sx; sx = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
  draw(0);
}

/* map + sheet + dock arrive after onboarding / login */
function intro() {
  if (RM) return;
  gsap.fromTo('#mapc', { scale: 1.25, transformOrigin: `${ME.x}px ${ME.y}px` }, { scale: 1, duration: 1.1, ease: 'power3.out', delay: 0.15, clearProps: 'scale', onComplete: () => setMap(mapPos.x, mapPos.y) });
  sheetState.anim && sheetState.anim.stop(); setSheet(H); setTimeout(() => snapSheetTo('peek', -800), 450);
  gsap.fromTo('#dock', { y: 120 }, { y: 0, duration: 0.7, delay: 0.55, ease: 'power4.out', clearProps: 'transform', onStart: () => gsap.set('#dock', { xPercent: -50, x: 0, left: '50%' }) });
}

/* ------------------------------------------------------------------ auth: “Bullen” watches you type */
const A = {
  sv: { hiT: 'Hej granne!', hiS: 'Logga in så visar vi mat från ditt kvarter.', email: 'E-post', emailPh: 'namn@exempel.se', pass: 'Lösenord', show: 'Visa', hide: 'Dölj', forgot: 'Glömt lösenord?', login: 'Logga in', or: 'eller', bankid: 'Fortsätt med BankID', apple: 'Fortsätt med Apple', newHere: 'Ny här?', create: 'Skapa konto', guest: 'Titta runt först',
    suT: 'Bli en granne', suS: 'Det tar 30 sekunder. Vi frågar aldrig om din adress här.', name: 'Förnamn', namePh: 'Vad ska grannarna kalla dig?', terms: 'Jag godkänner villkoren och integritetspolicyn.', have: 'Har du redan konto?', strength: ['För kort', 'Svagt', 'Okej', 'Starkt!'],
    errEmail: 'Den e-postadressen ser lite skum ut.', errPass: 'Lösenordet behöver minst 6 tecken.', errTerms: 'Godkänn villkoren först.', hiName: (n) => `Hej ${n}!`, welcome: (n) => `Välkommen${n ? ', ' + n : ''}!`, bankWait: 'Öppnar BankID (demo)…', logout: 'Logga ut' },
  en: { hiT: 'Hi neighbour!', hiS: 'Sign in and we\'ll show food from your block.', email: 'Email', emailPh: 'name@example.com', pass: 'Password', show: 'Show', hide: 'Hide', forgot: 'Forgot password?', login: 'Sign in', or: 'or', bankid: 'Continue with BankID', apple: 'Continue with Apple', newHere: 'New here?', create: 'Create account', guest: 'Look around first',
    suT: 'Become a neighbour', suS: 'Takes 30 seconds. We never ask for your address here.', name: 'First name', namePh: 'What should neighbours call you?', terms: 'I accept the terms and the privacy policy.', have: 'Already have an account?', strength: ['Too short', 'Weak', 'Okay', 'Strong!'],
    errEmail: 'That email looks a bit off.', errPass: 'The password needs at least 6 characters.', errTerms: 'Please accept the terms first.', hiName: (n) => `Hi ${n}!`, welcome: (n) => `Welcome${n ? ', ' + n : ''}!`, bankWait: 'Opening BankID (demo)…', logout: 'Sign out' },
};
const a = (k, ...x) => { const v = A[S.lang][k]; return typeof v === 'function' ? v(...x) : v; };

function bullenSVG() {
  const dough = '#EDB97F', crust = '#C98A4E', ink = '#2B1A0C';
  const hand = (id) => `<g id="${id}" class="hand"><g class="hand-in"><ellipse cx="2" cy="4" rx="27" ry="23" fill="#7A4A1E" opacity=".22"/><ellipse cx="0" cy="0" rx="27" ry="23" fill="#E2A263" stroke="#A8662F" stroke-width="3"/><path d="M-12 -14v10M0 -17v12M12 -14v10" stroke="#A8662F" stroke-width="3" stroke-linecap="round"/></g></g>`;
  return `<svg class="bullen" viewBox="0 0 240 240" aria-hidden="true">
    <ellipse class="b-shadow" cx="120" cy="226" rx="70" ry="9" fill="#000" opacity=".14"/>
    <g class="b-body">
      <g class="b-hat"><path d="M92 50 120 24l28 26" fill="none" stroke="#FBF6EC" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 50 120 24l28 26" fill="none" stroke="#C2352F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>
      <circle cx="120" cy="134" r="84" fill="${dough}" stroke="${crust}" stroke-width="4"/>
      <path d="M120 134m-6 0a6 6 0 1 1 12 0a14 14 0 1 1 -28 0a24 24 0 1 1 48 0a36 36 0 1 1 -72 0a50 50 0 1 1 100 0" fill="none" stroke="${crust}" stroke-width="7" stroke-linecap="round" opacity=".38"/>
      <ellipse cx="88" cy="88" rx="26" ry="12" fill="#fff" opacity=".22" transform="rotate(-25 88 88)"/>
      ${[[70, 92], [160, 86], [176, 128], [64, 178], [150, 196], [102, 70], [186, 168]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="7" height="5" rx="2" fill="#fff" opacity=".85" transform="rotate(${i * 37} ${x} ${y})"/>`).join('')}
      <ellipse class="cheek" cx="72" cy="156" rx="13" ry="8" fill="#E9786B" opacity=".45"/><ellipse class="cheek" cx="168" cy="156" rx="13" ry="8" fill="#E9786B" opacity=".45"/>
      <g class="eye" id="eyeL" transform="translate(92 124)"><ellipse rx="17" ry="19" fill="#fff" stroke="${ink}" stroke-width="3"/><g class="pupil"><circle r="8" fill="${ink}"/><circle cx="3" cy="-3" r="2.6" fill="#fff"/></g><path class="star" d="M0-10 3 -3 10 -3 4.5 1.5 6.5 9 0 4.5 -6.5 9 -4.5 1.5 -10 -3 -3 -3Z" fill="#F2A93B" stroke="${ink}" stroke-width="1.5" opacity="0"/><ellipse class="lid" rx="18.5" ry="20.5" fill="${dough}" transform="scale(1 0)"/></g>
      <g class="eye" id="eyeR" transform="translate(148 124)"><ellipse rx="17" ry="19" fill="#fff" stroke="${ink}" stroke-width="3"/><g class="pupil"><circle r="8" fill="${ink}"/><circle cx="3" cy="-3" r="2.6" fill="#fff"/></g><path class="star" d="M0-10 3 -3 10 -3 4.5 1.5 6.5 9 0 4.5 -6.5 9 -4.5 1.5 -10 -3 -3 -3Z" fill="#F2A93B" stroke="${ink}" stroke-width="1.5" opacity="0"/><ellipse class="lid" rx="18.5" ry="20.5" fill="${dough}" transform="scale(1 0)"/></g>
      <g class="mouths" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round">
        <path data-m="smile" d="M104 162 Q120 176 136 162"/>
        <ellipse data-m="o" cx="120" cy="166" rx="7" ry="8" fill="${ink}" stroke="none" opacity="0"/>
        <path data-m="grin" d="M100 158 Q120 190 140 158 Z" fill="${ink}" opacity="0"/>
        <path data-m="wobble" d="M102 168 q6 -6 12 0 t12 0 t12 0" opacity="0"/>
        <path data-m="smirk" d="M106 166 Q124 172 138 158" opacity="0"/>
      </g>
      <path class="sweat" d="M190 96c0 0-8 10-8 15a8 8 0 0 0 16 0c0-5-8-15-8-15z" fill="#9ED4F2" stroke="#2B1A0C" stroke-width="2" opacity="0"/>
    </g>
    ${hand('handL')}${hand('handR')}
  </svg>`;
}

function showAuth(mode = 'login', onDone) {
  const el = document.createElement('div'); el.className = 'auth ' + mode; app.appendChild(el);
  const stickers = [['f1', 30, 112, 64], ['f2', 312, 96, 58], ['f8', 22, 290, 50], ['f3', 330, 270, 54]];
  el.innerHTML = `
    <div class="auth-marquee" aria-hidden="true"><span></span></div>
    ${stickers.map(([k, x, y, s]) => `<div class="sticker" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px">${img(k)}</div>`).join('')}
    <button class="auth-guest glass" data-a="guest"></button>
    <div class="bubble" aria-live="polite"></div>
    <div class="bullen-wrap">${bullenSVG()}</div>
    <form class="auth-card" novalidate></form>`;
  const card = $('.auth-card', el), svg = $('.bullen', el), bubble = $('.bubble', el);
  const q = (s) => svg.querySelector(s);
  const pupils = [...svg.querySelectorAll('.pupil')], lids = [...svg.querySelectorAll('.lid')], stars = [...svg.querySelectorAll('.star')];
  const hL = q('#handL'), hR = q('#handR');
  const REST = { L: { x: 52, y: 214, r: -10 }, R: { x: 188, y: 214, r: 10 } };
  const COVER = { L: { x: 92, y: 124, r: 0 }, R: { x: 148, y: 124, r: 0 } };
  const PEEK = { L: { x: 86, y: 150, r: -24 }, R: { x: 154, y: 150, r: 24 } };
  // position lives on the outer <g>, rotation on the inner one (around the hand's own centre), so they never fight
  const hInL = hL.firstElementChild, hInR = hR.firstElementChild;
  const placeHand = (g, inner, h, d, ease) => {
    gsap.to(g, { attr: { transform: `translate(${h.x} ${h.y})` }, duration: dur(d), ease, overwrite: 'auto' });
    gsap.to(inner, { attr: { transform: `rotate(${h.r})` }, duration: dur(d), ease, overwrite: 'auto' });
  };
  const setHands = (p, d = 0.42, ease = 'back.out(1.6)') => { placeHand(hL, hInL, p.L, d, ease); placeHand(hR, hInR, p.R, d, ease); };
  hL.setAttribute('transform', `translate(${REST.L.x} ${REST.L.y})`); hInL.setAttribute('transform', `rotate(${REST.L.r})`);
  hR.setAttribute('transform', `translate(${REST.R.x} ${REST.R.y})`); hInR.setAttribute('transform', `rotate(${REST.R.r})`);
  let state = 'idle', showPw = false;
  const mouth = (m) => svg.querySelectorAll('[data-m]').forEach(p => gsap.to(p, { opacity: p.dataset.m === m ? 1 : 0, duration: dur(0.15) }));
  const look = (dx, dy) => pupils.forEach(p => gsap.to(p, { x: clamp(dx, -7, 7), y: clamp(dy, -7, 8), duration: dur(0.18), ease: 'power2.out' }));
  const tilt = (deg) => gsap.to(q('.b-body'), { rotation: deg, svgOrigin: '120 220', duration: dur(0.4), ease: 'power2.out' });
  const starEyes = (on) => { gsap.to(stars, { opacity: on ? 1 : 0, scale: on ? 1.25 : 0.6, svgOrigin: '0 0', duration: dur(0.25), ease: 'back.out(2)' }); gsap.to(pupils, { opacity: on ? 0 : 1, duration: dur(0.15) }); };
  const sweat = (on) => gsap.to(q('.sweat'), { opacity: on ? 1 : 0, y: on ? 6 : 0, duration: dur(0.3) });
  // blink forever
  let blinkT; const blink = () => { if (!document.body.contains(el)) return; if (state !== 'cover') gsap.to(lids, { scaleY: 1, duration: 0.07, yoyo: true, repeat: 1, svgOrigin: '0 0', ease: 'power1.in' }); blinkT = setTimeout(blink, 2200 + Math.random() * 3200); };
  gsap.set(lids, { scaleY: 0, svgOrigin: '0 0' }); blinkT = setTimeout(blink, 1500);
  if (!RM) {
    gsap.to(q('.b-body'), { scaleY: 1.025, scaleX: 0.99, svgOrigin: '120 220', duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    $$('.sticker', el).forEach((s, i) => gsap.to(s, { y: i % 2 ? 12 : -12, rotation: i % 2 ? 8 : -8, duration: 2.2 + i * 0.4, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    gsap.fromTo($('.bullen-wrap', el), { y: 260, scale: 0.6 }, { y: 0, scale: 1, duration: 0.9, ease: 'back.out(1.5)', delay: 0.1 });
    gsap.fromTo(card, { y: 420 }, { y: 0, duration: 0.7, ease: 'power4.out', delay: 0.05 });
    gsap.fromTo($$('.sticker', el), { scale: 0 }, { scale: 1, duration: 0.6, stagger: 0.07, ease: 'back.out(2)', delay: 0.35 });
  }
  // eyes follow the pointer when nothing is focused
  el.addEventListener('pointermove', (e) => {
    if (state !== 'idle') return; const p = local(e), r = $('.bullen-wrap', el), cx = r.offsetLeft + r.offsetWidth / 2, cy = r.offsetTop + r.offsetHeight * 0.52;
    look((p.x - cx) / 22, (p.y - cy) / 28); tilt(clamp((p.x - cx) / 40, -4, 4));
    $$('.sticker', el).forEach((s, i) => gsap.to(s, { x: (p.x - W / 2) * (i % 2 ? -0.03 : 0.04), duration: 0.6, overwrite: 'auto' }));
  });
  const say = (txt) => { if (!txt) { gsap.to(bubble, { opacity: 0, scale: 0.6, duration: dur(0.2) }); return; } bubble.textContent = txt; gsap.to(bubble, { opacity: 1, scale: 1, duration: dur(0.3), ease: 'back.out(2.2)' }); };
  const watch = (inp) => { const len = inp.value.length; const dx = -7 + Math.min(len, 32) * 0.44; look(dx, 7); tilt(clamp(dx * 0.5, -4, 4)); };
  const cover = () => { state = 'cover'; setHands(COVER); mouth('o'); tilt(0); };
  const peek = () => { state = 'peek'; setHands(PEEK, 0.38); mouth('smirk'); look(4, 8); };
  const rest = () => { state = 'idle'; setHands(REST, 0.5, 'power3.out'); mouth('smile'); starEyes(false); };
  const shake = () => { haptic(30); gsap.fromTo(q('.b-body'), { x: -10 }, { x: 0, duration: dur(0.5), ease: 'elastic.out(1.2,0.25)' }); mouth('wobble'); setHands(REST, 0.3); state = 'idle'; };
  const jump = (done) => {
    starEyes(true); mouth('grin'); setHands({ L: { x: 30, y: 120, r: -40 }, R: { x: 210, y: 120, r: 40 } }, 0.3); haptic(25);
    if (RM) { setTimeout(done, 400); return; }
    const tl = gsap.timeline({ onComplete: done });
    tl.to(q('.b-body'), { scaleY: 0.86, scaleX: 1.1, svgOrigin: '120 220', duration: 0.12 })
      .to($('.bullen-wrap', el), { y: -60, duration: 0.32, ease: 'power2.out' }, '>')
      .to(q('.b-body'), { scaleY: 1.06, scaleX: 0.96, svgOrigin: '120 220', duration: 0.2 }, '<')
      .to(q('.b-shadow'), { scaleX: 0.6, svgOrigin: '120 226', opacity: 0.06, duration: 0.3 }, '<')
      .to($('.bullen-wrap', el), { y: 0, duration: 0.35, ease: 'bounce.out' })
      .to(q('.b-shadow'), { scaleX: 1, opacity: 0.14, duration: 0.3 }, '<')
      .to(el, { opacity: 0, duration: 0.35, delay: 0.35 });
  };
  const fieldErr = (inp, msg) => { const f = inp.closest('.af'); f.classList.add('err'); f.querySelector('.af-err').textContent = msg; gsap.fromTo(f, { x: -8 }, { x: 0, duration: dur(0.45), ease: 'elastic.out(1.4,0.3)' }); };
  const strength = (v) => (v.length < 6 ? 0 : (/[A-ZÅÄÖ]/.test(v) + /\d/.test(v) + /[^\wåäöÅÄÖ]/.test(v) + (v.length >= 10)) >= 2 ? 3 : (/\d|[A-ZÅÄÖ]/.test(v) ? 2 : 1));

  function render(m) {
    mode = m; el.className = 'auth ' + m; const su = m === 'signup';
    $('.auth-guest', el).textContent = a('guest');
    $('.auth-marquee span', el).textContent = (su ? (S.lang === 'sv' ? 'BLI GRANNE · ' : 'BE A NEIGHBOUR · ') : (S.lang === 'sv' ? 'HEJ GRANNE · ' : 'HI NEIGHBOUR · ')).repeat(6);
    card.innerHTML = `
      <div class="auth-top"><h1>${su ? a('suT') : a('hiT')}</h1><span class="seg"><button type="button" data-a="lang" data-v="sv" aria-pressed="${S.lang === 'sv'}">SV</button><button type="button" data-a="lang" data-v="en" aria-pressed="${S.lang === 'en'}">EN</button></span></div>
      <p class="auth-sub">${su ? a('suS') : a('hiS')}</p>
      ${su ? `<label class="af"><span>${a('name')}</span><div class="af-in">${ic('user', 20)}<input name="name" autocomplete="given-name" placeholder="${a('namePh')}" maxlength="24"></div><small class="af-err"></small></label>` : ''}
      <label class="af"><span>${a('email')}</span><div class="af-in">${ic('chat', 20)}<input name="email" type="email" inputmode="email" autocomplete="email" placeholder="${a('emailPh')}"></div><small class="af-err"></small></label>
      <label class="af"><span>${a('pass')}</span><div class="af-in">${ic('key', 20)}<input name="pass" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" placeholder="••••••••"><button type="button" class="eye-btn" data-a="eye" aria-pressed="false">${a('show')}</button></div>
        ${su ? `<div class="meter" aria-live="polite"><i></i><i></i><i></i><b></b></div>` : ''}<small class="af-err"></small></label>
      ${su ? `<button type="button" class="chk terms" data-a="terms" role="checkbox" aria-checked="false"><span class="box">${ic('check', 16, 3)}</span><span>${a('terms')}</span></button><small class="af-err terms-err"></small>` : `<button type="button" class="link-btn" data-a="forgot">${a('forgot')}</button>`}
      <button class="bigbtn auth-go" type="submit">${su ? a('create') : a('login')} ${ic('arrow', 20, 2.2)}</button>
      ${su ? '' : `<div class="or"><span>${a('or')}</span></div>
      <div class="alt"><button type="button" class="alt-btn bankid-btn" data-a="bankid">${ic('shield', 20, 2)} ${a('bankid')}</button><button type="button" class="alt-btn apple-btn" data-a="apple"><svg width="18" height="20" viewBox="0 0 18 20" fill="currentColor" aria-hidden="true"><path d="M14.9 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2.1-.9-3.4-.9C4.300 4.800 2.700 5.800 1.800 7.300c-1.900 3.200-.5 8 1.300 10.600.9 1.300 1.900 2.700 3.300 2.600 1.300-.1 1.800-.8 3.400-.8s2 .8 3.400.8c1.400 0 2.300-1.300 3.200-2.600 1-1.500 1.400-2.900 1.400-3-.1 0-2.800-1.100-2.900-4.300zM12.300 3c.7-.9 1.200-2.100 1.100-3.300-1 0-2.300.7-3 1.600-.7.800-1.200 2-1.100 3.200 1.100.1 2.300-.6 3-1.500z"/></svg> ${a('apple')}</button></div>`}
      <p class="auth-switch">${su ? a('have') : a('newHere')} <button type="button" data-a="switch">${su ? a('login') : a('create')}</button></p>`;
    rest(); say(null); showPw = false;
    if (!RM) gsap.fromTo(card.children, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.03, ease: 'power3.out' });
  }
  render(mode);

  el.addEventListener('focusin', (e) => {
    const n = e.target.name; if (!n) return;
    if (n === 'pass') { showPw ? peek() : cover(); } else { if (state !== 'idle') setHands(REST, 0.4, 'power3.out'); state = 'watch'; mouth('smile'); watch(e.target); }
  });
  el.addEventListener('focusout', () => setTimeout(() => { if (!el.contains(document.activeElement) || !document.activeElement.name) { rest(); look(0, 0); tilt(0); } }, 30));
  el.addEventListener('input', (e) => {
    const t2 = e.target; const f = t2.closest('.af'); if (f) { f.classList.remove('err'); const er = f.querySelector('.af-err'); if (er) er.textContent = ''; }
    if (t2.name === 'email' || t2.name === 'name') watch(t2);
    if (t2.name === 'name') say(t2.value.trim() ? a('hiName', t2.value.trim()) : null);
    if (t2.name === 'pass') {
      if (state === 'cover' && !RM) { const pd = (n) => n.querySelectorAll('ellipse')[1]; gsap.fromTo([pd(hInL), pd(hInR)], { attr: { ry: 25 } }, { attr: { ry: 23 }, duration: 0.14, overwrite: 'auto' }); }
      if (showPw) look(-7 + Math.min(t2.value.length, 24) * 0.6, 8);
      const m = $('.meter', el); if (m) { const s = strength(t2.value); m.dataset.s = s; m.querySelector('b').textContent = t2.value ? a('strength')[s] : '';
        sweat(t2.value && s <= 1); if (s === 3) { starEyes(true); } else starEyes(false); }
    }
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a;
    if (k === 'eye') { showPw = !showPw; const inp = $('input[name="pass"]', el); inp.type = showPw ? 'text' : 'password'; b.textContent = showPw ? a('hide') : a('show'); b.setAttribute('aria-pressed', showPw); inp.focus(); showPw ? peek() : cover(); haptic(6); }
    if (k === 'switch') { haptic(8); const toSu = mode === 'login';
      if (!RM) { gsap.to(q('.b-body'), { rotation: toSu ? 360 : -360, svgOrigin: '120 134', duration: 0.7, ease: 'back.inOut(1.4)', onComplete: () => gsap.set(q('.b-body'), { rotation: 0 }) }); gsap.to(card, { y: 30, opacity: 0, duration: 0.18, onComplete: () => { render(toSu ? 'signup' : 'login'); gsap.to(card, { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }); } }); }
      else render(toSu ? 'signup' : 'login'); }
    if (k === 'lang') { setLang(b.dataset.v); render(mode); }
    if (k === 'terms') { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); $('.terms-err', el).textContent = ''; if (on) { mouth('grin'); setTimeout(() => state !== 'cover' && mouth('smile'), 700); } haptic(5); }
    if (k === 'forgot') toast(S.lang === 'sv' ? 'Vi skickar en länk till din e-post (demo)' : 'We\'ll email you a link (demo)', 'chat');
    if (k === 'guest') done(null);
    if (k === 'apple') { toast(S.lang === 'sv' ? 'Apple-inloggning (demo)' : 'Apple sign-in (demo)', 'user'); jump(() => done({ name: '' })); }
    if (k === 'bankid') { say(a('bankWait')); look(0, -6); setTimeout(() => { say(null); S.verified = true; jump(() => done({ name: '', bankid: true })); }, 1300); }
  });
  card.addEventListener('submit', (e) => {
    e.preventDefault(); const fd = new FormData(card); const email = String(fd.get('email') || '').trim(), pass = String(fd.get('pass') || ''), name = String(fd.get('name') || '').trim();
    let bad = false;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { fieldErr($('input[name="email"]', el), a('errEmail')); bad = true; }
    if (pass.length < 6) { fieldErr($('input[name="pass"]', el), a('errPass')); bad = true; }
    if (mode === 'signup' && $('.terms', el).getAttribute('aria-checked') !== 'true') { $('.terms-err', el).textContent = a('errTerms'); bad = true; }
    if (bad) { document.activeElement && document.activeElement.blur(); shake(); return; }
    document.activeElement && document.activeElement.blur(); say(a('welcome', name)); jump(() => done({ name, email }));
  });
  function done(user) {
    clearTimeout(blinkT); S.user = user || { guest: true }; store.set('user', S.user);
    gsap.to(el, { opacity: 0, duration: dur(0.3), onComplete: () => { gsap.killTweensOf(el.querySelectorAll('*')); el.remove(); } });
    if (S.tab === 'prof') renderTab('prof');
    onDone && onDone();
  }
}

/* ------------------------------------------------------------------ desktop side panels */
function side() {
  $('#sideLogo').innerHTML = `<div style="width:56px;height:56px;border-radius:14px;background:#C2352F;display:grid;place-items:center;box-shadow:0 8px 20px -6px rgba(194,53,47,.5)">${logo(40)}</div>`;
  $('#sideLead').textContent = t('lead'); $('#sideHint').textContent = t('hint'); $('#kbdTitle').textContent = t('kbd');
  const ks = [['/', t('k_search')], ['Esc', t('k_back')], ['1–4', t('k_tabs')], ['N', t('k_sell')], ['↑ ↓', t('k_sheet')], ['L', t('k_lang')], ['D', t('k_theme')], ['?', t('k_help')]];
  $('#kbdList').innerHTML = ks.map(([k, v]) => `<kbd>${k}</kbd><span>${v}</span>`).join('');
}
function bindDevice() {
  $$('[data-dev]').forEach(b => b.addEventListener('click', () => {
    $$('[data-dev]').forEach(x => x.setAttribute('aria-pressed', x === b));
    phone.classList.toggle('max', b.dataset.dev === 'max'); measure(); dockState = null; syncDock(true); snapSheetTo(sheetState.at); centerMap(false);
  }));
}
function measure() { W = screen.offsetWidth; H = screen.offsetHeight; SAT = $('#probe') ? $('#probe').offsetHeight : 59; }

/* ------------------------------------------------------------------ boot */
function boot() {
  applyTheme(); shell(); measure();
  renderChips(); renderList(); renderPins(); centerMap(false);
  syncDock(true); setSheet(detents().peek); sheetState.at = 'peek'; $('#sheetToggle').textContent = S.lang === 'sv' ? 'Visa alla' : 'Show all';
  bindMap(); bindSheet(); bindKeys(); bindDevice(); side();
  bindCollapse($('#list'));
  app.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || !app.contains(b)) return; const f = ACT[b.dataset.act]; if (f) { e.preventDefault(); f(b, e); } });
  setInterval(() => $$('[data-cd]').forEach(el => { el.textContent = cd(+el.dataset.cd); }), 1000);
  addEventListener('resize', () => { const oW = W, oH = H; measure(); if (oW !== W || oH !== H) { dockState = null; syncDock(true); snapSheetTo(sheetState.at); } });
  if (!S.onboarded) onboarding(); else if (!S.user) showAuth('login', intro);
}
boot();
})();
