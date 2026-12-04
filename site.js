/* Grannmat website. Vanilla JS + GSAP. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = (d) => (RM ? 0 : d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = { get(k, d) { try { const v = localStorage.getItem('gm-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('gm-' + k, JSON.stringify(v)); } catch (e) {} } };

/* ------------------------------------------------ data: from the API (Node server, or the same rules in the browser) */
const SEED = window.GM_SEED, API = window.GM_API, CORE = window.GM_CORE;
const MIN = 60000;
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SELLERS = {}, DISHES = [];
// names are escaped once here because they end up in HTML; posted dishes come from other users
function setCatalog(c) {
  Object.keys(SELLERS).forEach(k => delete SELLERS[k]);
  Object.entries(c.sellers).forEach(([k, v]) => { SELLERS[k] = { ...v, name: esc(v.name), area: esc(v.area) }; });
  DISHES.splice(0, DISHES.length, ...c.dishes.map(d => ({ ...d, id: String(d.id), name: d.name.map(esc), desc: d.desc.map(esc) })));
}
setCatalog(CORE.catalog(CORE.fresh(SEED)));
const ALG = { gluten: ['Gluten', 'Gluten'], milk: ['Mjölk', 'Milk'], egg: ['Ägg', 'Egg'], sesame: ['Sesam', 'Sesame'], celery: ['Selleri', 'Celery'], nuts: ['Nötter', 'Tree nuts'], fish: ['Fisk', 'Fish'], soy: ['Soja', 'Soy'] };
const TAGS = { vegan: ['Vegansk', 'Vegan'], halal: ['Halal', 'Halal'], gf: ['Glutenfri', 'Gluten free'], husman: ['Husmanskost', 'Swedish classic'], fika: ['Fika', 'Fika'] };
const REVIEWS = [
  ['Maja Lindqvist', '#1F5E46', 'kottbullar', ['Precis som hemma. Varm och god, och Lars var supertrevlig vid dörren.', 'Just like home. Warm and tasty, and Lars was lovely at the door.']],
  ['Ahmed Yousef', '#C2352F', 'falafel', ['Stor portion och snyggt förpackat. Jag har beställt tre gånger nu.', 'Big portion and nicely packed. I have ordered three times now.']],
  ['Elin Berg', '#B7791F', 'kanelbullar', ['Bullarna var fortfarande ljumma när jag hämtade dem klockan elva.', 'The buns were still warm when I picked them up at eleven.']],
  ['Oskar Nyström', '#2F5C8A', 'surdeg', ['Fick två limpor för tjugo kronor som annars hade slängts. Rostade dem hela veckan.', 'Got two loaves for twenty kronor that would have been thrown away. Toasted them all week.']],
];
const AREAS = SEED.areas;
const ME = { x: 530, y: 650 };

/* ------------------------------------------------ i18n */
const T = {
  sv: {
    skip: 'Hoppa till innehållet', navExplore: 'Utforska', navRada: 'Rädda maten', navHow: 'Så funkar det', navSell: 'Sälj mat', login: 'Logga in', theme: 'Mörkt läge',
    eyebrow: 'Malmö · öppet nu', heroTitle: 'Middag från grannen,<br>några kvarter bort.',
    heroSub: 'Grannar i ditt kvarter lagar lite extra och säljer resten. Du ser betyget, hämtar om tio minuter och ingen mat hamnar i soporna.',
    searchPh: 'Köttbullar, soppa, kanelbullar', cta: 'Hitta mat nära dig', allAreas: 'Hela Malmö',
    chips: [['38', 'grannar lagar i dag'], ['4,8', 'snittbetyg'], ['2 914', 'portioner räddade']],
    exEyebrow: 'Utforska', exTitle: 'Lagat i dag, i ditt kvarter', exSub: 'Allt nedan är lagat i ett hemkök i Malmö i dag. Klicka på en rätt för allergener, upphämtning och omdömen.',
    filters: [['all', 'Allt'], ['home', 'Hemlagat'], ['rada', 'Rädda maten'], ['vegan', 'Veganskt'], ['halal', 'Halal'], ['near', 'Under 500 m']],
    list: 'Lista', map: 'Karta', free: 'Gratis', kr: 'kr', portions: (n) => `${n} kvar`, pickup: 'Hämta', away: 'bort',
    empty: 'Inget matchar just nu.', emptySub: 'Prova ett annat filter eller hela Malmö.', reset: 'Visa allt',
    tagline: 'Maten som blir över i ett kök blir middag i nästa, några trappor bort.', taglineHl: ['middag'],
    raEyebrow: 'Rädda maten', raTitle: 'Hämta innan klockan tickar ut', raSub: 'Rester från kalas, bröd från i går och äpplen från trädgården. Billigt eller gratis, så länge du hämtar i tid.', left: 'kvar',
    howEyebrow: 'Så funkar det', howTitle: 'Tre steg från grannens kök till ditt bord',
    steps: [['Se vad som lagas nära dig', 'Kartan visar rätter från ditt kvarter, med betyg, pris och hur långt det är.'], ['Beställ och betala med Swish', 'Pengarna reserveras och går till säljaren först när du har hämtat.'], ['Hämta, ät och betygsätt', 'Du får en hämtkod. Efteråt sätter du betyg så att nästa granne vet vad som väntar.']],
    proofEyebrow: 'Grannarna tycker', proofTitle: 'Betyg på varje säljare, efter varje hämtning',
    stats: [['4.8', 1, '', 'Snittbetyg', 'Från 1 327 omdömen efter hämtning.'], ['2914', 0, '', 'Portioner räddade', 'Mat som annars hade slängts.'], ['412', 0, ' m', 'Typiskt avstånd', 'Medianen mellan kök och köpare.'], ['9', 0, '', 'Kvarter i Malmö', 'Lund och Göteborg står på tur.']],
    sellEyebrow: 'Sälj mat', sellTitle: 'Lagar du alltid lite för mycket?', sellSub: 'Lägg upp en rätt på under en minut. Du bestämmer pris, portioner och när grannarna får hämta.',
    sellList: [['Du sätter priset', 'eller ger bort det gratis som Rädda maten.'], ['Pengarna kommer med Swish', 'direkt efter att köparen har hämtat.'], ['Din adress syns aldrig', 'förrän en beställning är bekräftad.']],
    sellCta: 'Lägg upp din första rätt',
    faqEyebrow: 'Frågor', faqTitle: 'Det grannar brukar undra',
    faq: [
      ['Är det lagligt att sälja mat från sitt hemkök?', 'Privatpersoner får sälja mat i liten skala. Säljare som säljer regelbundet behöver registrera sig hos kommunen. Vi visar en guide när du lägger upp din första rätt. Den juridiska delen är inte granskad än.'],
      ['Hur vet jag att maten är säker?', 'Varje rätt visar allergener, när den lagades och hur den har förvarats. Säljare med lågt betyg eller klagomål pausas automatiskt.'],
      ['Hur betalar jag?', 'Med Swish. Beloppet reserveras när du beställer och dras först när du har hämtat. Hämtar du inte får du pengarna tillbaka.'],
      ['Vad är Rädda maten?', 'Mat som annars skulle slängas, till exempel rester från kalas eller bröd från i går. Den är billig eller gratis och har en tid då den måste hämtas.'],
      ['Ser andra min adress?', 'Nej. Köpare ser bara ungefär vilket kvarter. Den exakta adressen visas för den som har en bekräftad beställning.'],
      ['Vad kostar det?', 'Det är gratis att titta runt och att köpa. Säljare betalar en liten avgift per såld portion. Exakt avgift bestäms före lansering.'],
      ['Kan jag avboka?', 'Ja, fram till en timme innan hämtningen börjar. Säljaren får en notis direkt.'],
      ['Finns det en app?', 'Webbplatsen fungerar som en app i mobilen. Lägg till den på hemskärmen så öppnas den i helskärm.'],
    ],
    finalTitle: 'Någon i ditt kvarter lagar middag just nu.', finalSub: 'Det kostar ingenting att titta runt och du betalar först när du hämtar.',
    demo: 'Prototyp, inga riktiga beställningar.', privacy: 'Integritetspolicy', terms: 'Villkor', cookies: 'Cookies', appLink: 'Appversionen',
    legalBody: 'Det här är en prototyp. Riktiga villkor, integritetspolicy och cookieinformation publiceras före lansering. Prototypen sparar bara språk, tema och varukorg i din egen webbläsare.',
    close: 'Stäng', cart: 'Varukorg', cartEmpty: 'Korgen är tom', cartEmptySub: 'Hitta något gott i ditt kvarter.', total: 'Totalt', pay: 'Betala med Swish', paying: 'Väntar på Swish',
    paidT: 'Beställningen är skickad', paidS: (n) => `${n} har fått din beställning. Visa koden när du hämtar.`, added: (n) => `${n} ligger i korgen`, add: 'Lägg i korgen', seller: 'Säljare', since: (y) => `Säljer sedan ${y}`, sold: (n) => `${n} sålda`,
    allergens: 'Allergener', noAlg: 'Inga av de vanliga allergenerna', reviews: 'Omdömen', dist: 'Avstånd', time: 'Hämtning', left2: 'Kvar',
    buddy: ['Hej, jag heter Bullen. Klicka på mig om du undrar något.', 'Rätterna med grön etikett måste hämtas snart.', 'Varje säljare har betyg från grannar som har hämtat.', 'Lagar du för mycket? Lägg upp det här.', 'Fråga mig vad som helst. Eller nästan.'],
    buddyQs: [['Hur betalar jag?', 2], ['Är maten säker?', 1], ['Vad är Rädda maten?', 3], ['Logga in', 'login']],
    hello: (n) => `Hej ${n}!`, out: 'Logga ut', loggedOut: 'Du är utloggad',
    boxEyebrow: 'Grannlådan', boxTitle: 'Maten kommer i en låda som ser ut som vår logga', boxSub: 'Lådan går tillbaka till grannen efter maten. Vrid på en våning till om middagen har efterrätt.',
    boxLid: 'Lyft locket', boxTier: 'Två våningar', boxHandle: 'Fäll handtaget', boxDrag: 'Dra för att vrida',
    boxPoints: [['house-simple', 'Handtaget är taket', 'Fäll ner det bakåt så blir lådan Grannmats logga, sedd uppifrån.'], ['stack', 'En våning eller två', 'Våningarna låses med en åttondels vridning och en silikontätning, så soppan stannar i lådan.'], ['drop', 'Pricken släpper ut ånga', 'Mitten av loggan är en ventil av silikon. Värm maten med locket på.']],
    soldOut: 'Slutsåld', newBadge: 'Ny', newSeller: 'Ny säljare', modeServer: 'Ansluten till servern', modeLocal: 'Demoläge, sparas i din webbläsare',
    account: 'Mitt konto', myOrders: 'Mina beställningar', noOrders: 'Inga beställningar än.', deleteAcc: 'Radera kontot', deleteConfirm: 'Tryck igen för att radera allt', deleted: 'Kontot och dina data är raderade', code: 'Hämtkod',
    errSold: 'Någon hann före. Rätten är slutsåld.', errRate: 'För många försök. Vänta en stund och prova igen.', errGeneric: 'Något gick fel. Prova igen om en stund.', errOwn: 'Du kan inte beställa din egen rätt.', needLogin: 'Logga in för att beställa.',
    posted: (n) => `${n} ligger ute nu`, sellT: 'Lägg upp en rätt', sellName: 'Vad har du lagat?', sellNamePh: 'Till exempel kycklinggryta med ris', sellDesc: 'Beskrivning', sellDescPh: 'Hur den är lagad och hur den ska värmas', sellPrice: 'Pris i kronor', sellPortions: 'Portioner', sellArea: 'Område', sellFrom: 'Hämtas från', sellTo: 'Hämtas till', sellImg: 'Bild', sellTags: 'Taggar', sellAlg: 'Allergener', sellRada: 'Rädda maten', sellRadaSub: 'Billigt eller gratis, med en tid då det måste hämtas', sellMinutes: 'Minuter tills det måste hämtas', sellPost: 'Publicera rätten',
    sellErr: { name: 'Namnet behöver 3 till 60 tecken.', price: 'Priset ska vara 0 till 500 kr.', portions: 'Välj 1 till 20 portioner.', slot: 'Ange hämttid, till exempel 17:00.', minutes: 'Välj 30 till 480 minuter.', desc: 'Beskrivningen får vara högst 280 tecken.', too_many: 'Du kan ha högst tio rätter ute samtidigt.' },
  },
  en: {
    skip: 'Skip to content', navExplore: 'Explore', navRada: 'Save the food', navHow: 'How it works', navSell: 'Sell food', login: 'Sign in', theme: 'Dark mode',
    eyebrow: 'Malmö · open now', heroTitle: 'Dinner from your neighbour,<br>a few blocks away.',
    heroSub: 'Neighbours cook a little extra and sell the rest. You see the rating, pick up in ten minutes and no food ends up in the bin.',
    searchPh: 'Meatballs, soup, cinnamon buns', cta: 'Find food near you', allAreas: 'All of Malmö',
    chips: [['38', 'neighbours cooking today'], ['4.8', 'average rating'], ['2,914', 'portions saved']],
    exEyebrow: 'Explore', exTitle: 'Cooked today, on your block', exSub: 'Everything below was cooked in a home kitchen in Malmö today. Open a dish for allergens, pickup and reviews.',
    filters: [['all', 'All'], ['home', 'Homemade'], ['rada', 'Save the food'], ['vegan', 'Vegan'], ['halal', 'Halal'], ['near', 'Under 500 m']],
    list: 'List', map: 'Map', free: 'Free', kr: 'kr', portions: (n) => `${n} left`, pickup: 'Pickup', away: 'away',
    empty: 'Nothing matches right now.', emptySub: 'Try another filter or all of Malmö.', reset: 'Show all',
    tagline: 'The food left over in one kitchen becomes dinner in the next, a few stairs away.', taglineHl: ['dinner'],
    raEyebrow: 'Save the food', raTitle: 'Pick it up before the clock runs out', raSub: 'Party leftovers, yesterday\'s bread and apples from the garden. Cheap or free, as long as you pick up in time.', left: 'left',
    howEyebrow: 'How it works', howTitle: 'Three steps from a neighbour\'s kitchen to your table',
    steps: [['See what is cooking near you', 'The map shows dishes from your block, with rating, price and distance.'], ['Order and pay with Swish', 'The money is held and only goes to the seller once you have picked up.'], ['Pick up, eat and rate', 'You get a pickup code. Afterwards you rate it so the next neighbour knows what to expect.']],
    proofEyebrow: 'What neighbours say', proofTitle: 'A rating for every seller, after every pickup',
    stats: [['4.8', 1, '', 'Average rating', 'From 1,327 reviews after pickup.'], ['2914', 0, '', 'Portions saved', 'Food that would have been thrown away.'], ['412', 0, ' m', 'Typical distance', 'Median between kitchen and buyer.'], ['9', 0, '', 'Areas in Malmö', 'Lund and Gothenburg are next.']],
    sellEyebrow: 'Sell food', sellTitle: 'Always cook a little too much?', sellSub: 'Post a dish in under a minute. You choose the price, the portions and when neighbours can pick up.',
    sellList: [['You set the price', 'or give it away for free as Save the food.'], ['Money arrives by Swish', 'right after the buyer picks up.'], ['Your address stays hidden', 'until an order is confirmed.']],
    sellCta: 'Post your first dish',
    faqEyebrow: 'Questions', faqTitle: 'What neighbours usually ask',
    faq: [
      ['Is it legal to sell food from a home kitchen?', 'Private people may sell food on a small scale. Sellers who sell regularly need to register with the municipality. We show a guide when you post your first dish. The legal part has not been reviewed yet.'],
      ['How do I know the food is safe?', 'Every dish shows allergens, when it was cooked and how it was stored. Sellers with low ratings or complaints are paused automatically.'],
      ['How do I pay?', 'With Swish. The amount is held when you order and only taken once you have picked up. If you do not pick up, you get the money back.'],
      ['What is Save the food?', 'Food that would otherwise be thrown away, like party leftovers or yesterday\'s bread. It is cheap or free and has a time by which it must be picked up.'],
      ['Can others see my address?', 'No. Buyers only see roughly which block. The exact address is shown to someone with a confirmed order.'],
      ['What does it cost?', 'Browsing and buying are free. Sellers pay a small fee per portion sold. The exact fee is set before launch.'],
      ['Can I cancel?', 'Yes, up to one hour before pickup starts. The seller is notified right away.'],
      ['Is there an app?', 'The website works like an app on your phone. Add it to your home screen and it opens full screen.'],
    ],
    finalTitle: 'Someone on your block is cooking dinner right now.', finalSub: 'Browsing costs nothing and you only pay when you pick up.',
    demo: 'Prototype, no real orders.', privacy: 'Privacy policy', terms: 'Terms', cookies: 'Cookies', appLink: 'App version',
    legalBody: 'This is a prototype. Real terms, privacy policy and cookie information will be published before launch. The prototype only stores language, theme and cart in your own browser.',
    close: 'Close', cart: 'Cart', cartEmpty: 'Your cart is empty', cartEmptySub: 'Find something good on your block.', total: 'Total', pay: 'Pay with Swish', paying: 'Waiting for Swish',
    paidT: 'Order sent', paidS: (n) => `${n} has your order. Show the code when you pick up.`, added: (n) => `${n} is in your cart`, add: 'Add to cart', seller: 'Seller', since: (y) => `Selling since ${y}`, sold: (n) => `${n} sold`,
    allergens: 'Allergens', noAlg: 'None of the common allergens', reviews: 'Reviews', dist: 'Distance', time: 'Pickup', left2: 'Left',
    buddy: ['Hi, I\'m Bullen. Click me if you wonder about anything.', 'Dishes with a green label need picking up soon.', 'Every seller is rated by neighbours who picked up.', 'Cook too much? Post it here.', 'Ask me anything. Well, almost.'],
    buddyQs: [['How do I pay?', 2], ['Is the food safe?', 1], ['What is Save the food?', 3], ['Sign in', 'login']],
    hello: (n) => `Hi ${n}!`, out: 'Sign out', loggedOut: 'You are signed out',
    boxEyebrow: 'Grannlådan', boxTitle: 'Your food arrives in a box shaped like our logo', boxSub: 'The box goes back to your neighbour after the meal. Twist on a second tier when dinner comes with dessert.',
    boxLid: 'Lift the lid', boxTier: 'Two tiers', boxHandle: 'Fold the handle', boxDrag: 'Drag to turn',
    boxPoints: [['house-simple', 'The handle is the roof', 'Fold it back and, seen from above, the box becomes the Grannmat logo.'], ['stack', 'One tier or two', 'Tiers lock with an eighth of a turn and a silicone seal, so the soup stays in the box.'], ['drop', 'The dot lets steam out', 'The centre of the logo is a silicone valve. Heat the food with the lid on.']],
    soldOut: 'Sold out', newBadge: 'New', newSeller: 'New seller', modeServer: 'Connected to the server', modeLocal: 'Demo mode, stored in your browser',
    account: 'My account', myOrders: 'My orders', noOrders: 'No orders yet.', deleteAcc: 'Delete account', deleteConfirm: 'Press again to delete everything', deleted: 'Your account and data are deleted', code: 'Pickup code',
    errSold: 'Someone got there first. The dish is sold out.', errRate: 'Too many attempts. Wait a moment and try again.', errGeneric: 'Something went wrong. Try again in a moment.', errOwn: 'You cannot order your own dish.', needLogin: 'Sign in to order.',
    posted: (n) => `${n} is live now`, sellT: 'Post a dish', sellName: 'What did you cook?', sellNamePh: 'For example chicken stew with rice', sellDesc: 'Description', sellDescPh: 'How it was cooked and how to heat it', sellPrice: 'Price in kronor', sellPortions: 'Portions', sellArea: 'Area', sellFrom: 'Pickup from', sellTo: 'Pickup until', sellImg: 'Photo', sellTags: 'Tags', sellAlg: 'Allergens', sellRada: 'Save the food', sellRadaSub: 'Cheap or free, with a time by which it must be picked up', sellMinutes: 'Minutes until it must be picked up', sellPost: 'Publish the dish',
    sellErr: { name: 'The name needs 3 to 60 characters.', price: 'The price must be 0 to 500 kr.', portions: 'Choose 1 to 20 portions.', slot: 'Enter a pickup time like 17:00.', minutes: 'Choose 30 to 480 minutes.', desc: 'The description can be at most 280 characters.', too_many: 'You can have at most ten dishes live at once.' },
  },
};
const A = {
  sv: { hiT: 'Hej granne', hiS: 'Logga in så visar vi mat från ditt kvarter.', email: 'E-post', emailPh: 'namn@exempel.se', pass: 'Lösenord', show: 'Visa', hide: 'Dölj', forgot: 'Glömt lösenordet?', login: 'Logga in', or: 'eller', bankid: 'Fortsätt med BankID', apple: 'Fortsätt med Apple', newHere: 'Ny här?', create: 'Skapa konto',
    suT: 'Bli granne', suS: 'Det tar 30 sekunder. Vi frågar aldrig efter din adress här.', name: 'Förnamn', namePh: 'Vad ska grannarna kalla dig?', terms: 'Jag godkänner villkoren och integritetspolicyn.', have: 'Har du redan ett konto?', strength: ['För kort', 'Svagt', 'Okej', 'Starkt'],
    errEmail: 'E-postadressen saknar något. Kontrollera @ och domänen.', errPass: 'Lösenordet behöver minst sex tecken.', errTerms: 'Godkänn villkoren först.', hiName: (n) => `Hej ${n}!`, welcome: (n) => `Välkommen${n ? ', ' + n : ''}`, bankWait: 'Öppnar BankID (demo)', forgotT: 'Vi har skickat en länk till din e-post (demo)', errTaken: 'Det finns redan ett konto med den e-postadressen.', errCreds: 'E-post eller lösenord stämmer inte.', demoName: 'Granne' },
  en: { hiT: 'Hi neighbour', hiS: 'Sign in and we will show food from your block.', email: 'Email', emailPh: 'name@example.com', pass: 'Password', show: 'Show', hide: 'Hide', forgot: 'Forgot your password?', login: 'Sign in', or: 'or', bankid: 'Continue with BankID', apple: 'Continue with Apple', newHere: 'New here?', create: 'Create account',
    suT: 'Become a neighbour', suS: 'Takes 30 seconds. We never ask for your address here.', name: 'First name', namePh: 'What should neighbours call you?', terms: 'I accept the terms and the privacy policy.', have: 'Already have an account?', strength: ['Too short', 'Weak', 'Okay', 'Strong'],
    errEmail: 'The email is missing something. Check the @ and the domain.', errPass: 'The password needs at least six characters.', errTerms: 'Please accept the terms first.', hiName: (n) => `Hi ${n}!`, welcome: (n) => `Welcome${n ? ', ' + n : ''}`, bankWait: 'Opening BankID (demo)', forgotT: 'We sent a link to your email (demo)', errTaken: 'There is already an account with that email.', errCreds: 'Email or password is wrong.', demoName: 'Neighbour' },
};

const S = { lang: store.get('lang', 'sv'), mode: document.documentElement.dataset.mode || 'light', filter: 'all', area: '', q: '', cart: store.get('cart', {}), user: null, orders: [], view: 'list' };
const t = (k, ...x) => { const v = T[S.lang][k]; return typeof v === 'function' ? v(...x) : v; };
const a = (k, ...x) => { const v = A[S.lang][k]; return typeof v === 'function' ? v(...x) : v; };
const L = (pair) => pair[S.lang === 'sv' ? 0 : 1];
const dish = (id) => DISHES.find(d => d.id === id);
const nf = (n, dec = 0) => n.toLocaleString(S.lang === 'sv' ? 'sv-SE' : 'en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const price = (d) => d.price === 0 ? t('free') : `${d.price} ${t('kr')}`;
const distTxt = (m) => m >= 1000 ? `${nf(m / 1000, 1)} km` : `${m} m`;
const img = (k, alt = '', cls = '') => `<img src="assets/${k}.webp" alt="${alt}" loading="lazy" decoding="async"${cls ? ` class="${cls}"` : ''}>`;
const initials = (n) => n.split(' ').map(s => s[0]).join('').slice(0, 2);
const cd = (ms) => { const s = Math.max(0, Math.floor((ms - Date.now()) / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60; return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0'); };
const logo = (s = 22, c = '#FBF6EC', bg = '#C2352F') => `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="27" r="13" fill="none" stroke="${c}" stroke-width="3.6"/><path d="M13 19.5 24 9l11 10.5" fill="none" stroke="${bg}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 19.5 24 9l11 10.5" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="27" r="3.2" fill="${c}"/></svg>`;

/* ------------------------------------------------ shared motion helpers (from Mass Check) */
function rippleAt(host, x, y) {
  if (!host || RM) return;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.style.overflow = 'hidden';
  const r = host.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2.2;
  const s = document.createElement('span'); s.className = 'ripple';
  Object.assign(s.style, { width: size + 'px', height: size + 'px', left: x - r.left - size / 2 + 'px', top: y - r.top - size / 2 + 'px' });
  host.appendChild(s);
  gsap.fromTo(s, { scale: 0, opacity: 1 }, { scale: 1, opacity: 0, duration: 0.7, ease: 'power2.out', onComplete: () => s.remove() });
}
addEventListener('pointerdown', (e) => rippleAt(e.target.closest('.rp, .pill button, .faq summary, .stepper button, .say .qs button'), e.clientX, e.clientY), { passive: true });
function slide(container, active, instant) {
  const ind = container && container.querySelector('.ind'); if (!ind || !active) return;
  const c = container.getBoundingClientRect(), b = active.getBoundingClientRect();
  if (!c.width) return;
  gsap.to(ind, { x: b.left - c.left + container.scrollLeft, width: b.width, duration: instant || RM ? 0 : 0.55, ease: 'elastic.out(1, 0.75)' });
}
let toastT;
function toast(msg, icon = 'check-circle') {
  const el = $('#toast'); el.innerHTML = `<i class="ph ph-${icon}"></i><span>${msg}</span>`;
  gsap.to(el, { opacity: 1, y: 0, duration: D(0.5), ease: 'power3.out' });
  clearTimeout(toastT); toastT = setTimeout(() => gsap.to(el, { opacity: 0, y: 24, duration: D(0.4), ease: 'power2.in' }), 2600);
}

/* ------------------------------------------------ map */
function mapSVG(opts = {}) {
  const { pins = true, labels = true, vb = '0 0 1000 1000', id = 'map' } = opts;
  const roads = ['M0 600 C 200 590 380 640 560 620 S 860 560 1000 590', 'M560 0 C 540 200 600 380 560 620 S 520 860 560 1000', 'M0 300 C 240 330 420 300 700 360 S 920 420 1000 400', 'M120 1000 C 200 800 260 640 420 520 S 760 260 900 0', 'M0 820 C 300 800 600 880 1000 820'];
  const small = ['M300 0 L 340 1000', 'M760 0 L 700 1000', 'M0 160 L 1000 200', 'M0 450 L 1000 480', 'M0 720 L 1000 700', 'M180 0 L 120 1000', 'M880 0 L 900 1000'];
  return `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Karta över Malmö">
    <rect width="1000" height="1000" fill="var(--map-bg)"/>
    <path d="M0 80 C 180 120 260 60 420 100 S 700 40 1000 90 L1000 0 L0 0Z" fill="var(--map-water)"/>
    <path d="M-20 400 C 120 380 160 470 260 450 S 380 360 470 420 S 520 560 640 540 S 820 470 1020 520" fill="none" stroke="var(--map-water)" stroke-width="26" stroke-linecap="round"/>
    <path d="M440 700 C 480 660 600 660 640 720 C 670 780 600 830 520 820 C 450 810 410 750 440 700Z" fill="var(--map-park)"/>
    <path d="M200 160 C 260 120 360 150 360 220 C 360 290 260 300 210 270 C 160 240 160 190 200 160Z" fill="var(--map-park)"/>
    <path d="M820 600 C 880 580 950 620 940 690 C 930 750 860 760 820 720 C 790 690 790 620 820 600Z" fill="var(--map-park)"/>
    <g fill="none" stroke="var(--map-road2)" stroke-width="6">${small.map(d => `<path d="${d}"/>`).join('')}</g>
    <g fill="none" stroke="var(--map-road)" stroke-width="14" stroke-linecap="round">${roads.map(d => `<path d="${d}"/>`).join('')}</g>
    ${labels ? `<g font-family="Geist, sans-serif" font-size="22" font-weight="500" fill="var(--faint)" text-anchor="middle">${AREAS.map(([n, x, y]) => `<text x="${x}" y="${y - 34}">${n}</text>`).join('')}</g>` : ''}
    <g class="me"><circle cx="${ME.x}" cy="${ME.y}" r="34" fill="#2F7DE1" opacity=".15"><animate attributeName="r" values="20;46;20" dur="3s" repeatCount="indefinite"/></circle><circle cx="${ME.x}" cy="${ME.y}" r="11" fill="#2F7DE1" stroke="#fff" stroke-width="4"/></g>
    ${pins ? `<g id="${id}Pins"></g>` : ''}
  </svg>`;
}
function pinSVG(d) {
  const p = d.price === 0 ? t('free') : `${d.price} kr`;
  const w = 20 + p.length * 12.5, col = d.rada ? 'var(--skog)' : 'var(--lingon)';
  return `<g class="pin" data-id="${d.id}" tabindex="0" role="button" aria-label="${L(d.name)}, ${p}">
    <g class="tag"><rect x="${d.x - w / 2}" y="${d.y - 58}" width="${w}" height="40" rx="20" fill="${col}"/><path d="M${d.x - 8} ${d.y - 20} L${d.x} ${d.y - 8} L${d.x + 8} ${d.y - 20}Z" fill="${col}"/>
    <text x="${d.x}" y="${d.y - 31}" text-anchor="middle" font-family="Geist Mono, monospace" font-size="20" font-weight="500" fill="#fff">${p}</text></g></g>`;
}

/* ------------------------------------------------ static text */
function applyText() {
  document.documentElement.lang = S.lang;
  $$('[data-i18n]').forEach(el => { const v = T[S.lang][el.dataset.i18n]; if (typeof v === 'string') el.innerHTML = v; });
  $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); el.setAttribute('aria-label', t(el.dataset.i18nPh)); });
  $('#themeToggle').setAttribute('aria-label', t('theme'));
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === S.lang)));
  $('#mark').innerHTML = logo(22);
  // area select
  const sel = $('#area'); sel.innerHTML = `<option value="">${t('allAreas')}</option>` + AREAS.map(([n]) => `<option${S.area === n ? ' selected' : ''}>${n}</option>`).join('');
  $('#heroChips').innerHTML = t('chips').map(([n, l]) => `<span class="chip-stat"><b>${n}</b>${l}</span>`).join('');
  splitTagline();
  renderLogin();
  const mb = $('#modeBadge'); if (mb) mb.querySelector('span').textContent = API.mode === 'server' ? t('modeServer') : t('modeLocal');
}

/* ------------------------------------------------ hero art */
function renderHero() {
  $('#heroMap').innerHTML = mapSVG({ id: 'hero', vb: '230 380 560 560' });
  const g = $('#heroPins'); g.innerHTML = DISHES.filter(d => d.x > 250 && d.y > 400).map(pinSVG).join('');
  const d1 = dish('kottbullar'), d2 = dish('kanelbullar');
  $('#float1').innerHTML = `${img(d1.img, L(d1.name))}<div class="meta"><span class="title-4">${SELLERS[d1.seller].name}</span><span class="mono body-6">${price(d1)}</span></div>`;
  $('#float2').innerHTML = `${img(d2.img, L(d2.name))}<div class="meta"><span class="title-4">${L(TAGS.fika)}</span><span class="caption-5 muted"><i class="ph-fill ph-star" style="color:var(--saffran)"></i> <span class="mono">${nf(d2.rating, 1)}</span> · ${distTxt(d2.dist)}</span></div>`;
}

/* ------------------------------------------------ explore */
function visible() {
  const q = S.q.trim().toLowerCase();
  return DISHES.filter(d => {
    if (S.filter === 'home' && d.rada) return false;
    if (S.filter === 'rada' && !d.rada) return false;
    if (S.filter === 'vegan' && !d.tags.includes('vegan')) return false;
    if (S.filter === 'halal' && !d.tags.includes('halal')) return false;
    if (S.filter === 'near' && d.dist > 500) return false;
    if (S.area && SELLERS[d.seller].area !== S.area) return false;
    if (q && !(d.name[0] + ' ' + d.name[1] + ' ' + SELLERS[d.seller].name + ' ' + d.tags.map(x => TAGS[x].join(' ')).join(' ')).toLowerCase().includes(q)) return false;
    return true;
  }).sort((x, y) => x.dist - y.dist);
}
function renderFilters() {
  const f = $('#filters');
  f.innerHTML = '<span class="ind"></span>' + t('filters').map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${S.filter === k}">${l}</button>`).join('');
  requestAnimationFrame(() => slide(f, f.querySelector('[aria-pressed="true"]'), true));
}
function card(d) {
  const s = SELLERS[d.seller] || { name: '', area: '' }, out = d.left <= 0;
  const badge = out ? `<span class="badge out">${t('soldOut')}</span>`
    : d.fresh ? `<span class="badge new"><i class="ph-fill ph-sparkle"></i>${t('newBadge')}</span>`
    : d.rada ? `<span class="badge rada"><i class="ph ph-timer"></i><span class="mono" data-exp="${d.exp}">${cd(d.exp)}</span></span>`
    : (d.tags[0] ? `<span class="badge">${L(TAGS[d.tags[0]])}</span>` : '');
  const rating = d.count ? `<span><i class="ph-fill ph-star"></i> <span class="mono">${nf(d.rating, 1)}</span> <span class="faint">(${d.count})</span></span>` : `<span>${t('newSeller')}</span>`;
  return `<button type="button" class="card${out ? ' soldout' : ''}" data-open="${esc(d.id)}">
    <div class="pic">${img(d.img, L(d.name))}${badge}</div>
    <div class="body">
      <div class="row"><span class="title-3">${L(d.name)}</span><span class="price">${price(d)}${d.was ? `<s>${d.was} kr</s>` : ''}</span></div>
      <div class="meta"><span>${s.name.split(' ')[0]} · ${s.area}</span>${rating}<span class="mono">${distTxt(d.dist)}</span></div>
    </div></button>`;
}
// Filtering moves cards to their new places (FLIP) instead of redrawing them
function renderGrid(animate) {
  const list = visible(), grid = $('#grid'), before = new Map();
  const motion = animate && !RM;
  if (motion) $$('.card[data-open]', grid).forEach(c => before.set(c.dataset.open, c.getBoundingClientRect()));
  const wasDim = new Set($$('#mapPins .pin.dim').map(p => p.dataset.id));
  grid.innerHTML = list.length ? list.map(card).join('') : `<div class="empty"><i class="ph ph-bowl-food" style="font-size:32px"></i><span class="title-3" style="color:var(--ink)">${t('empty')}</span><span class="body-6">${t('emptySub')}</span><button type="button" class="btn ghost sm rp" data-reset>${t('reset')}</button></div>`;
  const ids = new Set(list.map(d => d.id));
  $$('#mapPins .pin').forEach(p => p.classList.toggle('dim', !ids.has(p.dataset.id)));
  if (!motion) return;
  $$('.card[data-open]', grid).forEach((c, i) => {
    const r0 = before.get(c.dataset.open), r1 = c.getBoundingClientRect();
    if (r0) gsap.from(c, { x: r0.left - r1.left, y: r0.top - r1.top, duration: 0.75, ease: 'power3.out', clearProps: 'x,y' });
    else gsap.from(c, { opacity: 0, scale: 0.9, y: 30, duration: 0.6, ease: 'back.out(1.5)', delay: 0.04 * i, clearProps: 'opacity,scale,y' });
  });
  if (!list.length) gsap.from(grid.firstElementChild, { opacity: 0, y: 20, duration: 0.5, ease: 'power3.out' });
  // pins that come back drop onto the map
  $$('#mapPins .pin').forEach((p, i) => { if (wasDim.has(p.dataset.id) && ids.has(p.dataset.id)) dropPin(p, i * 0.05); });
}
function dropPin(p, delay = 0) {
  if (RM) return;
  gsap.fromTo(p, { y: -60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'bounce.out', delay, clearProps: 'opacity' });
}
function renderMap() {
  $('#mapWrap').innerHTML = mapSVG({ id: 'map', vb: '200 150 760 950' }) + `<div class="map-legend glass"><span><i style="background:var(--lingon)"></i>${t('filters')[1][1]}</span><span><i style="background:var(--skog)"></i>${t('filters')[2][1]}</span></div>`;
  $('#mapPins').innerHTML = DISHES.filter(d => d.left > 0).map(pinSVG).join('');
}
function hot(id, on) {
  $$(`.pin[data-id="${id}"]`).forEach(p => p.classList.toggle('hot', on));
  $$(`.card[data-open="${id}"]`).forEach(c => c.classList.toggle('hot', on));
}

/* ------------------------------------------------ sections */
function renderRada() {
  $('#radaRow').innerHTML = DISHES.filter(d => d.rada).map(d => `<button type="button" class="rada-card" data-open="${d.id}">${img(d.img, L(d.name))}
    <span class="t"><span class="title-3">${L(d.name)}</span><span class="body-6 muted">${SELLERS[d.seller].name} · ${distTxt(d.dist)}</span>
    <span style="display:flex;gap:12px;align-items:center"><span class="mono body-6"><b style="font-weight:500">${price(d)}</b>${d.was ? ` <s class="faint">${d.was} kr</s>` : ''}</span><span class="timer"><i class="ph ph-timer"></i><span data-exp="${d.exp}">${cd(d.exp)}</span> ${t('left')}</span></span></span></button>`).join('');
}
function renderSteps() {
  $('#steps').innerHTML = t('steps').map(([h, p], i) => `<article class="step">${img('o' + (i + 1), h)}<div class="t"><span class="n">0${i + 1}</span><h3 class="heading-6">${h}</h3><p class="body-6 muted">${p}</p></div></article>`).join('');
}
function renderProof() {
  $('#stats').innerHTML = t('stats').map(([n, dec, suf, h, p]) => `<div class="stat"><span class="big" data-count="${n}" data-dec="${dec}" data-suf="${suf}">${nf(+n, dec)}${suf}</span><span class="t">${h}</span><p>${p}</p></div>`).join('');
  $('#quotes').innerHTML = REVIEWS.map(([n, c, id, txt]) => `<figure class="quote"><span class="stars" aria-label="5/5">${'<i class="ph-fill ph-star"></i>'.repeat(5)}</span><blockquote>${L(txt)}</blockquote>
    <figcaption class="who"><span class="avatar" style="background:${c}">${initials(n)}</span><span style="display:grid"><span class="title-4">${n}</span><span class="caption-5 muted">${L(dish(id).name)}</span></span></figcaption></figure>`).join('');
}
function renderSell() {
  $('#sellList').innerHTML = t('sellList').map(([b, r]) => `<li><i class="ph-fill ph-check-circle"></i><span><b>${b}</b> ${r}</span></li>`).join('');
}
function renderFaq() {
  $('#faqList').innerHTML = t('faq').map(([q, ans]) => `<details><summary>${q}<i class="ph ph-plus"></i></summary><div class="a-wrap"><p class="a">${ans}</p></div></details>`).join('');
}
$('#faqList').addEventListener('click', (e) => {
  const sum = e.target.closest('summary'); if (!sum || RM) return;
  e.preventDefault();
  const d = sum.parentElement, wrap = d.querySelector('.a-wrap'), icon = sum.querySelector('.ph');
  if (d.open) {
    gsap.to(icon, { rotation: 0, duration: 0.5, ease: 'back.out(2)' });
    gsap.to(wrap, { height: 0, opacity: 0, duration: 0.4, ease: 'power2.inOut', onComplete: () => { d.open = false; gsap.set(wrap, { clearProps: 'all' }); } });
  } else {
    d.open = true;
    gsap.to(icon, { rotation: 135, duration: 0.5, ease: 'back.out(2)' });
    gsap.from(wrap, { height: 0, opacity: 0, duration: 0.5, ease: 'power3.out', clearProps: 'height,opacity' });
    gsap.from(wrap.querySelector('.a'), { y: -8, duration: 0.5, ease: 'power3.out' });
  }
});

/* ------------------------------------------------ tagline: words light up as they cross the line */
let tagIO;
function splitTagline() {
  const p = $('#tagline'); const hl = t('taglineHl');
  p.innerHTML = t('tagline').split(/\s+/).map(w => `<span class="w${hl.some(h => w.toLowerCase().startsWith(h)) ? ' hl' : ''}">${w}</span>`).join(' ');
  if (RM) { $$('.w', p).forEach(w => w.classList.add('on')); return; }
  if (tagIO) tagIO.disconnect();
  tagIO = new IntersectionObserver((es) => es.forEach(e => { const above = e.boundingClientRect.top < innerHeight * 0.4; e.target.classList.toggle('on', e.isIntersecting || above); }), { rootMargin: '0px 0px -40% 0px' });
  $$('.w', p).forEach(w => tagIO.observe(w));
}

/* ------------------------------------------------ Bullen */
function bullenSVG() {
  const dough = '#EDB97F', crust = '#C98A4E', ink = '#2B1A0C';
  const hand = (side) => `<g class="hand ${side}"><g class="hand-in"><ellipse cx="2" cy="4" rx="27" ry="23" fill="#7A4A1E" opacity=".22"/><ellipse cx="0" cy="0" rx="27" ry="23" fill="#E2A263" stroke="#A8662F" stroke-width="3"/><path d="M-12 -14v10M0 -17v12M12 -14v10" stroke="#A8662F" stroke-width="3" stroke-linecap="round"/></g></g>`;
  const eye = (x) => `<g class="eye" transform="translate(${x} 124)"><ellipse rx="17" ry="19" fill="#fff" stroke="${ink}" stroke-width="3"/><g class="pupil"><circle r="8" fill="${ink}"/><circle cx="3" cy="-3" r="2.6" fill="#fff"/></g><path class="star" d="M0-10 3 -3 10 -3 4.5 1.5 6.5 9 0 4.5 -6.5 9 -4.5 1.5 -10 -3 -3 -3Z" fill="#F2A93B" stroke="${ink}" stroke-width="1.5" opacity="0"/><ellipse class="lid" rx="18.5" ry="20.5" fill="${dough}" transform="scale(1 0)"/></g>`;
  return `<svg class="bullen" viewBox="0 0 240 240" aria-hidden="true">
    <ellipse class="b-shadow" cx="120" cy="226" rx="70" ry="9" fill="#000" opacity=".14"/>
    <g class="b-body">
      <g class="b-hat"><path d="M92 50 120 24l28 26" fill="none" stroke="#FBF6EC" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 50 120 24l28 26" fill="none" stroke="#C2352F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>
      <circle cx="120" cy="134" r="84" fill="${dough}" stroke="${crust}" stroke-width="4"/>
      <path d="M120 134m-6 0a6 6 0 1 1 12 0a14 14 0 1 1 -28 0a24 24 0 1 1 48 0a36 36 0 1 1 -72 0a50 50 0 1 1 100 0" fill="none" stroke="${crust}" stroke-width="7" stroke-linecap="round" opacity=".38"/>
      <ellipse cx="88" cy="88" rx="26" ry="12" fill="#fff" opacity=".22" transform="rotate(-25 88 88)"/>
      ${[[70, 92], [160, 86], [176, 128], [64, 178], [150, 196], [102, 70], [186, 168]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="7" height="5" rx="2" fill="#fff" opacity=".85" transform="rotate(${i * 37} ${x} ${y})"/>`).join('')}
      <ellipse cx="72" cy="156" rx="13" ry="8" fill="#E9786B" opacity=".45"/><ellipse cx="168" cy="156" rx="13" ry="8" fill="#E9786B" opacity=".45"/>
      ${eye(92)}${eye(148)}
      <g class="mouths" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round">
        <path data-m="smile" d="M104 162 Q120 176 136 162"/>
        <ellipse data-m="o" cx="120" cy="166" rx="7" ry="8" fill="${ink}" stroke="none" opacity="0"/>
        <path data-m="grin" d="M100 158 Q120 190 140 158 Z" fill="${ink}" opacity="0"/>
        <path data-m="wobble" d="M102 168 q6 -6 12 0 t12 0 t12 0" opacity="0"/>
        <path data-m="smirk" d="M106 166 Q124 172 138 158" opacity="0"/>
      </g>
      <path class="sweat" d="M190 96c0 0-8 10-8 15a8 8 0 0 0 16 0c0-5-8-15-8-15z" fill="#9ED4F2" stroke="#2B1A0C" stroke-width="2" opacity="0"/>
    </g>
    ${hand('l')}${hand('r')}
  </svg>`;
}
const POSE = { rest: { L: [52, 214, -10], R: [188, 214, 10] }, cover: { L: [92, 124, 0], R: [148, 124, 0] }, peek: { L: [86, 150, -24], R: [154, 150, 24] }, up: { L: [30, 120, -40], R: [210, 120, 40] }, wave: { L: [52, 214, -10], R: [214, 112, 24] } };
function makeBullen(host) {
  host.innerHTML = bullenSVG();
  const svg = host.querySelector('svg'), q = (s) => svg.querySelector(s), qa = (s) => [...svg.querySelectorAll(s)];
  const pupils = qa('.pupil'), lids = qa('.lid'), stars = qa('.star'), body = q('.b-body');
  const hL = q('.hand.l'), hR = q('.hand.r'), iL = hL.firstElementChild, iR = hR.firstElementChild;
  const put = (g, i, [x, y, r], d, ease) => {
    gsap.to(g, { attr: { transform: `translate(${x} ${y})` }, duration: D(d), ease, overwrite: 'auto' });
    gsap.to(i, { attr: { transform: `rotate(${r})` }, duration: D(d), ease, overwrite: 'auto' });
  };
  const setNow = (g, i, [x, y, r]) => { g.setAttribute('transform', `translate(${x} ${y})`); i.setAttribute('transform', `rotate(${r})`); };
  setNow(hL, iL, POSE.rest.L); setNow(hR, iR, POSE.rest.R);
  gsap.set(lids, { scaleY: 0, svgOrigin: '0 0' });
  const api = {
    svg, host, state: 'idle',
    pose(name, d = 0.42, ease = 'back.out(1.6)') { const p = POSE[name]; put(hL, iL, p.L, d, ease); put(hR, iR, p.R, d, ease); },
    look(dx, dy) { pupils.forEach(p => gsap.to(p, { x: clamp(dx, -7, 7), y: clamp(dy, -7, 8), duration: D(0.18), ease: 'power2.out', overwrite: 'auto' })); },
    mouth(m) { qa('[data-m]').forEach(p => gsap.to(p, { opacity: p.dataset.m === m ? 1 : 0, duration: D(0.15) })); },
    tilt(deg) { gsap.to(body, { rotation: deg, svgOrigin: '120 220', duration: D(0.4), ease: 'power2.out', overwrite: 'auto' }); },
    stars(on) { gsap.to(stars, { opacity: on ? 1 : 0, scale: on ? 1.25 : 0.6, svgOrigin: '0 0', duration: D(0.25), ease: 'back.out(2)' }); gsap.to(pupils, { opacity: on ? 0 : 1, duration: D(0.15) }); },
    sweat(on) { gsap.to(q('.sweat'), { opacity: on ? 1 : 0, y: on ? 6 : 0, duration: D(0.3) }); },
    squeeze() { if (RM) return; gsap.fromTo(body, { scaleY: 0.88, scaleX: 1.08 }, { scaleY: 1, scaleX: 1, svgOrigin: '120 220', duration: 0.7, ease: 'elastic.out(1.2, 0.35)' }); },
    hop(h = 26) { if (RM) return; gsap.timeline().to(body, { scaleY: 0.88, scaleX: 1.08, svgOrigin: '120 220', duration: 0.1 }).to(body, { y: -h, scaleY: 1.05, scaleX: 0.96, duration: 0.25, ease: 'power2.out' }).to(body, { y: 0, scaleY: 1, scaleX: 1, duration: 0.4, ease: 'bounce.out' }); },
    wave() { api.pose('wave', 0.35); if (RM) return; gsap.to(iR, { attr: { transform: 'rotate(-10)' }, duration: 0.18, yoyo: true, repeat: 5, ease: 'sine.inOut', delay: 0.3, onComplete: () => api.pose('rest', 0.5, 'power3.out') }); },
    alive: true,
  };
  (function blink() { if (!api.alive) return; if (api.state !== 'cover') gsap.to(lids, { scaleY: 1, duration: 0.07, yoyo: true, repeat: 1, svgOrigin: '0 0', ease: 'power1.in' }); setTimeout(blink, 2200 + Math.random() * 3200); })();
  if (!RM) gsap.to(body, { scaleY: 1.025, scaleX: 0.99, svgOrigin: '120 220', duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  return api;
}

/* ------------------------------------------------ overlays */
let openLayer = null, lastFocus = null;
function scrim(on, onClick) {
  $$('.scrim').forEach(x => { gsap.killTweensOf(x); x.remove(); });
  const s = document.createElement('div'); s.className = 'scrim'; document.body.appendChild(s);
  if (!on) { s.style.opacity = 1; gsap.to(s, { opacity: 0, duration: D(0.3), onComplete: () => s.remove() }); return; }
  s.onclick = onClick || (() => closeLayer());
  gsap.to(s, { opacity: 1, duration: D(0.4), ease: 'power2.out' });
}
const isSheet = () => matchMedia('(max-width: 640px)').matches;
let lenis = null;
function lock(on) { document.documentElement.style.overflow = on ? 'hidden' : ''; if (lenis) on ? lenis.stop() : lenis.start(); }
// A copy of the photo flies between two rects; only transform is animated.
function flyPhoto(fromImg, toRect, fromRect, onDone, dur = 0.7) {
  const g = document.createElement('img'); g.src = fromImg.currentSrc || fromImg.src; g.alt = ''; g.className = 'ghost-img';
  Object.assign(g.style, { width: toRect.width + 'px', height: toRect.height + 'px' }); document.body.appendChild(g);
  gsap.fromTo(g, { x: fromRect.left, y: fromRect.top, scaleX: fromRect.width / toRect.width, scaleY: fromRect.height / toRect.height },
    { x: toRect.left, y: toRect.top, scaleX: 1, scaleY: 1, duration: dur, ease: 'power4.inOut', onComplete: () => { onDone && onDone(); g.remove(); } });
}
function openDrawer(html, opts = {}) {
  closeLayer(true);
  lastFocus = document.activeElement;
  const el = document.createElement('aside'); el.className = 'drawer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="grab"></div>` + html; document.body.appendChild(el);
  $$('.drawer-body', el).forEach(b => b.setAttribute('data-lenis-prevent', ''));
  scrim(true, () => closeLayer());
  const from = isSheet() ? { yPercent: 110 } : { xPercent: 110 };
  gsap.set(el, { x: 0, y: 0, xPercent: 0, yPercent: 0 }); // the CSS start transform is read as px, so clear both
  const hero = el.querySelector('.dish-hero img'), src = opts.from;
  if (hero && src && !RM && src.getBoundingClientRect().width) {
    const r1 = hero.getBoundingClientRect(), r0 = src.getBoundingClientRect();
    hero.style.opacity = 0; src.style.opacity = 0;
    flyPhoto(src, r1, r0, () => { hero.style.opacity = ''; src.style.opacity = ''; });
  }
  gsap.fromTo(el, from, { xPercent: 0, yPercent: 0, duration: D(0.6), ease: 'power4.out' });
  openLayer = { el, type: 'drawer', from: src };
  lock(true);
  if (isSheet()) dragToClose(el);
  opts.onReady && opts.onReady(el);
  setTimeout(() => { const f = el.querySelector('[data-close]'); f && f.focus({ preventScroll: true }); }, 50);
  return el;
}
function closeLayer(instant, opts = {}) {
  if (!openLayer) return;
  const { el, type, onClose, from } = openLayer; openLayer = null;
  onClose && onClose();
  lock(false);
  if (instant) { el.remove(); $$('.scrim').forEach(x => x.remove()); return; }
  scrim(false);
  if (type === 'drawer') {
    // the photo flies back into its card when that card is still on screen
    const hero = el.querySelector('.dish-hero img');
    if (!opts.noBack && from && hero && !RM && document.contains(from)) {
      const r0 = hero.getBoundingClientRect(), r1 = from.getBoundingClientRect();
      if (r1.bottom > 0 && r1.top < innerHeight && r1.width) { hero.style.opacity = 0; from.style.opacity = 0; flyPhoto(hero, r1, r0, () => { from.style.opacity = ''; }, 0.55); }
    }
    gsap.to(el, { ...(isSheet() ? { yPercent: 110 } : { xPercent: 110 }), duration: D(0.45), ease: 'power3.in', onComplete: () => el.remove() });
  } else gsap.to(el.querySelector('.modal-card'), { y: 30, opacity: 0, scale: 0.96, duration: D(0.3), ease: 'power2.in', onComplete: () => el.remove() });
  lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
}
function dragToClose(el) {
  let y0 = null, dy = 0, t0 = 0;
  el.addEventListener('pointerdown', (e) => { if (el.querySelector('.drawer-body').scrollTop > 0 && !e.target.closest('.grab, .drawer-head')) return; if (e.target.closest('button, input')) return; y0 = e.clientY; t0 = performance.now(); dy = 0; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (y0 == null) return; dy = e.clientY - y0; gsap.set(el, { y: dy > 0 ? dy : dy * 0.2 }); });
  const end = () => { if (y0 == null) return; const v = dy / Math.max(1, performance.now() - t0); y0 = null;
    if (dy > 140 || v > 0.6) closeLayer(); else gsap.to(el, { y: 0, duration: 0.5, ease: 'power3.out' }); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
function openModal(html, opts = {}) {
  closeLayer(true);
  lastFocus = document.activeElement;
  const el = document.createElement('div'); el.className = 'modal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = html; el.setAttribute('data-lenis-prevent', ''); document.body.appendChild(el);
  scrim(true);
  el.addEventListener('click', (e) => { if (e.target === el) closeLayer(); });
  gsap.fromTo(el.querySelector('.modal-card'), { y: 40, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: D(0.6), ease: 'power4.out' });
  openLayer = { el, type: 'modal', onClose: opts.onClose };
  lock(true);
  return el;
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (openLayer) closeLayer(); else if (!$('#mnav').hidden) toggleMenu(false); else hideSay(); } });

/* dish */
function errMsg(code) {
  return ({ sold_out: t('errSold'), auth: t('needLogin'), rate: t('errRate'), own_dish: t('errOwn'), email_taken: a('errTaken'), bad_credentials: a('errCreds') })[code] || t('errGeneric');
}
function openDish(id, fromImg) {
  const d = dish(id); if (!d) return;
  const s = SELLERS[d.seller] || { name: '', area: '', since: '', sold: 0, av: '#999' }; let qty = 1;
  const out = d.left <= 0, revs = d.count ? REVIEWS.slice(0, 3) : [];
  const el = openDrawer(`
    <div class="drawer-head"><span class="caption-3 muted" style="text-transform:uppercase;letter-spacing:.12em;font-family:var(--mono);font-weight:500">${d.rada ? t('navRada') : s.area}</span><button type="button" class="icon-btn" data-close aria-label="${t('close')}"><i class="ph ph-x"></i></button></div>
    <div class="drawer-body">
      <div class="dish-hero">${img(d.img, L(d.name))}${d.rada && !out ? `<span class="badge rada"><i class="ph ph-timer"></i><span class="mono" data-exp="${d.exp}">${cd(d.exp)}</span></span>` : ''}${out ? `<span class="badge out">${t('soldOut')}</span>` : ''}</div>
      <div style="display:grid;gap:8px"><h2 class="heading-5">${L(d.name)}</h2>${L(d.desc) ? `<p class="body-3 muted">${L(d.desc)}</p>` : ''}</div>
      <div class="facts"><div class="fact"><span class="caption-5 muted">${t('dist')}</span><b>${distTxt(d.dist)}</b></div><div class="fact"><span class="caption-5 muted">${t('time')}</span><b>${esc(d.slot)}</b></div><div class="fact"><span class="caption-5 muted">${t('left2')}</span><b>${d.left}</b></div></div>
      <div class="seller"><span class="avatar" style="background:${s.av}">${initials(s.name)}</span><span class="grow" style="display:grid"><span class="title-4">${s.name}</span><span class="caption-5 muted">${t('since', s.since)} · ${t('sold', s.sold)}</span></span>${d.count ? `<span class="mono body-6"><i class="ph-fill ph-star" style="color:var(--saffran)"></i> ${nf(d.rating, 1)}</span>` : `<span class="caption-5 muted">${t('newSeller')}</span>`}</div>
      <div style="display:grid;gap:8px"><span class="title-4">${t('allergens')}</span><div class="taglist">${d.alg.length ? d.alg.map(k => `<span class="tagchip alg">${L(ALG[k] || [k, k])}</span>`).join('') : `<span class="tagchip">${t('noAlg')}</span>`}${d.tags.map(k => `<span class="tagchip">${L(TAGS[k] || [k, k])}</span>`).join('')}</div></div>
      ${revs.length ? `<div style="display:grid"><span class="title-4" style="margin-bottom:8px">${t('reviews')} <span class="mono faint">(${d.count})</span></span>${revs.map(([n, , , txt]) => `<div class="rev"><span class="title-4">${n.split(' ')[0]} <span class="stars caption-5">${'<i class="ph-fill ph-star"></i>'.repeat(5)}</span></span><span class="body-6 muted">${L(txt)}</span></div>`).join('')}</div>` : ''}
    </div>
    <div class="drawer-foot"><div class="stepper"><button type="button" data-q="-1" aria-label="-"${out ? ' disabled' : ''}><i class="ph ph-minus"></i></button><b id="qty">${out ? 0 : 1}</b><button type="button" data-q="1" aria-label="+"${out ? ' disabled' : ''}><i class="ph ph-plus"></i></button></div>
      <button type="button" class="btn primary rp" data-add style="flex:1"${out ? ' disabled' : ''}>${out ? t('soldOut') : `${t('add')} · <span class="mono" id="addPrice">${price(d)}</span>`}</button></div>`, { from: fromImg });
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) closeLayer();
    const qb = e.target.closest('[data-q]'); if (qb && !out) { qty = clamp(qty + +qb.dataset.q, 1, d.left); $('#qty', el).textContent = qty; $('#addPrice', el).textContent = d.price ? `${d.price * qty} ${t('kr')}` : t('free'); if (!RM) gsap.fromTo($('#qty', el), { scale: 1.4, y: qb.dataset.q > 0 ? -6 : 6 }, { scale: 1, y: 0, duration: 0.4, ease: 'back.out(3)' }); }
    if (e.target.closest('[data-add]') && !out) { addToCart(d, qty, el.querySelector('.dish-hero img')); closeLayer(false, { noBack: true }); }
  });
}

/* cart: the signature moment, the plate flies in an arc and lands in the bag */
function cartCount() { return Object.values(S.cart).reduce((x, y) => x + y, 0); }
function syncCart() {
  const n = cartCount(), c = $('#cartCount'); c.hidden = !n; c.textContent = n; store.set('cart', S.cart);
}
function landInBag(n) {
  syncCart();
  if (RM) return;
  const btn = $('#cartBtn'), icon = btn.querySelector('.ph'), c = $('#cartCount');
  gsap.timeline()
    .to(icon, { scaleY: 0.62, scaleX: 1.3, y: 3, duration: 0.12, ease: 'power2.out' })
    .to(icon, { scaleY: 1, scaleX: 1, y: 0, duration: 0.7, ease: 'elastic.out(1.3, 0.32)' });
  gsap.fromTo(btn, { rotation: -10 }, { rotation: 0, duration: 0.9, ease: 'elastic.out(1.4, 0.3)' });
  gsap.fromTo(c, { y: -12, scale: 1.5 }, { y: 0, scale: 1, duration: 0.6, ease: 'back.out(3)' });
  const r = btn.getBoundingClientRect(), p = document.createElement('span'); p.className = 'plus-one'; p.textContent = '+' + n; document.body.appendChild(p);
  gsap.timeline({ onComplete: () => p.remove() })
    .fromTo(p, { x: r.left + r.width / 2 - 14, y: r.bottom - 4, opacity: 0, scale: 0.5 }, { y: r.bottom + 14, opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2.5)' })
    .to(p, { y: r.bottom + 26, opacity: 0, duration: 0.4, ease: 'power2.in', delay: 0.5 });
}
function addToCart(d, qty, fromImg) {
  S.cart[d.id] = clamp((S.cart[d.id] || 0) + qty, 1, d.left);
  toast(t('added', L(d.name)), 'bag');
  buddy && buddy.react('add');
  if (!fromImg || RM) return landInBag(qty);
  const r = fromImg.getBoundingClientRect(), target = $('#cartBtn').getBoundingClientRect();
  const f = document.createElement('img'); f.src = fromImg.currentSrc || fromImg.src; f.className = 'fly'; f.alt = ''; document.body.appendChild(f);
  const sx = r.left + r.width / 2 - 28, sy = r.top + r.height / 2 - 28, tx = target.left + target.width / 2 - 28, ty = target.top + target.height / 2 - 28;
  const peak = Math.max(6, ty - 34); // stay on screen: rise to just above the bag, then drop in
  gsap.set(f, { x: sx, y: sy, scale: 3.2, rotation: -24 });
  gsap.timeline({ onComplete: () => { f.remove(); landInBag(qty); } })
    .to(f, { scale: 1.1, duration: 0.25, ease: 'power2.out' }, 0)
    .to(f, { x: tx, duration: 0.85, ease: 'power1.inOut' }, 0.1)
    .to(f, { y: peak, duration: 0.55, ease: 'power3.out' }, 0.1)
    .to(f, { y: ty, duration: 0.3, ease: 'power2.in' }, 0.68)
    .to(f, { scale: 0.3, rotation: 360, duration: 0.6, ease: 'power2.in' }, 0.35)
    .to(f, { opacity: 0, duration: 0.1 }, 0.88);
}
function openCart(autoPay) {
  const render = (el, note) => {
    const ids = Object.keys(S.cart).filter(id => S.cart[id] > 0 && dish(id));
    const total = ids.reduce((s, id) => s + dish(id).price * S.cart[id], 0);
    el.querySelector('.drawer-body').innerHTML = (note ? `<p class="form-err">${note}</p>` : '') + (ids.length ? ids.map(id => { const d = dish(id); return `<div class="cart-line">${img(d.img, L(d.name))}<span style="display:grid;gap:4px"><span class="title-4">${L(d.name)}</span><span class="caption-5 muted">${(SELLERS[d.seller] || {}).name || ''} · ${esc(d.slot)}</span></span>
      <div class="stepper"><button type="button" data-cq="-1" data-id="${esc(id)}" aria-label="-"><i class="ph ph-minus"></i></button><b>${S.cart[id]}</b><button type="button" data-cq="1" data-id="${esc(id)}" aria-label="+"><i class="ph ph-plus"></i></button></div></div>`; }).join('')
      : `<div class="empty" style="margin-top:24px"><i class="ph ph-bag" style="font-size:32px"></i><span class="title-3" style="color:var(--ink)">${t('cartEmpty')}</span><span class="body-6">${t('cartEmptySub')}</span><a class="btn ghost sm rp" href="#utforska" data-close>${t('cta')}</a></div>`);
    el.querySelector('.drawer-foot').innerHTML = ids.length ? `<div class="total" style="flex:1;display:grid"><span class="caption-5 muted">${t('total')}</span><span class="mono">${total ? total + ' ' + t('kr') : t('free')}</span></div><button type="button" class="btn primary rp" data-pay><i class="ph ph-device-mobile"></i>${t('pay')}</button>` : '';
    el.querySelector('.drawer-foot').hidden = !ids.length;
    if (!RM) gsap.from(el.querySelectorAll('.cart-line'), { x: 30, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.05 });
  };
  const el = openDrawer(`<div class="drawer-head"><h2 class="heading-6">${t('cart')}</h2><button type="button" class="icon-btn" data-close aria-label="${t('close')}"><i class="ph ph-x"></i></button></div><div class="drawer-body"></div><div class="drawer-foot"></div>`);
  render(el);
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) closeLayer();
    const b = e.target.closest('[data-cq]'); if (b) { const id = b.dataset.id; S.cart[id] = clamp((S.cart[id] || 0) + +b.dataset.cq, 0, dish(id).left); if (!S.cart[id]) delete S.cart[id]; syncCart(); render(el); }
    if (e.target.closest('[data-pay]')) pay(el, render);
  });
  if (autoPay && cartCount()) pay(el, render);
}
async function pay(el, render) {
  if (!S.user) { closeLayer(true); return openAuth('login', () => openCart(true)); }
  const items = Object.keys(S.cart).filter(id => S.cart[id] > 0).map(id => ({ id, qty: S.cart[id] }));
  el.querySelector('.drawer-foot').hidden = true;
  el.querySelector('.drawer-body').innerHTML = `<div style="display:grid;gap:12px;margin-top:24px"><span class="title-4 muted">${t('paying')}</span><div class="skel" style="height:72px"></div><div class="skel" style="height:20px;width:60%"></div><div class="skel" style="height:20px;width:40%"></div></div>`;
  try {
    const [{ order }] = await Promise.all([API.order({ items }), new Promise(r => setTimeout(r, 900))]);
    S.cart = {}; syncCart(); S.orders.unshift(order);
    el.querySelector('.drawer-body').innerHTML = `<div class="done"><span class="tick"><i class="ph-bold ph-check"></i></span><h3 class="heading-5">${t('paidT')}</h3><p class="body-3 muted" style="max-width:320px">${t('paidS', esc(order.seller))}</p><span class="code">${esc(order.code)}</span></div>`;
    if (!RM) {
      gsap.fromTo(el.querySelector('.tick'), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.8, ease: 'back.out(2.2)' });
      gsap.fromTo(el.querySelectorAll('.done > :not(.tick)'), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out', stagger: 0.08, delay: 0.2 });
      const code = el.querySelector('.code'), final = code.textContent; let n = 0;
      const tick = setInterval(() => { n += 1; code.textContent = 'GM ' + String(1000 + Math.floor(Math.random() * 9000)); if (n > 10) { clearInterval(tick); code.textContent = final; gsap.fromTo(code, { scale: 1.12 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }); } }, 45);
    }
    buddy && buddy.react('paid');
    refreshCatalog(false);
  } catch (err) {
    if (err.code === 'auth') { S.user = null; renderLogin(); closeLayer(true); return openAuth('login', () => openCart(true)); }
    await refreshCatalog(false);
    Object.keys(S.cart).forEach(id => { const d = dish(id); if (!d || d.left <= 0) delete S.cart[id]; else S.cart[id] = Math.min(S.cart[id], d.left); }); syncCart();
    render(el, errMsg(err.code));
  }
}

/* legal */
document.addEventListener('click', (e) => {
  const lb = e.target.closest('[data-legal]'); if (!lb) return;
  const el = openModal(`<div class="modal-card plain"><button type="button" class="icon-btn modal-x" data-x aria-label="${t('close')}"><i class="ph ph-x"></i></button><h2 class="heading-6">${t(lb.dataset.legal)}</h2><p class="body-3 muted">${t('legalBody')}</p><button type="button" class="btn ghost rp" data-x>${t('close')}</button></div>`);
  el.addEventListener('click', (ev) => { if (ev.target.closest('[data-x]')) closeLayer(); });
});

/* ------------------------------------------------ auth with Bullen */
function openAuth(mode = 'login', onDone) {
  let bun, showPw = false;
  const el = openModal(`<div class="modal-card"><div class="auth-bun"></div><div class="auth-bubble" aria-live="polite"></div><button type="button" class="icon-btn modal-x" data-x aria-label="${t('close')}"><i class="ph ph-x"></i></button><form class="auth-form" novalidate style="display:grid;gap:16px"></form></div>`, { onClose: () => { if (bun) bun.alive = false; } });
  const cardEl = $('.modal-card', el), form = $('.auth-form', el), bubble = $('.auth-bubble', el);
  bun = makeBullen($('.auth-bun', el));
  if (!RM) gsap.fromTo(bun.host, { y: 120, scale: 0.6 }, { y: 0, scale: 1, duration: 0.9, ease: 'back.out(1.5)', delay: 0.1 });
  const say = (txt) => { if (!txt) { gsap.to(bubble, { opacity: 0, scale: 0.6, duration: D(0.2) }); return; } bubble.textContent = txt; gsap.to(bubble, { opacity: 1, scale: 1, duration: D(0.3), ease: 'back.out(2.2)' }); };
  const watch = (inp) => { const dx = -7 + Math.min(inp.value.length, 32) * 0.44; bun.look(dx, 7); bun.tilt(clamp(dx * 0.5, -4, 4)); };
  const cover = () => { bun.state = 'cover'; bun.pose('cover'); bun.mouth('o'); bun.tilt(0); };
  const peek = () => { bun.state = 'peek'; bun.pose('peek', 0.38); bun.mouth('smirk'); bun.look(4, 8); };
  const rest = () => { bun.state = 'idle'; bun.pose('rest', 0.5, 'power3.out'); bun.mouth('smile'); bun.stars(false); };
  const shake = () => { gsap.fromTo(bun.svg.querySelector('.b-body'), { x: -10 }, { x: 0, duration: D(0.5), ease: 'elastic.out(1.2,0.25)' }); bun.mouth('wobble'); bun.pose('rest', 0.3); bun.state = 'idle'; gsap.fromTo(cardEl, { x: -8 }, { x: 0, duration: D(0.5), ease: 'elastic.out(1.4,0.3)' }); };
  const fieldErr = (name, msg) => { const f = form.querySelector(`[name="${name}"]`).closest('.af'); f.classList.add('err'); f.querySelector('.af-err').textContent = msg; };
  const strength = (v) => (v.length < 6 ? 0 : (/[A-ZÅÄÖ]/.test(v) + /\d/.test(v) + /[^\wåäöÅÄÖ]/.test(v) + (v.length >= 10)) >= 2 ? 3 : (/\d|[A-ZÅÄÖ]/.test(v) ? 2 : 1));
  el.addEventListener('pointermove', (e) => {
    if (bun.state !== 'idle') return; const r = bun.host.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.52;
    bun.look((e.clientX - cx) / 22, (e.clientY - cy) / 28); bun.tilt(clamp((e.clientX - cx) / 40, -4, 4));
  });
  function render(m) {
    mode = m; const su = m === 'signup'; showPw = false;
    form.innerHTML = `
      <div style="display:grid;gap:4px;text-align:center"><h2 class="heading-5">${su ? a('suT') : a('hiT')}</h2><p class="body-6 muted">${su ? a('suS') : a('hiS')}</p></div>
      ${su ? `<label class="af"><span>${a('name')}</span><div class="af-in"><i class="ph ph-user"></i><input name="name" autocomplete="given-name" placeholder="${a('namePh')}" maxlength="24"></div><small class="af-err"></small></label>` : ''}
      <label class="af"><span>${a('email')}</span><div class="af-in"><i class="ph ph-envelope-simple"></i><input name="email" type="email" inputmode="email" autocomplete="email" placeholder="${a('emailPh')}"></div><small class="af-err"></small></label>
      <label class="af"><span>${a('pass')}</span><div class="af-in"><i class="ph ph-lock-simple"></i><input name="pass" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" placeholder="••••••••"><button type="button" class="eye-btn" data-a="eye" aria-pressed="false">${a('show')}</button></div>
        ${su ? '<div class="meter" aria-live="polite"><i></i><i></i><i></i><b></b></div>' : ''}<small class="af-err"></small></label>
      ${su ? `<button type="button" class="chk terms" data-a="terms" role="checkbox" aria-checked="false"><span class="box"><i class="ph-bold ph-check"></i></span><span>${a('terms')}</span></button><small class="af-err terms-err"></small>` : `<button type="button" class="link-btn" data-a="forgot" style="justify-self:end">${a('forgot')}</button>`}
      <button class="btn primary rp" type="submit">${su ? a('create') : a('login')} <i class="ph ph-arrow-right"></i></button>
      ${su ? '' : `<div class="or">${a('or')}</div><div class="alt"><button type="button" class="btn bankid rp" data-a="bankid"><i class="ph ph-shield-check"></i>${a('bankid')}</button><button type="button" class="btn apple rp" data-a="apple"><i class="ph-fill ph-apple-logo"></i>${a('apple')}</button></div>`}
      <p class="switch-line">${su ? a('have') : a('newHere')} <button type="button" class="link-btn" data-a="switch">${su ? a('login') : a('create')}</button></p>`;
    rest(); say(null);
    if (!RM) gsap.fromTo(form.children, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.03, ease: 'power3.out' });
  }
  render(mode);
  const jump = (done) => {
    bun.stars(true); bun.mouth('grin'); bun.pose('up', 0.3);
    if (RM) { setTimeout(done, 400); return; }
    gsap.timeline({ onComplete: done }).to(bun.host, { y: -50, duration: 0.32, ease: 'power2.out' }).to(bun.host, { y: 0, duration: 0.4, ease: 'bounce.out' }).to({}, { duration: 0.3 });
  };
  const finish = (user) => { S.user = user; renderLogin(); closeLayer(); toast(t('hello', esc(user.name)), 'hand-waving'); buddy && buddy.react('login'); if (onDone) setTimeout(onDone, 380); };
  // BankID and Apple are demos: they make a throwaway account so the rest of the flow is real
  const demoAccount = async () => { const r = await API.signup({ name: a('demoName'), email: `demo-${Date.now().toString(36)}@grannmat.test`, pass: crypto.getRandomValues(new Uint32Array(4)).join('') }); return r.user; };
  form.addEventListener('focusin', (e) => {
    const n = e.target.name; if (!n) return;
    if (n === 'pass') { showPw ? peek() : cover(); } else { if (bun.state !== 'idle') bun.pose('rest', 0.4, 'power3.out'); bun.state = 'watch'; bun.mouth('smile'); watch(e.target); }
  });
  form.addEventListener('focusout', () => setTimeout(() => { const ae = document.activeElement; if (!form.contains(ae) || !ae.name) { rest(); bun.look(0, 0); bun.tilt(0); } }, 30));
  form.addEventListener('input', (e) => {
    const x = e.target, f = x.closest('.af'); if (f) { f.classList.remove('err'); const er = f.querySelector('.af-err'); if (er) er.textContent = ''; }
    if (x.name === 'email' || x.name === 'name') watch(x);
    if (x.name === 'name') say(x.value.trim() ? a('hiName', x.value.trim()) : null);
    if (x.name === 'pass') {
      if (bun.state === 'cover' && !RM) { const pd = (g) => g.querySelectorAll('ellipse')[1]; gsap.fromTo([pd(bun.svg.querySelector('.hand.l')), pd(bun.svg.querySelector('.hand.r'))], { attr: { ry: 25 } }, { attr: { ry: 23 }, duration: 0.14, overwrite: 'auto' }); }
      if (showPw) bun.look(-7 + Math.min(x.value.length, 24) * 0.6, 8);
      const m = $('.meter', form); if (m) { const s = strength(x.value); m.dataset.s = s; m.querySelector('b').textContent = x.value ? a('strength')[s] : ''; bun.sweat(x.value && s <= 1); bun.stars(s === 3); }
    }
  });
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-x]')) return closeLayer();
    const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a;
    if (k === 'eye') { showPw = !showPw; const inp = $('input[name="pass"]', form); inp.type = showPw ? 'text' : 'password'; b.textContent = showPw ? a('hide') : a('show'); b.setAttribute('aria-pressed', showPw); inp.focus(); showPw ? peek() : cover(); }
    if (k === 'switch') { const toSu = mode === 'login'; if (!RM) gsap.to(bun.svg.querySelector('.b-body'), { rotation: toSu ? 360 : -360, svgOrigin: '120 134', duration: 0.7, ease: 'back.inOut(1.4)', onComplete: () => gsap.set(bun.svg.querySelector('.b-body'), { rotation: 0 }) }); render(toSu ? 'signup' : 'login'); }
    if (k === 'terms') { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); $('.terms-err', form).textContent = ''; if (on) { bun.mouth('grin'); setTimeout(() => bun.state !== 'cover' && bun.mouth('smile'), 700); } }
    if (k === 'forgot') toast(a('forgotT'), 'envelope-simple');
    if (k === 'apple') demoAccount().then(u => jump(() => finish(u))).catch(err => { toast(errMsg(err.code), 'warning'); shake(); });
    if (k === 'bankid') { say(a('bankWait')); bun.look(0, -6); Promise.all([demoAccount(), new Promise(r => setTimeout(r, 1300))]).then(([u]) => { say(null); jump(() => finish(u)); }).catch(err => { say(null); toast(errMsg(err.code), 'warning'); shake(); }); }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const fd = new FormData(form); const email = String(fd.get('email') || '').trim(), pass = String(fd.get('pass') || ''), name = String(fd.get('name') || '').trim();
    let bad = false;
    if (mode === 'signup' && !name) { fieldErr('name', a('namePh')); bad = true; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { fieldErr('email', a('errEmail')); bad = true; }
    if (pass.length < 6) { fieldErr('pass', a('errPass')); bad = true; }
    if (mode === 'signup' && $('.terms', form).getAttribute('aria-checked') !== 'true') { $('.terms-err', form).textContent = a('errTerms'); bad = true; }
    if (bad) { document.activeElement && document.activeElement.blur(); shake(); return; }
    document.activeElement && document.activeElement.blur();
    const go = form.querySelector('[type="submit"]'); go.disabled = true; bun.look(0, -6); bun.mouth('o');
    try {
      const r = mode === 'signup' ? await API.signup({ name, email, pass }) : await API.login({ email, pass });
      say(a('welcome', r.user.name)); jump(() => finish(r.user));
    } catch (err) {
      go.disabled = false;
      if (err.code === 'email_taken') fieldErr('email', a('errTaken'));
      else if (err.code === 'bad_credentials') fieldErr('pass', a('errCreds'));
      else if (err.code === 'name') fieldErr('name', a('namePh'));
      else toast(errMsg(err.code), 'warning');
      shake();
    }
  });
}
function renderLogin() {
  const u = S.user, label = u ? esc(u.name) : t('login');
  $('#loginBtn').innerHTML = u ? `<i class="ph ph-user-circle"></i>${label}` : label;
  $('#mLoginBtn').innerHTML = u ? t('account') : t('login');
}
function loginOrMenu() { if (!S.user) return openAuth('login'); openAccount(); }
async function openAccount() {
  let me = { user: S.user, orders: S.orders };
  try { me = await API.me(); } catch (e) {}
  if (!me.user) { S.user = null; renderLogin(); return openAuth('login'); }
  S.user = me.user; S.orders = me.orders || [];
  const u = me.user;
  const el = openDrawer(`<div class="drawer-head"><h2 class="heading-6">${t('account')}</h2><button type="button" class="icon-btn" data-close aria-label="${t('close')}"><i class="ph ph-x"></i></button></div>
    <div class="drawer-body">
      <div class="seller"><span class="avatar" style="background:var(--lingon)">${initials(esc(u.name))}</span><span class="grow" style="display:grid"><span class="title-4">${esc(u.name)}</span><span class="caption-5 muted">${esc(u.email)}</span></span></div>
      <span class="mode-badge caption-5 muted ${API.mode}"><i></i>${API.mode === 'server' ? t('modeServer') : t('modeLocal')}</span>
      <div style="display:grid;gap:8px"><span class="title-4">${t('myOrders')}</span>
        ${S.orders.length ? S.orders.map(o => `<div class="order-row">${img(o.items[0].img, '')}<span style="display:grid"><span class="title-4">${esc(L(o.items[0].name))}${o.items.length > 1 ? ` +${o.items.length - 1}` : ''}</span><span class="caption-5 muted">${esc(o.seller)} · ${o.total ? o.total + ' kr' : t('free')}</span></span><span class="code mono">${esc(o.code)}</span></div>`).join('') : `<p class="body-6 muted">${t('noOrders')}</p>`}
      </div>
      <div style="display:grid;gap:8px;margin-top:8px"><button type="button" class="btn ghost rp" data-sell><i class="ph ph-storefront"></i>${t('sellT')}</button><button type="button" class="btn ghost rp" data-out><i class="ph ph-sign-out"></i>${t('out')}</button><button type="button" class="btn ghost rp danger" data-del><i class="ph ph-trash"></i><span>${t('deleteAcc')}</span></button></div>
    </div><div class="drawer-foot" hidden></div>`);
  if (!RM) gsap.from(el.querySelectorAll('.drawer-body > *'), { y: 20, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.05, delay: 0.15 });
  let armed = false;
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-close]')) closeLayer();
    if (e.target.closest('[data-sell]')) { closeLayer(true); openSell(); }
    if (e.target.closest('[data-out]')) { await API.logout().catch(() => {}); S.user = null; S.orders = []; renderLogin(); closeLayer(); toast(t('loggedOut'), 'sign-out'); }
    const del = e.target.closest('[data-del]');
    if (del) {
      if (!armed) { armed = true; del.querySelector('span').textContent = t('deleteConfirm'); gsap.fromTo(del, { x: -6 }, { x: 0, duration: D(0.5), ease: 'elastic.out(1.4,0.3)' }); setTimeout(() => { armed = false; if (document.contains(del)) del.querySelector('span').textContent = t('deleteAcc'); }, 4000); return; }
      try { await API.deleteMe(); S.user = null; S.orders = []; renderLogin(); closeLayer(); toast(t('deleted'), 'trash'); refreshCatalog(true); } catch (err) { toast(errMsg(err.code), 'warning'); }
    }
  });
}
function openSell() {
  if (!S.user) return openAuth('signup', openSell);
  const st = { img: 'f1', tags: [], alg: [], rada: false };
  const area = (SELLERS['u_' + S.user.id] || {}).area || AREAS[0][0];
  const chips = (list, dict, key) => list.map(k => `<button type="button" data-chip="${key}" data-v="${k}" aria-pressed="false">${L(dict[k] || [k, k])}</button>`).join('');
  const el = openDrawer(`<div class="drawer-head"><h2 class="heading-6">${t('sellT')}</h2><button type="button" class="icon-btn" data-close aria-label="${t('close')}"><i class="ph ph-x"></i></button></div>
    <form class="drawer-body form" id="sellForm" novalidate>
      <label class="field" data-f="name"><span>${t('sellName')}</span><input name="name" maxlength="60" placeholder="${t('sellNamePh')}" required></label>
      <label class="field" data-f="desc"><span>${t('sellDesc')}</span><textarea name="desc" maxlength="280" placeholder="${t('sellDescPh')}"></textarea></label>
      <div class="row2"><label class="field" data-f="price"><span>${t('sellPrice')}</span><input name="price" type="number" inputmode="numeric" min="0" max="500" value="65"></label><label class="field" data-f="portions"><span>${t('sellPortions')}</span><input name="portions" type="number" inputmode="numeric" min="1" max="20" value="4"></label></div>
      <label class="field"><span>${t('sellArea')}</span><select name="area">${AREAS.map(([n]) => `<option${n === area ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="row2" data-f="slot"><label class="field" data-f="slot"><span>${t('sellFrom')}</span><input name="from" type="time" value="17:00"></label><label class="field" data-f="slot"><span>${t('sellTo')}</span><input name="to" type="time" value="19:00"></label></div>
      <div class="field"><span>${t('sellImg')}</span><div class="imgpick">${SEED.images.map(k => `<button type="button" data-img="${k}" aria-pressed="${k === st.img}" aria-label="${k}">${img(k, '')}</button>`).join('')}</div></div>
      <div class="field"><span>${t('sellTags')}</span><div class="chipset">${chips(SEED.tags, TAGS, 'tags')}</div></div>
      <div class="field"><span>${t('sellAlg')}</span><div class="chipset">${chips(SEED.allergens, ALG, 'alg')}</div></div>
      <button type="button" class="toggle" role="switch" aria-checked="false" data-rada><span style="display:grid"><span class="title-4">${t('sellRada')}</span><span class="caption-5 muted">${t('sellRadaSub')}</span></span><span class="knob2"></span></button>
      <label class="field" data-f="minutes" hidden><span>${t('sellMinutes')}</span><input name="minutes" type="number" inputmode="numeric" min="30" max="480" value="90"></label>
      <p class="form-err" aria-live="polite"></p>
    </form>
    <div class="drawer-foot"><button type="submit" form="sellForm" class="btn primary rp" style="flex:1"><i class="ph ph-paper-plane-tilt"></i>${t('sellPost')}</button></div>`);
  const form = $('#sellForm', el), errEl = $('.form-err', el);
  if (!RM) gsap.from(form.children, { y: 18, opacity: 0, duration: 0.45, ease: 'power3.out', stagger: 0.035, delay: 0.15 });
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return closeLayer();
    const im = e.target.closest('[data-img]'); if (im) { st.img = im.dataset.img; $$('[data-img]', el).forEach(b => b.setAttribute('aria-pressed', String(b === im))); if (!RM) gsap.fromTo(im, { scale: 0.85 }, { scale: 0.96, duration: 0.5, ease: 'back.out(3)' }); }
    const ch = e.target.closest('[data-chip]'); if (ch) { const list = st[ch.dataset.chip], v = ch.dataset.v, on = !list.includes(v); on ? list.push(v) : list.splice(list.indexOf(v), 1); ch.setAttribute('aria-pressed', String(on)); if (!RM) gsap.fromTo(ch, { scale: 0.9 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' }); }
    const rd = e.target.closest('[data-rada]'); if (rd) { st.rada = !st.rada; rd.setAttribute('aria-checked', String(st.rada)); const m = $('[data-f="minutes"]', el); m.hidden = !st.rada; if (st.rada && !RM) gsap.from(m, { y: -10, opacity: 0, duration: 0.4, ease: 'power3.out' }); }
  });
  form.addEventListener('input', (e) => { const f = e.target.closest('.field'); f && f.classList.remove('err'); errEl.textContent = ''; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form), num = (k) => Number.parseInt(fd.get(k), 10);
    const body = { name: String(fd.get('name') || '').trim(), desc: String(fd.get('desc') || '').trim(), price: num('price'), portions: num('portions'), area: fd.get('area'), from: fd.get('from'), to: fd.get('to'), img: st.img, tags: st.tags, alg: st.alg, rada: st.rada };
    if (st.rada) body.minutes = num('minutes');
    const go = el.querySelector('.drawer-foot .btn'); go.disabled = true;
    try {
      const { dish: d } = await API.postDish(body);
      closeLayer(true);
      await refreshCatalog(false);
      S.filter = 'all'; S.q = ''; S.area = ''; $('#q').value = ''; $('#area').value = ''; renderFilters(); renderGrid(false);
      document.getElementById('utforska').scrollIntoView({ behavior: 'auto' });
      lenis && lenis.scrollTo('#utforska', { offset: -88, immediate: true });
      const nd = dish(d.id), c = $(`.card[data-open="${CSS.escape(d.id)}"]`), pin = $(`#mapPins .pin[data-id="${CSS.escape(d.id)}"]`);
      if (c && !RM) gsap.fromTo(c, { scale: 0.6, rotation: -4, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.9, ease: 'back.out(1.6)', delay: 0.2, clearProps: 'scale,rotation,opacity' });
      if (pin) dropPin(pin, 0.5);
      toast(t('posted', nd ? L(nd.name) : ''), 'storefront'); buddy && buddy.react('add');
    } catch (err) {
      go.disabled = false;
      const f = $(`[data-f="${err.code}"]`, el); if (f) { $$(`[data-f="${err.code}"]`, el).forEach(x => x.classList.add('err')); f.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }); }
      errEl.textContent = t('sellErr')[err.code] || errMsg(err.code);
      if (err.code === 'auth') { S.user = null; renderLogin(); closeLayer(true); openAuth('login', openSell); }
      if (!RM) gsap.fromTo(go, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.4,0.3)' });
    }
  });
}
async function refreshCatalog(animate) {
  try { setCatalog(await API.catalog()); } catch (e) { return; }
  renderHero(); renderMap(); renderGrid(animate); renderRada();
}

/* ------------------------------------------------ Bullen the guide (bottom corner) */
let buddy = null;
function hideSay() { const s = $('#say'); if (s.hidden) return; gsap.to(s, { opacity: 0, scale: 0.8, duration: D(0.2), onComplete: () => { s.hidden = true; } }); }
function initBuddy() {
  const b = makeBullen($('#buddy')); let sayT, zone = null, asked = false;
  const speak = (html, ms = 4200) => {
    const s = $('#say'); s.innerHTML = html; s.hidden = false;
    gsap.fromTo(s, { opacity: 0, scale: 0.7, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: D(0.45), ease: 'back.out(2)' });
    clearTimeout(sayT); if (ms) sayT = setTimeout(hideSay, ms);
  };
  let raf = 0;
  addEventListener('pointermove', (e) => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const r = b.host.getBoundingClientRect(); b.look((e.clientX - (r.left + r.width / 2)) / 60, (e.clientY - (r.top + r.height / 2)) / 60); }); }, { passive: true });
  if (!RM) gsap.from(b.host, { y: 140, duration: 1, ease: 'back.out(1.6)', delay: 1.2 });
  setTimeout(() => { b.wave(); speak(t('buddy')[0]); }, 2000);
  const zones = { utforska: 1, radda: 1, omdomen: 2, salj: 3 };
  const io = new IntersectionObserver((es) => es.forEach(e => { if (!e.isIntersecting || matchMedia('(max-width: 640px)').matches) return; const z = e.target.id; if (z === zone || zones[z] == null) return; zone = z; if (!$('#say').hidden && $('#say .qs')) return; b.hop(14); speak(t('buddy')[zones[z]]); }), { threshold: 0.35 });
  Object.keys(zones).forEach(id => io.observe(document.getElementById(id)));
  $('#buddy').addEventListener('click', () => {
    b.squeeze(); b.mouth('grin'); setTimeout(() => b.mouth('smile'), 900);
    const s = $('#say'); if (!s.hidden && s.querySelector('.qs')) return hideSay();
    speak(`<span>${t('buddy')[4]}</span><div class="qs">${t('buddyQs').map(([q, k]) => `<button type="button" data-bq="${k}">${q}</button>`).join('')}</div>`, 0);
  });
  $('#say').addEventListener('click', (e) => {
    const q = e.target.closest('[data-bq]'); if (!q) return;
    if (q.dataset.bq === 'login') { hideSay(); return openAuth('login'); }
    const [qq, ans] = t('faq')[+q.dataset.bq]; b.hop(10);
    speak(`<b style="font-weight:600">${qq}</b><span class="muted">${ans}</span><div class="qs">${t('buddyQs').filter(x => x[1] !== +q.dataset.bq).map(([x, k]) => `<button type="button" data-bq="${k}">${x}</button>`).join('')}</div>`, 0);
  });
  b.react = (what) => {
    if (what === 'add') { b.hop(30); b.stars(true); b.mouth('grin'); setTimeout(() => { b.stars(false); b.mouth('smile'); }, 1200); }
    if (what === 'paid' || what === 'login') { b.wave(); b.mouth('grin'); setTimeout(() => b.mouth('smile'), 1500); }
  };
  buddy = b;
}

/* ------------------------------------------------ theme and language (from Mass Check) */
function paintSwitch(m, animate) {
  const night = m === 'dark', sw = $('#themeToggle'), d = animate && !RM ? 1 : 0;
  sw.setAttribute('aria-checked', String(night));
  const knob = sw.querySelector('.knob');
  gsap.timeline()
    .to(knob, { scaleX: 1.45, scaleY: 0.78, duration: 0.16 * d, ease: 'power2.in' })
    .to(knob, { x: night ? 30 : 0, duration: 0.34 * d, ease: 'power3.inOut' }, '<0.05')
    .to(knob, { scaleX: 1, scaleY: 1, duration: 0.7 * d, ease: 'elastic.out(1.2, 0.35)' }, '>-0.1')
    .to(knob, { backgroundColor: night ? '#e4e8f0' : '#ffc93c', boxShadow: night ? '0 0 10px rgba(200,215,255,.55), inset -2px -2px 4px rgba(0,0,0,.15)' : '0 0 12px rgba(255,201,60,.7), inset -2px -2px 4px rgba(0,0,0,.12)', duration: 0.4 * d }, 0)
    .to(sw.querySelector('.night'), { opacity: night ? 1 : 0, duration: 0.45 * d }, 0)
    .to(sw.querySelectorAll('.crater'), { opacity: night ? 1 : 0, duration: 0.3 * d }, 0.2 * d)
    .to(sw.querySelectorAll('.star'), { opacity: night ? 1 : 0, scale: night ? 1 : 0, duration: 0.3 * d, stagger: 0.05 * d }, 0.15 * d)
    .to(sw.querySelectorAll('.cloud'), { x: night ? 24 : 0, opacity: night ? 0 : 0.95, duration: 0.4 * d, stagger: 0.05 * d }, 0);
}
function applyMode(m) {
  S.mode = m; document.documentElement.dataset.mode = m; store.set('mode', m);
  try { localStorage.setItem('gm-mode', m); } catch (e) {}
  $$('meta[name="theme-color"]').forEach(x => { x.content = m === 'dark' ? '#131209' : '#FBF6EC'; });
}
function toggleMode(x, y) {
  const next = S.mode === 'dark' ? 'light' : 'dark';
  paintSwitch(next, true);
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  if (document.startViewTransition && !RM) {
    const vt = document.startViewTransition(() => applyMode(next));
    vt.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R * 0.12}px at ${x}px ${y + 6}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  } else applyMode(next);
}
$('#themeToggle').addEventListener('click', (e) => { const r = e.currentTarget.getBoundingClientRect(); toggleMode(r.left + r.width / 2, r.top + r.height / 2); });
$('#mThemeBtn').addEventListener('click', (e) => { const r = e.currentTarget.getBoundingClientRect(); toggleMode(r.left + r.width / 2, r.top + r.height / 2); });

function renderBox() {
  const ul = $('#boxPoints'); if (!ul) return;
  ul.innerHTML = t('boxPoints').map(([ic, b, s]) => `<li><span class="ic"><i class="ph ph-${ic}"></i></span><span><b>${b}</b><span>${s}</span></span></li>`).join('');
}
function renderAll() { applyText(); renderHero(); renderFilters(); renderMap(); renderGrid(); renderRada(); renderSteps(); renderBox(); renderProof(); renderSell(); renderFaq(); }
function setLang(next, animate) {
  const apply = () => {
    S.lang = next; store.set('lang', next); renderAll();
    $$('#langPill, #langPill2').forEach(p => slide(p, p.querySelector('[aria-pressed="true"]'), !animate));
  };
  if (!animate || RM) return apply();
  gsap.timeline().to('main, footer', { autoAlpha: 0, y: 10, filter: 'blur(6px)', duration: 0.25, ease: 'power2.in' }).add(apply)
    .to('main, footer', { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.55, ease: 'power3.out', clearProps: 'filter' });
}
$$('[data-lang]').forEach(b => b.addEventListener('click', () => {
  slide(b.closest('.pill'), b);
  if (!RM) gsap.fromTo(b, { scale: 0.85 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
  if (b.dataset.lang !== S.lang) setLang(b.dataset.lang, true);
}));

/* ------------------------------------------------ mobile menu */
function toggleMenu(open) {
  const m = $('#mnav'), btn = $('#menuBtn'); btn.setAttribute('aria-expanded', String(open));
  if (open) {
    m.hidden = false; lock(true);
    gsap.fromTo(m, { opacity: 0 }, { opacity: 1, duration: D(0.4), ease: 'power2.out' });
    gsap.fromTo(m.children, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: D(0.5), ease: 'power3.out', stagger: Math.min(0.06, 0.4 / m.children.length) });
    requestAnimationFrame(() => slide($('#langPill2'), $('#langPill2 [aria-pressed="true"]'), true));
  } else {
    lock(false);
    gsap.to(m, { opacity: 0, duration: D(0.3), ease: 'power2.in', onComplete: () => { m.hidden = true; } });
  }
}
$('#menuBtn').addEventListener('click', () => toggleMenu($('#mnav').hidden));
$('#mnav').addEventListener('click', (e) => { if (e.target.closest('a')) toggleMenu(false); });
$('#mLoginBtn').addEventListener('click', () => { toggleMenu(false); loginOrMenu(); });

/* ------------------------------------------------ events */
$('#loginBtn').addEventListener('click', loginOrMenu);
$('#cartBtn').addEventListener('click', () => openCart());
$('#sellBtn').addEventListener('click', openSell);
$('#finder').addEventListener('submit', (e) => { e.preventDefault(); S.q = $('#q').value; S.area = $('#area').value; renderGrid(true); document.getElementById('utforska').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); });
$('#q').addEventListener('input', (e) => { S.q = e.target.value; renderGrid(); });
$('#area').addEventListener('change', (e) => { S.area = e.target.value; renderGrid(true); });
$('#filters').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; S.filter = b.dataset.f; $$('#filters [data-f]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); slide($('#filters'), b); renderGrid(true); });
$('#viewToggle').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (!b) return; $$('#viewToggle [data-view]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); slide($('#viewToggle'), b); $('#explore').dataset.view = b.dataset.view; if (!RM) gsap.fromTo('#explore > *', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }); });
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]'); if (o) return openDish(o.dataset.open, o.querySelector('img'));
  const p = e.target.closest('.pin'); if (p) return openDish(p.dataset.id);
  if (e.target.closest('[data-reset]')) { S.filter = 'all'; S.q = ''; S.area = ''; $('#q').value = ''; $('#area').value = ''; renderFilters(); renderGrid(true); }
});
document.addEventListener('keydown', (e) => { const p = e.target.closest && e.target.closest('.pin'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDish(p.dataset.id); } });
document.addEventListener('pointerover', (e) => { const c = e.target.closest('.card[data-open], .pin'); if (c) hot(c.dataset.open || c.dataset.id, true); });
document.addEventListener('pointerout', (e) => { const c = e.target.closest('.card[data-open], .pin'); if (c) hot(c.dataset.open || c.dataset.id, false); });
setInterval(() => $$('[data-exp]').forEach(el => { const ms = +el.dataset.exp; el.textContent = cd(ms); const tm = el.closest('.timer'); if (tm) tm.classList.toggle('low', ms - Date.now() < 30 * MIN); }), 1000);

/* active nav link */
const navIO = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) $$('.navlinks a').forEach(a2 => a2.setAttribute('aria-current', String(a2.getAttribute('href') === '#' + e.target.id))); }), { rootMargin: '-45% 0px -50% 0px' });
['utforska', 'radda', 'sa-funkar-det', 'salj'].forEach(id => navIO.observe(document.getElementById(id)));

/* ------------------------------------------------ entrance and scroll reveals */
function intro() {
  if (RM) return;
  const h = $('#heroTitle');
  gsap.from('.top', { y: -30, opacity: 0, duration: 0.8, ease: 'power3.out' });
  gsap.from(['.hero .eyebrow', '.hero .sub', '#finder', '#heroChips'], { y: 32, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.25 });
  gsap.fromTo(h, { clipPath: 'inset(0 0 100% 0)', y: 40 }, { clipPath: 'inset(0 0 -10% 0)', y: 0, duration: 1.1, ease: 'power4.out', delay: 0.1, clearProps: 'clipPath' });
  gsap.from('#heroMap', { scale: 0.94, opacity: 0, duration: 1, ease: 'power3.out', delay: 0.2 });
  gsap.from('#float1', { y: 60, rotation: -6, opacity: 0, duration: 1, ease: 'back.out(1.4)', delay: 0.45 });
  gsap.from('#float2', { y: -40, rotation: 6, opacity: 0, duration: 1, ease: 'back.out(1.4)', delay: 0.6 });
  gsap.from('#heroPins .pin', { opacity: 0, y: -20, duration: 0.6, ease: 'back.out(2)', stagger: 0.08, delay: 0.8 });
  gsap.to('#float1', { y: -10, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1.5 });
  gsap.to('#float2', { y: 8, duration: 3.6, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1.6 });
  // the floating cards drift a little with the pointer
  const art = $('.hero-art');
  art && art.addEventListener('pointermove', (e) => { const r = art.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
    gsap.to('#float1', { x: dx * -18, rotation: dx * -3, duration: 0.8, ease: 'power3.out', overwrite: 'auto' }); gsap.to('#float2', { x: dx * 14, rotation: dx * 3, duration: 0.8, ease: 'power3.out', overwrite: 'auto' }); gsap.to('#heroMap svg', { x: dx * 8, y: dy * 8, duration: 1, ease: 'power3.out' }); });
}
function reveals() {
  if (RM) return;
  const io = new IntersectionObserver((es) => es.forEach(e => {
    if (!e.isIntersecting) return; const s = e.target;
    gsap.to(s.querySelectorAll('.section-head > *'), { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06 });
    gsap.to(s.querySelectorAll('.section-head .hw'), { autoAlpha: 1, y: 0, rotationX: 0, filter: 'blur(0px)', duration: 0.8, ease: 'power3.out', stagger: 0.05, delay: 0.1, clearProps: 'filter' });
    gsap.to(s.querySelectorAll('.reveal-item'), { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06, delay: 0.1, clearProps: 'transform,opacity,visibility' });
    s.querySelectorAll('[data-count]').forEach(el => { const o = { v: 0 }, end = +el.dataset.count, dec = +el.dataset.dec, suf = el.dataset.suf || ''; gsap.to(o, { v: end, duration: 1.4, ease: 'power3.out', delay: 0.3, onUpdate: () => { el.textContent = nf(o.v, dec) + suf; } }); });
    io.unobserve(s);
  }), { rootMargin: '0px 0px -12% 0px' });
  requestAnimationFrame(() => $$('[data-reveal]').forEach(s => {
    if (s.getBoundingClientRect().top < innerHeight * 0.9) return;
    s.querySelectorAll('.card, .rada-card, .step, .stat, .quote, .faq details, .sell, .final > *, .explore-bar').forEach(x => x.classList.add('reveal-item'));
    s.querySelectorAll('.section-head h2').forEach(h => { h.innerHTML = h.textContent.trim().split(/\s+/).map(w => `<span class="hw" style="display:inline-block">${esc(w)}</span>`).join(' '); });
    gsap.set(s.querySelectorAll('.section-head > *'), { autoAlpha: 0, y: 32 });
    gsap.set(s.querySelectorAll('.section-head .hw'), { autoAlpha: 0, y: 28, rotationX: -70, filter: 'blur(6px)', transformPerspective: 600, transformOrigin: '50% 100%' });
    gsap.set(s.querySelectorAll('.reveal-item'), { autoAlpha: 0, y: 32 });
    io.observe(s);
  }));
}

/* ------------------------------------------------ background: flat street lines with slow parallax */
function initBackground() {
  const roads = ['M-40 260 C 200 300 420 200 700 260 S 1200 380 1500 300', 'M-40 760 C 260 700 520 820 820 760 S 1260 640 1500 700', 'M-40 1180 C 300 1120 640 1240 980 1160 S 1360 1100 1500 1140',
    'M180 -40 C 220 300 120 620 220 900 S 300 1300 260 1460', 'M760 -40 C 700 260 820 520 760 820 S 700 1200 760 1460', 'M1260 -40 C 1300 300 1200 640 1280 960 S 1240 1300 1300 1460'];
  const small = [];
  for (let x = 60; x < 1440; x += 120) small.push(`M${x} -40 L${x + 30} 1460`);
  for (let y = 80; y < 1400; y += 140) small.push(`M-40 ${y} L1500 ${y + 20}`);
  const plates = [[330, 470], [1080, 540], [560, 1000], [1240, 1260], [120, 1300]];
  const wrap = document.createElement('div'); wrap.className = 'bg-streets'; wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `<svg viewBox="0 0 1440 1400" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-linecap="round">
    <g stroke-width="1" opacity=".55">${small.map(d => `<path d="${d}"/>`).join('')}</g>
    <g stroke-width="10" opacity=".7">${roads.map(d => `<path d="${d}"/>`).join('')}</g>
    <path d="M-40 520 C 200 480 300 600 520 560 S 900 420 1100 500 S 1400 600 1500 560" stroke-width="22" opacity=".5"/>
    <g stroke-width="2" stroke-linejoin="round">${plates.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="34"/><circle cx="${x}" cy="${y}" r="5"/><path d="M${x - 26} ${y - 26} L${x} ${y - 50} L${x + 26} ${y - 26}"/>`).join('')}</g>
  </svg>`;
  const dots = document.createElement('div'); dots.className = 'bg-dots'; dots.setAttribute('aria-hidden', 'true');
  document.body.prepend(dots); document.body.prepend(wrap);
  return wrap;
}
/* Below the hero the map gives way to sparse kitchen doodles: a bun, an apple, a leaf, a steaming bowl, a fork, a house. */
function initDoodles() {
  const D = {
    bun: '<circle r="22"/><path d="M0 0m-3 0a3 3 0 1 1 6 0a8 8 0 1 1 -16 0a13 13 0 1 1 26 0"/>',
    apple: '<path d="M0 -12c-8-6-22-2-22 12c0 14 10 24 18 22c3-1 5-1 8 0c8 2 18-8 18-22c0-14-14-18-22-12z"/><path d="M0 -12c0-6 3-10 8-13M2 -18c6-4 12-3 14 0c-4 4-10 4-14 0z"/>',
    leaf: '<path d="M-20 18C-20-8 2-22 24-20C24 4 8 20-20 18z"/><path d="M-20 18L14-10"/>',
    bowl: '<path d="M-26 0h52c0 16-12 24-26 24S-26 16-26 0z"/><path d="M-10 -8c-4-6 4-10 0-16M2 -8c-4-6 4-10 0-16M14 -8c-4-6 4-10 0-16"/>',
    fork: '<path d="M-6 -26v14a6 6 0 0 0 12 0v-14M0 -26v14M0 -6v32"/>',
    house: '<circle cy="4" r="16"/><circle cy="4" r="3"/><path d="M-14 -6L0 -20L14 -6"/>',
  };
  const keys = Object.keys(D);
  // fixed, hand placed spots so the page always looks composed, never random noise
  const spots = [[90, 160, 0, -12], [1330, 120, 1, 8], [260, 520, 2, 18], [1180, 470, 3, 0], [640, 300, 4, -20], [80, 860, 5, 6],
    [1360, 820, 0, 14], [520, 980, 1, -6], [960, 760, 2, -24], [1200, 1180, 3, 4], [300, 1250, 4, 16], [760, 1330, 5, -10]];
  const wrap = document.createElement('div'); wrap.className = 'bg-doodles'; wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `<svg viewBox="0 0 1440 1400" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    ${spots.map(([x, y, k, r]) => `<g class="dd" transform="translate(${x} ${y}) rotate(${r}) scale(1.5)">${D[keys[k]]}</g>`).join('')}
  </svg>`;
  document.body.prepend(wrap);
  return wrap;
}

/* ------------------------------------------------ boot */
renderAll();
paintSwitch(S.mode, false);
syncCart();
$$('#langPill').forEach(p => requestAnimationFrame(() => slide(p, p.querySelector('[aria-pressed="true"]'), true)));
const bgLayer = initBackground(), doodles = initDoodles();
// Lenis smooth scrolling, driven by the GSAP ticker.
// The street map belongs to the hero: it drifts up and fades out, then the kitchen doodles fade in.
const onScroll = (y) => {
  const h = innerHeight, fade = clamp(y / (h * 0.9), 0, 1);
  gsap.set(bgLayer, { y: RM ? 0 : -y * 0.25, opacity: 1 - fade });
  gsap.set(doodles, { y: RM ? 0 : -Math.min(y * 0.04, h * 0.18), opacity: clamp((y - h * 0.5) / (h * 0.7), 0, 1) });
};
onScroll(scrollY);
if (window.Lenis && !RM) {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  gsap.ticker.add((time) => lenis.raf(time * 1000)); gsap.ticker.lagSmoothing(0);
  lenis.on('scroll', (l) => onScroll(l.scroll));
} else { let sraf = 0; addEventListener('scroll', () => { if (sraf) return; sraf = requestAnimationFrame(() => { sraf = 0; onScroll(scrollY); }); }, { passive: true }); }
document.addEventListener('click', (e) => {
  const a2 = e.target.closest('a[href^="#"]'); if (!a2 || !lenis) return;
  const target = a2.getAttribute('href') === '#hem' ? 0 : document.querySelector(a2.getAttribute('href')); if (target == null) return;
  e.preventDefault(); lenis.scrollTo(target, { offset: -88, duration: 1.2 });
});
initBuddy();
// Grannlådan in 3D: nothing heavy loads until the section is about to scroll into view
(() => {
  const host = $('#boxViewer'); if (!host) return;
  let started = false;
  const io = new IntersectionObserver(async (es) => {
    if (started || !es.some(e => e.isIntersecting)) return;
    started = true; io.disconnect();
    try {
      const m = await import('./box3d.js');
      const api = await m.mount(host, { base: 'models/' });
      host.classList.add('live');
      const sync = () => $$('[data-box]', host).forEach(b => b.setAttribute('aria-pressed', String(!!api.state[b.dataset.box])));
      host.querySelector('.box-ui').addEventListener('click', (e) => {
        const b = e.target.closest('[data-box]'), c = e.target.closest('[data-col]');
        if (b) { api[b.dataset.box](); sync(); }
        if (c) { $$('[data-col]', host).forEach(x => x.setAttribute('aria-pressed', String(x === c))); api.color(c.dataset.col); }
      });
    } catch (err) { host.classList.add('failed'); }
  }, { rootMargin: '500px 0px' });
  io.observe(host);
})();
// a big Bullen in the seller section who looks at you and waves when clicked
(() => {
  const sb = makeBullen($('#sellBun')); let raf2 = 0;
  addEventListener('pointermove', (e) => { if (raf2) return; raf2 = requestAnimationFrame(() => { raf2 = 0; const r = sb.host.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const cx = r.left + r.width / 2, cy = r.top + r.height * 0.52; sb.look((e.clientX - cx) / 40, (e.clientY - cy) / 50); sb.tilt(clamp((e.clientX - cx) / 80, -4, 4)); }); }, { passive: true });
  $('#sellBun').addEventListener('click', () => { sb.wave(); sb.hop(30); sb.mouth('grin'); setTimeout(() => sb.mouth('smile'), 1400); });
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { setTimeout(() => sb.wave(), 500); o.disconnect(); } }), { threshold: 0.6 }).observe($('#sellBun'));
})();
// cards lean toward the pointer; primary buttons are slightly magnetic
if (matchMedia('(hover: hover)').matches && !RM) {
  const grid = $('#grid');
  grid.addEventListener('pointermove', (e) => { const c = e.target.closest('.card'); if (!c) return; const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(c, { rotationY: px * 7, rotationX: -py * 7, y: -6, transformPerspective: 900, duration: 0.5, ease: 'power3.out', overwrite: 'auto' }); });
  grid.addEventListener('pointerout', (e) => { const c = e.target.closest('.card'); if (!c || c.contains(e.relatedTarget)) return; gsap.to(c, { rotationX: 0, rotationY: 0, y: 0, duration: 0.7, ease: 'power3.out', overwrite: 'auto' }); });
  $$('.magnet').forEach(b => {
    const xTo = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' }), yTo = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.25); yTo((e.clientY - r.top - r.height / 2) * 0.35); });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}
// Swipe rows on phones get small page dots that follow the scroll
$$('.rail').forEach(rail => {
  const dots = document.createElement('div'); dots.className = 'rail-dots'; dots.setAttribute('aria-hidden', 'true'); rail.after(dots);
  const active = () => { const kids = [...rail.children]; if (!kids.length) return; const x = rail.scrollLeft + 16; let i = kids.findIndex(k => k.offsetLeft + k.offsetWidth / 2 > x + 8); if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4) i = kids.length - 1; [...dots.children].forEach((d, j) => d.classList.toggle('on', j === Math.max(0, i))); };
  const build = () => { dots.innerHTML = [...rail.children].map(() => '<i></i>').join(''); active(); };
  let raf3 = 0; rail.addEventListener('scroll', () => { if (raf3) return; raf3 = requestAnimationFrame(() => { raf3 = 0; active(); }); }, { passive: true });
  new MutationObserver(build).observe(rail, { childList: true }); build();
});
intro();
addEventListener('resize', () => { slide($('#langPill'), $('#langPill [aria-pressed="true"]'), true); slide($('#filters'), $('#filters [aria-pressed="true"]'), true); slide($('#viewToggle'), $('#viewToggle [aria-pressed="true"]'), true); });
document.fonts && document.fonts.ready.then(() => { slide($('#langPill'), $('#langPill [aria-pressed="true"]'), true); slide($('#filters'), $('#filters [aria-pressed="true"]'), true); slide($('#viewToggle'), $('#viewToggle [aria-pressed="true"]'), true); });
// connect to the backend (or the in-browser copy), then load the real catalog before the scroll reveals are armed
(async () => {
  await API.init();
  const mb = $('#modeBadge'); if (mb) { mb.classList.toggle('server', API.mode === 'server'); mb.querySelector('span').textContent = API.mode === 'server' ? t('modeServer') : t('modeLocal'); }
  try { const me = await API.me(); S.user = me.user; S.orders = me.orders || []; } catch (e) {}
  renderLogin();
  await refreshCatalog(false);
  reveals();
})();
})();
