/* Karvon — caravans and ships on the Silk Road and the monsoon sea road, across land and sea eras.
   World data, bazaars, roads, rivals and era rules. No DOM here, so it also runs in Node for balance tests. */
(function (root) {
  'use strict';

  // ---------- goods ----------
  const GOODS = [
    { id: 'silk', name: 'Silk', base: 110 },
    { id: 'porcelain', name: 'Porcelain', base: 95 },
    { id: 'tea', name: 'Tea', base: 40 },
    { id: 'jade', name: 'Jade', base: 85 },
    { id: 'furs', name: 'Furs', base: 60 },
    { id: 'horses', name: 'Horses', base: 75 },
    { id: 'paper', name: 'Paper', base: 35 },
    { id: 'cotton', name: 'Cotton', base: 24 },
    { id: 'carpets', name: 'Carpets', base: 65 },
    { id: 'spices', name: 'Spices', base: 80 },
    { id: 'glass', name: 'Glass', base: 50 },
    { id: 'steel', name: 'Steel', base: 70 },
    { id: 'wine', name: 'Wine', base: 45 },
    { id: 'raisins', name: 'Dried fruit', base: 22 },
    { id: 'rhubarb', name: 'Rhubarb root', base: 60 },
    { id: 'musk', name: 'Musk', base: 150 },
    { id: 'amber', name: 'Amber', base: 90 },
    { id: 'saffron', name: 'Saffron', base: 115 },
    { id: 'lapis', name: 'Lapis lazuli', base: 125 },
    { id: 'indigo', name: 'Indigo', base: 55 },
    { id: 'pepper', name: 'Pepper', base: 58 },
    { id: 'cinnamon', name: 'Cinnamon', base: 88 },
    { id: 'cloves', name: 'Cloves', base: 135 },
    { id: 'camphor', name: 'Camphor', base: 128 },
    { id: 'frankincense', name: 'Frankincense', base: 78 },
    { id: 'ivory', name: 'Ivory', base: 150 },
    { id: 'pearls', name: 'Pearls', base: 185 },
    { id: 'sandalwood', name: 'Sandalwood', base: 74 },
    { id: 'tin', name: 'Tin', base: 36 },
    { id: 'dates', name: 'Dates', base: 18 },
    { id: 'aloes', name: 'Aloeswood', base: 118 },
    { id: 'gold', name: 'Gold', base: 195 },
    { id: 'coffee', name: 'Coffee', base: 72 },
    { id: 'nutmeg', name: 'Nutmeg', base: 160 },
    { id: 'silver', name: 'Silver', base: 170 },
    { id: 'sugar', name: 'Sugar', base: 30 },
    { id: 'karakul', name: 'Karakul', base: 115 },
    { id: 'shawls', name: 'Kashmir shawls', base: 145 },
    { id: 'cloth', name: 'Mill cloth', base: 42 },
    { id: 'jute', name: 'Jute', base: 20 },
    { id: 'kerosene', name: 'Kerosene', base: 26 }
  ];
  // luxuries are worth a lot per camel but few buyers want them; bulk goods are cheap but every bazaar takes plenty
  const LUX = new Set(['musk', 'lapis', 'saffron', 'jade', 'porcelain', 'silk', 'amber', 'cloves', 'camphor', 'ivory', 'pearls', 'aloes', 'gold', 'nutmeg', 'silver', 'karakul', 'shawls']), BULK = new Set(['cotton', 'raisins', 'paper', 'tea', 'wine', 'steel', 'pepper', 'tin', 'dates', 'sugar', 'cloth', 'jute', 'kerosene']);
  const KIND = g => LUX.has(g) ? 'luxury' : BULK.has(g) ? 'bulk' : 'everyday';
  // the time of year moves some prices: a factor for each month, January first
  const SEASON = {
    furs: [1.2, 1.15, 1.05, 0.95, 0.9, 0.88, 0.88, 0.9, 0.95, 1.02, 1.1, 1.2],
    raisins: [1.08, 1.1, 1.12, 1.12, 1.1, 1.05, 1, 0.92, 0.85, 0.85, 0.92, 1],
    wine: [1.05, 1.08, 1.1, 1.08, 1.05, 1.02, 1, 0.95, 0.88, 0.88, 0.95, 1],
    cotton: [1.05, 1.08, 1.08, 1.05, 1.02, 1, 1, 0.95, 0.88, 0.88, 0.95, 1],
    horses: [0.95, 0.98, 1.08, 1.12, 1.1, 1.02, 0.98, 0.95, 0.95, 0.95, 0.95, 0.95],
    tea: [1.05, 1.08, 1, 0.9, 0.88, 0.92, 0.98, 1, 1.02, 1.04, 1.05, 1.05],
    rhubarb: [1.08, 1.08, 1.05, 1, 0.95, 0.92, 0.92, 0.95, 1, 1.02, 1.05, 1.08],
    pepper: [0.9, 0.88, 0.9, 0.95, 1, 1.05, 1.08, 1.08, 1.05, 1.02, 0.98, 0.94],
    dates: [1, 1.02, 1.05, 1.08, 1.1, 1.08, 1, 0.9, 0.85, 0.88, 0.94, 0.98]
  };
  const SEASON_NOTE = { pepper: 'cheap after the winter harvest on the Malabar coast', dates: 'cheap after the late-summer harvest', furs: 'dearer in winter', raisins: 'cheap after the autumn harvest', wine: 'cheap after the vintage in autumn', cotton: 'cheap after the autumn picking', horses: 'dearer in spring', tea: 'cheap when the new leaves come in spring', rhubarb: 'dearer in the cold months' };
  const seasonOf = (g, month) => (SEASON[g] ? SEASON[g][month] : 1);
  const G = Object.fromEntries(GOODS.map(g => [g.id, g]));

  // ---------- cities (the defaults; each era may change what a city makes and wants) ----------
  const CITIES = [
    { id: 'changan', name: "Chang'an", lon: 108.94, lat: 34.34, size: 3, prod: ['silk', 'porcelain', 'tea', 'rhubarb'], dem: ['horses', 'jade', 'glass', 'spices', 'amber', 'saffron'], note: 'The imperial capital of Cathay. Silk, porcelain and tea are cheap; western glass and fine horses fetch a fortune.' },
    { id: 'dunhuang', name: 'Dunhuang', lon: 94.66, lat: 40.14, size: 2, prod: ['paper', 'silk'], dem: ['cotton', 'furs', 'steel', 'wine'], note: 'The last oasis before the sands, full of monasteries that copy sutras by the thousand.' },
    { id: 'turfan', name: 'Turfan', lon: 89.19, lat: 42.95, size: 1, prod: ['furs', 'cotton', 'wine', 'raisins'], dem: ['tea', 'silk', 'porcelain'], note: 'A sunken oasis of vineyards where fur traders come down from the northern steppe.' },
    { id: 'khotan', name: 'Khotan', lon: 79.92, lat: 37.11, size: 2, prod: ['jade', 'carpets', 'musk'], dem: ['tea', 'steel', 'paper'], note: 'Jade from the river beds and carpets from the looms. Tea and good steel are always short.' },
    { id: 'kashgar', name: 'Kashgar', lon: 75.99, lat: 39.47, size: 2, prod: ['jade', 'cotton'], dem: ['porcelain', 'glass', 'paper', 'indigo'], note: 'Where the roads from China meet the mountains. Porcelain never lasts a day on the stalls.' },
    { id: 'ferghana', name: 'Ferghana', lon: 71.6, lat: 40.6, size: 2, prod: ['horses', 'raisins'], dem: ['silk', 'tea', 'steel'], note: 'A green valley ringed by mountains, home of the best horses in the world.' },
    { id: 'tashkent', name: 'Tashkent', lon: 69.24, lat: 41.30, size: 2, prod: ['cotton', 'steel'], dem: ['silk', 'porcelain', 'spices', 'amber'], note: 'The stone city of the Chach oasis, on the edge of the steppe.' },
    { id: 'samarkand', name: 'Samarkand', lon: 66.97, lat: 39.65, size: 3, prod: ['paper', 'steel', 'lapis'], dem: ['silk', 'jade', 'porcelain', 'furs', 'musk'], note: 'Paper mills on the Siab and armourers on every street. Everyone here wants silk and jade.' },
    { id: 'bukhara', name: 'Bukhara', lon: 64.42, lat: 39.77, size: 3, prod: ['carpets', 'cotton'], dem: ['tea', 'porcelain', 'jade', 'indigo', 'saffron'], note: 'Domes, madrasas and the finest looms of Transoxiana. Its tea houses never have enough tea.' },
    { id: 'khiva', name: 'Khiva', lon: 60.36, lat: 41.38, size: 1, prod: ['furs', 'horses', 'amber'], dem: ['paper', 'tea', 'glass'], note: 'An oasis of Khwarazm on the edge of the Karakum. Furs come down from the Volga.' },
    { id: 'merv', name: 'Merv', lon: 61.83, lat: 37.66, size: 2, prod: ['horses', 'carpets'], dem: ['silk', 'paper', 'steel', 'rhubarb'], note: 'An ancient oasis in the Karakum, home of horse breeders and carpet weavers.' },
    { id: 'rayy', name: 'Rayy', lon: 51.43, lat: 35.60, size: 2, prod: ['steel', 'cotton', 'saffron'], dem: ['porcelain', 'jade', 'silk', 'rhubarb'], note: "Persia's crossroads at the foot of the Elburz." },
    { id: 'tabriz', name: 'Tabriz', lon: 46.29, lat: 38.08, size: 2, prod: ['carpets', 'steel'], dem: ['porcelain', 'furs', 'tea', 'indigo', 'lapis'], note: 'The great bazaar of Azerbaijan. Carpets and steel everywhere; porcelain and furs scarce.' },
    { id: 'baghdad', name: 'Baghdad', lon: 44.36, lat: 33.31, size: 3, prod: ['spices', 'glass', 'indigo'], dem: ['silk', 'porcelain', 'paper', 'horses', 'musk'], note: 'Spices come up the Tigris from Basra and the glassworks never cool.' },
    { id: 'aleppo', name: 'Aleppo', lon: 37.16, lat: 36.20, size: 2, prod: ['glass', 'steel'], dem: ['silk', 'spices', 'carpets', 'rhubarb', 'musk'], note: 'Famous for its blades and its glass. The desert road to Baghdad belongs to raiders.' },
    { id: 'constantinople', name: 'Constantinople', lon: 28.98, lat: 41.01, size: 3, prod: ['glass', 'furs', 'wine'], dem: ['silk', 'spices', 'porcelain', 'jade', 'carpets', 'tea', 'saffron', 'lapis', 'amber'], note: 'The Queen of Cities. The richest buyers in the world want anything from the East.' }
  ];
  // the ports of the Indian Ocean and the China seas
  CITIES.push(
    { id: 'basra', sea: 1, name: 'Basra', lon: 47.81, lat: 30.51, size: 3, prod: ['dates', 'glass'], dem: ['pepper', 'cinnamon', 'cloves', 'silk', 'porcelain', 'ivory', 'camphor'], note: "The caliph's port at the head of the Gulf. Dates, glass and a hungry Baghdad behind it." },
    { id: 'siraf', sea: 1, name: 'Siraf', lon: 52.34, lat: 27.66, size: 2, prod: ['pearls', 'carpets'], dem: ['pepper', 'camphor', 'porcelain', 'sandalwood', 'ivory', 'cloves'], note: 'Teak houses on a hot shore. Its shipowners send ships all the way to China.' },
    { id: 'sohar', sea: 1, name: 'Sohar', lon: 56.74, lat: 24.36, size: 2, prod: ['horses', 'dates'], dem: ['pepper', 'cotton', 'porcelain', 'cinnamon', 'tin'], note: 'The gateway of Oman, where the great ships leave for India.' },
    { id: 'aden', sea: 1, name: 'Aden', lon: 45.03, lat: 12.79, size: 2, prod: ['frankincense'], dem: ['pepper', 'cotton', 'porcelain', 'cinnamon', 'indigo', 'aloes'], note: 'A harbour in a dead volcano, at the mouth of the Red Sea.' },
    { id: 'qanbalu', sea: 1, name: 'Qanbalu', lon: 39.75, lat: -5.25, size: 1, prod: ['ivory'], dem: ['cotton', 'dates', 'glass', 'porcelain', 'indigo'], note: 'An island of the Zanj coast. Ivory for the whole world.' },
    { id: 'cambay', sea: 1, name: 'Cambay', lon: 72.62, lat: 22.31, size: 2, prod: ['cotton', 'indigo'], dem: ['horses', 'dates', 'pearls', 'frankincense', 'ivory'], note: 'The cotton cloth of Gujarat, dyed blue with indigo.' },
    { id: 'quilon', sea: 1, name: 'Quilon', lon: 76.6, lat: 8.89, size: 2, prod: ['pepper'], dem: ['horses', 'pearls', 'frankincense', 'glass', 'dates'], note: 'The pepper coast of Malabar. Ships from China and Arabia meet here.' },
    { id: 'sarandib', sea: 1, name: 'Sarandib', lon: 80.22, lat: 6.03, size: 2, prod: ['cinnamon', 'pearls'], dem: ['horses', 'silk', 'porcelain', 'glass', 'carpets'], note: 'Ceylon: cinnamon, pearls and rubies, and a mountain with a footprint on top.' },
    { id: 'kalah', sea: 1, name: 'Kalah', lon: 100.36, lat: 5.65, size: 2, prod: ['tin'], dem: ['cotton', 'glass', 'frankincense', 'horses', 'indigo'], note: 'Halfway to China. Tin from its mines, and a market where east meets west.' },
    { id: 'palembang', sea: 1, name: 'Palembang', lon: 104.76, lat: -2.99, size: 2, prod: ['camphor', 'cloves', 'sandalwood'], dem: ['cotton', 'silk', 'porcelain', 'glass', 'frankincense'], note: 'Capital of Srivijaya, which rules the straits and taxes every ship.' },
    { id: 'champa', sea: 1, name: 'Champa', lon: 108.33, lat: 15.88, size: 1, prod: ['aloes'], dem: ['cotton', 'glass', 'ivory', 'frankincense', 'tin'], note: 'Fragrant aloeswood from the hills, and fresh water for ships bound for China.' },
    { id: 'guangzhou', sea: 1, name: 'Guangzhou', lon: 113.26, lat: 23.13, size: 3, prod: ['silk', 'porcelain'], dem: ['pearls', 'frankincense', 'ivory', 'camphor', 'pepper', 'cloves', 'sandalwood', 'glass'], note: 'Khanfu, the great port of China, with its own quarter for Arab and Persian merchants.' },
    // the ports of the fifteenth and sixteenth centuries
    { id: 'malacca', sea: 1, name: 'Malacca', lon: 102.25, lat: 2.19, size: 3, prod: ['silk', 'porcelain', 'tin', 'cloves'], dem: ['cotton', 'pepper', 'frankincense', 'glass', 'indigo', 'ivory'], note: "The young port on the straits. Junks from China unload here, and ships from India wait for the monsoon." },
    { id: 'pasai', sea: 1, name: 'Pasai', lon: 97.15, lat: 5.15, size: 1, prod: ['pepper', 'camphor'], dem: ['cotton', 'porcelain', 'glass', 'indigo', 'silk'], note: 'Samudera-Pasai at the tip of Sumatra: pepper gardens, and camphor from the forests of Barus.' },
    { id: 'calicut', sea: 1, name: 'Calicut', lon: 75.74, lat: 11.6, size: 3, prod: ['pepper', 'cotton'], dem: ['horses', 'silk', 'porcelain', 'glass', 'pearls', 'gold'], note: "The Zamorin's port and the great pepper market of Malabar. Its cotton cloth gave the world the word calico." },
    { id: 'hormuz', sea: 1, name: 'Hormuz', lon: 56.3, lat: 27.15, size: 3, prod: ['horses', 'pearls'], dem: ['pepper', 'cinnamon', 'cloves', 'silk', 'porcelain', 'cotton', 'indigo'], note: 'A bare salt island at the mouth of the Gulf and the richest market in Asia. Persian horses leave here for India.' },
    { id: 'mogadishu', sea: 1, name: 'Mogadishu', lon: 45.34, lat: 2.04, size: 2, prod: ['ivory', 'cotton'], dem: ['silk', 'porcelain', 'pepper', 'glass', 'indigo'], note: 'Coral-stone houses on the Somali shore. Its weavers sell cloth as far as Egypt.' },
    { id: 'malindi', sea: 1, name: 'Malindi', lon: 40.12, lat: -3.22, size: 1, prod: ['ivory'], dem: ['cotton', 'porcelain', 'indigo', 'glass', 'pepper'], note: 'A Swahili town of palms and white walls, where pilots for the crossing to India are hired.' },
    { id: 'cochin', sea: 1, name: 'Cochin', lon: 76.36, lat: 9.5, size: 2, prod: ['pepper'], dem: ['cotton', 'horses', 'glass', 'gold', 'silk'], note: 'A small kingdom on the backwaters that has taken the side of the Portuguese. Their fort and factory stand here.' },
    { id: 'goa', sea: 1, name: 'Goa', lon: 73.83, lat: 15.5, size: 2, prod: ['cotton', 'indigo'], dem: ['horses', 'pearls', 'silk', 'frankincense', 'gold'], note: 'The island port of the Sultan of Bijapur. Persian and Arab horses land here for the armies of the Deccan.' },
    { id: 'kilwa', sea: 1, name: 'Kilwa', lon: 39.52, lat: -8.96, size: 2, prod: ['gold', 'ivory'], dem: ['cotton', 'porcelain', 'indigo', 'glass', 'pearls'], note: 'The richest of the Swahili cities. The gold of Sofala passes through its harbour.' }
  );
  const LAND = CITIES.filter(c => !c.sea).map(c => c.id);
  // the cities of the seventeenth and nineteenth centuries (added after LAND, which the old all-land eras use)
  CITIES.push(
    { id: 'isfahan', name: 'Isfahan', lon: 51.67, lat: 32.65, size: 3, prod: ['carpets', 'silk'], dem: ['coffee', 'pepper', 'cloves', 'cotton', 'indigo', 'porcelain', 'cinnamon'], note: "Shah Abbas's new capital: the great square, the blue mosques, and across the river New Julfa, the town of the Armenian silk merchants." },
    { id: 'rasht', name: 'Rasht', lon: 49.58, lat: 37.1, size: 2, prod: ['silk'], dem: ['cotton', 'steel', 'pepper', 'glass', 'indigo'], note: 'The wet green province of Gilan on the Caspian, where the mulberry trees feed the silkworms of all Persia.' },
    { id: 'surat', sea: 1, name: 'Surat', lon: 72.83, lat: 21.17, size: 3, prod: ['cotton', 'indigo'], dem: ['silk', 'horses', 'pearls', 'coffee', 'gold', 'carpets'], note: "The Mughal emperor's great port, where pilgrims sail for Mecca. The English Company has a house here now." },
    { id: 'mocha', sea: 1, name: 'Mocha', lon: 43.25, lat: 13.32, size: 2, prod: ['coffee'], dem: ['cotton', 'indigo', 'pepper', 'cloves', 'porcelain'], note: 'A white town on the Yemen shore. Coffee beans come down from the mountains, and the whole world is learning to drink it.' },
    { id: 'batavia', sea: 1, name: 'Batavia', lon: 106.85, lat: -6.13, size: 3, prod: ['sugar'], dem: ['cotton', 'silk', 'porcelain', 'silver', 'pepper'], note: "The Company's capital in the East: canals, a stone castle, and Chinese sugar mills in the countryside." },
    { id: 'aceh', sea: 1, name: 'Aceh', lon: 95.32, lat: 5.55, size: 2, prod: ['pepper', 'gold'], dem: ['cotton', 'porcelain', 'silver', 'horses', 'glass'], note: 'The sultanate at the tip of Sumatra. Its pepper goes to whoever the Sultana pleases, which is not always the Dutch.' },
    { id: 'ayutthaya', sea: 1, name: 'Ayutthaya', lon: 100.57, lat: 14.35, size: 3, prod: ['ivory', 'tin'], dem: ['cotton', 'silver', 'porcelain', 'silk', 'pepper'], note: 'The river capital of Siam, a city of a thousand temples with Dutch, Japanese and Persian quarters.' },
    { id: 'zeelandia', sea: 1, name: 'Zeelandia', lon: 120.16, lat: 23.0, size: 2, prod: ['silk', 'porcelain', 'silver'], dem: ['pepper', 'cloves', 'nutmeg', 'cotton', 'sandalwood', 'ivory'], note: 'The Dutch fort on Taiwan. Chinese junks bring silk and porcelain here, and Japanese silver comes back for them.' },
    { id: 'manila', sea: 1, name: 'Manila', lon: 120.98, lat: 14.6, size: 3, prod: ['silver'], dem: ['silk', 'porcelain', 'cotton', 'cloves', 'nutmeg', 'pepper'], note: 'The Spanish city where the galleon from Acapulco unloads its Mexican silver once a year.' },
    { id: 'ambon', sea: 1, name: 'Ambon', lon: 128.18, lat: -3.7, size: 2, prod: ['cloves', 'nutmeg'], dem: ['cotton', 'silver', 'porcelain', 'sugar'], note: 'The Spice Islands. The Company burns every clove tree it does not own; here, and in Banda, the cloves and nutmegs grow.' },
    { id: 'pulicat', sea: 1, name: 'Pulicat', lon: 80.32, lat: 13.42, size: 2, prod: ['cotton', 'indigo'], dem: ['silver', 'gold', 'pepper', 'cloves', 'nutmeg', 'sandalwood'], note: "The Company's fort on the Coromandel coast, where the painted cotton cloth that every island wants is woven." },
    { id: 'orenburg', name: 'Orenburg', lon: 55.1, lat: 51.77, size: 3, prod: ['cloth', 'steel', 'sugar'], dem: ['cotton', 'karakul', 'silk', 'raisins', 'carpets', 'tea'], note: "Russia's gate to the steppe. Its trading yard buys Central Asian cotton for the mills of Moscow." },
    { id: 'kabul', name: 'Kabul', lon: 69.17, lat: 34.53, size: 2, prod: ['raisins', 'horses'], dem: ['cloth', 'sugar', 'steel', 'tea', 'karakul', 'indigo'], note: "The Amir's city in its ring of mountains, on the road between India and Bukhara." },
    { id: 'peshawar', name: 'Peshawar', lon: 71.58, lat: 34.0, size: 2, prod: ['tea', 'shawls', 'indigo'], dem: ['karakul', 'horses', 'raisins', 'silk', 'furs'], note: 'British India at the foot of the Khyber Pass. Tea from Assam and shawls from Kashmir wait for the caravans.' },
    { id: 'portsaid', sea: 1, name: 'Port Said', lon: 32.3, lat: 31.26, size: 2, prod: ['cloth', 'steel', 'wine'], dem: ['tea', 'silk', 'cotton', 'jute', 'indigo', 'coffee', 'pepper'], note: 'A raw new town of sheds and coal heaps at the Mediterranean end of the canal. Ships here sail on to Marseille, Trieste and Liverpool.' },
    { id: 'suez', sea: 1, name: 'Suez', lon: 32.55, lat: 29.97, size: 1, prod: ['cloth', 'glass'], dem: ['tea', 'silk', 'coffee', 'indigo', 'cotton'], note: 'The head of the Red Sea. Until the canal opens, cargo for Europe goes on from here by railway to Alexandria.' },
    { id: 'bombay', sea: 1, name: 'Bombay', lon: 72.88, lat: 19.08, size: 3, prod: ['cotton'], dem: ['cloth', 'steel', 'silk', 'sugar', 'glass', 'ivory'], note: "India's great cotton port, still sore from the crash after the American war." },
    { id: 'calcutta', sea: 1, name: 'Calcutta', lon: 88.36, lat: 22.57, size: 3, prod: ['jute', 'indigo', 'tea'], dem: ['cloth', 'steel', 'silver', 'wine', 'sugar'], note: 'The capital of British India on the Hooghly. Jute for sacking, indigo for dye, tea from the Assam hills.' },
    { id: 'singapore', sea: 1, name: 'Singapore', lon: 103.85, lat: 1.29, size: 3, prod: ['tin', 'pepper'], dem: ['cloth', 'cotton', 'tea', 'steel', 'jute'], note: 'A free port where no duty is paid. Ships of every nation take on coal here between India and China.' },
    { id: 'hongkong', sea: 1, name: 'Hong Kong', lon: 114.17, lat: 22.3, size: 2, prod: ['tea', 'sugar'], dem: ['cloth', 'cotton', 'steel', 'pepper', 'jute'], note: 'A British island off the China coast: warehouses, banks and steamer quays.' },
    { id: 'shanghai', sea: 1, name: 'Shanghai', lon: 121.47, lat: 31.23, size: 3, prod: ['silk', 'tea'], dem: ['cloth', 'cotton', 'steel', 'silver', 'wine', 'glass'], note: 'The treaty port at the mouth of the Yangtze, where the silk and tea of central China come down the river.' },
    { id: 'zanzibar', sea: 1, name: 'Zanzibar', lon: 39.2, lat: -6.16, size: 2, prod: ['cloves', 'ivory'], dem: ['cloth', 'cotton', 'steel', 'glass'], note: "The Sultan's island, covered in clove trees, where the ivory of the whole East African coast is sold." },
    { id: 'uzunada', name: 'Uzun-Ada', lon: 53.3, lat: 39.95, size: 2, prod: ['cloth', 'kerosene', 'sugar', 'steel'], dem: ['cotton', 'karakul', 'silk', 'carpets', 'raisins'], note: 'A sandy spit on the Caspian where the railway begins. Steamers from Baku bring kerosene and Russian goods and take the cotton away.' },
    { id: 'ashgabat', name: 'Ashgabat', lon: 58.38, lat: 37.95, size: 2, prod: ['horses', 'carpets'], dem: ['cloth', 'sugar', 'kerosene', 'tea', 'steel'], note: 'A new Russian garrison town under the Kopet Dag, where the Turkmen bring their famous horses and carpets.' }
  );
  const C = Object.fromEntries(CITIES.map(c => [c.id, c]));

  // [from, to, terrain, bandit danger 1-3]
  const ROADS = [
    ['changan', 'dunhuang', 'steppe', 1], ['dunhuang', 'turfan', 'desert', 2], ['dunhuang', 'khotan', 'desert', 1],
    ['turfan', 'kashgar', 'desert', 2], ['khotan', 'kashgar', 'desert', 1], ['kashgar', 'ferghana', 'mountain', 3],
    ['kashgar', 'samarkand', 'mountain', 3], ['ferghana', 'tashkent', 'steppe', 1], ['ferghana', 'samarkand', 'steppe', 2],
    ['tashkent', 'samarkand', 'steppe', 1], ['samarkand', 'bukhara', 'plain', 1], ['bukhara', 'khiva', 'desert', 2],
    ['bukhara', 'merv', 'desert', 2], ['khiva', 'merv', 'desert', 2], ['merv', 'rayy', 'steppe', 2],
    ['rayy', 'tabriz', 'plain', 1], ['rayy', 'baghdad', 'mountain', 2], ['tabriz', 'baghdad', 'mountain', 2],
    ['tabriz', 'constantinople', 'steppe', 2], ['baghdad', 'aleppo', 'desert', 3], ['aleppo', 'constantinople', 'plain', 1],
    ['baghdad', 'basra', 'plain', 1],
    // sea lanes: open-sea crossings need the monsoon; coastal lanes are always open, but slow against the wind
    ['basra', 'siraf', 'coast', 1, 'gulf'], ['siraf', 'sohar', 'coast', 1, 'gulf'], ['sohar', 'aden', 'coast', 2, 'arab'],
    ['sohar', 'cambay', 'sea', 2, 'arab'], ['sohar', 'quilon', 'sea', 1, 'arab'], ['aden', 'qanbalu', 'coast', 1, 'africa'],
    ['aden', 'quilon', 'sea', 1, 'arab'], ['cambay', 'quilon', 'coast', 2, 'arab'], ['quilon', 'sarandib', 'coast', 1, 'arab'],
    ['sarandib', 'kalah', 'sea', 2, 'bengal'], ['kalah', 'palembang', 'coast', 3, 'malacca'], ['palembang', 'champa', 'sea', 2, 'scs'],
    ['champa', 'guangzhou', 'coast', 1, 'scs'],
    ['malacca', 'palembang', 'coast', 2, 'malacca'], ['malacca', 'pasai', 'coast', 2, 'malacca'], ['malacca', 'champa', 'sea', 1, 'scs'],
    ['pasai', 'sarandib', 'sea', 2, 'bengal'], ['sarandib', 'calicut', 'coast', 1, 'arab'], ['sarandib', 'cochin', 'coast', 1, 'arab'],
    ['cochin', 'calicut', 'coast', 1, 'arab'], ['calicut', 'goa', 'coast', 1, 'arab'], ['goa', 'cambay', 'coast', 1, 'arab'], ['calicut', 'cambay', 'coast', 2, 'arab'],
    ['cambay', 'hormuz', 'coast', 2, 'arab'], ['calicut', 'hormuz', 'sea', 1, 'arab'], ['goa', 'hormuz', 'sea', 1, 'arab'], ['calicut', 'aden', 'sea', 2, 'arab'],
    ['hormuz', 'aden', 'coast', 2, 'arab'], ['aden', 'mogadishu', 'coast', 2, 'africa'], ['mogadishu', 'malindi', 'coast', 1, 'africa'], ['malindi', 'kilwa', 'coast', 1, 'africa'],
    ['malindi', 'calicut', 'sea', 1, 'arab'],
    // the seventeenth century: Persia's two roads, and the Spice Islands
    ['isfahan', 'rayy', 'plain', 1], ['isfahan', 'hormuz', 'desert', 2], ['isfahan', 'baghdad', 'mountain', 2], ['rasht', 'rayy', 'mountain', 1], ['rasht', 'tabriz', 'mountain', 2],
    ['basra', 'hormuz', 'coast', 1, 'gulf'], ['hormuz', 'surat', 'coast', 2, 'arab'], ['surat', 'goa', 'coast', 1, 'arab'], ['hormuz', 'mocha', 'coast', 2, 'arab'], ['mocha', 'surat', 'sea', 1, 'arab'], ['mocha', 'goa', 'sea', 1, 'arab'],
    ['batavia', 'palembang', 'coast', 1, 'java'], ['batavia', 'ambon', 'sea', 2, 'java'], ['malacca', 'aceh', 'coast', 2, 'malacca'], ['malacca', 'ayutthaya', 'coast', 1, 'scs'], ['ayutthaya', 'champa', 'coast', 1, 'scs'],
    ['champa', 'zeelandia', 'sea', 2, 'scs'], ['zeelandia', 'manila', 'sea', 2, 'scs'], ['manila', 'champa', 'sea', 2, 'scs'], ['manila', 'ambon', 'sea', 2, 'java'], ['aceh', 'sarandib', 'sea', 2, 'bengal'], ['aceh', 'pulicat', 'sea', 1, 'bengal'], ['sarandib', 'pulicat', 'coast', 1, 'bengal'],
    // the nineteenth century: the Great Game, steam, and the railway
    ['orenburg', 'tashkent', 'steppe', 2], ['orenburg', 'khiva', 'desert', 3], ['kabul', 'peshawar', 'mountain', 3], ['kabul', 'bukhara', 'mountain', 2],
    ['portsaid', 'suez', 'coast', 1, 'red', { opens: 261, dues: 2.2, canal: 1 }], ['suez', 'aden', 'coast', 1, 'red'], ['aden', 'zanzibar', 'coast', 1, 'africa'], ['aden', 'bombay', 'sea', 1, 'arab'], ['aden', 'sarandib', 'sea', 1, 'arab'], ['bombay', 'sarandib', 'coast', 1, 'arab'],
    ['sarandib', 'calcutta', 'coast', 1, 'bengal'], ['sarandib', 'singapore', 'sea', 1, 'bengal'], ['calcutta', 'singapore', 'sea', 1, 'bengal'], ['singapore', 'hongkong', 'sea', 1, 'scs'], ['hongkong', 'shanghai', 'coast', 1, 'scs'],
    ['uzunada', 'ashgabat', 'desert', 3], ['ashgabat', 'merv', 'desert', 2], ['uzunada', 'khiva', 'desert', 3]
  ].map(([a, b, t, d, bs, o], i) => Object.assign({ i, a, b, t, d, bs }, o || {}));
  const TERRAIN = { plain: 0.95, steppe: 1, desert: 1.15, mountain: 1.35, sea: 0.85, coast: 1 };
  const TERRAIN_NAME = { plain: 'farm road', steppe: 'steppe', desert: 'desert', mountain: 'mountain pass', sea: 'open sea', coast: 'along the coast' };
  const isLane = r => !!r && (r.t === 'sea' || r.t === 'coast');
  function km(a, b) {
    const R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  ROADS.forEach(r => { r.days = Math.max(3, Math.round(km(C[r.a], C[r.b]) / 105 * TERRAIN[r.t])); });
  const roadBetween = (a, b) => ROADS.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a)) || null;

  // ---------- eras ----------
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ERAS = [
    {
      id: 'han', year: -130, name: 'The Han road', short: '130 BC', home: 'changan', days: 360,
      gold: 1500, debt: 1500, rate: 0.02, camels: 12, guards: 2, rivals: 1, stars: [3000, 6500, 11000],
      lender: 'Master Wei, the silk broker',
      intro: "The emperor's envoys have opened the road west. Silk is cheap in Chang'an, and the far west pays for it in glass and jade. Ferghana breeds the 'heavenly horses' the court longs for.",
      twist: 'Nomad raiders ride the northern road through Turfan.',
      rule: 'You are opening the road. You start knowing only the way to Dunhuang, and the court pays 150 dinars for every city your caravans reach for the first time.',
      crisis: 'In late summer the Xiongnu raid the north: Turfan is cut off for about three months, and only the southern road through Khotan stays open.',
      goal: 'Pay back Master Wei and grow rich in a year.',
      reveal: 1, envoy: 150,
      task: { text: "Fill the emperor's order: deliver all 25 heavenly horses from Ferghana to Chang'an.", reward: 1500, of: 25, prog: s => s.questDone },
      sieges: [{ city: 'turfan', from: 160, to: 250, lead: 25, noRebuild: true, why: 'Xiongnu riders hold it',
        warn: 'Xiongnu horsemen are gathering north of Turfan. The northern road may be cut soon.',
        fall: 'The Xiongnu have overrun Turfan. The northern road is cut; caravans must take the southern road through Khotan.',
        end: 'The Xiongnu have ridden back to the steppe. Turfan and the northern road are open again.' }],
      cities: {
        changan: { prod: ['silk', 'steel', 'rhubarb'], dem: ['horses', 'jade', 'glass', 'furs', 'wine', 'musk'], note: "The Han capital. Silk and iron are cheap; the court pays a fortune for western horses and jade." },
        dunhuang: { size: 1, prod: [], dem: ['silk', 'steel', 'horses', 'wine'], note: 'A new frontier garrison at the edge of the sands. It makes nothing and buys everything.' },
        turfan: { prod: ['furs', 'raisins'], dem: ['silk', 'steel', 'rhubarb'], note: 'An oasis in a sunken basin. Nomads bring furs; they want silk and iron.' },
        khotan: { prod: ['jade', 'musk'], dem: ['silk', 'steel', 'horses'], note: 'Jade is fished from its rivers. Silk and iron are dear.' },
        kashgar: { prod: ['jade'], dem: ['glass', 'silk', 'furs', 'raisins'], note: 'The gate between the sands and the mountains.' },
        ferghana: { prod: ['horses', 'wine'], dem: ['silk', 'steel', 'rhubarb'], note: "The kingdom of Dayuan, home of the 'heavenly horses' that sweat blood, and of grape wine the Han have never tasted." },
        samarkand: { prod: ['glass'], dem: ['silk', 'jade', 'steel', 'furs', 'rhubarb', 'musk'], note: 'Sogdian Maracanda. Glass from the far west is cheap here; silk is a marvel.' }
      },
      danger: { 'dunhuang-turfan': 3, 'turfan-kashgar': 3 },
      quest: { city: 'changan', g: 'horses', price: 230, quota: 25, until: 330, text: 'The emperor wants heavenly horses. His stables in Chang\'an pay 230 a horse, up to 25.' },
      houses: ['House of Zhao']
    },
    {
      id: 'sogd', year: 751, name: 'Sogdian merchants', short: 'AD 751', home: 'samarkand', days: 420,
      gold: 2000, debt: 2500, rate: 0.022, camels: 14, guards: 2, rivals: 2, stars: [10000, 15500, 21000],
      lender: 'Nanai-vandak the moneylender',
      intro: 'Samarkand is the heart of a trading world. Sogdian houses send caravans from the Aral to the Taklamakan and write home about every price.',
      twist: 'Letters from your agents bring true prices every few weeks. News from the Talas river may change the bazaar.',
      rule: 'Every building you own sends a letter each month with true prices from its city and the cities around it. Buildings cost a quarter less.',
      crisis: 'In the summer, news comes from the Talas river: the Arabs have beaten the Chinese. Samarkand learns to make paper, and Chinese silk grows scarce for a while.',
      goal: 'Clear your debt and outtrade the other Sogdian houses.',
      netLetters: true, propK: 0.75,
      task: { text: 'Build a letter network: own buildings in 4 different cities.', reward: 2500, of: 4, prog: s => new Set((s.props || []).map(p => p.city)).size },
      cities: {
        samarkand: { prod: ['steel', 'wine'], dem: ['silk', 'jade', 'furs', 'horses', 'musk', 'amber'], note: 'The richest of the Sogdian cities. Armourers sell steel and the vineyards press famous wine; it pays for silk and jade.' },
        bukhara: { prod: ['carpets', 'cotton'], dem: ['jade', 'steel', 'silk', 'musk'], note: 'Rugs and cotton, and buyers for jade, steel and musk.' },
        tashkent: { prod: ['cotton'], dem: ['silk', 'carpets', 'furs', 'wine'], note: 'Chach, the stone city at the edge of the steppe.' },
        ferghana: { prod: ['horses', 'raisins'], dem: ['silk', 'cotton', 'steel', 'wine'], note: 'The valley of horses and orchards. It wants silk, cloth and blades.' },
        merv: { prod: ['glass', 'cotton'], dem: ['silk', 'steel', 'furs', 'amber'], note: 'Gate to Persia. Glass comes in from the west.' },
        khiva: { prod: ['furs', 'amber'], dem: ['silk', 'cotton', 'steel', 'glass'], note: 'Khwarazm, where furs and amber come down from the north.' },
        kashgar: { prod: ['silk'], dem: ['carpets', 'glass', 'steel', 'horses', 'wine'], note: 'Chinese silk reaches the west through here.' },
        khotan: { prod: ['jade', 'musk'], dem: ['glass', 'carpets', 'horses', 'wine'], note: 'The jade kingdom of the southern road, where musk comes down from Tibet.' }
      },
      paper: { day: 150, city: 'samarkand', dem: ['kashgar', 'merv', 'bukhara', 'khotan'] },
      letters: 24,
      quest: { city: 'merv', g: 'paper', price: 120, quota: 25, from: 150, until: 400, text: "Merv's scholars have heard of Samarkand paper. They pay 120 a load, up to 25." },
      houses: ['House of Wakhshu', 'House of Farn']
    },
    {
      id: 'baghdad', year: 869, name: "Baghdad's golden age", short: 'AD 869', home: 'baghdad', days: 480,
      gold: 3000, debt: 4000, rate: 0.025, camels: 16, guards: 3, rivals: 3, stars: [8000, 15500, 26000], depth: 1.5, second: true,
      lender: 'The house of Yahya the banker',
      intro: 'Baghdad is the greatest city in the world. Its bazaars are deep, its paper mills busy, and Constantinople pays in gold for anything from the East.',
      twist: 'Deep bazaars: big trades move prices less. Three rival houses work the same roads. Room for up to four caravans.',
      rule: 'Every April the India fleet reaches Basra and floods it with cheap spices. Deep bazaars: big trades move prices less.',
      crisis: 'Later in the era the Zanj rebels sack Basra. It shuts for good, no spices come up the Tigris, and every bazaar pays more for them. Store spices while you can.',
      goal: 'Clear your debt and build the richest house in the caliphate.',
      fleet: { month: 3, day: 10, city: 'basra', g: 'spices' },
      task: { text: "Keep the caliph's kitchens supplied: after Basra falls, deliver 20 loads of spices to Baghdad.", reward: 2500, of: 20, city: 'baghdad', when: s => !!s.flags.zanj,
        onSell: (s, car, g, n) => (car.at === 'baghdad' && g === 'spices' && s.flags.zanj ? n : 0) },
      sieges: [{ city: 'basra', from: 300, to: 99999, lead: 45, flag: 'zanj', why: 'The Zanj rebels hold it',
        warn: 'The Zanj, the slaves of the salt marshes, have risen south of Basra. Merchants fear for the city.',
        fall: 'The Zanj have sacked Basra. No spices come up the Tigris now, and every bazaar pays more for them.' }],
      cities: {
        baghdad: { prod: ['paper', 'indigo'], dem: ['silk', 'horses', 'furs', 'steel', 'musk', 'amber', 'spices'], note: 'Round City of the caliphs. Paper from its mills; spices come up the Tigris from Basra.' },
        basra: { prod: ['spices', 'dates'], dem: ['silk', 'carpets', 'steel', 'paper', 'horses'], note: 'The port of Baghdad. The India fleet unloads its spices here every spring.' },
        rayy: { prod: ['steel', 'cotton', 'saffron'], dem: ['spices', 'silk', 'carpets', 'indigo'], note: 'The great city of Persia under the Elburz.' },
        tabriz: { prod: ['carpets'], dem: ['glass', 'spices', 'silk', 'indigo', 'saffron'], note: 'Carpets of Azerbaijan for the whole world.' },
        aleppo: { prod: ['glass'], dem: ['spices', 'silk', 'paper', 'carpets', 'musk', 'saffron'], note: 'Glass and the road to the sea.' },
        constantinople: { prod: ['furs', 'wine'], dem: ['spices', 'silk', 'paper', 'carpets', 'steel', 'saffron', 'musk', 'indigo'], note: 'Byzantium. Furs from the Rus, and gold for eastern luxuries.' },
        merv: { prod: ['horses', 'cotton'], dem: ['paper', 'spices', 'glass', 'indigo'], note: 'The gate of Khorasan.' },
        bukhara: { prod: ['carpets', 'raisins'], dem: ['spices', 'glass', 'steel', 'amber', 'wine'], note: 'The Samanid capital, full of scholars.' },
        samarkand: { prod: ['silk', 'paper', 'musk'], dem: ['spices', 'glass', 'furs', 'saffron'], note: 'Silk from the east and the paper that came from China.' }
      },
      quest: { city: 'baghdad', g: 'silk', price: 260, quota: 25, until: 300, text: "A caliph's wedding: Baghdad's palace pays 260 a load of silk, up to 25." },
      houses: ['House of Hassan', 'House of Musa', 'House of Ishaq']
    },
    {
      id: 'monsoon', kind: 'sea', year: 878, name: 'The monsoon road', short: 'AD 878', home: 'siraf', days: 600,
      gold: 2600, debt: 3000, rate: 0.022, camels: 40, guards: 4, rivals: 2, stars: [6500, 11500, 17500], clock: 1.6, depth: 2.4,
      lender: 'Abu Ali the shipowner',
      intro: "Siraf's merchants send ships all the way to China. The winds decide everything: in winter the northeast monsoon carries ships west and south, in summer the southwest monsoon carries them east. Catch the winds right and a round trip to Guangzhou takes about a year; fight them and it takes much longer.",
      twist: 'The monsoon decides how fast you sail: with it behind you a voyage is quick, against it two or three times as long. June and July bring storms to the open sea. Pirates haunt the Strait of Malacca.',
      goal: 'Sail to China and back, and build the richest house in Siraf.',
      rule: 'The monsoon decides how fast you sail: with it behind you a voyage is quick, against it two or three times as long. In June and July storms are likely on the open sea.',
      crisis: "In the second autumn Huang Chao's rebels take Guangzhou. Its harbour shuts for good, and Chinese silk and porcelain reach Kalah instead.",
      task: { text: 'Make one full round trip: reach Guangzhou (or Kalah, once Guangzhou falls) and bring your own ship home to Siraf.', reward: 3000, of: 1, prog: s => (s.taskDone ? 1 : 0),
        arrive: (s, car) => { if (car.at === 'guangzhou' || (s.flags.sack && car.at === 'kalah')) s.flags.far = 1; return car.at === 'siraf' && !!s.flags.far; } },
      duty: { guangzhou: 0.1, palembang: 0.04 },
      sieges: [{ city: 'guangzhou', from: 420, to: 99999, lead: 40, flag: 'sack', why: "Huang Chao's rebels hold it",
        warn: "Huang Chao's rebel army is marching south on Guangzhou. Foreign merchants are getting nervous.",
        fall: "Huang Chao's rebels have taken Guangzhou and killed thousands of foreign merchants. Its harbour is shut. Chinese junks now bring silk and porcelain to Kalah instead." }],
      quest: { city: 'basra', g: 'camphor', price: 300, quota: 15, until: 420, text: "The caliph's physicians in Basra pay 300 a load of camphor, up to 15." },
      houses: ['House of Abhara', 'House of Sulaiman']
    },
    {
      id: 'mongol', year: 1336, name: 'Pax Mongolica', short: '1336', home: 'tabriz', days: 540,
      gold: 3500, debt: 4500, rate: 0.02, camels: 18, guards: 3, rivals: 3, stars: [3500, 10000, 18000], second: true, depth: 1.4,
      lender: 'Khoja Rashid, banker to the Ilkhan',
      intro: "From Chang'an to Constantinople one family rules. A paiza tablet from the khan opens every road, and caravans cross the whole world.",
      twist: 'Each khanate charges a toll at its border unless you carry a paiza. Late in the era a sickness starts in the east and travels west.',
      rule: 'Each khanate takes 5% of your cargo at its border unless you carry a paiza from the khan.',
      crisis: 'Late in the era a sickness starts in Kashgar and moves west city by city. Where it is, buyers stay home and caravans lose men and camels.',
      goal: 'Cross the whole world and come home rich.',
      task: { text: "Cross the whole world: buy 15 loads in Chang'an and sell them in Constantinople.", reward: 2500, of: 15, city: 'constantinople',
        onSell: (s, car, g, n, x, cn) => (car.at === 'constantinople' ? Math.min(n, cn) : 0) },
      cities: {},
      paiza: { cost: 1500 },
      realms: { changan: 'Yuan', dunhuang: 'Yuan', turfan: 'Chagatai', khotan: 'Chagatai', kashgar: 'Chagatai', ferghana: 'Chagatai', tashkent: 'Chagatai', samarkand: 'Chagatai', bukhara: 'Chagatai', khiva: 'Golden Horde', merv: 'Ilkhan', rayy: 'Ilkhan', tabriz: 'Ilkhan', baghdad: 'Ilkhan', aleppo: 'Mamluk', constantinople: 'Byzantine' },
      plague: { day: 380, start: 'kashgar', every: 22 },
      quest: { city: 'tabriz', g: 'porcelain', price: 300, quota: 25, until: 450, text: "The Ilkhan's court in Tabriz pays 300 a load of porcelain, up to 25." },
      houses: ['House of Bayan', 'The Genoese company', 'House of Toqta']
    },
    {
      id: 'timur', year: 1380, name: "Timur's Samarkand", short: '1380', home: 'samarkand', days: 480,
      gold: 3500, debt: 5000, rate: 0.028, camels: 18, guards: 4, rivals: 3, stars: [7000, 15500, 25000], second: true,
      lender: 'Khoja Ahmad of the Registan',
      intro: 'Timur is making Samarkand the capital of the world. His builders buy everything, and his armies march on the cities around it.',
      twist: "Samarkand pays a quarter more for anything it doesn't make. Timur's army besieges a city now and then: it closes, then pays dearly while it rebuilds.",
      rule: "Samarkand pays a quarter more for anything it doesn't make.",
      crisis: "Timur's army besieges Khiva, Merv and Rayy in turn. A besieged city shuts, then pays dearly for goods while it rebuilds.",
      goal: 'Profit from the boom without being caught by the war.',
      task: { text: "Supply Timur's builders: sell 60 loads in Samarkand of goods it does not make.", reward: 3000, of: 60, city: 'samarkand',
        onSell: (s, car, g, n) => (car.at === 'samarkand' && !world(s.era).cities.samarkand.prod.includes(g) ? n : 0) },
      cities: {
        samarkand: { prod: ['paper', 'steel', 'lapis'], dem: ['jade', 'carpets', 'furs', 'glass', 'spices', 'saffron', 'musk'], note: 'Timur\'s capital, rising in blue tile. Its builders and courtiers buy everything it does not make.' }
      },
      boom: { city: 'samarkand', mul: 1.25 },
      sieges: [{ city: 'khiva', from: 40, to: 85 }, { city: 'merv', from: 210, to: 250 }, { city: 'rayy', from: 360, to: 400 }],
      quest: { city: 'samarkand', g: 'carpets', price: 200, quota: 30, until: 420, text: "Timur's new palaces need carpets. Samarkand pays 200 a load, up to 30." },
      houses: ['House of Davlat', 'House of Mirak', 'House of Sadr']
    },
    {
      id: 'treasure', kind: 'sea', year: 1432, name: 'The treasure fleets', short: '1432', home: 'malacca', days: 600,
      gold: 3600, debt: 4500, rate: 0.022, camels: 40, guards: 4, rivals: 3, stars: [8500, 17000, 24000], clock: 1.6, depth: 1.6,
      lender: 'Shahbandar Mansur, master of the harbour',
      intro: "The Ming emperor has sent Admiral Zheng He west for the seventh time: over a hundred ships, the largest wooden ships ever built. At home China has closed its ports to private ships. Malacca, a young port under the emperor's protection, is where the junks of China meet the ships of India.",
      twist: 'China is closed. Chinese silk and porcelain come only from Malacca and from the treasure fleet, which sails from port to port on its own schedule.',
      rule: 'China is closed by the Ming sea ban: Chinese silk and porcelain come only from Malacca and from the treasure fleet. Wherever the fleet lies at anchor, it sells them cheap and pays a third more for everything else.',
      crisis: 'On the way home the admiral dies at Calicut, and the emperor ends the voyages for good. Once the fleet has gone, Chinese goods grow dear in every port.',
      goal: "Ride the fleet's wake and build the richest house in Malacca.",
      task: { text: 'Trade with the treasure fleet: sell 40 loads in the ports where it lies at anchor.', reward: 3000, of: 40,
        onSell: (s, car, g, n) => (car.at === fleetAt(s) ? n : 0) },
      // [port, arrives, leaves], days from the first of March 1432; the course follows the seventh voyage
      treasure: { stops: [['palembang', 0, 135], ['malacca', 150, 205], ['pasai', 216, 242], ['sarandib', 268, 275], ['calicut', 284, 292], ['hormuz', 322, 372], ['calicut', 395, 410], ['pasai', 432, 440], ['malacca', 448, 468], ['champa', 482, 494]], death: 404, gone: 506 },
      cities: {
        malacca: { dem: ['cotton', 'frankincense', 'glass', 'indigo', 'ivory', 'horses'] },
        pasai: { dem: ['cotton', 'glass', 'indigo', 'horses', 'frankincense'] },
        palembang: { dem: ['cotton', 'glass', 'frankincense', 'indigo', 'horses'], note: 'A Chinese colony on the Musi river, cleared of pirates by the admiral twenty-five years ago. The fleet waits here for the wind.' },
        champa: { note: 'The kingdom of Champa, old friend of China. Its hills give fragrant aloeswood, and the fleet takes on water here on the way home.' },
        sarandib: { note: 'Ceylon: cinnamon and pearls. The admiral once carried its king to China as a prisoner.' },
        cambay: { note: 'The cotton and indigo of Gujarat. Its merchants are everywhere from Aden to Malacca.' },
        aden: { prod: ['frankincense', 'glass'], note: 'The harbour in a dead volcano at the mouth of the Red Sea. Glass and coral come down from Egypt.' }
      },
      quest: { city: 'malacca', g: 'ivory', price: 330, quota: 15, until: 420, text: "The Sultan of Malacca sends tribute to the emperor with the fleet. He pays 330 a load of ivory, up to 15." },
      houses: ['House of Raman Chetti', 'The Gujarati house of Malik', 'The Hokkien junk masters']
    },
    {
      id: 'last', year: 1500, name: 'The last caravans', short: '1500', home: 'bukhara', days: 480,
      gold: 4000, debt: 5000, rate: 0.02, camels: 20, guards: 4, rivals: 4, stars: [5500, 13000, 21000], second: true, depth: 1.4,
      lender: 'Mirza Yusuf the moneylender',
      intro: 'Ships from the far west have reached India by sea. For now the old road still pays, but every month the western bazaars need eastern goods a little less.',
      twist: 'Silk, spices and porcelain lose value in the west as the era goes on. You may retire early.',
      rule: 'Silk, spices and porcelain lose value in the western bazaars month by month as Portuguese ships reach India. You may retire early.',
      crisis: "In the autumn Shaybani Khan's Uzbeks besiege Bukhara, your home, and its new masters want money.",
      goal: 'Make your fortune before the road fades.',
      task: { text: 'Get out in time: retire with no debt at least 60 days before the era ends.', reward: 2000, of: 1, prog: s => (s.taskDone ? 1 : 0),
        retire: s => s.debt < 1 && s.day <= daysOf(s) - 60 },
      sieges: [{ city: 'bukhara', from: 182, to: 198, lead: 25, why: "Shaybani Khan's Uzbeks besiege it",
        warn: "Shaybani Khan's Uzbek horsemen are riding on Bukhara.", fall: "Shaybani Khan's horsemen surround Bukhara. Its gates are shut.",
        end: 'Bukhara has opened its gates to Shaybani Khan. The city is rebuilding and pays dearly for goods.' }],
      cities: {},
      decline: { cities: ['constantinople', 'aleppo', 'baghdad', 'tabriz'], goods: ['silk', 'spices', 'porcelain'], by: 0.35 },
      quest: { city: 'aleppo', g: 'silk', price: 280, quota: 30, until: 200, text: 'A Venetian factor in Aleppo buys silk at 280 a load, up to 30, before the sea trade takes over.' },
      houses: ['House of Sadiq', 'The Venetian factors', 'House of Qasim', 'House of Ulugh']
    },
    {
      id: 'portugal', kind: 'sea', year: 1508, name: 'The Portuguese', short: '1508', home: 'calicut', days: 600,
      gold: 4200, debt: 5500, rate: 0.022, camels: 45, guards: 5, rivals: 3, stars: [5000, 16000, 30000], clock: 1.6, depth: 1.6,
      lender: 'Mammali of Cannanore',
      intro: "Ten years ago Vasco da Gama's ships reached Calicut. Now the Portuguese hold forts at Cochin and Kilwa, and their carracks stop any ship that sails without their pass, the cartaz. Calicut, your home, is at war with them. An Egyptian fleet has come to drive them from the sea.",
      twist: 'Portuguese patrols stop ships on the Arabian Sea. A cartaz from Cochin protects you, but never your pepper and spices.',
      rule: 'Portuguese carracks patrol the Arabian Sea and the Swahili coast. A cartaz, sold at Cochin, protects your ship and cargo, but never pepper and spices. Ships sailing to or from Calicut are stopped twice as often.',
      crisis: 'In the first winter the Portuguese destroy the Egyptian and Gujarati fleet off Diu. Their patrols double, and Aden and Hormuz pay half again as much for pepper and spices.',
      goal: 'Run the blockade and keep your house rich.',
      task: { text: 'Run the blockade: sell 30 loads of pepper in Aden or Hormuz.', reward: 3000, of: 30,
        onSell: (s, car, g, n) => ((car.at === 'aden' || car.at === 'hormuz') && g === 'pepper' ? n : 0) },
      cartaz: { city: 'cochin', cost: 1200 },
      patrol: { basins: ['arab', 'africa'], p: 0.1, after: 0.2, home: 'calicut' },
      timeline: [
        { day: 300, text: "Amir Husain's Egyptian fleet and the Gujarati ships of Malik Ayaz are waiting at Diu. The Portuguese viceroy is sailing north to meet them.", kind: 'news' },
        { day: 339, flag: 'diu', text: 'The Portuguese have destroyed the Egyptian and Gujarati fleet off Diu. Their patrols are twice as many now, and Aden and Hormuz pay half again as much for pepper and spices.', kind: 'bad' }
      ],
      cities: {
        calicut: { note: "Your home. The Zamorin has been at war with the Portuguese for eight years. Pepper is cheap here, and every ship that leaves is watched." },
        aden: { prod: ['frankincense', 'glass'], note: 'The harbour in a dead volcano at the mouth of the Red Sea. Cairo and Venice wait here for the pepper that no longer comes.' },
        hormuz: { note: 'The richest market in Asia. Albuquerque raided it last year and made its king pay tribute, but its bazaar still buys pepper.' },
        malindi: { note: 'The friend of the Portuguese on the Swahili coast. Pilots for the crossing to India are hired here.' },
        kilwa: { note: 'The Portuguese sacked it three years ago and built a fort. The gold of Sofala still passes through.' },
        malacca: { dem: ['cotton', 'frankincense', 'glass', 'indigo', 'ivory', 'horses'], note: 'The great market of the straits, where cloves come from the Moluccas and silk on Chinese junks. The Portuguese have not reached it yet.' },
        pasai: { dem: ['cotton', 'glass', 'indigo', 'horses', 'gold'] },
        cochin: { dem: ['horses', 'glass', 'gold', 'silk', 'porcelain'] }
      },
      quest: { city: 'goa', g: 'horses', price: 380, quota: 20, until: 450, text: 'Buyers for the armies of the Deccan pay 380 a horse in Goa, up to 20.' },
      houses: ['House of Koya', 'The Portuguese factors', 'House of Malik Ayaz']
    },
    {
      id: 'abbas', kind: 'mixed', year: 1621, name: "Shah Abbas's silk", short: '1621', home: 'isfahan', days: 600,
      gold: 5000, debt: 5500, rate: 0.02, camels: 18, guards: 4, rivals: 3, stars: [7000, 14000, 19500], depth: 1.4, clock: 1.25, second: true,
      ship: { at: 'hormuz', units: 40, guards: 3, captain: 'Captain Petros' },
      lender: 'Khoja Safar, banker of New Julfa',
      words: { land: { guards: 'musketeers', Guards: 'Musketeers' }, sea: { guards: 'musketeers', Guards: 'Musketeers' } },
      paizaName: 'a firman from the Sultan',
      intro: "Shah Abbas has made Isfahan one of the great cities of the world and handed the silk trade to the Armenian merchants of New Julfa. Your house is one of them. Persian silk can go west by caravan through the Ottoman lands to Aleppo and Constantinople, or south to Hormuz and by ship to India. You have a caravan in Isfahan and a ship at Hormuz.",
      twist: 'Caravans take the roads and ships the sea lanes; they meet in the ports. The Ottoman border takes a toll from caravans.',
      rule: 'You lead a caravan, and Captain Petros sails your ship from Hormuz. Caravans keep to the roads and ships to the sea lanes; they meet in the ports. Caravans pay 5% of their cargo at the Ottoman border, and the Portuguese take 8% of every cargo landed at Hormuz.',
      crisis: "In the second winter an English fleet and the Shah's army besiege Portuguese Hormuz. Its harbour shuts for two months. When it reopens the Portuguese duty is gone, and English buyers pay well for silk there.",
      goal: 'Send silk both ways, and build the richest house in New Julfa.',
      task: { text: 'Send silk both ways: sell 20 loads of silk in Aleppo or Constantinople, and 20 in Surat.', reward: 3000, of: 20,
        prog: s => Math.min(s.flags.silkW || 0, s.flags.silkE || 0),
        onSell: (s, car, g, n) => { if (g !== 'silk') return 0; if (car.at === 'aleppo' || car.at === 'constantinople') s.flags.silkW = (s.flags.silkW || 0) + n; if (car.at === 'surat') s.flags.silkE = (s.flags.silkE || 0) + n; return 0; } },
      duty: { hormuz: 0.08 }, dutyFlag: 'hormuz',
      realms: { isfahan: 'Safavid', rasht: 'Safavid', rayy: 'Safavid', tabriz: 'Safavid', hormuz: 'Safavid', baghdad: 'Ottoman', basra: 'Ottoman', aleppo: 'Ottoman', constantinople: 'Ottoman', surat: 'Mughal', goa: 'Portuguese', mocha: 'Ottoman' },
      sieges: [{ city: 'hormuz', from: 330, to: 390, lead: 30, flag: 'hormuz', noRebuild: true, why: 'English ships and Persian troops besiege the Portuguese fort',
        warn: "Ships of the English East India Company have joined the Shah's army on the mainland. Everyone says they mean to take Hormuz.",
        fall: 'The English and the Persians have laid siege to Hormuz. Its harbour is shut.',
        end: 'Hormuz has fallen. The Portuguese are gone and their duty with them, and English factors pay well for silk.' }],
      shifts: [{ flag: 'hormuz', cities: ['hormuz'], goods: ['silk', 'carpets'], mul: 1.35 }],
      cities: {
        rayy: { name: 'Tehran', prod: ['cotton', 'steel'], dem: ['silk', 'pepper', 'coffee', 'indigo'], note: 'A walled market town on the road down from Gilan, growing fast.' },
        tabriz: { prod: ['carpets', 'steel'], dem: ['silk', 'pepper', 'coffee', 'cloves', 'indigo'], note: 'The old capital of the north, retaken from the Ottomans, with the finest carpet looms in Persia.' },
        baghdad: { prod: ['dates', 'glass'], dem: ['silk', 'pepper', 'coffee', 'carpets', 'indigo'], note: 'Ottoman Baghdad, which the Shah means to take back one day.' },
        basra: { prod: ['dates', 'pearls'], dem: ['pepper', 'cloves', 'cotton', 'indigo', 'coffee'], note: 'The Ottoman port at the head of the Gulf.' },
        aleppo: { prod: ['glass', 'steel'], dem: ['silk', 'pepper', 'indigo', 'cotton', 'coffee', 'carpets'], note: 'The great market of the Levant, where Venetian, French and English factors buy Persian silk.' },
        constantinople: { prod: ['furs', 'glass', 'wine'], dem: ['silk', 'coffee', 'pepper', 'carpets', 'indigo', 'pearls'], note: 'Ottoman Istanbul. Its coffee houses are full, and its silk weavers are always short of raw silk.' },
        hormuz: { prod: ['horses', 'pearls'], dem: ['silk', 'pepper', 'cloves', 'cotton', 'indigo', 'coffee', 'carpets'], note: 'The Portuguese island fortress at the mouth of the Gulf, which takes a duty on every cargo.' },
        goa: { prod: ['pepper', 'cinnamon', 'cloves'], dem: ['horses', 'silk', 'pearls', 'coffee', 'carpets'], note: 'Golden Goa, capital of the Portuguese in the East, where the spices of the whole coast are gathered.' }
      },
      quest: { city: 'isfahan', g: 'coffee', price: 260, quota: 20, until: 450, text: "Isfahan's new coffee houses on the great square pay 260 a load of Mocha coffee, up to 20." },
      houses: ['The Julfa house of Khoja Nazar', 'The English Company factors', 'The Banias of Surat']
    },
    {
      id: 'company', kind: 'sea', year: 1643, name: 'The Company', short: '1643', home: 'batavia', days: 600,
      gold: 4500, debt: 6000, rate: 0.02, camels: 45, guards: 5, rivals: 3, stars: [8500, 17500, 28000], clock: 1.6, depth: 1.6,
      lender: 'The Kapitan of the Chinese quarter',
      words: { sea: { guards: 'musketeers', Guards: 'Musketeers' } },
      intro: "The Dutch East India Company rules the spice trade from its new city of Batavia. It has taken Malacca from the Portuguese and holds the Spice Islands by force. You are a free burgher of Batavia, allowed to trade from port to port in Asia. The Company's shares, the first in the world, are bought and sold in its forts.",
      twist: 'Company shares rise and fall with the news. In China the Ming dynasty is tottering.',
      rule: "Company shares are bought and sold at its posts, and their price moves every day with the news. Twice a year the Company pays a dividend.",
      crisis: 'In the second spring rebels take Beijing and the Ming dynasty falls. Chinese silk and porcelain grow scarce in every port, and Company shares fall.',
      goal: "Trade the spice seas and play the Company's shares well.",
      task: { text: 'Play the market: earn 1,500 from selling Company shares and from dividends.', reward: 2500, of: 1500, prog: s => Math.max(0, Math.floor(s.stats.shareGain || 0)) },
      shares: { posts: ['batavia', 'malacca', 'sarandib', 'zeelandia', 'ambon', 'pulicat'], price: 300, vol: 0.014, news: 0.012, div: [{ m: 4, d: 1, pct: 0.025 }, { m: 10, d: 1, pct: 0.025 }] },
      timeline: [
        { day: 380, text: 'Refugees bring news from the north of China: rebel armies are marching on Beijing.', kind: 'news' },
        { day: 420, flag: 'ming', share: -0.1, text: 'Beijing has fallen to the rebels and the last Ming emperor is dead. Chinese silk and porcelain grow scarce in every port. Company shares fall.', kind: 'bad' }
      ],
      shifts: [{ flag: 'ming', goods: ['silk', 'porcelain'], mul: 1.55 }],
      cities: {
        sarandib: { name: 'Galle', prod: ['cinnamon'], dem: ['cotton', 'silver', 'pepper', 'porcelain'], note: 'The Company took this harbour from the Portuguese three years ago. Ceylon cinnamon is its prize.' },
        champa: { name: 'Hoi An', prod: ['silk', 'aloes', 'sugar'], dem: ['silver', 'cotton', 'pepper', 'tin'], note: 'A river port in Vietnam with a Japanese bridge and a Chinese quarter, where silk is cheap.' },
        malacca: { prod: ['tin', 'pepper'], dem: ['cotton', 'silver', 'porcelain', 'silk', 'sugar'], note: 'Two years ago the Company took Malacca from the Portuguese after a siege of five months.' },
        palembang: { prod: ['pepper'], dem: ['cotton', 'silver', 'porcelain', 'silk'], note: 'A pepper sultanate up the Musi river, bound to sell its pepper to the Company.' }
      },
      quest: { city: 'batavia', g: 'silver', price: 380, quota: 15, until: 450, text: "The Company's mint in Batavia pays 380 a load of silver, up to 15." },
      houses: ['The Hokkien junk masters', 'The Portuguese of Macao', 'The English Company']
    },
    {
      id: 'greatgame', year: 1865, name: 'The Great Game', short: '1865', home: 'bukhara', days: 540,
      gold: 4000, debt: 5000, rate: 0.022, camels: 20, guards: 5, rivals: 3, stars: [2000, 6500, 11000], depth: 1.4, second: true,
      lender: 'Lal Chand, a Shikarpuri banker',
      words: { land: { guards: 'riflemen', Guards: 'Riflemen' } },
      intro: "Russia is pushing south across the steppe, and Britain watches from India. Bukhara, your home, still belongs to its Emir. The American war has cut off cotton from the mills of Moscow, and Orenburg pays a fortune for Central Asian cotton. The telegraph has reached Orenburg and Peshawar.",
      twist: "Telegraph offices sell today's prices from every city on the wire. Cotton is dear, for now.",
      rule: "In a city with a telegraph office you can pay to learn today's prices in every other city on the wire. Russia's cotton famine makes cotton dear everywhere, and dearest in Orenburg.",
      crisis: 'In spring the American war ends, and the cotton price starts falling month by month. In June the Russian army storms Tashkent.',
      goal: 'Ride the cotton fever before it breaks.',
      task: { text: 'Ride the cotton fever: sell 40 loads of cotton in Orenburg.', reward: 2500, of: 40, city: 'orenburg', onSell: (s, car, g, n) => (car.at === 'orenburg' && g === 'cotton' ? n : 0) },
      telegraph: { cost: 25, cities: ['orenburg', 'peshawar'], add: [{ day: 150, city: 'tashkent', text: 'Russian engineers have strung a telegraph line to Tashkent. It has an office now.' }] },
      cotton: { peak: 1.8, news: 60, low: 0.85, rate: 0.0045 },
      sieges: [{ city: 'tashkent', from: 95, to: 108, lead: 25, flag: 'tashkent', why: "General Chernyayev's army besieges it",
        warn: "General Chernyayev's Russian column is marching on Tashkent.", fall: 'The Russians are storming Tashkent. Its gates are shut.',
        end: 'Tashkent has fallen to Russia. Russian goods come in cheaply now, and the city is rebuilding.' }],
      shifts: [{ flag: 'tashkent', cities: ['tashkent'], goods: ['cloth', 'sugar', 'steel'], mul: 0.75 }],
      timeline: [{ day: 60, text: 'News by telegraph from Orenburg: the war in America is over. Cotton will start to fall.', kind: 'bad' }],
      cities: {
        tashkent: { prod: ['cotton'], dem: ['cloth', 'sugar', 'tea', 'steel'], note: 'The biggest city of the Kokand khanate, which the Russian army is circling.' },
        ferghana: { name: 'Kokand', size: 3, prod: ['cotton', 'silk', 'raisins'], dem: ['cloth', 'tea', 'sugar', 'steel'], note: "The Khan's capital in the green Ferghana valley." },
        samarkand: { prod: ['raisins', 'silk'], dem: ['cloth', 'tea', 'sugar', 'indigo'], note: "Timur's old capital, now a province of the Emir of Bukhara." },
        bukhara: { prod: ['karakul', 'cotton', 'silk'], dem: ['tea', 'cloth', 'sugar', 'indigo', 'steel'], note: 'The holy city of the Emir, your home: madrasas, bazaars, and the best karakul lambskins in the world.' },
        khiva: { prod: ['cotton', 'horses'], dem: ['cloth', 'tea', 'sugar', 'steel'], note: 'The Khan of Khiva rules his oasis behind mud walls; Russian envoys come and go.' },
        merv: { prod: ['carpets', 'horses'], dem: ['cloth', 'tea', 'sugar', 'steel'], note: 'Turkmen country: the oasis of the Tekke tribe, famous for its horses and carpets.' },
        kashgar: { prod: ['silk', 'jade', 'tea'], dem: ['cloth', 'steel', 'sugar', 'karakul'], note: 'Yakub Beg has just seized Kashgar from China, and courts both Russia and Britain.' }
      },
      quest: { city: 'orenburg', g: 'karakul', price: 320, quota: 20, until: 450, text: "Moscow furriers' agents in Orenburg pay 320 a load of karakul, up to 20." },
      houses: ['The Bukharan house of Ishan', 'The Orenburg trading company', 'The Shikarpuri bankers']
    },
    {
      id: 'suez', kind: 'sea', year: 1869, name: 'Steam and the Suez Canal', short: '1869', home: 'bombay', days: 540,
      gold: 5000, debt: 7000, rate: 0.02, camels: 60, guards: 2, rivals: 3, stars: [3000, 11000, 20000], clock: 1.4, depth: 1.8, steam: true,
      lender: 'A Parsi banker of Bombay',
      words: { sea: { car: 'steamer', Car: 'Steamer', cars: 'steamers', guards: 'guards', Guards: 'Guards', costs: 'crew pay and guards' } },
      coal: { bombay: 13, aden: 20, suez: 18, portsaid: 12, sarandib: 15, calcutta: 9, singapore: 14, hongkong: 13, shanghai: 13, zanzibar: 22 },
      intro: 'Your house has bought a steamer. It does not wait for the monsoon, but it burns coal, and coal is dear in Aden and cheap in Calcutta. At Suez the French are finishing a canal to the Mediterranean. Until it opens, cargo for Europe goes on from Suez by railway, and Suez pays less for it.',
      twist: 'Steamers ignore the monsoon but burn coal on every voyage. The canal opens in November.',
      rule: 'Steamers sail in any season, but every voyage burns coal, paid at the price of the port you leave from. Port Said cannot be reached until the canal opens.',
      crisis: 'On 17 November the canal opens. Port Said pays European prices for Eastern goods, and Suez and Aden start paying less.',
      goal: 'Be among the first through the canal.',
      task: { text: 'Be among the first through: sell 30 loads in Port Said within 60 days of the canal opening.', reward: 3000, of: 30, city: 'portsaid', when: s => !!s.flags.canal,
        onSell: (s, car, g, n) => (car.at === 'portsaid' && s.day <= sday(s, 321) ? n : 0) },
      timeline: [{ day: 246, text: 'The canal opens in two weeks. Steamers are gathering at Suez for the first passage.', kind: 'news' },
        { day: 261, flag: 'canal', text: 'The Suez Canal is open! Steamers can reach Port Said and the Mediterranean now.', kind: 'good' }],
      shifts: [{ flag: 'canal', cities: ['aden', 'suez'], goods: ['tea', 'silk', 'coffee', 'indigo', 'cotton', 'jute'], mul: 0.85 }],
      cities: {
        sarandib: { name: 'Point de Galle', prod: ['coffee', 'cinnamon'], dem: ['cloth', 'steel', 'sugar', 'jute'], note: "Ceylon's coaling port. The hills inland are covered in coffee bushes." },
        aden: { prod: ['coffee'], dem: ['cloth', 'jute', 'sugar', 'steel', 'cotton'], note: "Britain's coaling station at the mouth of the Red Sea. Coal here is dear." }
      },
      quest: { city: 'portsaid', g: 'tea', price: 330, quota: 20, from: 261, until: 520, text: 'Agents of the London tea brokers in Port Said pay 330 a load of China tea, up to 20.' },
      houses: ['The P&O steamers', 'Jardine Matheson', 'The house of Sassoon']
    },
    {
      id: 'railway', year: 1888, name: 'The iron road', short: '1888', home: 'samarkand', days: 480,
      gold: 4500, debt: 5500, rate: 0.02, camels: 22, guards: 3, rivals: 3, stars: [1500, 5000, 9000], depth: 1.6, second: true,
      lender: 'Mirzo Azim, money-changer of Samarkand',
      words: { land: { guards: 'riflemen', Guards: 'Riflemen' } },
      intro: "The Russian Transcaspian Railway runs from Uzun-Ada on the Caspian across the Karakum desert to Merv and Bukhara, and its last stretch, to Samarkand, opens this spring. Trains are fast and never robbed, but freight is paid on every load. Ferghana is turning to American cotton, and Russia buys all it can get.",
      twist: 'Where the railway runs, your caravan rides the train: fast and safe, but you pay freight. The line reaches Samarkand in May.',
      rule: 'Where the railway runs, your caravan rides the train: a day or two between stations, no bandits, and freight paid on every load. Off the line, camels still carry everything.',
      crisis: 'In May the line opens to Samarkand. Russian goods flood its bazaar at a discount, and its cotton price jumps.',
      goal: 'Use the iron road.',
      task: { text: 'Use the iron road: carry 80 loads by rail.', reward: 2500, of: 80, prog: s => s.stats.railLoads || 0 },
      rails: { 'uzunada-ashgabat': { opens: 0 }, 'ashgabat-merv': { opens: 0 }, 'bukhara-merv': { opens: 0 }, 'samarkand-bukhara': { opens: 87 } },
      timeline: [{ day: 72, text: 'The last rails are being laid at Samarkand. The first train is due in about two weeks.', kind: 'news' },
        { day: 87, flag: 'samrail', text: "The first train has reached Samarkand! The line now runs from the Caspian to Timur's capital.", kind: 'good' }],
      shifts: [{ flag: 'samrail', cities: ['samarkand'], goods: ['cloth', 'sugar', 'kerosene'], mul: 0.65 }, { flag: 'samrail', cities: ['samarkand'], goods: ['cotton'], mul: 1.3 }],
      cities: {
        tashkent: { prod: ['cotton'], dem: ['cloth', 'sugar', 'kerosene', 'tea', 'steel'], note: 'The capital of Russian Turkestan: a new town of wide streets beside the old one.' },
        ferghana: { name: 'Kokand', size: 3, prod: ['cotton', 'silk'], dem: ['cloth', 'tea', 'sugar', 'kerosene'], note: 'The old khanate is a Russian province now, and its fields are turning to American cotton.' },
        samarkand: { prod: ['raisins', 'silk'], dem: ['cloth', 'tea', 'sugar', 'kerosene', 'karakul'], note: "Timur's old capital, your home, waiting for the first train." },
        bukhara: { prod: ['karakul', 'cotton', 'silk'], dem: ['tea', 'cloth', 'sugar', 'kerosene', 'steel'], note: "The Emir's city, under Russian protection. The station is twelve kilometres away at Kagan." },
        khiva: { prod: ['cotton', 'carpets'], dem: ['cloth', 'tea', 'sugar', 'kerosene'], note: 'A Russian protectorate now, far from the railway across the desert.' },
        merv: { prod: ['carpets', 'horses'], dem: ['cloth', 'tea', 'sugar', 'kerosene'], note: 'Taken by Russia four years ago. The railway runs past the ruins of the old city.' },
        kashgar: { prod: ['silk', 'jade', 'tea'], dem: ['cloth', 'steel', 'sugar', 'kerosene'], note: 'China again since Yakub Beg died. Russian and British consuls watch each other here.' }
      },
      quest: { city: 'samarkand', g: 'kerosene', price: 80, quota: 25, from: 87, until: 420, text: 'The new Russian quarter of Samarkand pays 80 a load of kerosene for its street lamps, up to 25.' },
      houses: ['The Russian Transport Society', 'The Vadyaev brothers', 'The cotton dealers of Kokand']
    }
  ];
  // e.i scales prices and costs through history; sea eras sit between land eras without shifting them
  const ERA_I = { han: 0, sogd: 1, baghdad: 2, monsoon: 2.5, mongol: 3, timur: 4, treasure: 4.5, last: 5, portugal: 5.5, abbas: 5.8, company: 6, greatgame: 6.2, suez: 6.4, railway: 6.6 };
  ERAS.forEach((e, i) => { e.i = ERA_I[e.id] != null ? ERA_I[e.id] : i; e.cities = e.cities || {}; e.sea = e.kind === 'sea'; });
  // which cities each era uses
  const ERA_CITIES = {
    han: ['changan', 'dunhuang', 'turfan', 'khotan', 'kashgar', 'ferghana', 'samarkand'],
    sogd: ['samarkand', 'bukhara', 'tashkent', 'ferghana', 'merv', 'khiva', 'kashgar', 'khotan'],
    baghdad: ['baghdad', 'basra', 'rayy', 'tabriz', 'aleppo', 'constantinople', 'merv', 'bukhara', 'samarkand'],
    mongol: LAND,
    timur: ['samarkand', 'bukhara', 'tashkent', 'ferghana', 'khiva', 'merv', 'rayy', 'tabriz', 'baghdad', 'kashgar'],
    last: LAND,
    monsoon: ['basra', 'siraf', 'sohar', 'aden', 'qanbalu', 'cambay', 'quilon', 'sarandib', 'kalah', 'palembang', 'champa', 'guangzhou'],
    treasure: ['malacca', 'palembang', 'champa', 'pasai', 'sarandib', 'calicut', 'cambay', 'hormuz', 'aden', 'mogadishu', 'malindi'],
    portugal: ['calicut', 'cochin', 'goa', 'cambay', 'hormuz', 'aden', 'mogadishu', 'malindi', 'kilwa', 'sarandib', 'pasai', 'malacca'],
    abbas: ['isfahan', 'rasht', 'rayy', 'tabriz', 'baghdad', 'basra', 'aleppo', 'constantinople', 'hormuz', 'surat', 'goa', 'mocha'],
    company: ['batavia', 'palembang', 'malacca', 'aceh', 'ayutthaya', 'champa', 'zeelandia', 'manila', 'ambon', 'pulicat', 'sarandib'],
    greatgame: ['orenburg', 'tashkent', 'ferghana', 'samarkand', 'bukhara', 'khiva', 'merv', 'kashgar', 'kabul', 'peshawar'],
    suez: ['portsaid', 'suez', 'aden', 'zanzibar', 'bombay', 'sarandib', 'calcutta', 'singapore', 'hongkong', 'shanghai'],
    railway: ['uzunada', 'ashgabat', 'merv', 'bukhara', 'samarkand', 'tashkent', 'ferghana', 'khiva', 'kashgar']
  };
  const ERA = Object.fromEntries(ERAS.map(e => [e.id, e]));

  // ---------- tuning ----------
  const SPREAD = 0.05;        // a bazaar sells 5% above and buys 5% below its price
  const RECOVER = 0.035;      // a bazaar recovers 3.5% a day from big trades
  const TREND_PULL = 0.012, TREND_NOISE = 0.007; // slow trends that last weeks, not daily jumps
  const SHOCK_CHANCE = 0.0007, SHOCK_FADE = 0.978;
  const CAMEL_PRICE = 45, CAMEL_FODDER = 0.35, GUARD_HIRE = 20, GUARD_WAGE = 1;
  const MAX_CAMELS = 60, MAX_GUARDS = 30;
  // at sea a "camel" is one load of hold space: cheaper per load, cheaper to crew, and a ship can be much bigger
  const isSea = s => !!ERA[s.era].sea;
  // a mixed era has caravans and ships at once: each one has a kind of its own
  const isMixed = s => ERA[s.era].kind === 'mixed';
  const hasSea = s => isSea(s) || isMixed(s);
  const carSea = (s, car) => (car && car.kind ? car.kind === 'sea' : isSea(s));
  // caravans keep to the roads and ships to the sea lanes; in a land or sea era every road suits
  const canUse = (s, car, r) => !isMixed(s) || !car || !r || (carSea(s, car) ? isLane(r) : !isLane(r));
  const unitPrice = (s, car) => carSea(s, car) ? 24 : CAMEL_PRICE, fodder = (s, car) => carSea(s, car) ? 0.14 : CAMEL_FODDER, maxUnits = (s, car) => carSea(s, car) ? 160 : MAX_CAMELS, minUnits = (s, car) => carSea(s, car) ? 20 : 4;
  const CARRACKS = ['a Portuguese carrack', 'two Portuguese caravels', "the viceroy's squadron", 'three armed caravels', 'a carrack with a red cross on its sail'];
  const PIRATES = ['the Bawarij of Sind', 'Red Hamid', 'the Orang Laut', 'Abu Yaqub the corsair', 'the sea-wolves of Socotra', 'the Kutch rovers'];
  const RUMOUR_COST = 15, SECOND_CARAVAN = 3000;
  const CHIEFS = ['Arslan the Red', 'One-Eyed Yusuf', 'Qara Bahadur', 'The Widow Altun', 'Black Ilyas', 'Toghrul the Wolf', 'Bilge of the Hills'];
  const RIVAL_COLORS = ['#2f5fb3', '#8d3f8a', '#178f89', '#b5562b'];

  // ---------- random numbers kept in the save, so a reload continues the same world ----------
  function rnd(s) { let a = s.seed = (s.seed + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const rint = (s, n) => Math.floor(rnd(s) * n);
  const pick = (s, a) => a[rint(s, a.length)];
  const gauss = s => { let u = 0, v = 0; while (!u) u = rnd(s); while (!v) v = rnd(s); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  // ---------- the world of one era ----------
  const worlds = {};
  function world(eraId) {
    if (worlds[eraId]) return worlds[eraId];
    const e = ERA[eraId], ids = ERA_CITIES[eraId], set = new Set(ids);
    const cities = {};
    ids.forEach(id => { const b = C[id], o = (e.cities || {})[id] || {}; cities[id] = { id, name: o.name || b.name, size: o.size || b.size, prod: (o.prod || b.prod).slice(), dem: (o.dem || b.dem).slice(), note: o.note || b.note }; });
    const roads = ROADS.filter(r => set.has(r.a) && set.has(r.b)).map(r => Object.assign({}, r, { d: (e.danger || {})[r.a + '-' + r.b] || r.d, rail: (e.rails || {})[r.a + '-' + r.b] || (e.rails || {})[r.b + '-' + r.a] || null }));
    const rmap = {}; roads.forEach(r => { rmap[r.a + '|' + r.b] = r; rmap[r.b + '|' + r.a] = r; });
    const adj = {}; ids.forEach(id => { adj[id] = []; });
    roads.forEach(r => { adj[r.a].push({ to: r.b, r }); adj[r.b].push({ to: r.a, r }); });
    const dist = {}; ids.forEach(a => { dist[a] = {}; ids.forEach(b => { dist[a][b] = a === b ? 0 : Infinity; }); adj[a].forEach(x => { dist[a][x.to] = x.r.days; }); });
    ids.forEach(k => ids.forEach(i => ids.forEach(j => { if (dist[i][k] + dist[k][j] < dist[i][j]) dist[i][j] = dist[i][k] + dist[k][j]; })));
    const goodsAll = new Set(); ids.forEach(id => cities[id].prod.forEach(g => goodsAll.add(g)));
    if (e.paper) goodsAll.add('paper');
    const w = { e, ids, cities, roads, rmap, adj, dist, goods: GOODS.map(g => g.id).filter(g => goodsAll.has(g)) };
    w.eq = {}; ids.forEach(id => { w.eq[id] = {}; w.goods.forEach(g => { w.eq[id][g] = eqPrice(w, id, g); }); });
    w.fair = {}; w.goods.forEach(g => { w.fair[g] = ids.reduce((a, id) => a + w.eq[id][g], 0) / ids.length * 0.8; });
    worlds[eraId] = w;
    return w;
  }
  function makers(w, g, paperOn) {
    const list = w.ids.filter(id => w.cities[id].prod.includes(g));
    if (g === 'paper' && w.e.paper && !list.length) return [w.e.paper.city];
    return paperOn === false && g === 'paper' && w.e.paper ? [] : list;
  }
  // a fair price: cheap where a good is made, dearer the further you carry it, dearer still where it is wanted
  function eqPrice(w, id, g) {
    const m = makers(w, g);
    const d = m.length ? Math.min(...m.map(p => w.dist[id][p])) : 30;
    if (d === 0) return G[g].base * 0.6;
    const dem = w.cities[id].dem.includes(g) || (w.e.paper && g === 'paper' && w.e.paper.dem.includes(id));
    return G[g].base * (dem ? 1.3 : 0.95) * Math.min(1.9, 1 + 0.011 * d);
  }
  // how many loads a bazaar takes before the price moves by about a third
  function depth(s, id, g) {
    const w = world(s.era), c = w.cities[id];
    const k = c.prod.includes(g) ? 40 + 14 * c.size : c.dem.includes(g) ? 18 + 7 * c.size : 12 + 5 * c.size;
    const kind = LUX.has(g) ? 0.7 : BULK.has(g) ? 1.6 : 1;
    return k * 1.2 * kind * (w.e.depth || 1) * (hasMod(s, 'thin') ? 0.7 : 1);
  }

  const hasMod = (s, m) => !!(s.mods && s.mods.includes(m));
  // ---------- the family line: each era's goal leaves an heirloom that helps in every era after ----------
  const HEIRLOOMS = {
    han: { name: "The emperor's bronze horse", text: 'One more guard at the start of every era.' },
    sogd: { name: 'A Sogdian letter-seal', text: 'News in the caravanserai and the harbour costs half.' },
    baghdad: { name: "Yahya the banker's ledger", text: 'Lenders charge half a percent less interest a month.' },
    monsoon: { name: "The old pilot's charts", text: 'You start every era knowing the cities one step further from home.' },
    mongol: { name: "The khan's paiza", text: 'Bandits and pirates attack a tenth less often.' },
    timur: { name: 'A blue tile from the Registan', text: 'Buildings cost a tenth less.' },
    treasure: { name: 'A painting of the qilin', text: 'Your home city counts you as known from the first day.' },
    last: { name: "Grandfather's hidden gold", text: 'A twentieth more coin at the start of every era.' },
    portugal: { name: 'An old cartaz', text: 'Insurance costs a fifth less.' },
    abbas: { name: 'A silk carpet from New Julfa', text: 'Your first caravan or ship starts with 4 more loads of room.' },
    company: { name: 'A Company share certificate', text: 'Pays your house 50 dinars every month.' },
    greatgame: { name: 'A telegraph key', text: 'You start every era knowing the prices in the cities next to home.' },
    suez: { name: 'A canal medal', text: 'Your own journeys are 3% quicker.' },
    railway: { name: "A railwayman's watch", text: 'Agents and captains keep 15% of their profit, not 20%.' }
  };
  const hasHeir = (s, id) => !!(s && s.heir && s.heir.includes(id));
  const daysOf = s => s.days || ERA[s.era].days;
  // dates written for a full era, stretched to a shorter run
  const sday = (s, d) => Math.round(d * daysOf(s) / ERA[s.era].days);
  function starTargets(s) { const t = ERA[s.era].stars, k = hasMod(s, 'short') ? 0.75 : 1; return t.map(x => Math.round(x * k / 100) * 100); }
  // ---------- dates ----------
  function dateOf(s, day) {
    const e = ERA[s.era], d = (day == null ? s.day : day) + 59; // eras begin on 1 March
    const y = Math.floor(d / 365), doy = d % 365;
    const ml = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let m = 0, dd = doy; while (dd >= ml[m]) { dd -= ml[m]; m++; }
    const yr = e.year + y, ys = yr < 0 ? `${-yr} BC` : yr < 1000 ? `AD ${yr}` : String(yr);
    return { day: dd + 1, month: m, year: yr, text: `${dd + 1} ${MONTHS[m]} ${ys}`, short: `${dd + 1} ${MONTHS[m].slice(0, 3)} ${ys}`, winter: m === 11 || m <= 1 };
  }

  // ---------- prices ----------
  function cityOpen(s, id) { const x = s.closed[id]; return !(x && x.until > s.day); }
  // ---------- the telegraph: today's prices from every city on the wire ----------
  function wiresNow(s) { const t = ERA[s.era].telegraph; if (!t) return []; return t.cities.concat((t.add || []).filter(a => s.day >= sday(s, a.day)).map(a => a.city)).filter(id => cityOpen(s, id)); }
  const wireCost = s => (ERA[s.era].telegraph ? ERA[s.era].telegraph.cost : 0);
  function sendWire(s, car) {
    const ws = wiresNow(s); if (!car || !ws.includes(car.at) || s.gold < wireCost(s)) return null;
    s.gold -= wireCost(s); s.stats.wires = (s.stats.wires || 0) + 1;
    ws.forEach(id => { if (id !== car.at) learn(s, id, 'wire'); });
    return ws.filter(id => id !== car.at);
  }
  // ---------- the Company's shares, bought and sold at its posts ----------
  const shareOn = s => !!ERA[s.era].shares;
  const sharePosts = s => (ERA[s.era].shares ? ERA[s.era].shares.posts : []);
  const shareValue = s => (s.shares && s.shares.n ? s.shares.n * (s.sp || 0) * 0.98 : 0);
  const shareQuote = (s, n, side) => Math.round((s.sp || 0) * (side === 'buy' ? 1.02 : 0.98) * n);
  function buyShares(s, car, n) {
    if (!shareOn(s) || !car || !sharePosts(s).includes(car.at) || n <= 0) return false;
    const c = shareQuote(s, n, 'buy'); if (s.gold < c) return false;
    const x = s.shares || (s.shares = { n: 0, cost: 0 }); x.cost = (x.cost * x.n + c) / (x.n + n); x.n += n; s.gold -= c; return c;
  }
  function sellShares(s, car, n) {
    const x = s.shares; if (!shareOn(s) || !car || !sharePosts(s).includes(car.at) || !x || !x.n) return false;
    n = Math.min(n, x.n); const v = shareQuote(s, n, 'sell'), gain = v - x.cost * n;
    s.gold += v; x.n -= n; if (!x.n) x.cost = 0; s.stats.shareGain = (s.stats.shareGain || 0) + gain; taskCheck(s); return v;
  }
  const SHARE_GOOD = ['The return fleet has reached Amsterdam with a rich cargo.', 'The Company has won a new trading treaty.', 'Pepper prices are high in Amsterdam this season.', 'A Company squadron has taken a Portuguese carrack.'];
  const SHARE_BAD = ['Two Company ships were lost in a storm off the Cape.', 'English interlopers are undercutting the Company in Europe.', 'The Company has had to send a costly war fleet.', 'The spice auctions in Amsterdam went badly.'];
  function shareDay(s) {
    const sh = ERA[s.era].shares; if (!sh) return;
    if (!s.sp) s.sp = sh.price;
    let r = sh.vol * gauss(s) - sh.vol * sh.vol / 2;
    const tip = s.flags.tip;
    if (tip && s.day === tip.day) { const up = tip.truth; r += (up ? 1 : -1) * (0.07 + rnd(s) * 0.05); note(s, (up ? pick(s, SHARE_GOOD) : pick(s, SHARE_BAD)) + ` Company shares ${up ? 'rise' : 'fall'} sharply.`, 'news'); delete s.flags.tip; }
    else if (rnd(s) < sh.news) { const good = rnd(s) < 0.5; r += (good ? 1 : -1) * (0.04 + rnd(s) * 0.06); note(s, `${pick(s, good ? SHARE_GOOD : SHARE_BAD)} Company shares ${good ? 'rise' : 'fall'}.`, 'news'); }
    (ERA[s.era].timeline || []).forEach(x => { if (x.share && s.day === sday(s, x.day)) r += x.share; });
    s.sp = Math.max(sh.price * 0.35, s.sp * Math.exp(r));
    if (s.day % 2 === 0) { (s.sph = s.sph || [sh.price]).push(Math.round(s.sp)); if (s.sph.length > 320) s.sph.shift(); }
    sh.div.forEach(d => {
      if (doyNow(s) !== doyOf(d.m, d.d) || !s.shares || !s.shares.n) return;
      const pay = Math.round(s.shares.n * s.sp * d.pct); s.gold += pay; s.stats.shareGain = (s.stats.shareGain || 0) + pay; s.stats.dividends = (s.stats.dividends || 0) + pay;
      note(s, `The Company pays a dividend: ${pay} dinars on your ${s.shares.n} shares.`, 'good');
    });
  }
  // ---------- the treasure fleet: a hundred ships that keep their own course ----------
  function fleetStops(s) { const t = ERA[s.era].treasure; return t ? t.stops.map(([c, a, b]) => [c, sday(s, a), sday(s, b)]) : []; }
  function fleetAt(s, day) { const d = day == null ? s.day : day, st = fleetStops(s).find(x => d >= x[1] && d <= x[2]); return st ? st[0] : null; }
  // where the fleet is: lying at a port, between two ports, or gone home
  function fleetPos(s, day) {
    const st = fleetStops(s), d = day == null ? s.day : day; if (!st.length) return null;
    for (let i = 0; i < st.length; i++) {
      const [c, a, b] = st[i];
      if (d >= a && d <= b) return { at: c, from: a, until: b, next: st[i + 1] ? st[i + 1][0] : null, nextDay: st[i + 1] ? st[i + 1][1] : null, i };
      if (d < a) return i === 0 ? null : { from: st[i - 1][0], to: c, left: st[i - 1][2], arrive: a, p: (d - st[i - 1][2]) / Math.max(1, a - st[i - 1][2]), i };
    }
    return null;
  }
  // the ports the fleet sails past between two stops, for drawing it on the map
  function fleetPath(s, a, b) {
    const w = world(s.era); if (!w.cities[a] || !w.cities[b]) return [a, b];
    const p = [a]; let u = a, guard = 0;
    while (u !== b && guard++ < 20) { const nx = w.adj[u].find(x => Math.abs(x.r.days + w.dist[x.to][b] - w.dist[u][b]) < 1e-6); if (!nx) break; u = nx.to; p.push(u); }
    return p;
  }
  const CHINA_GOODS = ['silk', 'porcelain'], CONTRABAND = ['pepper', 'cinnamon', 'cloves'];
  function paperOn(s) { const e = ERA[s.era]; return !e.paper || s.day >= sday(s, e.paper.day); }
  function goodsNow(s) { const w = world(s.era); return w.goods.filter(g => g !== 'paper' || paperOn(s)); }
  // Russia's cotton famine: dear until news of peace in America, then falling month by month
  function cottonMul(s) { const c = ERA[s.era].cotton; if (!c) return 1; const n = sday(s, c.news); return s.day < n ? c.peak : Math.max(c.low, c.peak - (s.day - n) * c.rate * ERA[s.era].days / daysOf(s)); }
  function eraMul(s, id, g) {
    const e = ERA[s.era]; let m = 1;
    if (e.boom && e.boom.city === id && !world(s.era).cities[id].prod.includes(g)) m *= e.boom.mul;
    if (e.decline && e.decline.cities.includes(id) && e.decline.goods.includes(g)) m *= 1 - e.decline.by * Math.min(1, s.day / daysOf(s));
    if (s.plague[id]) m *= 0.65;
    if (s.flags.sack && id === 'kalah' && (g === 'silk' || g === 'porcelain')) m *= 0.55;
    if (s.flags.zanj && g === 'spices') m *= 1.7;
    // the treasure fleet sells Chinese goods cheap where it lies and buys up everything else
    if (e.treasure) {
      if (fleetAt(s) === id) m *= CHINA_GOODS.includes(g) ? 0.6 : world(s.era).cities[id].prod.includes(g) ? 1.15 : 1.3;
      if (s.flags.ban && CHINA_GOODS.includes(g)) m *= 1.35;
    }
    (e.shifts || []).forEach(x => { if (s.flags[x.flag] && (!x.cities || x.cities.includes(id)) && x.goods.includes(g)) m *= x.mul; });
    if (e.cotton && g === 'cotton') { const f = cottonMul(s); m *= id === 'orenburg' ? f : 1 + (f - 1) * 0.45; }
    // the blockade starves the Red Sea and the Gulf of pepper
    if (e.patrol && (id === 'aden' || id === 'hormuz') && CONTRABAND.includes(g)) m *= s.flags.diu ? 1.5 : 1.2;
    const r = s.rebuild[id]; if (r && r.until > s.day && !world(s.era).cities[id].prod.includes(g)) m *= 1.35;
    return m;
  }
  // the middle price of a good in a city today
  // ---------- festivals: a few weeks a year some cities pay more for festive goods ----------
  const FESTIVALS = [
    { id: 'newyear', name: 'the New Year festival', month: 1, day: 1, len: 15, cities: ['changan', 'dunhuang', 'turfan'], goods: ['jade', 'horses', 'spices', 'wine', 'glass', 'amber'], mul: 1.3 },
    { id: 'navruz', name: 'Navruz', month: 2, day: 21, len: 12, cities: ['samarkand', 'bukhara', 'tashkent', 'ferghana', 'merv', 'khiva', 'rayy', 'tabriz', 'kashgar'], goods: ['silk', 'spices', 'raisins', 'tea', 'carpets', 'saffron', 'porcelain'], mul: 1.3 },
    { id: 'games', name: 'the Hippodrome games', month: 4, day: 10, len: 12, cities: ['constantinople', 'aleppo'], goods: ['horses', 'silk', 'spices', 'musk', 'wine'], mul: 1.35 },
    { id: 'mihrgan', name: 'Mihrgan, the harvest feast', month: 9, day: 2, len: 12, cities: ['rayy', 'tabriz', 'baghdad', 'merv', 'bukhara'], goods: ['silk', 'porcelain', 'jade', 'furs', 'musk', 'lapis', 'amber'], mul: 1.3 }
  ];
  const ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const doyOf = (m, d) => ML.slice(0, m).reduce((a, x) => a + x, 0) + d - 1;
  const doyNow = (s, day) => ((day == null ? s.day : day) + 59) % 365;
  // days from now until the festival starts (0 while it runs)
  function festIn(s, f, day) { const n = doyNow(s, day), st = doyOf(f.month, f.day), dd = (n - st + 365) % 365; return dd < f.len ? 0 : (st - n + 365) % 365; }
  const festOn = (s, f, day) => festIn(s, f, day) === 0;
  function festivalsHere(s) { const w = world(s.era); return FESTIVALS.map(f => Object.assign({}, f, { cities: f.cities.filter(c => w.cities[c]), goods: f.goods.filter(g => w.goods.includes(g)) })).filter(f => f.cities.length && f.goods.length); }
  function festMul(s, id, g) { let k = 1; FESTIVALS.forEach(f => { if (f.cities.includes(id) && f.goods.includes(g) && festOn(s, f)) k *= f.mul; }); return k; }
  function festivalNow(s, id) { return festivalsHere(s).find(f => f.cities.includes(id) && festOn(s, f)) || null; }
  // ---------- seasons on the road ----------
  const PASSES = ['kashgar-ferghana', 'kashgar-samarkand'];
  const isPass = (a, b) => PASSES.includes(a + '-' + b) || PASSES.includes(b + '-' + a);
  const passClosed = (s, a, b) => isPass(a, b) && dateOf(s).winter;
  const summer = s => { const m = dateOf(s).month; return m >= 5 && m <= 7; };
  const FRAGILE = new Set(['porcelain', 'glass', 'wine']);
  // the wind of each sea, month by month: [the bearing it blows toward, its strength]. Winter: the northeast monsoon; summer: the southwest monsoon
  const MONSOON_STR = [0.9, 0.8, 0.55, 0.25, 0.55, 1, 1, 0.85, 0.6, 0.25, 0.6, 0.85];
  const MONSOON_DIR = [225, 225, 225, 225, 45, 45, 45, 45, 45, 45, 225, 225];
  const WIND = {
    arab: MONSOON_DIR.map((d, m) => [d, MONSOON_STR[m]]), africa: MONSOON_DIR.map((d, m) => [d === 225 ? 205 : 25, MONSOON_STR[m]]), bengal: MONSOON_DIR.map((d, m) => [d, MONSOON_STR[m]]),
    scs: [[215, 0.9], [215, 0.8], [215, 0.6], [215, 0.3], [35, 0.55], [35, 0.7], [35, 0.75], [35, 0.75], [35, 0.6], [215, 0.5], [215, 0.8], [215, 0.9]],
    malacca: MONSOON_DIR.map(d => [d, 0.3]), gulf: MONSOON_DIR.map(() => [135, 0.35]),
    java: [[110, 0.7], [110, 0.7], [110, 0.5], [110, 0.3], [290, 0.45], [290, 0.7], [290, 0.8], [290, 0.8], [290, 0.6], [290, 0.35], [110, 0.4], [110, 0.6]],
    red: Array(12).fill(0).map(() => [160, 0.5])
  };
  // chance of a squall on one leg, by month; June and July are the storm season on the open sea
  const STORM = {
    arab: [0.04, 0.04, 0.04, 0.05, 0.1, 0.35, 0.35, 0.2, 0.1, 0.06, 0.06, 0.04], africa: [0.05, 0.05, 0.05, 0.06, 0.08, 0.12, 0.12, 0.1, 0.06, 0.05, 0.05, 0.05],
    bengal: [0.04, 0.04, 0.05, 0.06, 0.12, 0.2, 0.2, 0.2, 0.12, 0.15, 0.15, 0.06], scs: [0.05, 0.05, 0.05, 0.05, 0.06, 0.1, 0.3, 0.3, 0.3, 0.12, 0.06, 0.05],
    malacca: Array(12).fill(0.03), gulf: Array(12).fill(0.03),
    java: [0.07, 0.07, 0.05, 0.04, 0.03, 0.03, 0.03, 0.03, 0.03, 0.04, 0.05, 0.07], red: Array(12).fill(0.03)
  };
  // the storm season of a sea: the months when a squall is likely (one voyage in five or more). You may still sail
  const stormy = (r, m) => !!r && isLane(r) && STORM[r.bs][m] >= 0.2;
  function bearing(a, b) { const A = C[a], B = C[b], k = Math.cos((A.lat + B.lat) / 2 * Math.PI / 180); return (Math.atan2((B.lon - A.lon) * k, B.lat - A.lat) * 180 / Math.PI + 360) % 360; }
  const monthOf = (s, day) => dateOf(s, day).month;
  // how well the wind serves a ship sailing from a to b: 1 right behind, 0 across, -1 dead against
  // a lateen sail runs well with the wind behind or on the beam, and cannot sail much closer than that
  const polar = th => th <= 100 ? 1 - 0.002 * th : Math.max(-1, 0.8 - (th - 100) * 0.045);
  function windFor(r, from, m) { const to = r.a === from ? r.b : r.a, [dir, str] = WIND[r.bs][m], d = Math.abs(((bearing(from, to) - dir) % 360 + 540) % 360 - 180); return str * polar(d); }
  // the wind never closes a lane: it only decides how fast you sail. Against it a ship tacks back and forth and takes
  // two or three times as long; with it behind, a ship flies
  function laneOpenAt() { return true; }
  const AGAINST = 0.4;
  function sailSpeed(r, from, m) { const f = windFor(r, from, m); return r.t === 'sea' ? (f >= 0 ? 0.55 + 0.75 * f : Math.max(AGAINST, 0.55 + 0.15 * f)) : f >= 0 ? 0.6 + 0.5 * f : Math.max(AGAINST, 0.6 + 0.2 * f); }
  function windAt(s, bs, m) { m = m == null ? monthOf(s) : m; const [dir, str] = WIND[bs || 'arab'][m]; return { dir, str, name: str < 0.35 ? 'calm, shifting winds' : dir > 90 && dir < 270 ? 'the northeast monsoon' : 'the southwest monsoon' }; }
  // a lane's year: for each month, how fast you sail it from here, and how stormy it is
  function laneYear(s, a, b) { const r = roadBetween(a, b); if (!isLane(r)) return null; const st = steamOn(s); return MONTHS.map((_, m) => ({ open: true, speed: st ? STEAM_K * (windFor(r, a, m) < -0.3 ? 0.85 : 1) : sailSpeed(r, a, m), storm: STORM[r.bs][m] * (st ? 0.35 : 1), season: !st && stormy(r, m) })); }
  // ---------- steam, canals and railways ----------
  const STEAM_K = 1.6;
  const steamOn = s => !!ERA[s.era].steam;
  function eraRoad(s, a, b) { const w = world(s.era); return (w.rmap && w.rmap[a + '|' + b]) || roadBetween(a, b); }
  const railOpen = (s, r) => !!(r && r.rail && s.day >= sday(s, r.rail.opens || 0));
  const isRailLeg = (s, a, b) => railOpen(s, eraRoad(s, a, b));
  const canalShut = (s, r) => !!(r && r.opens && s.day < sday(s, r.opens));
  // coal for a steamer, by the price at the port it leaves from
  function coalPrice(s, id) { const e = ERA[s.era]; if (!e.coal) return 0; return Math.round((e.coal[id] || 16) * (s.flags.coalDeal ? 0.5 : 1)); }
  function legCosts(s, car, a, b) {
    const r = eraRoad(s, a, b), out = { coal: 0, freight: 0, dues: 0 };
    if (steamOn(s) && isLane(r)) out.coal = Math.round(tripDays(s, a, b, true) * coalPrice(s, a) * (0.5 + car.camels / 120));
    if (railOpen(s, r)) out.freight = Math.round(cargoN(car) * (1 + 0.0025 * km(C[a], C[b])) + car.camels * 0.3);
    if (r && r.dues) out.dues = Math.round(r.dues * car.camels);
    return out;
  }
  // everything a leg costs as you set out on it: border tolls, coal, rail freight, canal dues
  function chargeLeg(s, car, a, b) {
    const paid = payToll(s, car, a, b), c = legCosts(s, car, a, b), tot = c.coal + c.freight + c.dues;
    if (tot) { s.gold -= tot; s.stats.coal = (s.stats.coal || 0) + c.coal; s.stats.freight = (s.stats.freight || 0) + c.freight; s.stats.dues = (s.stats.dues || 0) + c.dues; }
    if (c.freight) s.stats.railLoads = (s.stats.railLoads || 0) + cargoN(car);
    if (c.dues && (!car.mode || car.mode === 'manual')) note(s, `Canal dues at ${world(s.era).cities[a].name}: ${c.dues} dinars.`, '');
    return Object.assign(paid, c);
  }
  // days until the lane from a to b opens (0 if it is open now)
  function laneOpensIn(s, a, b) { const r = roadBetween(a, b); if (!isLane(r)) return 0; return canalShut(s, r) ? sday(s, r.opens) - s.day : 0; }
  function blocked(s, a, b) { if (passClosed(s, a, b)) return true; return canalShut(s, roadBetween(a, b)); }
  const basinOf = id => { const r = ROADS.find(x => isLane(x) && (x.a === id || x.b === id)); return r ? r.bs : 'arab'; };
  function mid(s, id, g) {
    const w = world(s.era), mk = s.mk[id][g], sea = seasonOf(g, dateOf(s).month);
    let p = w.eq[id][g] * mk.m * (mk.w || 1) * mk.sh * sea * eraMul(s, id, g) * festMul(s, id, g);
    if (g === 'paper' && ERA[s.era].paper) {
      if (!paperOn(s)) return 0;
      if (id === ERA[s.era].paper.city) p = Math.min(p, G.paper.base * 0.6 * mk.m * (mk.w || 1) * mk.sh);
    }
    return p;
  }
  // ---------- standing with a city: regular trade earns better prices, a storehouse and free news ----------
  const STANDING = ['Stranger', 'Known', 'Trusted', 'Honoured'], STAND_AT = [0, 20, 50, 80], SPREADS = [0.05, 0.04, 0.03, 0.02];
  function repTier(s, id) { const r = (s.rep && s.rep[id]) || 0; return r >= 80 ? 3 : r >= 50 ? 2 : r >= 20 ? 1 : 0; }
  function gainRep(s, id, x) { if (!s.rep) s.rep = {}; const before = repTier(s, id); s.rep[id] = Math.max(0, Math.min(100, (s.rep[id] || 0) + x)); const after = repTier(s, id); if (after > before) note(s, `${world(s.era).cities[id].name} now counts you as ${STANDING[after].toLowerCase()}.${after === 2 ? ' You may keep a storehouse there.' : after === 3 ? ' Its news is free for you.' : ''}`, 'good'); }
  function quote(s, id, g, n, side, rival) {
    const p0 = mid(s, id, g), D = depth(s, id, g), SPREAD = rival ? 0.05 : SPREADS[repTier(s, id)];
    let total = 0, last = p0;
    for (let i = 0; i < n; i++) {
      last = side === 'buy' ? p0 * (1 + SPREAD) * Math.exp((i + 0.5) / D) : p0 * (1 - SPREAD) * Math.exp(-(i + 0.5) / D);
      total += last;
    }
    const first = side === 'buy' ? p0 * (1 + SPREAD) * Math.exp(0.5 / D) : p0 * (1 - SPREAD) * Math.exp(-0.5 / D);
    return { total, avg: n ? total / n : first, first, last: n ? last : first };
  }
  const askNow = (s, id, g) => quote(s, id, g, 1, 'buy').first;
  const bidNow = (s, id, g) => quote(s, id, g, 1, 'sell').first;
  function push(s, id, g, n) { const mk = s.mk[id][g]; mk.m = Math.min(4, Math.max(0.2, mk.m * Math.exp(n / depth(s, id, g)))); }
  // how cheap or dear today's price is, against the usual price here
  // cheap or dear against the usual price of this good along the whole road
  function tagOf(s, id, g) {
    const r = mid(s, id, g) / (world(s.era).fair[g] / 0.8);
    return r < 0.8 ? 'cheap' : r > 1.22 ? 'dear' : 'fair';
  }

  // ---------- caravans ----------
  const cargoN = car => Object.values(car.cargo).reduce((a, x) => a + x.n, 0);
  const capOf = (s, car) => Math.floor(car.camels * (s && s.up && s.up.saddles ? 1.25 : 1)) - (s && s.flags && s.flags.giraffe && car.id === 0 ? GIRAFFE_ROOM : 0);
  const GIRAFFE_ROOM = 6;
  const free = (car, s) => Math.max(0, capOf(s, car) - cargoN(car));
  function cargoValue(s, car) { const w = world(s.era); return Object.entries(car.cargo).reduce((a, [g, x]) => a + x.n * w.fair[g], 0); }
  const pctRate = r => `${(Math.round(r * 1000) / 10).toString()}%`;
  const rateOf = s => Math.max(0.005, ERA[s.era].rate - (hasHeir(s, 'baghdad') ? 0.005 : 0));
  // wages your men are still waiting for, paid out of the first coin that comes in
  function settleOwed(s) { if (!(s.owed > 0) || s.gold <= 0) return 0; const p = Math.min(s.gold, s.owed); s.gold -= p; s.owed -= p; if (s.owed < 0.5) { s.owed = 0; s.owedSince = 0; } return p; }
  const monthlyCost = s => Math.round(wages(s) * 30 + (s.debt > 0 && !(s.graceUntil > s.day) ? s.debt * rateOf(s) : 0));
  function wages(s) { return s.cars.reduce((a, c) => a + (c.at && hasProp(s, c.at, 'serai') ? 0 : c.camels * fodder(s, c) + c.guards * GUARD_WAGE), 0); }
  function storeValue(s) { const w = world(s.era); let v = 0; Object.values(s.store || {}).forEach(st => Object.entries(st).forEach(([g, x]) => { v += x.n * w.fair[g]; })); return v; }
  function netWorth(s) {
    return s.gold - s.debt - (s.owed || 0) + storeValue(s) + investValue(s) + propValue(s) + shareValue(s) + s.cars.reduce((a, c) => a + cargoValue(s, c) + c.camels * unitPrice(s, c) * 0.6 + (c.id > 0 ? (c.paid || SECOND_CARAVAN) * 0.4 : 0), 0);
  }
  function starsFor(s, nw) { const t = starTargets(s); return nw >= t[2] ? 3 : nw >= t[1] ? 2 : nw >= t[0] ? 1 : 0; }
  const RANKS = [[-1e9, 'Debtor'], [0, 'Peddler'], [2000, 'Trader'], [5000, 'Merchant'], [10000, 'Great merchant'], [20000, 'Prince of the road']];
  const rankOf = nw => RANKS.filter(r => nw >= r[0]).pop()[1];

  function learn(s, id, src) {
    const prices = {}; goodsNow(s).forEach(g => { prices[g] = { bid: bidNow(s, id, g), ask: askNow(s, id, g) }; });
    s.known[id] = { day: s.day, prices, src: src || 'seen' };
    if ((src || 'seen') === 'seen') {
      const h = (s.seen = s.seen || {})[id] = (s.seen[id] || []);
      const row = { d: s.day, p: {} }; goodsNow(s).forEach(g => { row.p[g] = Math.round(prices[g].bid); });
      if (h.length && h[h.length - 1].d === s.day) h[h.length - 1] = row; else h.push(row);
      if (h.length > 14) h.splice(0, h.length - 14);
    }
  }
  function bestKnown(s, g, except) {
    let best = null;
    Object.entries(s.known).forEach(([id, k]) => { if (id === except || !k.prices[g]) return; const v = k.prices[g].bid; if (!best || v > best.bid) best = { id, bid: v, day: k.day, src: k.src }; });
    return best;
  }

  // ---------- buying and selling ----------
  function questLeft(s, id, g) {
    const q = ERA[s.era].quest; if (!q || q.city !== id || q.g !== g) return 0;
    if (s.day > sday(s, q.until) || (q.from && s.day < sday(s, q.from))) return 0;
    return Math.max(0, q.quota - s.questDone);
  }
  // ---------- contracts: deliver a set number of loads to a city by a date, for more than the bazaar pays ----------
  function contractsFor(s, id, g) { return (s.active || []).filter(c => c.to === id && c.g === g).sort((a, b) => a.until - b.until); }
  function contractLeft(s, id, g) { return contractsFor(s, id, g).reduce((a, c) => a + c.n - c.got, 0); }
  function sellQuote(s, id, g, n) {
    let left = n, total = 0, cn = 0;
    contractsFor(s, id, g).forEach(c => { const k = Math.min(left, c.n - c.got); total += k * c.price; cn += k; left -= k; });
    const ql = Math.min(left, questLeft(s, id, g)), q = ERA[s.era].quest; left -= ql; total += ql * (q ? q.price : 0);
    const rest = quote(s, id, g, left, 'sell');
    return { total: total + rest.total, contract: cn, quest: ql, rest, market: left };
  }
  function makeOffers(s, id) {
    const w = world(s.era), out = [], goods = goodsNow(s), want = 2 + (repTier(s, id) >= 1 ? 1 : 0);
    for (let k = 0; k < 14 && out.length < want; k++) {
      const g = pick(s, goods), to = pick(s, w.ids.filter(x => x !== id && cityOpen(s, x)));
      if (!to || w.cities[to].prod.includes(g) || out.some(o => o.g === g || o.to === to)) continue;
      const d = w.dist[id][to]; if (d > 45) continue;
      const n = Math.round((6 + rint(s, 10)) * (1 + w.e.i * 0.12));
      out.push({ id: ++s.cseq, from: id, to, g, n, price: Math.round(w.eq[to][g] * (1.2 + rnd(s) * 0.15)), until: s.day + Math.round(d * 1.6) + 20 });
    }
    s.offers[id] = { day: s.day, list: out };
  }
  function offersAt(s, id) { const o = s.offers[id]; if (!o || s.day - o.day > 30) makeOffers(s, id); return s.offers[id].list; }
  function acceptContract(s, id, cid) {
    if (s.active.length >= 3) return false;
    const list = offersAt(s, id), i = list.findIndex(c => c.id === cid); if (i < 0) return false;
    const c = list.splice(i, 1)[0]; c.got = 0; s.active.push(c); reveal(s, c.to); return c;
  }
  function deliver(s, id, g, n) {
    let left = n;
    contractsFor(s, id, g).forEach(c => {
      const k = Math.min(left, c.n - c.got); if (k <= 0) return; c.got += k; left -= k;
      if (c.got >= c.n) {
        s.active = s.active.filter(x => x !== c); s.stats.contracts++;
        gainRep(s, c.to, 12); gainRep(s, c.from, 8);
        note(s, `Contract done: ${c.n} loads of ${G[c.g].name.toLowerCase()} delivered to ${world(s.era).cities[c.to].name}.`, 'good');
      }
    });
  }
  function expireContracts(s) {
    s.active.slice().forEach(c => {
      if (s.day <= c.until) return;
      const fine = c.fine != null ? c.fine : Math.round(c.price * (c.n - c.got) * 0.15);
      s.active = s.active.filter(x => x !== c); s.gold -= fine; gainRep(s, c.from, -20);
      note(s, `You missed a contract: ${c.n - c.got} loads of ${G[c.g].name.toLowerCase()} for ${world(s.era).cities[c.to].name}. Fine: ${fine} dinars, and ${world(s.era).cities[c.from].name} trusts you less.`, 'bad');
    });
  }
  function buy(s, car, g, n) {
    n = Math.min(n, free(car, s)); if (n <= 0 || !car.at || !cityOpen(s, car.at)) return false;
    const q = quote(s, car.at, g, n, 'buy');
    if (q.total > s.gold + 1e-6) return false;
    s.gold -= q.total; push(s, car.at, g, n);
    const x = car.cargo[g] || (car.cargo[g] = { n: 0, cost: 0 });
    x.cost = (x.cost * x.n + q.total) / (x.n + n); x.n += n;
    if (car.at === 'changan') x.cn = Math.min(x.n, (x.cn || 0) + n);
    s.stats.bought += q.total; gainRep(s, car.at, n * 0.3);
    return q.total;
  }
  function sell(s, car, g, n) {
    const x = car.cargo[g]; if (!x || !car.at || !cityOpen(s, car.at)) return false;
    n = Math.min(n, x.n); if (n <= 0) return false;
    const q = sellQuote(s, car.at, g, n);
    s.gold += q.total; s.questDone += q.quest; push(s, car.at, g, -q.market);
    // loads from Chang'an: sold first in Constantinople, last anywhere else
    const cn = Math.min(x.cn || 0, x.n), t = taskOf(s);
    if (t && t.onSell && !s.taskDone && !s.free) { const k = t.onSell(s, car, g, n, x, cn); if (k > 0) s.tc = (s.tc || 0) + k; }
    if (cn) x.cn = car.at === 'constantinople' ? cn - Math.min(n, cn) : Math.max(0, cn - Math.max(0, n - (x.n - cn)));
    if ((!car.mode || car.mode === 'manual') && q.market >= 6) s.rivals.forEach((r, ri) => { if (!r.gone && r.at === car.at && !r.trip) moodShift(s, ri, -4, 'you flooded his bazaar'); });
    if (q.contract) deliver(s, car.at, g, q.contract);
    s.stats.profit += q.total - x.cost * n; s.stats.sold += q.total; s.stats.biggest = Math.max(s.stats.biggest || 0, q.total);
    const paidMen = settleOwed(s); if (paidMen && (!car.mode || car.mode === 'manual')) note(s, `Your men took ${Math.round(paidMen)} in owed wages from the sale.${s.owed ? ` They are still owed ${Math.round(s.owed)}.` : ''}`, '');
    gainRep(s, car.at, n * 0.35);
    x.n -= n; if (!x.n) delete car.cargo[g];
    if (q.quest && questLeft(s, car.at, g) === 0) note(s, `The quest is done: all ${ERA[s.era].quest.quota} loads delivered.`, 'good');
    taskCheck(s);
    return q.total;
  }
  function drop(s, car, n) { // when camels are lost, the cheapest loads are left behind
    while (n > 0 && cargoN(car) > 0) {
      const w = world(s.era), g = Object.keys(car.cargo).sort((a, b) => w.fair[a] - w.fair[b])[0];
      const k = Math.min(n, car.cargo[g].n); car.cargo[g].n -= k; n -= k; if (!car.cargo[g].n) delete car.cargo[g];
    }
  }
  function loseShare(s, car, share, robbed) { // bandits take the most valuable loads first
    const w = world(s.era); let want = cargoValue(s, car) * share, taken = 0;
    if (robbed) { s.stats.robbed += want; if (car.trip && car.trip.insured) { const pay = Math.round(want * 0.8); s.gold += pay; s.stats.insured = (s.stats.insured || 0) + pay; note(s, `Your insurers paid ${pay} dinars for the stolen goods.`, 'good'); } }
    const order = Object.keys(car.cargo).sort((a, b) => w.fair[b] - w.fair[a]);
    for (const g of order) { while (want > 0 && car.cargo[g] && car.cargo[g].n > 0) { car.cargo[g].n--; taken++; want -= w.fair[g]; } if (car.cargo[g] && !car.cargo[g].n) delete car.cargo[g]; }
    return taken;
  }

  // the Portuguese take a share of certain goods, whatever else is aboard
  function loseGoods(s, car, goods, share) {
    let taken = 0;
    goods.forEach(g => { const x = car.cargo[g]; if (!x) return; const k = Math.ceil(x.n * share); x.n -= k; taken += k; if (!x.n) delete car.cargo[g]; });
    const w = world(s.era), v = taken * (w.fair.pepper || 50); s.stats.robbed += v;
    if (car.trip && car.trip.insured) { const pay = Math.round(v * 0.8); s.gold += pay; s.stats.insured = (s.stats.insured || 0) + pay; note(s, `Your insurers paid ${pay} dinars for the seized goods.`, 'good'); }
    return taken;
  }
  // ---------- insurance: pay before you leave, get most of a robbery back ----------
  function insurancePrice(s, car, to, mode) {
    const p = planTrip(s, car, to, mode); if (!p) return 0;
    const v = cargoValue(s, car); if (v < 100) return 0;
    return Math.round(v * (0.012 + p.risk * 0.45) * (hasHeir(s, 'portugal') ? 0.8 : 1) / 5) * 5;
  }
  // ---------- investments: put coin into another merchant's caravan ----------
  const PARTNERS = ['Farrukh the Sogdian', 'Ibrahim of Merv', 'Old Batu', 'Yusuf the Bukharan', 'Chen Liang', 'Davud of Tabriz', 'Rustam the Khwarazmian', 'Nadira the widow', 'Isaac of Aleppo', 'Temur the younger'];
  function makeInvest(s, id) {
    const w = world(s.era), out = [], k = 1 + w.e.i * 0.4;
    for (let i = 0; i < 2; i++) {
      const risk = 0.08 + rnd(s) * 0.25, ret = 0.15 + risk * 0.9 + rnd(s) * 0.12;
      const dest = pick(s, w.ids.filter(x => x !== id));
      out.push({ id: ++s.cseq, who: pick(s, PARTNERS), dest, amt: Math.round((400 + rint(s, 4) * 300) * k / 50) * 50, days: 50 + rint(s, 80), ret: Math.round(ret * 100) / 100, risk: Math.round(risk * 100) / 100 });
    }
    s.offersInv[id] = { day: s.day, list: out };
  }
  function investOffers(s, id) { const o = s.offersInv[id]; if (!o || s.day - o.day > 40) makeInvest(s, id); return s.offersInv[id].list; }
  function invest(s, id, oid) {
    if (s.investments.length >= 3) return false;
    const list = investOffers(s, id), i = list.findIndex(o => o.id === oid); if (i < 0) return false;
    const o = list[i]; if (s.gold < o.amt) return false;
    s.gold -= o.amt; list.splice(i, 1); s.investments.push(Object.assign({}, o, { due: s.day + o.days, from: id }));
    return true;
  }
  function investDay(s) {
    s.investments = (s.investments || []).filter(o => {
      if (s.day < o.due) return true;
      if (rnd(s) < o.risk) { note(s, `Bad news: ${o.who}'s caravan to ${cn(s, o.dest)} was lost. Your ${o.amt} dinars are gone.`, 'bad'); s.stats.invLost = (s.stats.invLost || 0) + o.amt; }
      else { const back = Math.round(o.amt * (1 + o.ret)); s.gold += back; s.stats.invGain = (s.stats.invGain || 0) + back - o.amt; note(s, `${o.who} is back from ${cn(s, o.dest)}. Your share: ${back} dinars for the ${o.amt} you put in.`, 'good'); }
      return false;
    });
  }
  const investValue = s => (s.investments || []).reduce((a, o) => a + o.amt * (1 - o.risk) * (1 + o.ret * Math.min(1, (s.day - (o.due - o.days)) / o.days)), 0);
  // ---------- storehouses ----------
  const canStore = (s, id) => id === ERA[s.era].home || repTier(s, id) >= 2 || (s.props || []).some(p => p.city === id);
  function storeGoods(s, car, g, n) {
    const x = car.cargo[g]; if (!x || !car.at || !canStore(s, car.at)) return false; n = Math.min(n, x.n); if (n <= 0) return false;
    const st = (s.store[car.at] = s.store[car.at] || {}), y = st[g] || (st[g] = { n: 0, cost: 0 });
    y.cost = (y.cost * y.n + x.cost * n) / (y.n + n); y.n += n; x.n -= n; if (!x.n) delete car.cargo[g]; return true;
  }
  function fetchGoods(s, car, g, n) {
    const st = s.store[car.at], y = st && st[g]; if (!y || !car.at) return false; n = Math.min(n, y.n, free(car, s)); if (n <= 0) return false;
    const x = car.cargo[g] || (car.cargo[g] = { n: 0, cost: 0 }); x.cost = (x.cost * x.n + y.cost * n) / (x.n + n); x.n += n; y.n -= n; if (!y.n) delete st[g]; return true;
  }
  // ---------- upgrades for the whole house ----------
  const UPGRADES = {
    scouts: { name: 'Scouts', cost: 500, text: 'Riders who go ahead of the caravan. A third fewer bandit attacks.' },
    saddles: { name: 'Big saddlebags', cost: 700, text: 'Every camel carries a quarter more.' },
    swift: { name: 'Swift camels', cost: 900, text: 'Bactrian crossbreeds: every road takes 15% fewer days.' },
    crates: { name: 'Straw and crates', cost: 400, text: 'Porcelain, glass and wine rarely break on mountain passes.' }
  };
  const upCost = (s, k) => Math.round(UPGRADES[k].cost * (1 + 0.35 * ERA[s.era].i) / 10) * 10;
  function buyUpgrade(s, k) { const c = upCost(s, k); if (s.up[k] || s.gold < c) return false; s.gold -= c; s.up[k] = 1; note(s, `Your house now has ${UPGRADES[k].name.toLowerCase()}.`, 'good'); return true; }
  // ---------- town services ----------
  const camelPrice = (s, id, car) => Math.round(unitPrice(s, car || (s.cars.find(c => c.at === id) || s.cars[0])) * (['ferghana', 'merv', 'khiva', 'turfan', 'tashkent', 'sohar', 'quilon', 'cambay'].includes(id) ? 0.8 : 1) * (0.92 + 0.16 * s.camelM[id]));
  function buyCamels(s, car, n) { n = Math.min(n, maxUnits(s, car) - car.camels); const p = camelPrice(s, car.at, car) * n; if (n <= 0 || s.gold < p) return false; s.gold -= p; car.camels += n; return p; }
  function sellCamels(s, car, n) { n = Math.min(n, car.camels - minUnits(s, car)); while (n > 0 && capOf(s, { camels: car.camels - n, id: car.id }) < cargoN(car)) n--; if (n <= 0) return false; s.gold += Math.round(camelPrice(s, car.at, car) * 0.7) * n; car.camels -= n; return true; }
  function hireGuards(s, car, n) { n = Math.min(n, MAX_GUARDS - car.guards); if (n <= 0 || s.gold < GUARD_HIRE * n) return false; s.gold -= GUARD_HIRE * n; car.guards += n; return true; }
  function dismissGuards(s, car, n) { n = Math.min(n, car.guards); if (n <= 0) return false; car.guards -= n; return true; }
  const atHome = (s, car) => car.at === ERA[s.era].home;
  // the moneylender has agents in every city for repayments; new loans only at home or where you are trusted
  const canBorrow = (s, id) => id === ERA[s.era].home || repTier(s, id) >= 2;
  function borrowLimit(s) { return Math.max(0, Math.floor((Math.max(0, netWorth(s) + s.debt) * (s.flags.goodName ? 2.2 : 1.5) - s.debt) / 100) * 100); }
  function repay(s, n) { n = Math.min(n, s.debt, s.gold); if (n <= 0) return false; s.gold -= n; s.debt -= n; if (s.debt < 0.5) { s.debt = 0; if (!s.flags.goodName) { s.flags.goodName = 1; note(s, `You owe ${ERA[s.era].lender} nothing now. He bows low and offers you a larger line of credit.`, 'good'); } } return true; }
  function borrow(s, n) { n = Math.min(n, borrowLimit(s)); if (n <= 0) return false; s.gold += n; s.debt += n; return true; }
  function buyRumour(s, car) {
    const cost = rumourCost(s, car.at);
    if (s.gold < cost || !car.at) return null;
    s.gold -= cost;
    return makeRumour(s, car.at, 'rumour');
  }
  function rumourCost(s, id) { return repTier(s, id) >= 3 || hasProp(s, id, 'serai') || (s.flags.monk && id === 'khotan') ? 0 : hasHeir(s, 'sogd') ? Math.round(RUMOUR_COST / 2) : RUMOUR_COST; }
  function makeRumour(s, from, src) {
    const w = world(s.era), others = w.ids.filter(id => id !== from && cityOpen(s, id));
    if (!others.length) return null;
    // prefer real news: a shortage or a glut somewhere
    const shocks = []; others.forEach(id => goodsNow(s).forEach(g => { const sh = s.mk[id][g].sh; if (sh > 1.3 || sh < 0.75) shocks.push({ id, g, sh }); }));
    let id, g;
    if (shocks.length && rnd(s) < 0.7) { const x = pick(s, shocks); id = x.id; g = x.g; } else { id = pick(s, others); g = pick(s, goodsNow(s)); }
    const truth = bidNow(s, id, g), lie = src === 'rumour' && rnd(s) < 0.2;
    const shown = truth * (lie ? (rnd(s) < 0.5 ? 0.65 : 1.45) : 0.96 + rnd(s) * 0.08);
    const k = s.known[id] && s.known[id].day >= s.day - 3 ? s.known[id] : { day: s.day, prices: {}, src };
    if (k.src === 'seen' && k.day === s.day) return { id, g, bid: shown, src, lie };
    k.prices = Object.assign({}, k.prices, { [g]: { bid: shown, ask: shown * 1.1 } }); k.day = s.day; k.src = src;
    s.known[id] = k;
    const word = shown > w.eq[id][g] * 1.25 ? 'pays well for' : shown < w.eq[id][g] * 0.8 ? 'is full of cheap' : 'buys';
    const fresh = reveal(s, id);
    const r = { id, g, bid: shown, src, lie, text: `${fresh ? 'A place you have not seen: ' : ''}${w.cities[id].name} ${word} ${G[g].name.toLowerCase()}: about ${Math.round(shown)} a load.` };
    s.rumours.unshift({ day: s.day, text: r.text, src }); s.rumours.length = Math.min(s.rumours.length, 12);
    return r;
  }
  function buyCartaz(s, car) {
    const c = ERA[s.era].cartaz; if (!c || s.cartaz === true || !car || car.at !== c.city || s.gold < c.cost) return false;
    s.gold -= c.cost; s.cartaz = true; note(s, 'You carry a Portuguese cartaz now. Their patrols will let your ship pass, but they will still take any pepper and spices they find.', 'good'); return true;
  }
  function buyPaiza(s) { const p = ERA[s.era].paiza; if (!p || s.paiza || s.gold < p.cost) return false; s.gold -= p.cost; s.paiza = true; note(s, 'You carry a paiza now: no tolls at the khanate borders, and bandits think twice.', 'good'); return true; }
  // ---------- the map grows as you travel ----------
  const mapped = (s, id) => !s.mapped || s.mapped[id] != null;
  function reveal(s, id) { if (!s.mapped || s.mapped[id] != null || !world(s.era).cities[id]) return false; s.mapped[id] = s.day; s.newMapped = (s.newMapped || []).concat(id); return true; }
  function revealNear(s, id, hops) {
    const w = world(s.era); let front = [id], got = [];
    if (reveal(s, id)) got.push(id);
    for (let h = 0; h < hops; h++) { const nx = []; front.forEach(a => w.adj[a].forEach(e => { if (reveal(s, e.to)) got.push(e.to); nx.push(e.to); })); front = nx; }
    return got;
  }
  const mapCost = s => Math.round(120 * (1 + 0.3 * ERA[s.era].i) / 10) * 10;
  function canBuyMap(s, id) { const w = world(s.era); return !!s.mapped && w.adj[id].some(e => !mapped(s, e.to) || w.adj[e.to].some(f => !mapped(s, f.to))); }
  function buyMap(s, car) {
    if (!car.at || !canBuyMap(s, car.at) || s.gold < mapCost(s)) return false;
    s.gold -= mapCost(s); const got = revealNear(s, car.at, 2);
    note(s, got.length ? `A guide draws you the roads to ${got.map(id => cn(s, id)).join(', ')}.` : 'The guide knows nothing you do not.', got.length ? 'good' : '');
    return got;
  }
  // ---------- rivals remember how you treat them ----------
  const giftCost = s => Math.round(150 * (1 + 0.3 * ERA[s.era].i) / 10) * 10;
  const moodOf = r => r.mood || 0;
  const moodWord = m => m >= 35 ? 'friend' : m >= 10 ? 'warm' : m <= -35 ? 'enemy' : m <= -10 ? 'cold' : 'neutral';
  function moodShift(s, ri, d, why) {
    const r = s.rivals[ri]; if (!r || r.gone) return;
    const before = moodWord(moodOf(r)); r.mood = Math.max(-100, Math.min(100, moodOf(r) + d));
    const after = moodWord(r.mood);
    if (after !== before && (after === 'enemy' || after === 'friend')) note(s, after === 'enemy' ? `${r.name} now counts you as an enemy${why ? ' (' + why + ')' : ''}. Expect trouble.` : `${r.name} now counts you as a friend. He will share news and stay off your roads.`, after === 'enemy' ? 'bad' : 'good', ri);
  }
  function sendGift(s, ri) {
    const r = s.rivals[ri], c = giftCost(s); if (!r || r.gone || s.gold < c || (r.gift || -99) > s.day - 30) return false;
    s.gold -= c; r.gift = s.day; moodShift(s, ri, 15); note(s, `You send ${r.name} a gift of fine cloth and sweets.`, '', ri); return true;
  }
  const buyoutPrice = (s, r) => Math.max(1500, Math.round(rivalWorth(s, r) * 0.9 / 50) * 50);
  function canBuyOut(s, ri) { const r = s.rivals[ri]; return !!r && !r.gone && s.day >= daysOf(s) * 0.25 && netWorth(s) >= 2 * rivalWorth(s, r) && s.gold >= buyoutPrice(s, r); }
  function buyOut(s, ri) {
    if (!canBuyOut(s, ri)) return false;
    const r = s.rivals[ri], price = buyoutPrice(s, r), at = r.at || (r.trip && r.trip.to) || ERA[s.era].home;
    s.gold -= price; r.gone = true; r.trip = null; r.cargo = {};
    if (s.partner && s.partner.ri === ri) s.partner = null;
    s.races = (s.races || []).filter(x => x.ri !== ri);
    const id = Math.max(...s.cars.map(c => c.id)) + 1, car = newCar(id, r.name.split(' ').slice(-1)[0], at, Math.min(30, Math.max(10, r.cap)), 3, 'auto');
    car.paid = price * 0.5; s.cars.push(car);
    gainRep(s, at, 10); s.stats.buyouts = (s.stats.buyouts || 0) + 1;
    note(s, `You buy the house of ${r.name} for ${price} dinars. His caravan now trades for you.`, 'good', ri);
    return car;
  }
  // ---------- more caravans: agents you hire at home or at your own caravanserais ----------
  const CAR_CAP = { han: 2, sogd: 3, baghdad: 4, mongol: 4, timur: 4, last: 4, abbas: 5 };
  const AGENT_NAMES = ['Bahram', 'Sanjar', 'Javad', 'Kamal', 'Nasir', 'Anvar'];
  const carCap = s => CAR_CAP[s.era] || 4;
  function caravanCost(s) { const n = s.cars.filter(c => c.id > 0).length; return Math.round(SECOND_CARAVAN * (0.7 + 0.15 * ERA[s.era].i) * (1 + 0.5 * n) / 50) * 50; }
  const isPort = id => !!(C[id] && C[id].sea);
  const hasRoad = (s, id) => world(s.era).adj[id].some(x => !isLane(x.r));
  const hireHere = (s, id) => !!id && cityOpen(s, id) && (id === ERA[s.era].home || hasProp(s, id, 'serai') || (isMixed(s) && ERA[s.era].ship && id === ERA[s.era].ship.at));
  // what you may hire here: in a mixed era ships in ports, caravans where a road starts
  function hireKinds(s, id) { if (!isMixed(s)) return [isSea(s) ? 'sea' : 'land']; const k = []; if (hasRoad(s, id)) k.push('land'); if (isPort(id)) k.push('sea'); return k; }
  function canHire(s, id, kind) { return hireHere(s, id) && s.cars.length < carCap(s) && s.gold >= caravanCost(s) && (!kind || hireKinds(s, id).includes(kind)); }
  function hireCaravan(s, at, kind) {
    at = at || ERA[s.era].home; kind = kind || hireKinds(s, at)[0];
    if (!canHire(s, at, kind)) return false;
    const cost = caravanCost(s), id = Math.max(...s.cars.map(c => c.id)) + 1, sea = kind === 'sea';
    s.gold -= cost;
    const car = newCar(id, AGENT_NAMES[(id - 1) % AGENT_NAMES.length], at, sea ? 30 : 10, 2, 'auto', kind);
    car.paid = cost;
    s.cars.push(car); note(s, `${car.name} ${sea ? 'takes command of a new ship' : 'leads a new caravan'} for your house from ${world(s.era).cities[at].name}.`, 'good');
    return car;
  }
  const hireSecond = s => hireCaravan(s, ERA[s.era].home);
  // let an agent go: he sells his load and camels where he stands
  function disband(s, car) {
    if (!car || car.id === 0 || !car.at || s.pending.some(p => p.car === car.id)) return false;
    const before = s.gold;
    Object.keys(car.cargo).forEach(g => sell(s, car, g, car.cargo[g].n));
    s.gold += Math.round(camelPrice(s, car.at, car) * 0.7) * car.camels;
    s.cars = s.cars.filter(c => c !== car);
    note(s, `${car.name} sells his camels in ${world(s.era).cities[car.at].name} and leaves your service.`, '');
    return Math.round(s.gold - before);
  }
  // ---------- the agent: a second caravan that trades on its own, with what your house knows ----------
  const AGENT_FEE = 0.2, feeOf = s => (hasHeir(s, 'railway') ? 0.15 : AGENT_FEE);
  function agentGuess(s, to, g) { const k = s.known[to]; if (k && k.prices[g] && s.day - k.day < 70) return k.prices[g].bid * (s.day - k.day > 30 ? 0.93 : 1); return world(s.era).eq[to][g] * 0.78; }
  function nextRouteStop(car) { const r = car.route, i = r.indexOf(car.at); return r[(i + 1) % r.length]; }
  function agentPlan(s, car) {
    const w = world(s.era), here = car.at; let best = null;
    const route = car.mode === 'route' && car.route && car.route.length >= 2;
    const targets = route ? [car.route.includes(here) ? nextRouteStop(car) : car.route[0]] : w.ids.filter(id => id !== here && cityOpen(s, id) && mapped(s, id) && w.dist[here][id] <= (carSea(s, car) ? 90 : 35));
    const budget = Math.max(0, Math.min(s.gold - 150, s.gold * (car.budget || 0.5)));
    const day = car.camels * fodder(s, car) + car.guards * GUARD_WAGE;
    targets.forEach(to => {
      if (!to || to === here) return;
      const p = planTrip(s, car, to, 'safe'); if (!p) return;
      // loads your other caravans are already taking there
      const inc = {}; s.cars.forEach(c => { if (c !== car && c.trip && (c.trip.dest || c.trip.to) === to) Object.entries(c.cargo).forEach(([g, x]) => { inc[g] = (inc[g] || 0) + x.n; }); });
      let cash = budget, room = free(car, s), profit = 0; const buys = {};
      // what he carries already: worth more in some bazaars than here
      Object.entries(car.cargo).forEach(([g, x]) => { const eb = agentGuess(s, to, g), D = depth(s, to, g), b0 = bidNow(s, here, g); let gain = 0; for (let i = 0; i < x.n; i++) gain += eb * Math.exp(-((inc[g] || 0) + i + 0.5) / D) - b0 * Math.exp(-(i + 0.5) / depth(s, here, g)); profit += Math.max(0, gain) * (1 - AGENT_FEE); inc[g] = (inc[g] || 0) + x.n; });
      for (let step = 0; step < 4 && room > 0 && cash > 0; step++) {
        let bg = null;
        goodsNow(s).forEach(g => {
          const have = buys[g] || 0, eb = agentGuess(s, to, g), D = depth(s, to, g), off = inc[g] || 0;
          for (const n of [3, 6, 10, 15, 22, 30]) {
            if (n > room) break;
            const cost = quote(s, here, g, have + n, 'buy').total - quote(s, here, g, have, 'buy').total; if (cost > cash) break;
            let rev = 0; for (let i = have; i < have + n; i++) rev += eb * Math.exp(-(off + i + 0.5) / D);
            const pr = (rev - cost) * (1 - feeOf(s)) - cost * p.risk * 0.3;
            if (pr > 0 && (!bg || pr > bg.pr)) bg = { g, n, pr, cost };
          }
        });
        if (!bg) break;
        buys[bg.g] = (buys[bg.g] || 0) + bg.n; room -= bg.n; cash -= bg.cost; profit += bg.pr;
      }
      const v = (profit - p.days * day) / (p.days + 1);
      if (!best || v > best.v) best = { to, buys, v, p };
    });
    return best;
  }
  function agentNote(s, car, text, kind) { car.log = car.log || []; car.log.unshift({ day: s.day, text }); if (car.log.length > 8) car.log.length = 8; note(s, `${car.name || "Caravan " + (car.id + 1)}: ${text}`, kind || "agent"); }
  function agentAct(s, car) {
    const w = world(s.era), here = car.at; if (!cityOpen(s, here)) { car.waitUntil = s.day + 3; return; }
    // sell what is worth selling here
    let sold = [], gain = 0;
    Object.entries(car.cargo).forEach(([g, x]) => {
      let elsewhere = 0; w.ids.forEach(to => { if (to !== here && w.dist[here][to] <= 35) elsewhere = Math.max(elsewhere, agentGuess(s, to, g) * Math.max(0.5, 0.95 - w.dist[here][to] * 0.012)); });
      const D = depth(s, here, g), b0 = bidNow(s, here, g), thr = (x.age || 0) >= 2 ? x.cost * 0.9 : Math.max(x.cost * 1.03, elsewhere * 0.9);
      let n = 0; while (n < x.n && (b0 * Math.exp(-(n + 0.5) / D) > thr || contractLeft(s, here, g) > n)) n++;
      if (n) {
        const cost = x.cost, before = s.gold; sell(s, car, g, n);
        const pr = s.gold - before - cost * n, fee = pr > 0 ? Math.round(pr * feeOf(s)) : 0;
        s.gold -= fee; s.stats.agentFee = (s.stats.agentFee || 0) + fee; gain += pr - fee; sold.push(`${n} ${G[g].name.toLowerCase()}`);
      }
      if (car.cargo[g]) car.cargo[g].age = (car.cargo[g].age || 0) + 1;
    });
    car.earned = (car.earned || 0) + gain; s.stats.agentProfit = (s.stats.agentProfit || 0) + gain;
    // load what your workshop here has made
    const ws = propAt(s, here, 'workshop'), st = s.store[here];
    let picked = '';
    if (ws && st && st[ws.good] && free(car, s) > 0) { const n = Math.min(st[ws.good].n, free(car, s)); fetchGoods(s, car, ws.good, n); picked = `loaded ${n} ${G[ws.good].name.toLowerCase()} from your workshop; `; }
    // buy for the next leg and set off
    const plan = agentPlan(s, car);
    if (!plan) { car.waitUntil = s.day + 4; if (sold.length) agentNote(s, car, `sold ${sold.join(', ')} in ${cn(s, here)} (${gain >= 0 ? '+' : ''}${Math.round(gain)}) and waits for better prices.`); return; }
    Object.entries(plan.buys).forEach(([g, n]) => buy(s, car, g, n));
    const want = Math.max(2, Math.min(15, Math.round(cargoValue(s, car) / 500)));
    if (car.guards < want) hireGuards(s, car, Math.min(want - car.guards, Math.floor(Math.max(0, s.gold - 200) / GUARD_HIRE)));
    const goods = Object.entries(car.cargo).map(([g, x]) => `${x.n} ${G[g].name.toLowerCase()}`);
    if (!depart(s, car, plan.to, 'safe')) { car.waitUntil = s.day + 3; return; }
    agentNote(s, car, `${sold.length ? `sold ${sold.join(', ')} in ${cn(s, here)} (${gain >= 0 ? '+' : ''}${Math.round(gain)}); ` : ''}${picked}now heading to ${cn(s, plan.to)}${goods.length ? ` with ${goods.join(', ')}` : ' to look for trade'}.`);
  }
  // an agent answers its own troubles on the road
  function agentEvents(s, car) {
    s.pending.filter(p => p.car === car.id && p.type !== 'story').forEach(p => {
      const x = p.g && car.cargo[p.g];
      const c = p.type === 'bandits' ? (p.win >= 0.55 ? 'fight' : 'pay') : p.type === 'trader' ? (x && p.price >= x.cost * 1.12 ? 'sell' : 'no') : p.type === 'squall' ? (car.trip && car.trip.insured ? 'ride' : 'throw') : p.type === 'patrol' ? (p.escape >= 0.5 ? 'run' : 'yield') : 'ok';
      // his own report replaces the usual "you" message
      const f0 = s.fresh.length, l0 = s.log[0];
      const out = resolve(s, p.id, c);
      const added = s.fresh.splice(f0); if (added.length) s.log = s.log.filter(x => !added.includes(x));
      if (l0 && !s.log.includes(l0)) s.log.unshift(l0);
      if (p.type === 'bandits') agentNote(s, car, c === 'fight' ? (out.win ? `beat off ${p.chief}'s riders and took ${out.loot} dinars.` : `was beaten by ${p.chief}'s riders and lost ${out.lost || 0} loads.`) : `paid ${p.chief}'s riders ${out.lost ? out.lost + ' loads' : out.coin + ' dinars'} to pass.`, c === 'fight' && out.win ? 'good' : 'bad');
    });
  }
  function setAgent(s, car, mode, route, budget) {
    if (!car || car.id === 0) return false;
    car.mode = mode; if (route) car.route = route.filter(id => world(s.era).cities[id]); if (budget) car.budget = budget;
    if (mode !== 'manual' && car.at) car.waitUntil = 0;
    return true;
  }
  // ---------- buildings that earn while you travel ----------
  const PROPS = {
    serai: { name: 'Caravanserai', cost: 1600, text: 'Rooms and stables for passing caravans. Earns rent every month. Your own caravans stay here for free, news is free, and you can hire new caravans here.' },
    workshop: { name: 'Workshop', cost: 0, text: 'Makes goods this city is known for. Every month new loads wait in your storehouse here. Your agents collect them when they pass.' },
    shop: { name: 'Shop', cost: 1000, text: 'A stall in the bazaar. Sells what you leave in your storehouse here, a few loads a day, when the price is at least 10% over what you paid. Also earns a little rent.' }
  };
  const PROP_WORTH = 0.6, MAX_LVL = 3;
  const eraK = s => 1 + 0.3 * ERA[s.era].i;
  const hasProp = (s, id, kind) => (s.props || []).some(p => p.city === id && p.kind === kind);
  const propAt = (s, id, kind) => (s.props || []).find(p => p.city === id && p.kind === kind) || null;
  const propValue = s => (s.props || []).reduce((a, p) => a + p.paid * PROP_WORTH, 0);
  const wsLoads = (s, g) => Math.max(3, Math.round(160 / world(s.era).fair[g]));
  function propBase(s, kind, good) {
    if (kind === 'workshop') return Math.round(wsLoads(s, good) * world(s.era).fair[good] * 15 * (1 + 0.15 * ERA[s.era].i) * (ERA[s.era].propK || 1) / 10) * 10;
    return Math.round(PROPS[kind].cost * eraK(s) * (ERA[s.era].propK || 1) / 10) * 10;
  }
  // the price of the next level (level 1 to build it)
  const propCost = (s, kind, good, lvl) => Math.round(propBase(s, kind, good) * (1 + 0.25 * (lvl || 0)) * (hasHeir(s, 'timur') ? 0.9 : 1) / 10) * 10;
  const canBuildAt = (s, id) => !!id && cityOpen(s, id) && (id === ERA[s.era].home || repTier(s, id) >= 1);
  // rent a month, before sieges and sickness
  function propRent(s, p) {
    const w = world(s.era), c = w.cities[p.city], e = ERA[s.era], base = propBase(s, p.kind, p.good);
    let r = p.kind === 'serai' ? base * 0.06 * (0.85 + 0.1 * c.size) : p.kind === 'shop' ? base * 0.03 : 0;
    r *= p.lvl;
    if (e.boom && e.boom.city === p.city) r *= 1.25;
    if (e.decline && e.decline.cities.includes(p.city)) r *= 1 - 0.5 * e.decline.by * Math.min(1, s.day / daysOf(s));
    return r;
  }
  const propMade = (s, p) => p.kind === 'workshop' ? wsLoads(s, p.good) * p.lvl : 0;
  const propWorking = (s, p) => cityOpen(s, p.city) && !s.plague[p.city];
  function build(s, car, kind, good) {
    const id = car && car.at; if (!PROPS[kind] || !canBuildAt(s, id) || hasProp(s, id, kind)) return false;
    if (kind === 'workshop' && !world(s.era).cities[id].prod.includes(good)) return false;
    const cost = propCost(s, kind, good, 0); if (s.gold < cost) return false;
    s.gold -= cost; s.pseq = (s.pseq || 0) + 1;
    const p = { id: s.pseq, kind, city: id, lvl: 1, paid: cost, day: s.day }; if (kind === 'workshop') p.good = good;
    s.props.push(p); gainRep(s, id, 8);
    note(s, `Your ${kind === 'workshop' ? G[good].name.toLowerCase() + ' workshop' : PROPS[kind].name.toLowerCase()} in ${world(s.era).cities[id].name} opens its doors.`, 'good');
    return p;
  }
  function upgradeProp(s, car, pid) {
    const p = (s.props || []).find(x => x.id === pid); if (!p || !car || car.at !== p.city || p.lvl >= MAX_LVL || !cityOpen(s, p.city)) return false;
    const cost = propCost(s, p.kind, p.good, p.lvl); if (s.gold < cost) return false;
    s.gold -= cost; p.lvl++; p.paid += cost; return p;
  }
  function sellProp(s, car, pid) {
    const p = (s.props || []).find(x => x.id === pid); if (!p || !car || car.at !== p.city) return false;
    const back = Math.round(p.paid * PROP_WORTH); s.gold += back; s.props = s.props.filter(x => x !== p);
    note(s, `You sell your ${p.kind === 'workshop' ? G[p.good].name.toLowerCase() + ' workshop' : PROPS[p.kind].name.toLowerCase()} in ${world(s.era).cities[p.city].name} for ${back} dinars.`, '');
    return back;
  }
  // every day: rent piles up, shops sell; once a month workshops deliver and you get one short account
  function propsDay(s) {
    if (!s.props || !s.props.length) return;
    const a = s.acc || (s.acc = { rent: 0, sold: 0, soldN: 0, made: 0 });
    s.props.forEach(p => {
      if (!propWorking(s, p)) return;
      a.rent += propRent(s, p) / 30;
      if (p.kind === 'shop') {
        const st = s.store[p.city]; if (!st) return;
        let left = 2 * p.lvl;
        Object.keys(st).forEach(g => {
          const y = st[g]; if (!world(s.era).cities[p.city] || !s.mk[p.city][g]) return;
          while (left > 0 && y.n > 0) {
            const b = bidNow(s, p.city, g); if (b < y.cost * 1.1) break;
            s.gold += b; push(s, p.city, g, -1); y.n--; left--; a.sold += b; a.soldN++;
            s.stats.profit += b - y.cost; gainRep(s, p.city, 0.3);
          }
          if (!y.n) delete st[g];
        });
      }
    });
    if (s.day % 30 !== 0) return;
    if (ERA[s.era].netLetters) {
      const w = world(s.era), from = new Set(), got = new Set();
      s.props.forEach(p => { if (from.has(p.city)) return; from.add(p.city); [p.city, ...w.adj[p.city].map(x => x.to)].forEach(id => { if (cityOpen(s, id) && !s.cars.some(c => c.at === id)) { learn(s, id, 'letter'); reveal(s, id); got.add(id); } }); });
      if (got.size) note(s, `Letters from your buildings bring true prices from ${[...got].map(id => w.cities[id].name).join(', ')}.`, 'news');
    }
    const bits = [];
    s.props.forEach(p => {
      gainRep(s, p.city, 2);
      if (p.kind !== 'workshop' || !propWorking(s, p)) return;
      const n = propMade(s, p), st = (s.store[p.city] = s.store[p.city] || {}), y = st[p.good] || (st[p.good] = { n: 0, cost: 0 }), basis = mid(s, p.city, p.good);
      y.cost = (y.cost * y.n + basis * n) / (y.n + n); y.n += n; y.made = 1; a.made += n;
      s.stats.made = (s.stats.made || 0) + n;
    });
    const rent = Math.round(a.rent);
    if (rent) { s.gold += rent; s.stats.rent = (s.stats.rent || 0) + rent; bits.push(`rent +${rent}`); }
    if (a.soldN) { s.stats.shopSold = (s.stats.shopSold || 0) + Math.round(a.sold); bits.push(`shops sold ${a.soldN} load${a.soldN > 1 ? 's' : ''} for ${Math.round(a.sold)}`); }
    if (a.made) bits.push(`workshops made ${a.made} load${a.made > 1 ? 's' : ''}`);
    if (bits.length) note(s, `Your buildings this month: ${bits.join(', ')}.`, 'good');
    s.acc = { rent: 0, sold: 0, soldN: 0, made: 0 };
  }
  function wait(s, car, days, sailTo, ins) { if (!car.at) return false; car.waitUntil = s.day + days; car.sailOn = sailTo ? { to: sailTo, ins: !!ins } : null; return true; }
  function retire(s) {
    if (ERA[s.era].id !== 'last' || s.cars.some(c => !c.at)) return false;
    const t = ERA[s.era].task; if (t && t.retire && !s.taskDone && t.retire(s)) completeTask(s);
    s.over = true; s.retired = true; return true;
  }
  // ---------- the era goal ----------
  const taskOf = s => ERA[s.era].task || null;
  function taskProg(s) { const t = taskOf(s); if (!t) return 0; return Math.min(t.of || 1, t.prog ? t.prog(s) : (s.tc || 0)); }
  function completeTask(s) {
    const t = taskOf(s); if (!t || s.taskDone || s.free) return;
    s.taskDone = true; s.taskDay = s.day; s.gold += t.reward; s.stats.task = t.reward;
    note(s, `Era goal complete: ${t.text.split(':')[0]}. Your house earns ${t.reward} dinars in trade and fame.`, 'good');
  }
  function taskCheck(s) { const t = taskOf(s); if (t && !s.taskDone && !s.free && !t.retire && !t.arrive && taskProg(s) >= (t.of || 1)) completeTask(s); }

  // ---------- roads ----------
  function tripDays(s, a, b, mine, day) {
    const dt = dateOf(s, day), r = eraRoad(s, a, b), win = dt.winter && r.t === 'mountain', hot = r.t === 'desert' && dt.month >= 5 && dt.month <= 7;
    const k = mine ? (s.up && s.up.swift ? 0.85 : 1) * (hasHeir(s, 'suez') ? 0.97 : 1) : 1;
    if (railOpen(s, r)) return Math.max(1, Math.round(km(C[a], C[b]) / 450));
    if (isLane(r)) { const m = dt.month, sp = steamOn(s) ? STEAM_K * (windFor(r, a, m) < -0.3 ? 0.85 : 1) : sailSpeed(r, a, m); return Math.max(steamOn(s) ? 2 : 3, Math.round(r.days / sp * k)); }
    return Math.max(2, Math.round(r.days * (win ? 1.5 : 1) * (hot ? 1.2 : 1) * k));
  }
  function realmOf(s, id) { const r = ERA[s.era].realms; return r ? r[id] : null; }
  function tollFor(s, car, to) {
    const e = ERA[s.era]; if (!e.realms || s.paiza) return 0;
    return realmOf(s, car.at) !== realmOf(s, to) ? Math.round(cargoValue(s, car) * 0.05) : 0;
  }
  function dangerOf(s, a, b) { const r = world(s.era).roads.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a)); return r ? r.d : 1; }
  function banditChance(s, car, to, from) {
    from = from || car.at;
    if (isRailLeg(s, from, to)) return 0;
    const d = dangerOf(s, from, to), v = cargoValue(s, car);
    let p = [0, 0.05, 0.11, 0.19][d] * Math.min(2.2, Math.max(0.25, 0.3 + v / 3500)) * Math.pow(0.93, car.guards) * (v < 100 ? 0.4 : 1);
    if (s.paiza) p *= 0.45;
    if (hasHeir(s, 'mongol')) p *= 0.9;
    if (s.up && s.up.scouts) p *= 0.67;
    if (s.flags && s.flags.timurFriend) p *= 0.7;
    if (s.flags && s.flags.safeNorth > s.day && (from === 'turfan' || to === 'turfan')) p *= 0.15;
    if (s.heat[from] > s.day || s.heat[to] > s.day) p *= 1.8;
    if (hasMod(s, 'raiders')) p *= 2;
    return Math.min(hasMod(s, 'raiders') ? 0.85 : 0.7, p);
  }
  // the quickest open road from one city to any other; towns under siege cannot be passed
  function routeTo(s, from, to, mode, car, loose) {
    const w = world(s.era);
    if (from === to || !w.cities[to] || (!loose && !cityOpen(s, to))) return null;
    const dist = { [from]: 0 }, prev = {}, todo = new Set(w.ids);
    while (todo.size) {
      let u = null; todo.forEach(x => { if (dist[x] != null && (u == null || dist[x] < dist[u])) u = x; });
      if (u == null || u === to) break;
      todo.delete(u);
      if (u !== from && !loose && !cityOpen(s, u)) continue;
      w.adj[u].forEach(e => { if (!todo.has(e.to) || !canUse(s, car, e.r) || (!loose && blocked(s, u, e.to))) return; const days = tripDays(s, u, e.to, true), d = dist[u] + (mode === 'safe' && car ? days * (1 + 10 * banditChance(s, car, e.to, u)) : days); if (dist[e.to] == null || d < dist[e.to]) { dist[e.to] = d; prev[e.to] = u; } });
    }
    if (dist[to] == null) return null;
    const p = [to]; while (p[0] !== from) p.unshift(prev[p[0]]);
    return p;
  }
  // what a journey would cost and risk, worked out before you leave
  function planTrip(s, car, to, mode) {
    const path = routeTo(s, car.at, to, mode, car); if (!path) return null;
    let days = 0, keep = 1, toll = 0, coal = 0, freight = 0, dues = 0, rail = 0, storm = 0;
    const realm = ERA[s.era].realms, v = cargoValue(s, car);
    for (let i = 0; i < path.length - 1; i++) {
      const m = monthOf(s, s.day + days);
      days += tripDays(s, path[i], path[i + 1], true, s.day + days);
      keep *= 1 - banditChance(s, car, path[i + 1], path[i]);
      const rr = roadBetween(path[i], path[i + 1]); if (isLane(rr)) { const st = STORM[rr.bs][m] * (steamOn(s) ? 0.35 : 1); storm = Math.max(storm, st); keep *= 1 - st * 0.35; }
      if (realm && !s.paiza && !isLane(rr) && realm[path[i]] !== realm[path[i + 1]]) toll += Math.round(v * 0.05);
      const c = legCosts(s, car, path[i], path[i + 1]); coal += c.coal; freight += c.freight; dues += c.dues; if (c.freight) rail++;
    }
    return { path, days, risk: 1 - keep, toll, coal, freight, dues, rail, storm, via: path.slice(1, -1) };
  }
  // the days a fixed path takes if you leave on a given day, each leg sailed with the wind of its own month
  function pathDays(s, path, day) { let d = 0; for (let i = 0; i < path.length - 1; i++) d += tripDays(s, path[i], path[i + 1], true, day + d); return d; }
  // would waiting in port for the wind to turn get you there sooner? the best day to leave within half a year
  function windWait(s, car, to) {
    if (steamOn(s) || !car.at) return null;
    const path = routeTo(s, car.at, to, 'fast', car); if (!path || !path.slice(1).some((b, i) => isLane(roadBetween(path[i], b)))) return null;
    const now = pathDays(s, path, s.day); let best = null;
    // the winds change with the month, so the first day of each coming month is worth a look, and every week between
    const cand = new Set(); for (let w = 7; w <= 182; w += 7) cand.add(w);
    for (let d = 1; d <= 182; d++) if (dateOf(s, s.day + d).day === 1) cand.add(d);
    [...cand].sort((a, b) => a - b).forEach(w => { const t = w + pathDays(s, path, s.day + w); if (!best || t < best.total) best = { wait: w, total: t, days: t - w }; });
    if (!best || best.total > now - Math.max(5, now * 0.12)) return null;
    return Object.assign(best, { now, saved: now - best.total });
  }
  function payToll(s, car, a, b) {
    const e = ERA[s.era]; if (!e.realms || s.paiza || e.realms[a] === e.realms[b] || isLane(roadBetween(a, b))) return { toll: 0, tollLoads: 0 };
    const toll = Math.round(cargoValue(s, car) * 0.05); let tollLoads = 0;
    s.stats.tolls += toll;
    // a khanate toll is paid in coin, or in goods when the purse is empty
    if (toll > 0) { if (s.gold >= toll) s.gold -= toll; else { const short = toll - Math.max(0, s.gold); s.gold = Math.max(0, s.gold - toll); tollLoads = loseShare(s, car, short / Math.max(1, cargoValue(s, car))); } }
    return { toll, tollLoads };
  }
  function rollLeg(s, car, t) {
    const days = t.days, r = roadBetween(t.from, t.to); t.events = [];
    if (isRailLeg(s, t.from, t.to)) { if (rnd(s) < 0.12) t.events.push({ type: 'news', at: 1 }); return; }
    if (rnd(s) < banditChance(s, car, t.to, t.from)) t.events.push({ type: 'bandits', at: 1 + rint(s, Math.max(1, days - 1)) });
    if (isLane(r)) {
      const m = monthOf(s), roll = rnd(s);
      if (rnd(s) < STORM[r.bs][m] * (steamOn(s) ? 0.35 : 1)) t.events.push({ type: 'squall', at: 1 + rint(s, days), season: stormy(r, m) });
      if (!steamOn(s) && r.t === 'sea' && WIND[r.bs][m][1] < 0.35 && rnd(s) < 0.35) t.events.push({ type: 'calm', at: 1 + rint(s, days) });
      if (roll < 0.1 && cargoN(car)) t.events.push({ type: 'trader', at: 1 + rint(s, days) });
      else if (roll < 0.2) t.events.push({ type: 'news', at: 1 + rint(s, days) });
      const pt = ERA[s.era].patrol;
      if (pt && pt.basins.includes(r.bs) && cargoN(car)) {
        let ch = s.flags.diu ? pt.after : pt.p; if (t.from === pt.home || t.to === pt.home) ch *= 2;
        if (rnd(s) < ch) t.events.push({ type: 'patrol', at: 1 + rint(s, days) });
      }
      t.events.sort((a, b) => a.at - b.at);
      return;
    }
    if (r.t === 'desert' && rnd(s) < 0.16) t.events.push({ type: 'storm', at: 1 + rint(s, days) });
    if (r.t === 'mountain' && dateOf(s).winter && rnd(s) < 0.45) t.events.push({ type: 'snow', at: 1 + rint(s, days) });
    const frag = Object.entries(car.cargo).reduce((a, [g, x]) => a + (FRAGILE.has(g) ? x.n : 0), 0);
    if (r.t === 'mountain' && frag >= 2 && rnd(s) < (s.up && s.up.crates ? 0.15 : 0.55)) t.events.push({ type: 'break', at: 1 + rint(s, days) });
    const roll = rnd(s);
    if (roll < 0.1 && cargoN(car)) t.events.push({ type: 'trader', at: 1 + rint(s, days) });
    else if (roll < 0.18) t.events.push({ type: 'news', at: 1 + rint(s, days) });
    else if (roll < 0.21 && car.camels > 6) t.events.push({ type: 'lame', at: 1 + rint(s, days) });
    else if (roll < 0.27) t.events.push({ type: 'stray', at: 1 + rint(s, days) });
    t.events.sort((a, b) => a.at - b.at);
  }
  function depart(s, car, to, mode, insure) {
    if (!car.at) return false;
    if (!mapped(s, to)) return false;
    const path = routeTo(s, car.at, to, mode, car); if (!path) return false;
    path.forEach(id => reveal(s, id));
    const prem = insure ? insurancePrice(s, car, to, mode) : 0;
    if (prem && s.gold < prem) return false;
    if (prem) { s.gold -= prem; s.stats.premiums = (s.stats.premiums || 0) + prem; }
    const paid = chargeLeg(s, car, path[0], path[1]);
    const trip = { path, leg: 0, from: path[0], to: path[1], dest: to, days: tripDays(s, path[0], path[1], true), done: 0, elapsed: 0, events: [] };
    trip.total = path.slice(0, -1).reduce((a, x, i) => a + tripDays(s, x, path[i + 1], true), 0);
    if (prem) trip.insured = true;
    rollLeg(s, car, trip);
    car.trip = trip; car.at = null; car.waitUntil = 0;
    s.stats.trips++; s.stats.longest = Math.max(s.stats.longest || 0, trip.total);
    // a bold rival may race you to the same bazaar
    const top = Object.entries(car.cargo).sort((a, b) => b[1].n * world(s.era).fair[b[0]] - a[1].n * world(s.era).fair[a[0]])[0];
    const bold = s.rivals.findIndex(r => r.persona === 'bold' && !r.gone && moodOf(r) < 35);
    const hate = bold >= 0 && moodOf(s.rivals[bold]) <= -35;
    if (top && bold >= 0 && (!car.mode || car.mode === 'manual') && trip.total >= (hate ? 6 : 8) && rnd(s) < (hate ? 0.45 : 0.2)) s.races.push({ ri: bold, city: to, g: top[0], day: s.day + trip.total - 2 });
    return { toll: paid.toll, tollLoads: paid.tollLoads, coal: paid.coal, freight: paid.freight, days: trip.total, path };
  }
  // passing through a town on the way: you see its bazaar, pay any border toll and carry on
  function nextLeg(s, car) {
    const t = car.trip, here = t.to, next = t.path[t.leg + 2];
    if (blocked(s, here, next)) {
      const wk = Math.ceil(laneOpensIn(s, here, next) / 7);
      arrive(s, car);
      const msg = `The way ahead is shut. ${car.id ? car.name + "'s " + (carSea(s, car) ? 'ship' : 'caravan') + ' waits' : 'You wait'} in ${world(s.era).cities[here].name}${wk < 60 ? `; it should open in about ${wk} week${wk === 1 ? '' : 's'}` : ''}.`;
      if (car.mode && car.mode !== 'manual') agentNote(s, car, msg.toLowerCase()); else note(s, msg, 'bad');
      return;
    }
    learn(s, here, 'seen');
    const paid = chargeLeg(s, car, here, next);
    if (paid.toll) note(s, `Border toll at ${world(s.era).cities[here].name}: ${paid.toll} dinars${paid.tollLoads ? ` (${paid.tollLoads} loads, your purse was empty)` : ''}.`, '');
    t.leg++; t.from = here; t.to = next; t.days = tripDays(s, here, next, true); t.done = 0;
    rollLeg(s, car, t);
  }

  // ---------- events on the road ----------
  function raise(s, car, ev) {
    const w = world(s.era), t = car.trip, p = { id: ++s.evSeq, car: car.id, type: ev.type };
    if (ev.type === 'break') {
      const gs = Object.keys(car.cargo).filter(g => FRAGILE.has(g)); if (!gs.length) return null;
      const g = gs.sort((a, b) => car.cargo[b].n - car.cargo[a].n)[0], x = car.cargo[g];
      const n = Math.min(x.n, Math.max(1, Math.round(x.n * (0.06 + rnd(s) * 0.08))));
      x.n -= n; if (!x.n) delete car.cargo[g];
      s.stats.broken = (s.stats.broken || 0) + n;
      const what = g === 'wine' ? `${n} load${n > 1 ? 's' : ''} of wine jars cracked` : `${n} load${n > 1 ? 's' : ''} of ${G[g].name.toLowerCase()} broke`;
      if (car.mode && car.mode !== 'manual') agentNote(s, car, `on the mountain road ${what}.`); else note(s, `On the mountain road ${what}.`, 'bad');
      return null;
    }
    if (ev.type === 'bandits') {
      const v = cargoValue(s, car), d = dangerOf(s, t.from, t.to);
      p.riders = Math.round((5 + d * 4 + v / 280) * (0.8 + rnd(s) * 0.4));
      p.chief = pick(s, isLane(roadBetween(t.from, t.to)) ? PIRATES : CHIEFS);
      p.win = car.guards * 2.2 / (car.guards * 2.2 + p.riders);
      p.share = v > 50 ? 0.2 : 0;
      p.coin = v > 50 ? 0 : Math.round(Math.min(s.gold, 150 * (1 + 0.3 * ERA[s.era].i), Math.max(20, s.gold * 0.05)));
    } else if (ev.type === 'trader') {
      const gs = Object.keys(car.cargo); if (!gs.length) return null;
      const g = pick(s, gs), best = bestKnown(s, g, null), base = best ? best.bid : w.fair[g];
      p.g = g; p.n = Math.min(car.cargo[g].n, 4 + rint(s, 8)); p.price = Math.round(Math.max(car.cargo[g].cost * 1.12, base * (0.95 + rnd(s) * 0.2)));
    } else if (ev.type === 'storm') { p.days = 2 + rint(s, 3); }
    else if (ev.type === 'snow') { p.days = 3 + rint(s, 4); }
    else if (ev.type === 'squall') { if (!cargoN(car)) return null; p.n = Math.max(1, Math.round(cargoN(car) * 0.15)); p.risk = ev.season ? 0.5 : 0.35; p.season = !!ev.season; }
    else if (ev.type === 'patrol') {
      if (!cargoN(car)) return null;
      const contra = CONTRABAND.reduce((a, g) => a + (car.cargo[g] ? car.cargo[g].n : 0), 0);
      p.ship = pick(s, CARRACKS);
      // a forged cartaz fools one officer in two
      if (s.cartaz === 'forged' && rnd(s) < 0.5) { p.forged = true; s.cartaz = false; }
      p.cartaz = !!s.cartaz; p.contra = contra;
      if (p.cartaz && !contra) { note(s, `${p.ship[0].toUpperCase() + p.ship.slice(1)} stopped your ship, read your cartaz and let you sail on.`, ''); return null; }
      p.take = p.cartaz ? Math.ceil(contra * 0.7) : Math.max(1, Math.round(cargoN(car) * 0.3));
      p.escape = Math.min(0.65, 0.28 + car.guards * 0.02 + (roadBetween(t.from, t.to).t === 'sea' ? 0.08 : 0));
    }
    else if (ev.type === 'calm') { p.days = 4 + rint(s, 6); }
    else if (ev.type === 'lame') { p.n = Math.min(car.camels - 4, 1); if (p.n <= 0) return null; }
    else if (ev.type === 'stray') { p.n = 1 + rint(s, 2); }
    else if (ev.type === 'news') { const r = makeRumour(s, t.to, 'rumour'); if (!r || !r.text) return null; p.text = r.text; }
    s.pending.push(p);
    return p;
  }
  // the player's answer to an event
  function resolve(s, id, choice) {
    const i = s.pending.findIndex(p => p.id === id); if (i < 0) return null;
    const p = s.pending[i], car = s.cars.find(c => c.id === p.car) || s.cars[0], t = car.trip;
    const out = { type: p.type, choice };
    if (p.type === 'bandits') {
      if (choice === 'fight') {
        const win = rnd(s) < p.win;
        out.win = win;
        if (win) { const loot = Math.round(p.riders * (6 + rnd(s) * 8)); s.gold += loot; out.loot = loot; const dead = Math.min(car.guards, rnd(s) < 0.4 ? 1 : 0); car.guards -= dead; out.dead = dead; s.stats.fightsWon++; note(s, `${p.chief}'s riders broke and fled. You took ${loot} dinars from them.`, 'good'); }
        else { const lost = loseShare(s, car, 0.5, true), dead = Math.ceil(car.guards * 0.4); car.guards -= dead; out.lost = lost; out.dead = dead; if (!lost) { const c = Math.round(s.gold * 0.15); s.gold -= c; out.coin = c; } note(s, `${p.chief}'s riders beat your guards and took ${lost} loads.`, 'bad'); }
      } else if (choice === 'pay') {
        if (p.coin) { s.gold -= p.coin; out.coin = p.coin; } else { out.lost = loseShare(s, car, p.share, true); }
        note(s, `You paid ${p.chief} to pass${out.lost ? `: ${out.lost} loads` : `: ${p.coin} dinars`}.`, 'bad');
      } else { // turn back the way you came
        const back = t.done, from = t.from; t.from = t.to; t.to = from; t.done = t.days - back; t.events = [];
        t.path = [t.from, t.to]; t.leg = 0; t.dest = from; t.total = (t.elapsed || 0) + back;
        t.back = true; out.back = back;
        note(s, `You turned back from ${p.chief}'s riders.`, '');
      }
    } else if (p.type === 'trader') {
      if (choice === 'sell' && car.cargo[p.g]) {
        const n = Math.min(p.n, car.cargo[p.g].n), x = car.cargo[p.g];
        s.gold += n * p.price; s.stats.profit += n * (p.price - x.cost); x.n -= n; if (!x.n) delete car.cargo[p.g]; out.n = n;
      }
    } else if (p.type === 'story') {
      const st = STORY[p.key], ch = (p.choices || []).find(x => x.c === choice);
      out.msg = st && ch ? st.apply(s, choice, p) : null;
    } else if (p.type === 'storm' || p.type === 'snow' || p.type === 'calm') { t.days += p.days; t.total = (t.total || t.days) + p.days; }
    else if (p.type === 'squall') {
      if (choice === 'throw') { out.lost = loseShare(s, car, 0.15, true); note(s, `You threw ${out.lost} loads overboard to ride out the squall.`, 'bad'); }
      else if (rnd(s) < p.risk) { out.lost = loseShare(s, car, 0.4, true); out.hit = true; t.days += 3; t.total = (t.total || t.days) + 3; note(s, `The squall tore the sail and broke open the hold: ${out.lost} loads lost.`, 'bad'); }
      else { out.safe = true; t.days += 1; t.total = (t.total || t.days) + 1; }
      s.stats.squalls = (s.stats.squalls || 0) + 1;
    }
    else if (p.type === 'patrol') {
      s.stats.patrols = (s.stats.patrols || 0) + 1;
      if (choice === 'run') {
        if (rnd(s) < p.escape) { out.escaped = true; s.stats.escaped = (s.stats.escaped || 0) + 1; t.days += 1; t.total = (t.total || t.days) + 1; note(s, `Your ship outran ${p.ship}.`, 'good'); }
        else { out.lost = loseShare(s, car, 0.5, true); out.dead = Math.ceil(car.guards * 0.35); car.guards -= out.dead; t.days += 2; t.total = (t.total || t.days) + 2; note(s, `${p.ship[0].toUpperCase() + p.ship.slice(1)} caught your ship: ${out.dead} men killed and ${out.lost} loads taken.`, 'bad'); }
      } else {
        out.lost = p.cartaz ? loseGoods(s, car, CONTRABAND, 0.7) : loseShare(s, car, 0.3, true);
        note(s, p.cartaz ? `The Portuguese took ${out.lost} loads of pepper and spices from your hold.` : `The Portuguese boarded your ship and took ${out.lost} loads.`, 'bad');
      }
    }
    else if (p.type === 'lame') { car.camels -= p.n; if (cargoN(car) > car.camels) drop(s, car, cargoN(car) - car.camels); }
    else if (p.type === 'stray') { car.camels = Math.min(maxUnits(s, car), car.camels + p.n); }
    s.pending.splice(i, 1);
    return out;
  }

  // ---------- rivals ----------
  function rivalStep(s, r, ri) {
    const w = world(s.era);
    if (r.trip) {
      r.trip.done++;
      if (r.trip.done < r.trip.days) return;
      r.at = r.trip.to; r.trip = null;
      // sell what fetches more than it cost
      Object.entries(r.cargo).forEach(([g, x]) => {
        const q = quote(s, r.at, g, x.n, 'sell', true);
        if (q.avg > x.cost * 1.04 || x.age > 1) {
          r.gold += q.total; push(s, r.at, g, -x.n); delete r.cargo[g];
          const pr = q.total - x.cost * x.n;
          if (pr > 0) { r.cap = Math.min(r.maxCap, r.cap + 1); if (s.partner && s.partner.ri === ri && s.day <= s.partner.until) { const share = Math.round(pr * 0.25); s.gold += share; s.stats.partner = (s.stats.partner || 0) + share; } }
        }
        else x.age = (x.age || 0) + 1;
      });
      r.rest = 1 + rint(s, 3);
    }
    if (r.rest > 0) { r.rest--; return; }
    if (!cityOpen(s, r.at)) { /* wait out a siege */ }
    // choose the best haul to a neighbour
    let best = null;
    w.adj[r.at].forEach(({ to, r: road }) => {
      if (!cityOpen(s, to) || blocked(s, r.at, to)) return;
      goodsNow(s).forEach(g => {
        const ask = askNow(s, r.at, g), bid = bidNow(s, to, g) * (0.85 + rnd(s) * 0.3);
        const v = (bid - ask) / (road.days + 2);
        if (!best || v > best.v) best = { to, g, v, ask, bid };
      });
    });
    const room = r.cap - Object.values(r.cargo).reduce((a, x) => a + x.n, 0);
    if (best && best.v > 0.6 && room > 0) {
      let n = 0, D = depth(s, r.at, best.g);
      while (n < room && best.ask * Math.exp((n + 0.5) / D) < best.bid * 0.9 && r.gold > best.ask * Math.exp((n + 0.5) / D) * (n + 1)) n++;
      if (n > 0) { const q = quote(s, r.at, best.g, n, 'buy', true); r.gold -= q.total; push(s, r.at, best.g, n); r.cargo[best.g] = { n, cost: q.avg }; }
      r.trip = { to: best.to, days: tripDays(s, r.at, best.to), done: 0, from: r.at };
    } else {
      const opts = w.adj[r.at].filter(x => cityOpen(s, x.to) && !blocked(s, r.at, x.to)); if (!opts.length) return;
      const x = pick(s, opts); r.trip = { to: x.to, days: tripDays(s, r.at, x.to), done: 0, from: r.at };
    }
    r.at = null;
  }
  function rivalWorth(s, r) { const w = world(s.era); return r.gold + Object.entries(r.cargo).reduce((a, [g, x]) => a + x.n * w.fair[g], 0); }

  // ---------- stories: people of the road ask you things; some answers come back later ----------
  const hereCar = s => s.cars.find(c => c.at && c.mode !== 'auto' && c.mode !== 'route') || s.cars.find(c => c.mode !== 'auto' && c.mode !== 'route') || s.cars[0];
  function giveGoods(s, g, n) {
    const car = hereCar(s), k = Math.max(0, Math.min(n, free(car, s)));
    if (k > 0) { const x = car.cargo[g] || (car.cargo[g] = { n: 0, cost: 0 }); x.cost = x.cost * x.n / (x.n + k); x.n += k; }
    if (n - k > 0) s.gold += Math.round((n - k) * world(s.era).fair[g]);
    return k;
  }
  const atCity = (s, id) => s.cars.some(c => c.at === id);
  const cn = (s, id) => world(s.era).cities[id].name;
  const STORIES = [
    // the Han road
    { id: 'han_envoy', era: 'han', when: s => s.day >= 25, who: 'An imperial envoy', title: 'An envoy of the emperor',
      text: () => 'He rides west to the king of Ferghana and asks to travel with your caravan. He cannot pay, but he has friends at court.',
      choices: () => [{ c: 'yes', label: 'Welcome him', sub: 'He rides with you until you reach Ferghana.' }, { c: 'no', label: 'Refuse politely' }],
      apply: (s, c) => { if (c !== 'yes') return null; s.flags.envoy = 1; gainRep(s, 'changan', 15); return "The envoy joins your caravan. Chang'an hears of your kindness."; } },
    { id: 'han_envoy2', era: 'han', when: s => s.flags.envoy && atCity(s, 'ferghana'), who: 'The king of Dayuan', title: 'At the court of Dayuan',
      text: () => 'The envoy is received with honour. The king thanks you with six of his heavenly horses, and his grooms will remember your name.',
      choices: () => [{ c: 'ok', label: 'Bow and accept the gift' }], apply: s => { giveGoods(s, 'horses', 6); gainRep(s, 'ferghana', 30); return null; } },
    { id: 'han_nomads', era: 'han', when: s => s.day >= sday(s, 255), who: 'A chief of the steppe', title: 'Riders of the steppe',
      text: s => `The Xiongnu have gone home, but their chief offers your caravans safe passage on the northern road through Turfan until ${dateOf(s, s.day + 120).short}, for 300 dinars.`,
      choices: () => [{ c: 'pay', label: 'Pay 300', sub: 'The Turfan roads become safe for you.', need: 300 }, { c: 'no', label: 'Refuse', sub: 'He may not forget it.' }],
      apply: (s, c) => { if (c === 'pay' && s.gold >= 300) { s.gold -= 300; s.flags.safeNorth = s.day + 120; return 'The chief hands you a carved tally stick. His riders will let you pass.'; } s.heat.turfan = s.day + 60; return 'The chief rides off without a word. Raiders gather around Turfan.'; } },
    { id: 'aba_firman', era: 'abbas', when: s => !s.paiza && ['baghdad', 'aleppo', 'basra'].includes(s.cars[0].at), who: "The pasha's secretary", title: 'A firman from the Sultan',
      text: () => "The pasha's secretary offers you a firman with the Sultan's seal for 700 dinars. 'Show it at any border post,' he says, 'and nobody will touch your bales.'",
      choices: () => [{ c: 'yes', label: 'Buy the firman · 700', need: 700, sub: 'Your caravans pay no more Ottoman border tolls.' }, { c: 'no', label: 'Keep your money' }],
      apply: (s, c) => { if (c === 'yes' && s.gold >= 700) { s.gold -= 700; s.paiza = true; return 'He sands the ink, folds the firman and hands it over with a bow.'; } return null; } },
    { id: 'aba_petros', era: 'abbas', when: s => s.day >= 40 && s.cars.length > 1 && s.cars[1].kind === 'sea', who: 'Captain Petros', title: 'A letter from your captain',
      text: s => `A letter from Captain Petros: 'Your ship trades on its own, master, with what our house knows. If you wish to sail her yourself, choose her in the House under Caravans, and I will wait for your orders in port.'`,
      choices: () => [{ c: 'ok', label: 'Good to know' }],
      apply: () => null },
    { id: 'com_clerk', era: 'company', when: s => s.day >= 40 && s.cars[0].at === 'batavia', who: 'A clerk of the Company', title: 'A word in your ear',
      text: () => "A junior clerk at the castle, who copies the letters from Amsterdam, says he can tell you which way the Company's shares will move in the next few weeks. For 150 dinars.",
      choices: () => [{ c: 'yes', label: 'Pay him · 150', need: 150, sub: 'He is right more often than not.' }, { c: 'no', label: 'Trust your own judgement' }],
      apply: (s, c) => {
        if (c !== 'yes' || s.gold < 150) return null;
        s.gold -= 150; const truth = rnd(s) < 0.5, right = rnd(s) < 0.72;
        s.flags.tip = { day: s.day + 10 + rint(s, 9), truth };
        return (right ? truth : !truth) ? 'He leans close: "Good news is on its way from Amsterdam. Buy, and buy soon."' : 'He leans close: "Bad news is on its way. If you hold shares, sell them now."';
      } },
    { id: 'com_refugee', era: 'company', when: s => !!s.flags.ming && ['zeelandia', 'champa', 'manila', 'batavia'].includes(s.cars[0].at) && free(s.cars[0], s) >= 10, who: 'A junk captain from Fujian', title: 'Refugees from China',
      text: () => "A junk captain has fled the fighting in China with his family and his cargo. He will sell you 10 loads of porcelain for 600 dinars, far below what it fetches now.",
      choices: () => [{ c: 'yes', label: 'Buy his porcelain · 600', need: 600, sub: '10 loads go into your hold.' }, { c: 'no', label: 'Wish him luck' }],
      apply: (s, c) => { const car = s.cars[0]; if (c === 'yes' && s.gold >= 600 && free(car, s) >= 10) { s.gold -= 600; const x = car.cargo.porcelain || (car.cargo.porcelain = { n: 0, cost: 0 }); x.cost = (x.cost * x.n + 600) / (x.n + 10); x.n += 10; return 'His sailors carry the crates across with great care.'; } return null; } },
    { id: 'gg_officer', era: 'greatgame', when: s => s.day >= 30 && ['bukhara', 'samarkand'].includes(s.cars[0].at), who: 'A horse-dealer from Peshawar', title: 'A traveller with questions',
      text: () => "A 'horse-dealer' asks to ride with your caravan for a while. He speaks too well, takes notes at night, and asks a great deal about Russian forts. He offers 400 dinars.",
      choices: () => [{ c: 'yes', label: 'Take his money · 400', sub: "If the Emir's men learn of it, Bukhara will think less of you." }, { c: 'no', label: 'Send him on his way' }],
      apply: (s, c) => { if (c !== 'yes') return null; s.gold += 400; if (rnd(s) < 0.3) { s.rep.bukhara = Math.max(0, (s.rep.bukhara || 0) - 25); return "He pays and slips away one night. Weeks later the Emir's men ask questions about you in the bazaar."; } return 'He pays in British gold and leaves you at the next town without a word.'; } },
    { id: 'suez_coal', era: 'suez', when: s => s.day >= 20 && s.cars[0].at === 'aden', who: 'A coal merchant of Aden', title: 'A coal contract',
      text: () => 'A coal merchant with depots in every port of the East offers your house a contract: coal at half price everywhere for the rest of the year, for 800 dinars now.',
      choices: () => [{ c: 'yes', label: 'Sign the contract · 800', need: 800, sub: 'Coal costs half from now on.' }, { c: 'no', label: 'Buy coal as you go' }],
      apply: (s, c) => { if (c === 'yes' && s.gold >= 800) { s.gold -= 800; s.flags.coalDeal = 1; return 'You sign in his ledger. His depots will fill your bunkers at half price.'; } return null; } },
    { id: 'rail_sleepers', era: 'railway', when: s => s.day >= 10 && s.day < sday(s, 87) && s.cars[0].at === 'samarkand' && s.cars[0].camels >= 14, who: 'A railway contractor', title: 'Camels for the railway',
      text: () => 'The contractors laying the last rails to Samarkand need camels to haul sleepers from the railhead. They will buy 8 of yours at twice the market price.',
      choices: s => [{ c: 'yes', label: `Sell 8 camels · ${camelPrice(s, 'samarkand') * 16}`, sub: 'You carry 8 loads less until you buy more.' }, { c: 'no', label: 'Keep them' }],
      apply: (s, c) => { const car = s.cars[0]; if (c !== 'yes' || car.camels < 14) return null; const pay = camelPrice(s, 'samarkand', car) * 16; car.camels -= 8; if (cargoN(car) > capOf(s, car)) drop(s, car, cargoN(car) - capOf(s, car)); s.gold += pay; return 'The contractor counts out the money and his men lead the camels off toward the railhead.'; } },
    { id: 'tre_fleet', era: 'treasure', when: s => { const c = s.cars[0]; return !!c.at && c.at === fleetAt(s); }, who: "Ma Huan, the admiral's interpreter", title: 'The treasure fleet', art: 'fleet',
      text: () => "The harbour is full of ships with nine masts, the biggest you have ever seen. Ma Huan, the admiral's interpreter, a Muslim from Zhejiang, comes aboard. 'Our pursers buy pepper, gems, incense and ivory. For a small gift I can tell you the whole course of the fleet, and the days.'",
      choices: () => [{ c: 'yes', label: 'Give him a gift · 200', need: 200, sub: 'See every port and date of the voyage in your House.' }, { c: 'no', label: 'Thank him and say no', sub: 'You will hear of each port about ten days ahead.' }],
      apply: (s, c) => { if (c === 'yes' && s.gold >= 200) { s.gold -= 200; s.flags.course = 1; return 'He unrolls a long chart and reads out the ports and the days. You copy every line.'; } return null; } },
    { id: 'tre_giraffe', era: 'treasure', when: s => { const c = s.cars[0]; return (c.at === 'malindi' || c.at === 'mogadishu') && !s.flags.ban && s.day < sday(s, 470); }, who: 'An envoy of Malindi', title: 'A giraffe for the emperor',
      text: () => "The envoy has a giraffe for the emperor of China, a gift the Chinese will call a qilin, a beast of good omen. He asks you to carry it and its keeper to the treasure fleet, wherever it lies.",
      choices: () => [{ c: 'yes', label: 'Take the giraffe aboard', sub: `It needs the room of ${GIRAFFE_ROOM} loads until you reach the fleet. The envoy pays 900 dinars there.` }, { c: 'no', label: 'Politely refuse' }],
      apply: (s, c) => { const car = s.cars[0]; if (c === 'yes') { if (cargoN(car) > capOf(s, car) - GIRAFFE_ROOM) drop(s, car, cargoN(car) - (capOf(s, car) - GIRAFFE_ROOM)); s.flags.giraffe = 1; return 'The giraffe bends its long neck to step aboard. The sailors have never seen anything like it.'; } return null; } },
    { id: 'por_forged', era: 'portugal', when: s => s.day >= 25 && !s.cartaz && ['calicut', 'goa', 'cambay'].includes(s.cars[0].at), who: 'A clerk from the Portuguese factory', title: 'A cartaz, cheap',
      text: () => "A clerk who works for the Portuguese factor offers you a cartaz for 450 dinars, a third of the price at Cochin. The seal looks right. 'As good as the real one,' he says, 'almost.'",
      choices: () => [{ c: 'yes', label: 'Buy it · 450', need: 450, sub: 'It may fool a patrol. If an officer sees through it, they treat you as having none.' }, { c: 'no', label: 'Send him away' }],
      apply: (s, c) => { if (c === 'yes' && s.gold >= 450) { s.gold -= 450; s.cartaz = 'forged'; return 'You fold the forged pass into your sash and hope.'; } return null; } },
    { id: 'por_zamorin', era: 'portugal', when: s => s.day >= 120 && s.cars[0].at === 'calicut', who: "The Zamorin's minister", title: 'A loan for the war fleet',
      text: () => "The Zamorin's minister asks your house to lend 800 dinars for the ships Calicut is fitting out against the Portuguese. 'The Zamorin pays his debts, and he remembers his friends.'",
      choices: () => [{ c: 'yes', label: 'Lend 800', need: 800, sub: 'Repaid with interest in about eight months, and Calicut thinks better of you.' }, { c: 'no', label: 'Plead poverty' }],
      apply: (s, c) => { if (c === 'yes' && s.gold >= 800) { s.gold -= 800; s.flags.zamorin = s.day; gainRep(s, 'calicut', 25); return 'The minister bows. Your name goes into the palace ledger.'; } return null; } },
    { id: 'mon_pilot', era: 'monsoon', when: s => s.day >= 30, who: 'An old pilot', title: "A pilot's charts",
      text: () => 'An old pilot who has sailed to China twice offers to copy his sailing directions for you: every port and lane from Basra to Guangzhou, and the months to sail them.',
      choices: () => [{ c: 'yes', label: 'Buy his charts · 250', need: 250, sub: 'Every port goes on your map.' }, { c: 'no', label: 'Find your own way' }],
      apply: (s, c) => { if (c === 'yes' && s.gold >= 250) { s.gold -= 250; world(s.era).ids.forEach(id => reveal(s, id)); return 'He marks every port and lane, and the months to sail each one.'; } return null; } },
    { id: 'han_monk', era: 'han', when: s => s.day >= 190, who: 'A monk from Khotan', title: 'A monk with sutras',
      text: () => 'He carries holy books home to the monastery in Khotan and asks to travel with you.',
      choices: () => [{ c: 'yes', label: 'Take him along', sub: 'He rides with you until Khotan.' }, { c: 'no', label: 'Wish him well' }],
      apply: (s, c) => { if (c === 'yes') { s.flags.monkRide = 1; return 'The monk climbs onto a camel, smiling.'; } return null; } },
    { id: 'han_monk2', era: 'han', when: s => s.flags.monkRide && atCity(s, 'khotan'), who: 'The abbot of Khotan', title: 'The monastery of Khotan',
      text: () => 'The abbot gives you four pieces of river jade. From now on the monks will tell you the news of the road for nothing.',
      choices: () => [{ c: 'ok', label: 'Thank him' }], apply: s => { giveGoods(s, 'jade', 4); s.flags.monk = 1; gainRep(s, 'khotan', 30); return null; } },
    // Sogdian merchants
    { id: 'sogd_khagan', era: 'sogd', when: s => s.day >= 60, who: "The khagan's treasurer", title: 'A loan to the khagan',
      text: s => `The Turkic khagan is marrying his daughter and is short of silver. His treasurer asks for 1,000 dinars and promises 1,500 by ${dateOf(s, s.day + 120).short}.`,
      choices: () => [{ c: 'lend', label: 'Lend 1,000', sub: 'Khagans usually pay. Usually.', need: 1000 }, { c: 'no', label: 'Decline' }],
      apply: (s, c) => { if (c === 'lend' && s.gold >= 1000) { s.gold -= 1000; s.loanOut = { due: s.day + 120, amt: 1500 }; return 'The treasurer seals the loan with the khagan\'s wolf seal.'; } return null; } },
    { id: 'sogd_paper', era: 'sogd', when: s => s.day >= 156, who: 'Papermakers from Talas', title: 'Papermakers need a patron',
      text: () => 'Chinese papermakers taken at the Talas river want a patron for a workshop in Samarkand. For 800 dinars they will send you ten loads of paper every six weeks.',
      choices: () => [{ c: 'yes', label: 'Fund the workshop · 800', sub: 'Paper arrives in your Samarkand storehouse.', need: 800 }, { c: 'no', label: 'Not interested' }],
      apply: (s, c) => { if (c === 'yes' && s.gold >= 800) { s.gold -= 800; s.flags.workshop = s.day; return 'The workshop fires its first vats. Paper will wait for you in Samarkand.'; } return null; } },
    { id: 'sogd_salvage', era: 'sogd', when: s => s.day >= 260, who: 'A camel driver', title: 'A lost caravan',
      text: () => 'A rival caravan perished in the Kyzylkum. Its goods are being sold off cheaply in Khiva. For 300 dinars a driver will give you the buyers\' names.',
      choices: () => [{ c: 'pay', label: 'Pay 300', sub: 'Two goods in Khiva become very cheap for a while.', need: 300 }, { c: 'no', label: 'Let it go' }],
      apply: (s, c) => { if (c === 'pay' && s.gold >= 300) { s.gold -= 300; const gs = goodsNow(s).slice().sort(() => rnd(s) - 0.5).slice(0, 2); gs.forEach(g => { s.mk.khiva[g].sh = 0.45; }); learn(s, 'khiva', 'rumour'); return `Salvaged ${gs.map(g => G[g].name.toLowerCase()).join(' and ')} sells for next to nothing in Khiva now.`; } return null; } },
    // Baghdad
    { id: 'bag_wisdom', era: 'baghdad', when: s => s.day >= 50, who: 'A librarian of the House of Wisdom', title: 'Furs for the scholars',
      text: s => `The scholars of the House of Wisdom shiver through the winter. The librarian will pay 150 a load for 20 loads of furs delivered to Baghdad by ${dateOf(s, s.day + 150).short}.`,
      choices: () => [{ c: 'yes', label: 'Take the contract', sub: 'Furs are cheap in Constantinople.' }, { c: 'no', label: 'Decline' }],
      apply: (s, c) => { if (c !== 'yes') return null; s.active.push({ id: ++s.cseq, from: 'baghdad', to: 'baghdad', g: 'furs', n: 20, price: 150, until: s.day + 150, got: 0 }); return 'The contract is written in a fine hand on Baghdad paper.'; } },
    { id: 'bag_tax', era: 'baghdad', when: s => s.day >= 200, who: "The caliph's tax farmer", title: 'The tax farmer',
      text: s => `He demands a tenth of your coin, ${Math.round(s.gold * 0.1)} dinars, for the caliph's treasury.`,
      choices: s => [{ c: 'pay', label: `Pay ${Math.round(s.gold * 0.1)}`, sub: 'Baghdad will think well of you.' }, { c: 'no', label: 'Refuse', sub: 'He may find you later.' }],
      apply: (s, c) => { if (c === 'pay') { s.gold -= Math.round(s.gold * 0.1); gainRep(s, 'baghdad', 20); return 'He stamps your papers and moves on.'; } s.flags.taxDodge = 1; return 'He writes your name in his book.'; } },
    { id: 'bag_tax2', era: 'baghdad', when: s => s.flags.taxDodge && atCity(s, 'baghdad') && s.day >= 230, who: "The caliph's tax farmer", title: 'The tax farmer again',
      text: s => `He was waiting at the gate. The fine is a fifth of your coin: ${Math.round(s.gold * 0.2)} dinars.`,
      choices: () => [{ c: 'ok', label: 'Pay the fine' }], apply: s => { s.gold -= Math.round(s.gold * 0.2); gainRep(s, 'baghdad', -15); return null; } },
    // Pax Mongolica
    { id: 'mon_paiza', era: 'mongol', when: s => s.day >= 15 && !s.paiza, who: "A khan's officer", title: 'A paiza at a discount',
      text: () => 'An officer of the khan offers you a paiza tablet for 900 dinars, much less than in Tabriz. He does not say where he got it.',
      choices: () => [{ c: 'buy', label: 'Buy it · 900', sub: 'No tolls, fewer bandits.', need: 900 }, { c: 'no', label: 'Decline' }],
      apply: (s, c) => { if (c === 'buy' && s.gold >= 900) { s.gold -= 900; s.paiza = true; return 'The gold tablet is heavy and cold. Border guards will bow.'; } return null; } },
    { id: 'mon_guide', era: 'mongol', when: s => s.day >= 140, who: 'A traveller from Venice', title: 'A traveller from Venice',
      text: () => "He wants to reach the court in Chang'an and asks to travel with your caravans. He will pay 1,200 dinars when he gets there.",
      choices: () => [{ c: 'yes', label: 'Agree', sub: "He pays when one of your caravans reaches Chang'an." }, { c: 'no', label: 'Decline' }],
      apply: (s, c) => { if (c === 'yes') { s.flags.guide = 1; return 'He takes out a notebook and starts writing about you.'; } return null; } },
    { id: 'mon_guide2', era: 'mongol', when: s => s.flags.guide && atCity(s, 'changan'), who: 'The traveller from Venice', title: "Chang'an at last",
      text: () => 'The Venetian pays you 1,200 dinars and promises to make you famous in his book.', choices: () => [{ c: 'ok', label: 'Wish him luck' }],
      apply: s => { s.gold += 1200; return null; } },
    { id: 'mon_plague', era: 'mongol', when: s => Object.keys(s.plague).length > 0, who: 'A physician', title: 'The physician\'s advice',
      text: () => 'A physician says the sickness travels in furs and bales of cotton. Burn yours, and your men will be safe in sick cities.',
      choices: () => [{ c: 'burn', label: 'Burn furs and cotton', sub: 'Your caravans become safe from the sickness.' }, { c: 'no', label: 'Keep the goods' }],
      apply: (s, c) => { if (c !== 'burn') return null; s.cars.forEach(car => { delete car.cargo.furs; delete car.cargo.cotton; }); s.flags.clean = 1; return 'The bales burn with a foul smoke. Your men breathe easier.'; } },
    // Timur
    { id: 'tim_camels', era: 'timur', when: s => s.day >= 30, who: "Timur's quartermaster", title: 'Camels for the army',
      text: () => "Timur's quartermaster demands six camels for the army's baggage train.",
      choices: s => [{ c: 'give', label: 'Give six camels', sub: "Timur's men will watch over your roads.", ok: hereCar(s).camels > 10 }, { c: 'no', label: 'Hide your camels', sub: 'A risk.' }],
      apply: (s, c) => { const car = hereCar(s); if (c === 'give' && car.camels > 10) { car.camels -= 6; if (cargoN(car) > capOf(s, car)) drop(s, car, cargoN(car) - capOf(s, car)); s.flags.timurFriend = 1; gainRep(s, 'samarkand', 30); return 'The quartermaster nods. Bandits will think twice on roads Timur watches.'; } if (rnd(s) < 0.5) s.flags.hidCamels = s.day; return 'You lead your camels into a walled garden and wait.'; } },
    { id: 'tim_camels2', era: 'timur', when: s => s.flags.hidCamels && s.day >= s.flags.hidCamels + 60, who: "Timur's soldiers", title: 'Soldiers at the gate',
      text: () => 'The quartermaster found out. His soldiers take ten camels and leave laughing.', choices: () => [{ c: 'ok', label: 'Nothing to be done' }],
      apply: s => { const car = hereCar(s); const k = Math.min(10, car.camels - 4); car.camels -= k; if (cargoN(car) > capOf(s, car)) drop(s, car, cargoN(car) - capOf(s, car)); return null; } },
    { id: 'tim_builders', era: 'timur', when: s => s.day >= 150, who: "The palace builders", title: 'Carpets in advance',
      text: s => `Timur's palace builders pay 2,000 dinars now for 25 loads of carpets delivered to Samarkand by ${dateOf(s, s.day + 120).short}. If you fail, they want 3,000 back.`,
      choices: () => [{ c: 'yes', label: 'Take 2,000 now', sub: 'Carpets are cheap in Bukhara and Tabriz.' }, { c: 'no', label: 'Decline' }],
      apply: (s, c) => { if (c !== 'yes') return null; s.gold += 2000; s.active.push({ id: ++s.cseq, from: 'samarkand', to: 'samarkand', g: 'carpets', n: 25, price: 0, until: s.day + 120, got: 0, fine: 3000 }); return 'The builders count out the coins. The clock is running.'; } },
    // the last caravans
    { id: 'last_venice', era: 'last', when: s => s.day >= 100, who: 'The Venetian factors', title: 'An offer for your name',
      text: () => 'The Venetian factors offer 3,000 dinars to take over your customers in Aleppo and Constantinople. Your standing there would be gone.',
      choices: () => [{ c: 'yes', label: 'Sell your customers · +3,000' }, { c: 'no', label: 'Keep your name' }],
      apply: (s, c) => { if (c !== 'yes') return null; s.gold += 3000; s.rep.aleppo = 0; s.rep.constantinople = 0; return 'The factors smile. Western buyers now ask for them, not you.'; } },
    { id: 'last_shaybani', era: 'last', when: s => s.day >= sday(s, 200) && cityOpen(s, 'bukhara'), who: 'Uzbek horsemen', title: 'New masters in Bukhara',
      text: () => 'Shaybanid horsemen have taken Bukhara. Their governor wants 800 dinars from every merchant house, or he seizes its storehouse.',
      choices: () => [{ c: 'pay', label: 'Pay 800', need: 800 }, { c: 'no', label: 'Refuse', sub: 'You lose your Bukhara storehouse and standing.' }],
      apply: (s, c) => { if (c === 'pay' && s.gold >= 800) { s.gold -= 800; gainRep(s, 'bukhara', 10); return 'The governor nods and moves to the next house.'; } delete s.store.bukhara; s.rep.bukhara = 0; return 'His men empty your storehouse.'; } },
    // any era with a friendly rival
    { id: 'partner', era: '*', when: s => s.day >= daysOf(s) * 0.3 && s.rivals.some(r => r.persona === 'friendly' && !r.gone), who: s => ({ ri: s.rivals.findIndex(r => r.persona === 'friendly') }), title: 'A partnership',
      text: s => `${s.rivals.find(r => r.persona === 'friendly').name} offers a partnership: pay 600 dinars now and receive a quarter of his profits for 120 days.`,
      choices: () => [{ c: 'yes', label: 'Become partners · 600', need: 600 }, { c: 'no', label: 'Go it alone' }],
      apply: (s, c) => { if (c === 'yes' && s.gold >= 600) { s.gold -= 600; s.partner = { ri: s.rivals.findIndex(r => r.persona === 'friendly'), until: s.day + 120 }; moodShift(s, s.partner.ri, 25); return 'You clasp hands. His profits are partly yours now.'; } if (c === 'no') moodShift(s, s.rivals.findIndex(r => r.persona === 'friendly'), -10, 'you turned down his partnership'); return null; } },
    // the moneylender
    { id: 'grace', era: '*', manual: true, who: 'lender', title: 'The moneylender',
      text: s => `${ERA[s.era].lender} paid your men when your purse ran dry. He offers two months without interest if you swear to repay, though people will hear of it.`,
      choices: () => [{ c: 'yes', label: 'Swear and take the grace', sub: 'No interest for 60 days. Your home city trusts you less.' }, { c: 'no', label: 'Pay interest as usual' }],
      apply: (s, c) => { if (c !== 'yes') return null; s.graceUntil = s.day + 60; gainRep(s, ERA[s.era].home, -15); return 'He writes the oath in his ledger.'; } },
    { id: 'warn', era: '*', manual: true, who: 'lender', title: 'A letter from the moneylender',
      text: s => `Your debt has grown to ${Math.round(s.debt)} dinars. ${ERA[s.era].lender} wants 500 now as a sign of good faith.`,
      choices: () => [{ c: 'pay', label: 'Pay 500', need: 500 }, { c: 'no', label: 'Ask for patience', sub: 'He may send men.' }],
      apply: (s, c) => { if (c === 'pay' && s.gold >= 500) { s.gold -= 500; s.debt -= 500; s.flags.warned = 0; return 'He sends back a polite note.'; } s.flags.warned = s.day; return 'He does not reply.'; } },
    { id: 'men', era: '*', manual: true, who: 'lender', title: "The moneylender's men",
      text: () => 'Three large men are waiting by your camels. They take what they think you owe.',
      choices: () => [{ c: 'ok', label: 'Let them' }],
      apply: s => { const want = s.debt * 0.2; let took = Math.min(s.gold, want); s.gold -= took; if (took < want) { const car = hereCar(s), v = cargoValue(s, car); if (v > 0) { const share = Math.min(0.5, (want - took) / v); loseShare(s, car, share); took += v * share; } } s.debt = Math.max(0, s.debt - took); s.flags.menDay = s.day; s.flags.warned = 0; return `They took about ${Math.round(took)} dinars' worth and struck it from your debt.`; } }
  ];
  const STORY = Object.fromEntries(STORIES.map(x => [x.id, x]));
  function raiseStory(s, key) {
    const st = STORY[key], who = typeof st.who === 'function' ? st.who(s) : st.who;
    const p = { id: ++s.evSeq, car: hereCar(s).id, type: 'story', key, title: st.title, text: st.text(s), choices: st.choices(s), who }; if (st.art) p.art = st.art;
    s.pending.push(p); s.storyDone[key] = (s.storyDone[key] || 0) + 1;
    return p;
  }
  function storyCheck(s) {
    if (s.pending.some(p => p.type === 'story')) return;
    const st = STORIES.find(x => !x.manual && (x.era === s.era || x.era === '*') && !s.storyDone[x.id] && x.when(s));
    if (st) raiseStory(s, st.id);
  }
  function lenderDay(s) {
    const e = ERA[s.era], heavy = s.debt > Math.max(1500, e.debt) * 1.6;
    if (s.day % 30 === 15 && heavy && !s.flags.warned && !(s.flags.menDay && s.day - s.flags.menDay < 120)) raiseStory(s, 'warn');
    else if (s.flags.warned && s.day - s.flags.warned >= 60 && heavy) raiseStory(s, 'men');
  }
  function houseDay(s) {
    if (hasHeir(s, 'company') && s.day % 30 === 0) { s.gold += 50; s.stats.heir = (s.stats.heir || 0) + 50; }
    if (s.flags.zamorin && s.day - s.flags.zamorin === 240) { s.gold += 1050; note(s, "The Zamorin's treasurer has repaid your loan: 1,050 dinars.", 'good'); }
    if (s.loanOut && s.day >= s.loanOut.due) { if (rnd(s) < 0.8) { s.gold += s.loanOut.amt; note(s, `The khagan's treasurer repaid ${s.loanOut.amt} dinars, as promised.`, 'good'); } else note(s, "The khagan's treasurer sends excuses instead of silver. The loan is lost.", 'bad'); s.loanOut = null; }
    if (s.flags.workshop && (s.day - s.flags.workshop) % 45 === 0) { const st = (s.store.samarkand = s.store.samarkand || {}), y = st.paper || (st.paper = { n: 0, cost: 0 }); y.cost = y.cost * y.n / (y.n + 10); y.n += 10; note(s, 'Ten loads of paper from your workshop are waiting in your Samarkand storehouse.', 'good'); }
  }
  // rivals act on their own: racing you to a bazaar, buying up a city's goods
  function rivalDay(s) {
    s.races = (s.races || []).filter(x => {
      if (x.day !== s.day) return x.day > s.day;
      const r = s.rivals[x.ri]; if (!r || r.gone || !cityOpen(s, x.city)) return false;
      const n = 10 + rint(s, 8), q = quote(s, x.city, x.g, n, 'sell', true); r.gold += q.total; push(s, x.city, x.g, -n);
      note(s, `${r.name} reached ${cn(s, x.city)} ahead of you and sold ${n} loads of ${G[x.g].name.toLowerCase()} there.`, 'rival', x.ri);
      return false;
    });
    s.rivals.forEach((r, ri) => {
      if (r.gone) return;
      const m = moodOf(r);
      if (s.day % 10 === 0 && m) r.mood = m > 0 ? Math.max(0, m - 2) : Math.min(0, m + 2);
      const me = s.cars.find(c => !c.mode || c.mode === 'manual');
      if (m <= -35 && r.persona === 'sly' && me && rnd(s) < 1 / 45) {
        const dest = me.trip ? (me.trip.dest || me.trip.to) : pick(s, world(s.era).adj[me.at].map(e => e.to));
        s.heat[dest] = s.day + 25; note(s, `Word on the road: ${r.name} has paid riders to watch the roads around ${cn(s, dest)}.`, 'rival', ri);
      } else if (m <= -35 && r.persona !== 'sly' && r.persona !== 'bold' && rnd(s) < 1 / 60) {
        const ids = Object.keys(s.visited).filter(id => (s.rep[id] || 0) > 10); if (ids.length) { const id = pick(s, ids); s.rep[id] = Math.max(0, s.rep[id] - 8); note(s, `${r.name} is spreading tales about you in ${cn(s, id)}. Your standing there falls.`, 'rival', ri); }
      } else if (m >= 35 && s.day % 20 === (ri * 7) % 20) {
        const t = makeRumour(s, r.at || ERA[s.era].home, 'letter'); if (t && t.text) note(s, `${r.name} writes to you: ${t.text}`, 'news', ri);
      }
      if (r.persona === 'sly' && rnd(s) < 1 / 70) {
        const w = world(s.era), id = pick(s, w.ids), g = w.cities[id].prod.length ? pick(s, w.cities[id].prod) : null; if (!g) return;
        push(s, id, g, 20); r.gold -= 20 * askNow(s, id, g); r.cargo[g] = { n: 20, cost: askNow(s, id, g) };
        note(s, `${r.name} bought up every cheap load of ${G[g].name.toLowerCase()} in ${cn(s, id)}.`, 'rival', ri);
      }
    });
  }

  // ---------- one day passes ----------
  function note(s, text, kind, who) { const e = { day: s.day, text, kind: kind || '' }; if (who != null) e.who = who; s.log.unshift(e); if (s.log.length > 60) s.log.length = 60; s.fresh.push(e); }
  function tick(s) {
    if (s.over) return;
    const e = ERA[s.era], w = world(s.era);
    s.day++;
    // bazaars drift, recover from big trades, and now and then a shortage or a glut appears
    w.ids.forEach(id => {
      goodsNow(s).forEach(g => {
        const mk = s.mk[id][g];
        mk.m += RECOVER * (1 - mk.m);
        mk.w = Math.min(1.3, Math.max(0.75, (mk.w || 1) + TREND_PULL * (1 - (mk.w || 1)) + TREND_NOISE * gauss(s)));
        mk.sh = 1 + (mk.sh - 1) * SHOCK_FADE;
        if (rnd(s) < SHOCK_CHANCE) {
          const up = !w.cities[id].prod.includes(g) && rnd(s) < 0.7;
          mk.sh = up ? 1.5 + rnd(s) * 0.6 : 0.55 + rnd(s) * 0.15;
          // the road talks: big news reaches you as a rumour more often than not
          if (rnd(s) < 0.5) { const txt = `${w.cities[id].name} ${up ? 'is short of' : 'is flooded with'} ${G[g].name.toLowerCase()}.`; note(s, 'Word on the road: ' + txt, 'news'); }
        }
      });
      s.camelM[id] = Math.min(1, Math.max(0, s.camelM[id] + (rnd(s) - 0.5) * 0.2));
    });
    // wages and interest. When the purse is empty your men wait for their pay and take it from your next sale;
    // only after a month unpaid does the lender pay them and add it to your debt
    settleOwed(s);
    const wg = wages(s); s.gold -= wg; s.stats.wages += wg;
    if (s.day % 30 === 0 && s.debt > 0 && !(s.graceUntil > s.day)) { const i = s.debt * rateOf(s); s.debt += i; s.stats.interest += i; note(s, `Interest this month: ${Math.round(i)} added to your debt to ${e.lender}.${s.gold > 400 ? ' Repaying some at any town lowers it.' : ''}`, ''); }
    if (s.gold < 0) {
      s.owed = (s.owed || 0) - s.gold; s.gold = 0;
      if (!s.owedSince) { s.owedSince = s.day; note(s, 'Your purse is empty. Your men will take their wages out of your next sale.', 'bad'); }
    }
    if (s.owed > 0 && s.owedSince && s.day - s.owedSince >= 30) {
      const owe = Math.round(s.owed); s.debt += owe; s.owed = 0; s.owedSince = 0;
      note(s, `Your men waited a month for their wages. ${e.lender} paid them and added ${owe} to your debt.`, 'bad');
      if (!s.flags.graced) { s.flags.graced = 1; raiseStory(s, 'grace'); }
    }
    lenderDay(s);
    expireContracts(s);
    houseDay(s);
    investDay(s);
    propsDay(s);
    taskCheck(s);
    if (s.day % 5 === 0) { s.hist.push([s.day, Math.round(netWorth(s))]); if (s.hist.length > 400) s.hist.splice(1, 1); }
    // era events, and now and then a band of raiders gathers near a city
    eraDay(s);
    if (rnd(s) < 0.008) { const id = pick(s, w.ids); s.heat[id] = s.day + 40; note(s, `Raiders have been seen on the roads around ${w.cities[id].name}.`, 'news'); }
    // rivals
    s.rivals.forEach((r, i) => { if (!r.gone) rivalStep(s, r, i); });
    rivalDay(s);
    // your caravans
    s.cars.forEach(car => {
      const agent = car.mode && car.mode !== 'manual';
      if (car.at) {
        if (agent) { if (!(car.waitUntil > s.day)) agentAct(s, car); return; }
        if (car.waitUntil && car.waitUntil <= s.day) {
          car.waitUntil = 0;
          const so = car.sailOn; car.sailOn = null;
          if (so && depart(s, car, so.to, 'fast', so.ins)) { note(s, `The wind has turned. ${car.id ? car.name + "'s ship sets" : 'Your ship sets'} sail for ${world(s.era).cities[so.to].name}.`, 'good'); return; }
          if (so) note(s, `The wind has turned, but your ship cannot sail for ${world(s.era).cities[so.to].name} now.`, 'bad');
          s.arrived.push(car.id);
        }
        return;
      }
      const t = car.trip; t.done++; t.elapsed = (t.elapsed || 0) + 1;
      const hx = car.cargo.horses;
      if (hx && isLane(roadBetween(t.from, t.to)) && rnd(s) < Math.min(0.85, hx.n * 0.01)) { hx.n--; t.dead = (t.dead || 0) + 1; s.stats.horsesDied = (s.stats.horsesDied || 0) + 1; if (!hx.n) delete car.cargo.horses; }
      while (t.events.length && t.events[0].at <= t.done) { const ev = t.events.shift(); raise(s, car, ev); }
      if (agent) agentEvents(s, car);
      if (t.done >= t.days && !s.pending.some(p => p.car === car.id)) { if (t.path && t.leg < t.path.length - 2) nextLeg(s, car); else arrive(s, car); }
    });
    storyCheck(s);
    if (!s.free && s.day >= daysOf(s)) finish(s);
  }
  function arrive(s, car) {
    const t = car.trip, w = world(s.era);
    car.at = t.to; car.trip = null; car.waitUntil = 0;
    if (s.plague[car.at] && !s.flags.clean) { const lc = Math.min(car.camels - 4, Math.ceil(car.camels * 0.12)), lg = Math.ceil(car.guards * 0.25); car.camels -= lc; car.guards -= lg; s.stats.plague += lc; if (cargoN(car) > car.camels) drop(s, car, cargoN(car) - car.camels); note(s, `The sickness in ${w.cities[car.at].name} killed ${lc} camels and ${lg} guards.`, 'bad'); }
    learn(s, car.at, 'seen');
    s.visited[car.at] = (s.visited[car.at] || 0) + 1;
    revealNear(s, car.at, 1);
    const own = !car.mode || car.mode === 'manual', e0 = ERA[s.era];
    if (t.dead) { const m = `${t.dead} load${t.dead > 1 ? 's' : ''} of horses died at sea.`; if (own) note(s, m, 'bad'); else agentNote(s, car, m.toLowerCase()); }
    const duty = e0.dutyFlag && s.flags[e0.dutyFlag] ? 0 : (e0.duty || {})[car.at];
    if (duty && cargoN(car)) { const v = Math.round(cargoValue(s, car) * duty); if (v > 0) { if (s.gold >= v) s.gold -= v; else { const short = v - Math.max(0, s.gold); s.gold = Math.max(0, s.gold - v); loseShare(s, car, short / Math.max(1, cargoValue(s, car))); } s.stats.tolls += v; if (own) note(s, `The harbour officials of ${w.cities[car.at].name} take their duty: ${v} dinars.`, ''); } }
    if (e0.task && e0.task.arrive && !s.taskDone && own && e0.task.arrive(s, car)) completeTask(s);
    // the giraffe for the emperor goes aboard the treasure fleet
    if (s.flags.giraffe && car.id === 0 && car.at === fleetAt(s)) { const pay = 900; delete s.flags.giraffe; s.gold += pay; s.stats.giraffe = pay; note(s, `The admiral's men lead the giraffe up the gangway to cheers: a qilin for the emperor. The envoy pays you ${pay} dinars.`, 'good'); }
    // opening the road: the court pays for every new city a caravan of your house reaches
    if (e0.envoy && s.visited[car.at] === 1 && car.at !== e0.home && !s.free) { const pay = e0.envoy; s.gold += pay; s.stats.envoy = (s.stats.envoy || 0) + pay; note(s, `The court pays ${pay} dinars for the first news of ${w.cities[car.at].name}.`, 'good'); }
    if (car.mode && car.mode !== 'manual') car.waitUntil = s.day + 1; // an agent rests a day, then trades
    else s.arrived.push(car.id);
    storyCheck(s);
  }
  function eraDay(s) {
    const e = ERA[s.era], w = world(s.era);
    if (e.paper && s.day === sday(s, e.paper.day)) {
      note(s, 'News from the Talas river: the Arabs have beaten the Chinese. Chinese prisoners have taught Samarkand to make paper, which it sells cheaply now, and Chinese silk grows scarce for a while.', 'news');
      if (e.netLetters) w.ids.forEach(id => { if (s.mk[id].silk) s.mk[id].silk.sh = Math.max(s.mk[id].silk.sh, 1.55); });
    }
    if (e.letters && s.day % e.letters === 0) { const r = makeRumour(s, e.home, 'letter'); if (r && r.text) note(s, 'A letter from your agent: ' + r.text, 'news'); }
    if (e.sieges) e.sieges.forEach(x => {
      const from = sday(s, x.from), to = sday(s, x.to);
      if (s.day === from - (x.lead || 15)) note(s, x.warn || `Timur's army is marching on ${w.cities[x.city].name}.`, 'news');
      if (s.day === from) { s.closed[x.city] = { until: to, why: x.why || "Timur's army besieges it" }; if (x.flag) s.flags[x.flag] = 1; note(s, x.fall || `${w.cities[x.city].name} is under siege. Its gates are shut.`, 'bad'); }
      if (s.day === to) { if (!x.noRebuild) s.rebuild[x.city] = { until: to + 60 }; note(s, x.end || `The siege of ${w.cities[x.city].name} is over. The city is rebuilding and pays dearly for goods.`, 'news'); }
    });
    // the sickness leaves a city after about two and a half months and never returns there: a front that moves west and passes
    if (e.plague) {
      const gone = s.plagueGone || (s.plagueGone = {}), healed = Object.keys(s.plague).filter(id => s.day - s.plague[id] >= 75);
      healed.forEach(id => { delete s.plague[id]; gone[id] = s.day; });
      if (healed.length) note(s, `The sickness has passed from ${healed.map(id => w.cities[id] ? w.cities[id].name : id).join(', ')}. Buyers are back in the bazaar.`, 'good');
    }
    if (e.plague && s.day >= sday(s, e.plague.day) && (s.day - sday(s, e.plague.day)) % e.plague.every === 0) {
      const hit = Object.keys(s.plague), gone = s.plagueGone || {};
      let next;
      if (!hit.length) next = Object.keys(gone).length ? [] : [e.plague.start];
      else { const cand = new Set(); hit.forEach(id => w.adj[id].forEach(x => { if (!s.plague[x.to] && !gone[x.to]) cand.add(x.to); })); const west = [...cand].sort((a, b) => C[a].lon - C[b].lon); next = west.slice(0, 1 + rint(s, 2)); }
      next.forEach(id => { s.plague[id] = s.day; note(s, `A sickness has reached ${w.cities[id].name}. Buyers stay home, and caravans that stop there lose men and camels.`, 'bad'); });
    }
    shareDay(s);
    if (e.telegraph) (e.telegraph.add || []).forEach(a => { if (s.day === sday(s, a.day) && a.text) note(s, a.text, 'news'); });
    if (e.timeline) e.timeline.forEach(x => { if (s.day === sday(s, x.day)) { if (x.flag) s.flags[x.flag] = 1; note(s, x.text, x.kind || 'news'); } });
    if (e.treasure) {
      fleetStops(s).forEach(([c, a, b]) => {
        if (a > 10 && s.day === a - 10) note(s, `The treasure fleet is expected at ${w.cities[c].name} in about ten days. There it will sell Chinese silk and porcelain cheap and pay a third more for everything else.`, 'news');
        if (a > 0 && s.day === a) note(s, `The treasure fleet has anchored at ${w.cities[c].name}. It stays until ${dateOf(s, b).short}.`, 'good');
        if (s.day === b + 1) note(s, `The treasure fleet has left ${w.cities[c].name}.`, 'news');
      });
      if (s.day === sday(s, e.treasure.death)) note(s, 'Admiral Zheng He has died at Calicut. His captains are taking the fleet home.', 'bad');
      if (s.day === sday(s, e.treasure.gone)) {
        s.flags.ban = 1; note(s, 'The treasure fleet has sailed home, and the emperor has ended the voyages for good. Chinese silk and porcelain grow dear in every port.', 'bad');
        if (s.flags.giraffe) { delete s.flags.giraffe; note(s, "With the fleet gone, you leave the giraffe with the Sultan of Malacca's gardeners. Its keeper weeps.", ''); }
      }
    }
    if (e.fleet && w.cities[e.fleet.city]) {
      const fd = doyOf(e.fleet.month, e.fleet.day), now = doyNow(s), open = cityOpen(s, e.fleet.city);
      if (open && now === (fd - 15 + 365) % 365) note(s, `The India fleet is expected in ${w.cities[e.fleet.city].name} in about two weeks. ${G[e.fleet.g].name} will be cheap there for a while.`, 'news');
      if (open && now === fd) { s.mk[e.fleet.city][e.fleet.g].sh = 0.5; ['baghdad'].forEach(id => { if (s.mk[id] && s.mk[id][e.fleet.g]) s.mk[id][e.fleet.g].sh = Math.min(s.mk[id][e.fleet.g].sh, 0.8); }); note(s, `The India fleet has reached ${w.cities[e.fleet.city].name}. Its bazaar is full of cheap ${G[e.fleet.g].name.toLowerCase()}.`, 'good'); }
    }
    festivalsHere(s).forEach(f => {
      const n = festIn(s, f);
      if (n === 20) note(s, `In 20 days ${f.name} begins in ${f.cities.map(c => w.cities[c].name).join(', ')}. For ${f.len} days they pay about ${Math.round((f.mul - 1) * 100)}% more for ${f.goods.map(g => G[g].name.toLowerCase()).join(', ')}.`, 'news');
      else if (n === 0 && festIn(s, f, s.day - 1) !== 0) note(s, `${f.name[0].toUpperCase() + f.name.slice(1)} has begun in ${f.cities.map(c => w.cities[c].name).join(', ')}.`, 'news');
    });
    if (w.cities.kashgar && (w.cities.ferghana || w.cities.samarkand)) {
      const dt = dateOf(s);
      if (dt.month === 10 && dt.day === 15) note(s, 'Snow is coming to the Pamirs. From December to the end of February no caravan crosses the passes west of Kashgar.', 'news');
      if (dt.month === 11 && dt.day === 1) note(s, 'The passes west of Kashgar are closed by snow until March.', 'bad');
      if (dt.month === 2 && dt.day === 1) note(s, 'The passes west of Kashgar are open again.', 'good');
    }
    if (e.decline && s.day > 0 && s.day % 120 === 0) note(s, 'More ships from the west have reached India. Spices, silk and porcelain fetch less in the western bazaars.', 'news');
  }
  function finish(s) {
    if (s.over) return;
    s.over = true; s.hist.push([s.day, Math.round(netWorth(s))]);
    s.final = { nw: Math.round(netWorth(s)), stars: starsFor(s, netWorth(s)) };
  }
  // after the deadline you may trade on; the stars stay as they were on the last day
  function continueEra(s) { if (!s.over || !s.final) return false; s.over = false; s.free = true; s.retired = false; note(s, 'The era is over, but your caravans trade on. Your stars are kept.', 'news'); return true; }
  // the clock may run only when no caravan waits for orders and nothing needs an answer
  function needsYou(s) { return s.pending.length > 0 || s.cars.some(c => (!c.mode || c.mode === 'manual') && c.at && !(c.waitUntil > s.day)); }

  // ---------- a new era ----------
  function newCar(id, name, at, camels, guards, mode, kind) { return { id, name, at, trip: null, camels, guards, cargo: {}, waitUntil: 0, mode: mode || 'manual', route: [], budget: 0.5, log: [], earned: 0, kind: kind || 'land' }; }
  const CHALLENGES = {
    nodebt: { name: 'No credit', text: 'No debt, but 40% less coin to start.' },
    raiders: { name: 'Raiders', text: 'Twice as many bandits on every road.' },
    short: { name: 'Short time', text: '30% fewer days. Stars need 25% less worth.' },
    thin: { name: 'Thin bazaars', text: 'Prices move faster with every load you trade.' }
  };
  function migrate(s) {
    const d = { rep: {}, store: {}, up: {}, offers: {}, active: [], cseq: 0, flags: {}, storyDone: {}, races: [], hist: [[0, 0]], partner: null, loanOut: null, mods: [], days: ERA[s.era].days };
    Object.entries(d).forEach(([k, v]) => { if (s[k] == null) s[k] = v; });
    ['biggest', 'contracts', 'longest', 'partner'].forEach(k => { if (s.stats[k] == null) s.stats[k] = 0; });
    s.rivals.forEach((r, i) => { if (!r.persona) r.persona = PERSONAS[i % 4]; });
    // goods added in later versions get a bazaar of their own
    const w = world(s.era); w.ids.forEach(id => { s.mk[id] = s.mk[id] || {}; w.goods.forEach(g => { if (!s.mk[id][g]) s.mk[id][g] = { m: 1, w: 1, sh: 1 }; if (s.mk[id][g].w == null) s.mk[id][g].w = s.mk[id][g].m; s.mk[id][g].m = Math.min(s.mk[id][g].m, 1.2); }); });
    w.ids.forEach(id => { if (s.camelM[id] == null) s.camelM[id] = 0.5; if (s.mapped && s.mapped[id] == null && id === 'basra' && s.mapped.baghdad != null) s.mapped[id] = s.day; });
    if (!s.mapped && !s.mappedSet) { s.mapped = null; s.mappedSet = 1; }
    if (typeof s.taskDone === 'number') { if (s.taskDone > 0 || (s.stats && s.stats.task)) { s.taskDay = s.taskDone; s.taskDone = true; } else delete s.taskDone; }
    // older saves let the sickness stay for ever: clear outbreaks that are long over
    if (s.plague && ERA[s.era] && ERA[s.era].plague) { s.plagueGone = s.plagueGone || {}; Object.keys(s.plague).forEach(id => { if (s.day - s.plague[id] >= 75) { delete s.plague[id]; s.plagueGone[id] = s.day; } }); }
    if (s.cartaz == null) s.cartaz = false;
    if (s.owed == null) { s.owed = 0; s.owedSince = 0; }
    ['seen', 'investments', 'offersInv', 'props'].forEach(k => { if (s[k] == null) s[k] = k === 'investments' || k === 'props' ? [] : {}; });
    s.cars.forEach(c => { if (c.id > 0 && !c.paid) c.paid = SECOND_CARAVAN; if (c.id > 0 && (!c.name || c.name === 'Second caravan')) c.name = AGENT_NAMES[(c.id - 1) % AGENT_NAMES.length]; });
    s.cars.forEach(c => { if (!c.mode) c.mode = 'manual'; if (!c.kind) c.kind = isSea(s) ? 'sea' : 'land'; });
    if (!s.heir) s.heir = [];
    return s;
  }
  const PERSONAS = ['bold', 'friendly', 'sly', 'bold'];
  function newRun(eraId, seed, opts) {
    const e = ERA[eraId], w = world(eraId), mods = (opts && opts.mods) || [];
    const s = {
      v: 4, era: eraId, seed: (seed == null ? Math.floor(Math.random() * 2 ** 31) : seed) | 0, day: 0, gold: mods.includes('nodebt') ? Math.round(e.gold * 0.6) : e.gold, debt: mods.includes('nodebt') ? 0 : e.debt,
      mods, days: Math.round(e.days * (mods.includes('short') ? 0.7 : 1)), daily: (opts && opts.daily) || null,
      rep: {}, store: {}, up: {}, offers: {}, active: [], cseq: 0, flags: {}, storyDone: {}, races: [], hist: [], partner: null, loanOut: null, seen: {}, investments: [], offersInv: {}, props: [], pseq: 0,
      cars: [newCar(0, e.sea ? 'Your ship' : 'Your caravan', e.home, e.camels, e.guards, 'manual', e.sea ? 'sea' : 'land')], mk: {}, heir: ((opts && opts.heir) || []).filter(h => HEIRLOOMS[h]), camelM: {}, known: {}, rumours: [], log: [], fresh: [], arrived: [],
      pending: [], evSeq: 0, closed: {}, rebuild: {}, plague: {}, heat: {}, visited: {}, questDone: 0, paiza: false, cartaz: false, owed: 0, owedSince: 0,
      stats: { bought: 0, sold: 0, profit: 0, wages: 0, interest: 0, trips: 0, fightsWon: 0, tolls: 0, robbed: 0, plague: 0, biggest: 0, contracts: 0, longest: 0, partner: 0 }, over: false, final: null, rivals: []
    };
    w.ids.forEach(id => { s.mk[id] = {}; w.goods.forEach(g => { s.mk[id][g] = { m: 1, w: 0.88 + rnd(s) * 0.24, sh: 1 }; }); s.camelM[id] = rnd(s); });
    // a few shortages to discover from day one
    for (let i = 0; i < 2; i++) { const id = pick(s, w.ids.filter(x => x !== e.home)), g = pick(s, goodsNow(s).filter(g => !w.cities[id].prod.includes(g))); s.mk[id][g].sh = 1.6 + rnd(s) * 0.5; }
    e.houses.slice(0, e.rivals).forEach((name, i) => {
      const at = pick(s, w.ids);
      s.rivals.push({ name, color: RIVAL_COLORS[i % 4], persona: PERSONAS[i % 4], at, trip: null, cap: 12 + i * 3, maxCap: 30 + i * 5, gold: e.gold * 1.5, cargo: {}, rest: rint(s, 4), mood: PERSONAS[i % 4] === 'friendly' ? 20 : 0 });
    });
    // a mixed era starts with a ship too, under its own captain
    if (e.ship) { const sh = newCar(1, e.ship.captain || AGENT_NAMES[0], e.ship.at, e.ship.units, e.ship.guards, 'auto', 'sea'); sh.paid = SECOND_CARAVAN * 0.7; s.cars.push(sh); }
    // what the family hands down
    const c0 = s.cars[0];
    if (hasHeir(s, 'han')) c0.guards += 1;
    if (hasHeir(s, 'abbas')) c0.camels += 4;
    if (hasHeir(s, 'last')) s.gold = Math.round(s.gold * 1.05);
    if (hasHeir(s, 'treasure')) s.rep[e.home] = STAND_AT[1];
    s.mapped = {}; revealNear(s, e.home, (e.reveal || 2) + (hasHeir(s, 'monsoon') ? 1 : 0)); s.newMapped = [];
    learn(s, e.home, 'seen');
    if (hasHeir(s, 'greatgame')) w.adj[e.home].forEach(x => learn(s, x.to, 'letter'));
    if (e.shares) { s.sp = e.shares.price; s.sph = [e.shares.price]; s.shares = { n: 0, cost: 0 }; }
    s.hist.push([0, Math.round(netWorth(s))]);
    note(s, `${dateOf(s).text}. Your ${e.sea ? 'ship rides at anchor' : 'caravan waits'} in ${w.cities[e.home].name}.${e.ship ? ` Your ship lies at ${w.cities[e.ship.at].name} under ${e.ship.captain}.` : ''}${s.debt ? ` You owe ${e.lender} ${s.debt.toLocaleString('en-US')} dinars at ${pctRate(rateOf(s))} a month.` : ' You owe nobody anything.'}`, '');
    s.fresh = [];
    return s;
  }

  const api = {
    GOODS, G, CITIES, C, ROADS, ERAS, KIND, SEASON_NOTE, seasonOf, ERA, ERA_CITIES, TERRAIN_NAME, MONTHS, RANKS,
    CAMEL_PRICE, GUARD_HIRE, GUARD_WAGE, CAMEL_FODDER, MAX_CAMELS, MAX_GUARDS, isSea, unitPrice, fodder, maxUnits, minUnits, isLane, windAt, windFor, laneYear, laneOpensIn, blocked, basinOf, WIND, STORM, LAND, RUMOUR_COST, SECOND_CARAVAN,
    world, roadBetween, dateOf, mid, quote, sellQuote, askNow, bidNow, tagOf, depth, goodsNow, paperOn, cityOpen, eraMul,
    cargoN, free, cargoValue, wages, netWorth, starsFor, rankOf, learn, bestKnown, questLeft,
    buy, sell, camelPrice, buyCamels, sellCamels, hireGuards, dismissGuards, atHome, borrowLimit, repay, borrow,
    cottonMul, pathDays, windWait, rateOf, pctRate, settleOwed, monthlyCost, isMixed, hasSea, carSea, canUse, isPort, hireKinds, steamOn, railOpen, isRailLeg, canalShut, eraRoad, coalPrice, legCosts, wiresNow, wireCost, sendWire,
    shareOn, sharePosts, shareValue, shareQuote, buyShares, sellShares, HEIRLOOMS, hasHeir, feeOf,
    buyRumour, buyPaiza, buyCartaz, fleetAt, fleetPos, fleetStops, fleetPath, CHINA_GOODS, CONTRABAND, GIRAFFE_ROOM, hireSecond, taskProg, completeTask, FESTIVALS, festivalsHere, festIn, festOn, festMul, festivalNow, PASSES, isPass, passClosed, summer, FRAGILE, mapped, reveal, revealNear, mapCost, canBuyMap, buyMap, giftCost, moodOf, moodWord, sendGift, buyoutPrice, canBuyOut, buyOut, rivalWorth, hireCaravan, canHire, hireHere, caravanCost, carCap, disband, PROPS, MAX_LVL, PROP_WORTH, propCost, propBase, propRent, propMade, propWorking, propAt, hasProp, propValue, canBuildAt, build, upgradeProp, sellProp, wsLoads, wait, retire, tripDays, tollFor, dangerOf, banditChance, routeTo, planTrip, depart, resolve,
    rivalWorth, tick, needsYou, newRun, finish, continueEra, realmOf,
    STANDING, STAND_AT, repTier, canStore, storeGoods, fetchGoods, UPGRADES, upCost, buyUpgrade, offersAt, acceptContract, contractLeft, contractsFor,
    rumourCost, CHALLENGES, hasMod, daysOf, sday, starTargets, migrate, capOf, storeValue, canBorrow, insurancePrice, investOffers, invest, investValue, setAgent, AGENT_FEE
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Karvon = api;
})(typeof window !== 'undefined' ? window : globalThis);
