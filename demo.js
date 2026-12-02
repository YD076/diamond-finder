// Echte advertenties uit de zoekronde van 1 december 2026 (Marktplaats, 50 km rond 4823MC).
// Vergelijkingsprijzen = vraagprijzen van gebruikte exemplaren op Marktplaats, opgezocht op 1 december 2026.
// Verkoopprijsschattingen bij partijen/defecte machines zijn handmatig en onzeker.
// De oude verzonnen voorbeelddata staat in demo-voorbeeld.js.
const MP = 'https://www.marktplaats.nl';
const D = '2026-12-01';
const vraag = (prijzen, bron) => prijzen.map(prijs => ({ prijs, soort: 'vraag', datum: D, bron }));
self.DEMO_DEALS = [
  {
    id: 'mp-2472700199', titel: 'Kärcher BR 40/10 C schrobzuigmachine', platform: 'Marktplaats',
    url: MP + '/v/zakelijke-goederen/machines-en-bouw-onderhoud-en-reiniging/m2472700199-karcher-br-40-10-c-schrobmachine',
    plaats: "'s-Hertogenbosch", vraagprijs: 110, reparatie: 0, verzending: 0, platformPct: 0, platformVast: 0,
    verkoopkans: 'middel', toegevoegd: '2026-12-02T18:20:00', door: 'Zoekronde', status: 'nieuw',
    notitie: 'Geplaatst 2 dec. Volgens verkoper gebruikssporen maar werkt prima, borstels zgan. Prijs opvallend laag: vraag of hij écht werkt (pomp, zuigmotor) en laat hem ter plekke draaien. Nieuw ~€2.400. Maar één gebruikte vergelijking gevonden, dus schatting onzeker.',
    comps: [{ prijs: 380, soort: 'vraag', datum: '2026-12-02', bron: 'Marktplaats, gebruikte BR 40/10 C' }],
  },
  {
    id: 'mp-2472325066', titel: 'Volledige hoveniersinventaris (trilplaat, aggregaat, compressor, kettingzaag, bosmaaiers, …)', platform: 'Marktplaats',
    url: MP + '/v/tuin-en-terras/hand-tuingereedschap/m2472325066-vollediig-hovenier-inventaris',
    plaats: 'Ouderkerk aan de Amstel', afstandKm: 75, vraagprijs: 1250, reparatie: 200, verzending: 0, platformPct: 0, platformVast: 0, extraUren: 16,
    verkoopkans: 'middel', verkoopprijsHandmatig: 2500, toegevoegd: '2026-12-01T21:00:00', door: 'Zoekronde', status: 'nieuw',
    notitie: 'Vandaag geplaatst, 0x bewaard. Verkoopwaarde €2.500 is een RUWE gok op basis van de opsomming (o.a. trilplaat, aggregaat, compressor, lasapparaat, straathamers, tegelwagen, kettingzaag, bosmaaiers, Makita grasmaaier): eerst foto\'s en merken opvragen. Bus of aanhanger nodig. Veel verkoopwerk (~16 u).',
    comps: [],
  },
  {
    id: 'mp-2472059610', titel: '3x Stihl AP 500 S accu 36V (gebruikt)', platform: 'Marktplaats',
    url: MP + '/v/doe-het-zelf-en-verbouw/gereedschap-accu-s/m2472059610-3x-stihl-ap-500-s-accu-36v-li-ion',
    plaats: 'Leiderdorp', afstandKm: 63, vraagprijs: 450, reparatie: 0, verzending: 21, platformPct: 0, platformVast: 0, extraUren: 1,
    verkoopkans: 'hoog', verkoopprijsHandmatig: 660, toegevoegd: '2026-12-01T21:00:00', door: 'Zoekronde', status: 'nieuw',
    notitie: 'Bieden, hoogste bod nu €175. Vraagprijs hier = ons maximale bod (€450). Verkoop gerekend op ~€220 per stuk gebruikt (te koop: €300-350, vaak nieuw). Accuconditie ter plekke checken.',
    comps: [{ prijs: 350, soort: 'vraag', datum: '2026-11-26', bron: 'Marktplaats, AP 500 S' }, { prijs: 350, soort: 'vraag', datum: '2026-11-29', bron: 'Marktplaats, AP 500 S nieuw in doos' }, { prijs: 300, soort: 'vraag', datum: '2026-11-23', bron: 'Marktplaats, AP 500 S nieuw (beurs)' }],
  },
  {
    id: 'mp-2472385005', titel: 'Makita BBX7600 4-takt ruggedragen bladblazer', platform: 'Marktplaats',
    url: MP + '/v/tuin-en-terras/bladblazers/m2472385005-makita-bbx7600-4-takt-ruggedragen-bladblazer',
    plaats: 'Breukelen', afstandKm: 65, vraagprijs: 145, reparatie: 0, verzending: 0, platformPct: 0, platformVast: 0, extraUren: 0,
    verkoopkans: 'middel', toegevoegd: '2026-12-01T21:00:00', door: 'Zoekronde', status: 'nieuw',
    notitie: 'Goedkoop, maar ver weg: alleen interessant als je toch in de buurt bent.',
    comps: [{ prijs: 225, soort: 'vraag', datum: '2026-11-07', bron: 'Marktplaats, BBX7600CA' }, { prijs: 260, soort: 'vraag', datum: '2026-09-23', bron: 'Marktplaats, Makita rugblazer benzine' }, { prijs: 325, soort: 'vraag', datum: '2026-11-28', bron: 'Marktplaats, Dolmar PB7660.4 (zelfde machine)' }],
  },
  {
    id: 'mp-2470992908', titel: 'Partij tuinmachines Stihl/Husqvarna (10 stuks, loop of sloop)', platform: 'Marktplaats',
    url: MP + '/v/tuin-en-terras/bosmaaiers/m2470992908-partij-tuinmachines-stihl-husqvarna-loop-of-sloop',
    plaats: 'Breda', afstandKm: 6, vraagprijs: 885, reparatie: 150, verzending: 0, platformPct: 0, platformVast: 0, extraUren: 10,
    verkoopkans: 'middel', verkoopprijsHandmatig: 1250, toegevoegd: '2026-12-01T20:05:00', door: 'Zoekronde', status: 'nieuw',
    notitie: 'O.a. 2x Husqvarna 550 XPG (1 in onderdelen), Stihl BR 600 (mist pijp), Husqvarna 165RX, 356BT, 125BV. Online sinds 28 nov, 9x bewaard: bieden rond €700.',
    comps: [...vraag([450, 495, 525, 525, 550, 575, 575, 595], 'Marktplaats, Husqvarna 550 XP (per stuk)'), ...vraag([395, 425, 430, 450, 475, 480, 500, 525], 'Marktplaats, Stihl BR 600 (per stuk)')],
  },
  {
    id: 'mp-2463120925', titel: 'Wacker VP1340 trilplaat (moet nagekeken)', platform: 'Marktplaats',
    url: MP + '/v/tuin-en-terras/hand-tuingereedschap/m2463120925-wacker-vp1340-trilplaat-moet-nagekeken-worden',
    plaats: 'Rotterdam', afstandKm: 42, vraagprijs: 350, reparatie: 75, verzending: 0, platformPct: 0, platformVast: 0, extraUren: 2,
    verkoopkans: 'middel', verkoopprijsHandmatig: 575, toegevoegd: '2026-12-01T20:07:00', door: 'Zoekronde', status: 'nieuw',
    notitie: 'Moet nagekeken worden: reparatierisico.',
    comps: [{ prijs: 650, soort: 'vraag', datum: D, bron: 'Marktplaats, Wacker WP1135A' }, { prijs: 850, soort: 'vraag', datum: D, bron: 'Marktplaats, Wacker WP1550 (zwaarder)' }],
  },
  {
    id: 'mp-2472078453', titel: 'Stihl AR 3000 L rugaccu', platform: 'Marktplaats',
    url: MP + '/v/doe-het-zelf-en-verbouw/gereedschap-accu-s/m2472078453-stihl-ar-3000-l-professionele-rugaccu-1522-wh-gebruikt',
    plaats: 'Gouda', afstandKm: 43, vraagprijs: 500, reparatie: 0, verzending: 0, platformPct: 0, platformVast: 0, extraUren: 0,
    verkoopkans: 'middel', toegevoegd: '2026-12-01T20:05:00', door: 'Zoekronde', status: 'uitgezocht',
    notitie: 'Gebruikt rond €400-475; hogere prijzen zijn meestal nieuw/dealer.',
    comps: vraag([395, 419, 450, 475], 'Marktplaats, AR 3000 gebruikt'),
  },
  {
    id: 'mp-2470872835', titel: 'Husqvarna 380BTS ruggedragen bladblazer', platform: 'Marktplaats',
    url: MP + '/v/tuin-en-terras/bladblazers/m2470872835-husqvarna-380bts-ruggedragen-bladblazer',
    plaats: 'Diessen', afstandKm: 35, vraagprijs: 285, reparatie: 0, verzending: 0, platformPct: 0, platformVast: 0, extraUren: 0,
    verkoopkans: 'middel', toegevoegd: '2026-12-01T20:05:00', door: 'Zoekronde', status: 'nieuw',
    notitie: 'Geen vergelijkbare 380BTS te koop op Marktplaats of 2dehands (1 dec); eBay toont verkochte prijzen alleen na inloggen. Waarde onbekend: niet gokken.', comps: [],
  },
  {
    id: 'mp-2471546490', titel: 'Husqvarna 170BT professionele bladblazer', platform: 'Marktplaats',
    url: MP + '/v/tuin-en-terras/bladblazers/m2471546490-husqvarna-170bt-professionele-ruggedragen-bladblazer-benzine',
    plaats: 'Heerle', afstandKm: 28, vraagprijs: 225, reparatie: 0, verzending: 0, platformPct: 0, platformVast: 0, extraUren: 0,
    verkoopkans: 'middel', toegevoegd: '2026-12-01T20:05:00', door: 'Zoekronde', status: 'nieuw',
    notitie: 'Zelfde verkoper heeft ook een 130BT voor €175: samen bieden kan. Geen vergelijkbare 170BT te koop gevonden (1 dec).', comps: [],
  },
  {
    id: 'mp-2471544253', titel: 'Husqvarna 130BT professionele bladblazer', platform: 'Marktplaats',
    url: MP + '/v/tuin-en-terras/bladblazers/m2471544253-husqvarna-130bt-professionele-ruggedragen-bladblazer',
    plaats: 'Heerle', afstandKm: 28, vraagprijs: 175, reparatie: 0, verzending: 0, platformPct: 0, platformVast: 0, extraUren: 0,
    verkoopkans: 'middel', toegevoegd: '2026-12-01T20:05:00', door: 'Zoekronde', status: 'nieuw',
    notitie: 'Zelfde verkoper als de 170BT. Geen vergelijkbare 130BT te koop gevonden (1 dec).', comps: [],
  },
];
