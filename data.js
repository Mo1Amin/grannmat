/* Seed data shared by the server (require) and the browser (window.GM_SEED). Malmö demo. */
(function (root) {
  const SEED = {
    sellers: {
      lars: { name: 'Lars Ek', area: 'Södervärn', since: 2025, sold: 412, av: '#1F5E46' },
      sanna: { name: 'Sanna Lund', area: 'Rörsjöstaden', since: 2025, sold: 630, av: '#B7791F' },
      amira: { name: 'Amira Haddad', area: 'Möllevången', since: 2024, sold: 981, av: '#C2352F' },
      fatima: { name: 'Fatima Karimi', area: 'Möllevången', since: 2025, sold: 301, av: '#5A554A' },
      nour: { name: 'Nour Aziz', area: 'Värnhem', since: 2026, sold: 158, av: '#1F5E46' },
      erik: { name: 'Erik Johansson', area: 'Lugnet', since: 2025, sold: 223, av: '#8C5A2B' },
      johan: { name: 'Johan Persson', area: 'Södervärn', since: 2026, sold: 64, av: '#2F5C8A' },
      birgitta: { name: 'Birgitta Strand', area: 'Kirseberg', since: 2026, sold: 41, av: '#7A3E6B' },
    },
    dishes: [
      { id: 'kottbullar', img: 'f1', seller: 'lars', price: 89, portions: 4, rating: 4.8, count: 52, dist: 350, x: 600, y: 790, slot: '17:30–19:00', tags: ['husman'], alg: ['milk', 'egg', 'gluten'],
        name: ['Köttbullar med potatismos och lingon', 'Meatballs with mash and lingonberries'], desc: ['Mormors recept med nötfärs och fläsk, gräddsås, pressgurka och rårörda lingon. Värm i ugn i tio minuter.', 'Grandma\'s recipe with beef and pork, cream gravy, pickled cucumber and fresh lingonberries. Reheat in the oven for ten minutes.'] },
      { id: 'falafel', img: 'f3', seller: 'amira', price: 75, portions: 6, rating: 4.9, count: 121, dist: 450, x: 420, y: 720, slot: '17:00–20:00', tags: ['vegan', 'halal'], alg: ['sesame', 'gluten'],
        name: ['Falafeltallrik med tabbouleh', 'Falafel plate with tabbouleh'], desc: ['Krispiga falafel friterade samma eftermiddag, hummus, tabbouleh med mycket persilja och nybakat bröd.', 'Crispy falafel fried the same afternoon, hummus, tabbouleh with lots of parsley and fresh flatbread.'] },
      { id: 'linssoppa', img: 'f4', seller: 'fatima', price: 55, portions: 5, rating: 4.7, count: 64, dist: 300, x: 480, y: 590, slot: '12:00–19:00', tags: ['vegan', 'gf'], alg: ['celery'],
        name: ['Röd linssoppa med citron', 'Red lentil soup with lemon'], desc: ['Mättande soppa med spiskummin och färsk koriander. Fem deciliter per portion.', 'Filling soup with cumin and fresh coriander. Half a litre per portion.'] },
      { id: 'kanelbullar', img: 'f2', seller: 'sanna', price: 45, portions: 4, rating: 4.9, count: 88, dist: 600, x: 720, y: 470, slot: '10:00–15:00', tags: ['fika'], alg: ['gluten', 'milk', 'egg'],
        name: ['Kanelbullar, sex stycken', 'Cinnamon buns, six pieces'], desc: ['Bakade i morse med kardemumma i degen och pärlsocker på toppen.', 'Baked this morning with cardamom in the dough and pearl sugar on top.'] },
      { id: 'dolma', img: 'f5', seller: 'nour', price: 95, portions: 3, rating: 4.8, count: 41, dist: 1200, x: 800, y: 340, slot: '18:00–20:00', tags: ['vegan', 'halal', 'gf'], alg: [],
        name: ['Dolma, fyllda vinblad', 'Dolma, stuffed vine leaves'], desc: ['Vinblad fyllda med ris, tomat, mynta och citron. Tolv stycken per portion, serveras rumsvarma.', 'Vine leaves filled with rice, tomato, mint and lemon. Twelve per portion, served at room temperature.'] },
      { id: 'pasta', img: 'f7', seller: 'johan', price: 0, was: 60, rada: true, expMin: 82, portions: 3, rating: 4.5, count: 19, dist: 250, x: 610, y: 690, slot: '18:00–20:00', tags: [], alg: ['gluten', 'milk', 'egg'],
        name: ['Pastagratäng som blev över', 'Leftover pasta bake'], desc: ['Lagade till ett kalas som blev mindre än tänkt. Kyld direkt, gjord i dag. Ta med egen låda om du kan.', 'Made for a party that turned out smaller. Chilled straight away, made today. Bring your own box if you can.'] },
      { id: 'surdeg', img: 'f6', seller: 'erik', price: 20, was: 55, rada: true, expMin: 125, portions: 2, rating: 4.6, count: 33, dist: 800, x: 330, y: 540, slot: '16:00–21:00', tags: ['vegan'], alg: ['gluten'],
        name: ['Surdegsbröd från i går', 'Yesterday\'s sourdough'], desc: ['Två limpor från gårdagens bak. Perfekta att rosta.', 'Two loaves from yesterday\'s bake. Perfect for toasting.'] },
      { id: 'apples', img: 'f8', seller: 'birgitta', price: 0, was: 0, rada: true, expMin: 300, portions: 6, rating: 5.0, count: 12, dist: 2100, x: 870, y: 230, slot: '09:00–18:00', tags: ['vegan', 'gf'], alg: [],
        name: ['Äpplen från trädgården', 'Apples from the garden'], desc: ['Fula men goda Ingrid Marie. Ta en kasse och säg gärna hej.', 'Ugly but tasty Ingrid Marie apples. Take a bag and say hi.'] },
    ],
    areas: [['Möllevången', 400, 650], ['Södervärn', 650, 850], ['Rörsjöstaden', 760, 520], ['Värnhem', 820, 290], ['Lugnet', 280, 470], ['Kirseberg', 900, 150], ['Folkets park', 520, 760]],
    // what a seller may pick when posting (no free uploads in the prototype)
    images: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8'],
    tags: ['vegan', 'halal', 'gf', 'husman', 'fika'],
    allergens: ['gluten', 'milk', 'egg', 'sesame', 'celery', 'nuts', 'fish', 'soy'],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SEED; else root.GM_SEED = SEED;
})(typeof window !== 'undefined' ? window : globalThis);
