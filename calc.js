// Diamond Finder: rekenlogica (waardeschatting, kosten, score).
// Pure functies, ook in Node te testen: node test.js
(function (root) {
  'use strict';

  // Thuisbasis: Breda 4823MC (benadering van het postcodegebied).
  const HOME = { naam: 'Breda 4823MC', lat: 51.603, lon: 4.796 };

  const DEFAULTS = {
    kmPrijs: 0.23,        // brandstof + slijtage per km
    gemSnelheid: 70,      // km/u gemiddeld over de weg
    wegFactor: 1.3,       // hemelsbreed naar wegafstand
    handelingUren: 1.5,   // bekijken, schoonmaken, foto's, advertentie, verkoopcontact
    doelUurloon: 50,      // richtlijn: ~€50 winst per uur is aantrekkelijk
    vraagKorting: 0.25,   // vraagprijzen liggen vaak ruim boven wat je echt krijgt (feedback gebruiker 2 dec)
  };

  // Kleine plaatsentabel zodat afstand zonder externe dienst werkt.
  const PLAATSEN = {
    'breda': [51.589, 4.776], 'etten-leur': [51.570, 4.637], 'oosterhout': [51.645, 4.860],
    'tilburg': [51.560, 5.091], 'roosendaal': [51.531, 4.465], 'bergen op zoom': [51.495, 4.288],
    'dordrecht': [51.813, 4.690], 'rotterdam': [51.922, 4.479], 'den haag': [52.070, 4.300],
    'eindhoven': [51.441, 5.478], "'s-hertogenbosch": [51.697, 5.304], 'den bosch': [51.697, 5.304],
    'utrecht': [52.091, 5.122], 'gorinchem': [51.834, 4.974], 'waalwijk': [51.683, 5.070],
    'zundert': [51.471, 4.656], 'made': [51.677, 4.793], 'terheijden': [51.643, 4.754],
    'rijen': [51.590, 4.920], 'dongen': [51.627, 4.939], 'gilze': [51.545, 4.940],
    'goes': [51.504, 3.889], 'middelburg': [51.499, 3.611], 'nijmegen': [51.842, 5.853],
    'arnhem': [51.985, 5.899], 'amsterdam': [52.370, 4.895], 'zwolle': [52.516, 6.083],
    'helmond': [51.481, 5.661], 'venlo': [51.370, 6.172], 'antwerpen': [51.219, 4.402],
    'hoogstraten': [51.400, 4.760], 'turnhout': [51.322, 4.945], 'brecht': [51.350, 4.638],
    'gent': [51.054, 3.717], 'mechelen': [51.026, 4.478], 'brussel': [50.850, 4.352],
    'leuven': [50.880, 4.700], 'hasselt': [50.930, 5.338], 'brugge': [51.209, 3.224],
  };

  function haversineKm(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  // Enkele reis in km over de weg (schatting), of null als de plaats onbekend is.
  function afstandKm(plaats, opt = DEFAULTS) {
    const p = PLAATSEN[(plaats || '').trim().toLowerCase()];
    if (!p) return null;
    return Math.round(haversineKm([HOME.lat, HOME.lon], p) * opt.wegFactor);
  }

  function dagenGeleden(datum, nu) {
    return Math.max(0, Math.round((nu - new Date(datum)) / 86400000));
  }

  // Waardeschatting uit vergelijkbare advertenties.
  // comp = { prijs, soort: 'verkocht' | 'vraag', datum, bron }
  function schatWaarde(comps, nu = new Date(), opt = DEFAULTS) {
    const geldig = (comps || []).filter(c => c.prijs > 0);
    if (!geldig.length) return { waarde: null, zekerheid: 0, zekerheidLabel: 'geen data', uitleg: 'Geen vergelijkingen ingevoerd.', n: 0 };
    let som = 0, gew = 0;
    const punten = geldig.map(c => {
      const dagen = dagenGeleden(c.datum, nu);
      const prijs = c.soort === 'verkocht' ? c.prijs : c.prijs * (1 - opt.vraagKorting);
      // Verkochte prijzen tellen zwaarder; oudere data telt minder (halveert per ~90 dagen).
      const w = (c.soort === 'verkocht' ? 1.5 : 1) * Math.pow(0.5, dagen / 90);
      som += prijs * w; gew += w;
      return { prijs, dagen, w };
    });
    // Streng: alleen de goedkoopste helft telt (dure uitschieters, handelaren en nieuwprijzen vallen weg).
    const grens = punten.map(p => p.prijs).sort((a, b) => a - b)[Math.floor((punten.length - 1) / 2)];
    let sL = 0, gL = 0;
    punten.forEach((p, i) => { if (p.prijs <= grens) { sL += p.prijs * p.w; gL += p.w; } });
    const waarde = sL / gL;
    const sd = Math.sqrt(punten.reduce((s, p) => s + (p.prijs - waarde) ** 2, 0) / punten.length);
    const spreiding = sd / waarde; // variatiecoëfficiënt
    const nVerkocht = geldig.filter(c => c.soort === 'verkocht').length;
    const gemDagen = punten.reduce((s, p) => s + p.dagen, 0) / punten.length;
    // Zekerheid 0..1: meer vergelijkingen, kleine spreiding, recente data, echte verkoopprijzen.
    const zAantal = Math.min(geldig.length / 5, 1);
    const zSpreiding = Math.max(0, 1 - spreiding / 0.35);
    const zRecent = Math.max(0, 1 - gemDagen / 180);
    const zVerkocht = Math.min(nVerkocht / 2, 1);
    const zekerheid = +(0.3 * zAantal + 0.3 * zSpreiding + 0.2 * zRecent + 0.2 * zVerkocht).toFixed(2);
    const zekerheidLabel = zekerheid >= 0.7 ? 'hoog' : zekerheid >= 0.45 ? 'middel' : 'laag';
    // Vraagprijzen en gerealiseerde verkopen apart samenvatten.
    const groep = soort => {
      const g = geldig.filter(c => (c.soort === 'verkocht') === (soort === 'verkocht'));
      if (!g.length) return { n: 0 };
      const p = g.map(c => c.prijs).sort((a, b) => a - b);
      const d = g.map(c => dagenGeleden(c.datum, nu));
      return { n: g.length, mediaan: p[Math.floor((p.length - 1) / 2)], min: p[0], max: p[p.length - 1], nieuwste: Math.min(...d), oudste: Math.max(...d) };
    };
    const vraag = groep('vraag'), verkocht = groep('verkocht');
    // Bandbreedte: minstens ±10%, breder bij grote spreiding of weinig zekerheid.
    const marge = Math.max(0.10, spreiding, (1 - zekerheid) * 0.3);
    const laag = Math.round(waarde * (1 - marge)), hoog = Math.round(waarde * (1 + marge));
    const uitleg = `${vraag.n} ${vraag.n === 1 ? 'vraagprijs' : 'vraagprijzen'} en ${verkocht.n} ${verkocht.n === 1 ? 'gerealiseerde verkoop' : 'gerealiseerde verkopen'}. Vraagprijzen tellen ${Math.round(opt.vraagKorting * 100)}% lager mee en alleen de goedkoopste helft telt; verkopen wegen zwaarder. Spreiding ±${Math.round(spreiding * 100)}%.`;
    return { waarde: Math.round(waarde), laag, hoog, zekerheid, zekerheidLabel, uitleg, n: geldig.length, nVerkocht, gemDagen: Math.round(gemDagen), spreiding, vraag, verkocht };
  }

  // deal = { vraagprijs, plaats, afstandKm?, reparatie, verzending, platformPct, platformVast, extraUren, verkoopkans, comps, verkoopprijsHandmatig? }
  function beoordeel(deal, nu = new Date(), opt = DEFAULTS) {
    const est = schatWaarde(deal.comps, nu, opt);
    const verkoop = deal.verkoopprijsHandmatig > 0 ? deal.verkoopprijsHandmatig : est.waarde;
    const enkel = deal.afstandKm > 0 ? deal.afstandKm : afstandKm(deal.plaats, opt);
    const retourKm = enkel != null ? enkel * 2 : null;
    const reisUren = retourKm != null ? retourKm / opt.gemSnelheid : null;
    const brandstof = deal.brandstofHandmatig > 0 ? deal.brandstofHandmatig : retourKm != null ? retourKm * opt.kmPrijs : 0;
    const platform = verkoop ? verkoop * (deal.platformPct || 0) / 100 + (deal.platformVast || 0) : 0;
    const kosten = {
      brandstof: Math.round(brandstof),
      verzending: deal.verzending || 0,
      platform: Math.round(platform),
      reparatie: deal.reparatie || 0,
    };
    const totKosten = kosten.brandstof + kosten.verzending + kosten.platform + kosten.reparatie;
    const uren = (reisUren || 0) + opt.handelingUren + (deal.extraUren || 0);
    const winst = verkoop != null ? Math.round(verkoop - deal.vraagprijs - totKosten) : null;
    const marge = winst != null && verkoop ? Math.round((winst / verkoop) * 100) : null;
    const perUur = winst != null ? Math.round(winst / uren) : null;
    const zekerheid = deal.verkoopprijsHandmatig > 0 ? 0.3 : est.zekerheid;
    // Bandbreedte van verkoopprijs, winst en winst/uur (schatting, geen feit).
    const relMarge = verkoop ? (deal.verkoopprijsHandmatig > 0 ? 0.2 : (est.hoog - est.waarde) / est.waarde) : 0;
    const winstLaag = winst != null ? Math.round(verkoop * (1 - relMarge) - deal.vraagprijs - totKosten) : null;
    const winstHoog = winst != null ? Math.round(verkoop * (1 + relMarge) - deal.vraagprijs - totKosten) : null;
    const perUurLaag = winstLaag != null ? Math.round(winstLaag / uren) : null;
    const perUurHoog = winstHoog != null ? Math.round(winstHoog / uren) : null;
    // Verwachte verkooptijd: handmatig of afgeleid van de verkoopkans (ruwe richtlijn).
    const VERKOOPTIJD = { hoog: [3, 10], middel: [7, 21], laag: [21, 60] };
    const verkoopDagen = deal.verkoopDagenHandmatig > 0 ? [deal.verkoopDagenHandmatig, deal.verkoopDagenHandmatig]
      : VERKOOPTIJD[deal.verkoopkans || 'middel'];

    // Score 1-10, transparant opgebouwd (richtlijn, geen harde grens).
    let score = 1, delen = [];
    if (winst != null && winst > 0) {
      const sUur = 4 * Math.min(perUur / (opt.doelUurloon * 1.5), 1);   // €75/u = vol, €50/u ≈ 2,7
      const sWinst = 3 * Math.min(winst / 250, 1);                       // €200 ≈ 2,4
      const sKans = { hoog: 2, middel: 1.2, laag: 0.4 }[deal.verkoopkans || 'middel'];
      const sZeker = 1 * zekerheid;
      score = Math.max(1, Math.min(10, sUur + sWinst + sKans + sZeker));
      delen = [['winst/uur', sUur, 4], ['winst', sWinst, 3], ['verkoopkans', sKans, 2], ['zekerheid', sZeker, 1]];
    }
    // Te weinig vergelijkingen zonder echte verkopen: nooit een topscore.
    const weinigData = !(deal.verkoopprijsHandmatig > 0) && est.n > 0 && est.n < 3 && !est.nVerkocht;
    if (weinigData) score = Math.min(score, 5);
    score = Math.round(score * 10) / 10;

    const r = [];
    if (winst == null) r.push('Geen verkoopprijs te schatten: voeg vergelijkingen toe.');
    else if (winst <= 0) r.push(`Geen winst na kosten (€${winst}).`);
    else {
      r.push(`Geschat ~€${winst.toLocaleString('nl-NL')} netto in ~${uren.toFixed(1).replace('.', ',')} u ≈ €${perUur}/u` + (perUur >= opt.doelUurloon ? ' (boven richtlijn €50/u).' : ' (onder richtlijn €50/u).'));
      if (winst >= 200 && perUur < opt.doelUurloon) r.push('Lager uurloon, maar ≥€200 winst kan een dagje werk waard zijn.');
      r.push(`Verkoopkans ${deal.verkoopkans || 'middel'}, schatting zekerheid ${deal.verkoopprijsHandmatig > 0 ? 'laag (handmatig)' : est.zekerheidLabel}.`);
      if (weinigData) r.push(`Maar ${est.n} vergelijking${est.n === 1 ? '' : 'en'}: score maximaal 5 tot er meer prijzen zijn.`);
      if (enkel == null) r.push('Afstand onbekend: vul km in voor een eerlijke reistijd.');
      else if (reisUren > 2) r.push(`Lange rit: ${reisUren.toFixed(1).replace('.', ',')} u retour.`);
    }
    return {
      schatting: est, verkoopprijs: verkoop, enkelKm: enkel, retourKm, reisUren, kosten, totKosten,
      uren, winst, marge, perUur, winstLaag, winstHoog, perUurLaag, perUurHoog, verkoopDagen, score, scoreDelen: delen, onderbouwing: r.join(' '),
    };
  }

  // Openingsbod: ~12% onder vraagprijs, afgerond op €5, nooit boven de vraagprijs.
  function voorstelBod(vraagprijs) {
    return Math.min(vraagprijs, Math.max(5, Math.round((vraagprijs * 0.88) / 5) * 5));
  }

  function conceptBericht(deal, res) {
    const bod = voorstelBod(deal.vraagprijs);
    return `Hallo,

Ik zag uw advertentie voor de ${deal.titel}. Is deze nog beschikbaar?

Een paar vragen:
- Start en loopt hij goed, en zijn er bekende gebreken of reparaties geweest?
- Hoe oud is hij ongeveer en is er onderhoud bijgehouden?

Als alles klopt, zou ik hem graag ${deal.plaats ? 'in ' + deal.plaats + ' ' : ''}komen bekijken en contant afrekenen. Zou €${bod} bespreekbaar zijn?

Met vriendelijke groet`;
  }

  // Haalt platform en titel uit een geplakte link (zonder de pagina op te halen).
  function leesLink(url) {
    let u; try { u = new URL(url.trim()); } catch { return null; }
    const host = u.hostname.replace(/^www\./, '');
    const platform = host.includes('marktplaats') ? 'Marktplaats' : host.includes('2dehands') ? '2dehands'
      : host.includes('facebook') ? 'Facebook Marketplace' : host.includes('kleinanzeigen') ? 'Kleinanzeigen'
      : host.includes('ebay') ? 'eBay' : host.includes('troostwijk') ? 'Troostwijk' : host.includes('bva') ? 'BVA Auctions'
      : host.includes('catawiki') ? 'Catawiki' : host;
    const laatste = u.pathname.split('/').filter(Boolean).pop() || '';
    const slug = laatste.replace(/^m?\d+-?/, '').replace(/\.html?$/, '');
    const titel = slug && !/^\d+$/.test(slug) ? slug.split('-').filter(Boolean).join(' ') : '';
    return { platform, titel: titel ? titel.charAt(0).toUpperCase() + titel.slice(1) : '', url: u.href };
  }

  const api = { HOME, DEFAULTS, PLAATSEN, afstandKm, schatWaarde, beoordeel, voorstelBod, conceptBericht, leesLink };
  if (typeof module !== 'undefined') module.exports = api; else root.DF = api;
})(typeof self !== 'undefined' ? self : this);
