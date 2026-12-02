# Diamond Finder, versie 0.1

Installeerbare webapp (PWA) om tweedehands deals te beoordelen voor doorverkoop, vanaf Breda 4823MC.
Geen afhankelijkheden, geen server, geen betaalde diensten. Gegevens staan lokaal in de browser.

## Haalbaarheid per platform (stand 1 december 2026)

| Platform | Automatisch zoeken? | Wat de app nu doet |
|---|---|---|
| Marktplaats | Nee. Geen openbare zoek-API; de voorwaarden verbieden scrapen. De API is alleen voor zakelijke adverteerders (plaatsen). | Link plakken + gegevens overnemen. Tip: gebruik de eigen "zoekopdracht opslaan" met meldingen in de Marktplaats-app als bron van nieuwe advertenties. |
| 2dehands | Nee, zelfde bedrijf en regels als Marktplaats. | Idem. |
| Facebook Marketplace | Nee. Geen API, inloggen vereist, scrapen verboden. | Handmatig toevoegen. |
| eBay (.nl/.de) | Ja, de officiële Browse API is gratis met een ontwikkelaarsaccount (huidige advertenties). Verkochte prijzen via API zijn beperkt; handmatig opzoeken via "verkochte items" kan wel. | Goede bron voor vergelijkingsprijzen. |
| Kleinanzeigen.de | Nee (geen API). Interessant door lagere prijzen net over de grens. | Handmatig. |
| Troostwijk / BVA Auctions / Catawiki | Geen open API, maar afgelopen veilingen tonen openbaar de eindprijs. Vaak partijen gereedschap/machines. | Bron voor koopjes én echte verkoopprijzen. |

Conclusie: live zoeken op de drie gevraagde platforms kan niet binnen de regels. Daarom: snel handmatig toevoegen/link beoordelen, met de platform-eigen zoekmeldingen als "radar".

Recente verkoopprijzen zijn op Marktplaats/2dehands/Facebook niet zichtbaar. Echte verkoopprijzen komen uit eBay "verkochte items", veilinguitslagen en jullie eigen verkopen.

## Wat werkt nu
- Overzicht gerangschikt op score 1-10, met onderbouwing en filters (score, status).
- Per deal: vraagprijs, geschatte verkoopprijs, nettowinst, marge, tijd, afstand en retourrijtijd vanaf Breda 4823MC, brandstof, verzending, platformkosten, reparaties.
- Waardeschatting uit vergelijkingen (vraag- en verkoopprijzen), met bron, datum, leeftijd en zekerheid (laag/middel/hoog).
- Link plakken vult platform en titel voor (pagina wordt niet opgehaald).
- Conceptbericht aan de verkoper met voorgesteld openingsbod, kopieerknop. Versturen doen jullie zelf.
- Lokale melding op het toestel als een nieuwe deal boven de drempel scoort.
- Export/import om deals te delen met je zakenpartner.
- Offline bruikbaar en installeerbaar (na hosting via https).
- Voorbeelddata (5 verzonnen deals), te herstellen via Instellingen.

## Versie 0.2 (1 december 2026)
- Prijsinschatting toont vraagprijzen en gerealiseerde verkopen apart: aantal, mediaan, leeftijd (dagen) en zekerheid in %. Waarschuwing als er geen echte verkopen zijn.
- Bandbreedte voor verkoopprijs, nettowinst en winst per uur; alle schattingen gemarkeerd met ~.
- Verwachte verkooptijd: hoog 3–10, middel 7–21, laag 21–60 dagen, of per deal handmatig.
- Dealstatus: nieuw, uitgezocht, verkoper benaderd, gekocht, verkocht, overgeslagen (met wie/wanneer gewijzigd). Import neemt de nieuwste status over.
- Brandstof per deal handmatig in te vullen; tarief per km, werkuren, reparatie, verzending en platformkosten blijven aanpasbaar.

## Voor later
- Echt gedeelde status live voor beide telefoons (gratis backend nodig).
- Verkooptijd leren uit eigen verkopen in plaats van vaste richtlijn.

## Rekenregels
- Afstand: hemelsbreed × 1,3, rijtijd bij 70 km/u. Onbekende plaats: km zelf invullen.
- Kosten per km standaard €0,23, werkuren per deal standaard 1,5 u (beide instelbaar).
- Vraagprijzen tellen −25% mee en alleen de goedkoopste helft van de vergelijkingen telt (sinds 2 dec, was −10%); met minder dan 3 vergelijkingen zonder echte verkopen is de score maximaal 5; verkochte prijzen wegen 1,5× zwaarder; data van ~90 dagen oud telt half.
- Score: winst/uur tot 4 punten (vol bij €75/u; €50/u ≈ 2,7), absolute winst tot 3 (vol bij €250; €200 ≈ 2,4), verkoopkans tot 2, zekerheid tot 1.

## Nog niet (en wat ervoor nodig is)
- **Echt gedeeld overzicht en pushmeldingen naar beide telefoons:** een kleine gratis backend (bv. Supabase of Firebase gratis laag) plus web-push met VAPID-sleutels. Vraagt een account bij zo'n dienst.
- **Installeren op iPhone/Android:** de map hosten op https, gratis via GitHub Pages of Netlify. iPhone: Safari → Deel → Zet op beginscherm (iOS 16.4+ voor meldingen).

## Bestanden
`index.html`, `app.js` (interface), `calc.js` (rekenlogica), `demo.js` (voorbeelddata), `sw.js` (offline + meldingen), `manifest.webmanifest`, iconen. Test de rekenlogica met `node test.js`.
