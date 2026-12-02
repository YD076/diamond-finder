// Diamond Finder: interface. Gegevens staan lokaal in deze browser (localStorage).
(function () {
  'use strict';
  const KEY = 'df.deals.v5', SKEY = 'df.instellingen.v1';
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bevestig = (knop, tekst, actie) => { if (knop.dataset.zeker) return actie(); knop.dataset.zeker = '1'; const oud = knop.textContent; knop.textContent = tekst; setTimeout(() => { delete knop.dataset.zeker; knop.textContent = oud; }, 4000); };
  const toon = (knop, tekst) => { if (knop) knop.textContent = tekst; };
  const eur = n => n == null ? '–' : (n < 0 ? '−€' : '€') + Math.abs(Math.round(n)).toLocaleString('nl-NL');

  function lees(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } }
  function schrijf(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* opslaan niet mogelijk in deze browser */ } }

  let deals = lees(KEY, null);
  if (!deals) deals = lees('df.deals.v4', null) || [];
  // Nieuwe deals uit de zoekronde toevoegen zonder eigen deals en statussen te overschrijven.
  { const weg = lees('df.weg', []), ids = new Set(deals.map(d => d.id));
    self.DEMO_DEALS.forEach(d => { if (!ids.has(d.id) && !weg.includes(d.id)) deals.push(JSON.parse(JSON.stringify(d))); });
    schrijf(KEY, deals); }
  let inst = Object.assign({ naam: '', meldDrempel: 7, kmPrijs: DF.DEFAULTS.kmPrijs, handelingUren: DF.DEFAULTS.handelingUren }, lees(SKEY, {}));
  const opt = () => Object.assign({}, DF.DEFAULTS, { kmPrijs: +inst.kmPrijs, handelingUren: +inst.handelingUren });
  const bereken = d => DF.beoordeel(d, new Date(), opt());
  const sKlas = s => s >= 7 ? 's-hi' : s >= 5 ? 's-mid' : 's-lo';
  const bewaar = () => { if (!gedeeld) schrijf(KEY, deals); };
  // Gedeelde lijst (alleen in de online proef): elke deal is één document in 'deals'.
  let gedeeld = null, gedeeldStatus = '';
  const opslaan = async d => { bewaar(); if (!gedeeld) return; try { await gedeeld.collection('deals').doc(d.id).set(JSON.parse(JSON.stringify(d))); } catch (e) { gedeeldStatus = 'Opslaan in de gedeelde lijst lukte niet (' + (e && e.code || 'fout') + ').'; route(); } };
  const verwijder = async id => { deals = deals.filter(x => x.id !== id); schrijf('df.weg', [...lees('df.weg', []), id]); bewaar(); if (gedeeld) { try { await gedeeld.collection('deals').doc(id).delete(); } catch { /* volgende snapshot herstelt */ } } };
  const STATUSSEN = ['nieuw', 'uitgezocht', 'verkoper benaderd', 'gekocht', 'verkocht', 'overgeslagen'];
  const OUD = { bekeken: 'uitgezocht', afgewezen: 'overgeslagen' };
  deals.forEach(d => { if (OUD[d.status]) d.status = OUD[d.status]; if (!STATUSSEN.includes(d.status)) d.status = 'nieuw'; });
  const bereik = (a, b, f = eur) => a === b ? f(a) : `${f(a)} tot ${f(b)}`;

  // ---------- Overzicht ----------
  let filter = { min: 0, status: 'actief', q: '', sort: 'score' };
  const SORT = { score: (a, b) => (b.r.winst == null ? -1 : b.r.score) - (a.r.winst == null ? -1 : a.r.score), winst: (a, b) => (b.r.winst ?? -1e9) - (a.r.winst ?? -1e9), uur: (a, b) => (b.r.perUur ?? -1e9) - (a.r.perUur ?? -1e9), km: (a, b) => (a.r.enkelKm ?? 1e9) - (b.r.enkelKm ?? 1e9), nieuw: (a, b) => String(b.d.toegevoegd).localeCompare(String(a.d.toegevoegd)) };
  const dagen = r => r.verkoopDagen[0] === r.verkoopDagen[1] ? r.verkoopDagen[0] + ' d' : r.verkoopDagen[0] + '–' + r.verkoopDagen[1] + ' d';
  const zeker = (d, r) => d.verkoopprijsHandmatig > 0 ? 'laag' : r.schatting.zekerheidLabel;
  const pill = st => `<span class="pill ${st.replace(' ', '-')}">${esc(st)}</span>`;
  const advKnop = (d, tekst = 'Advertentie') => d.url ? `<a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener">${tekst} <span aria-hidden="true">↗</span></a>` : '';

  function lijst() {
    const alle = deals.map(d => ({ d, r: bereken(d) }));
    const actief = alle.filter(x => !['overgeslagen', 'verkocht'].includes(x.d.status));
    const rijen = alle
      .filter(x => filter.min === 0 || (x.r.winst != null && x.r.score >= filter.min))
      .filter(x => filter.status === 'alle' || (filter.status === 'actief' ? !['overgeslagen', 'verkocht'].includes(x.d.status) : x.d.status === filter.status))
      .filter(x => !filter.q || (x.d.titel + ' ' + x.d.plaats + ' ' + x.d.platform).toLowerCase().includes(filter.q.toLowerCase()))
      .sort(SORT[filter.sort]);
    const beste = actief.filter(x => x.r.winst != null).sort((a, b) => b.r.score - a.r.score)[0];
    const potentieel = actief.reduce((s, x) => s + (x.r.winst > 0 ? x.r.winst : 0), 0);
    const chips = [['actief', 'Actief'], ['nieuw', 'Nieuw'], ['uitgezocht', 'Uitgezocht'], ['verkoper benaderd', 'Benaderd'], ['gekocht', 'Gekocht'], ['verkocht', 'Verkocht'], ['overgeslagen', 'Overgeslagen'], ['alle', 'Alles']];
    app.innerHTML = `
      <div class="sum">
        <div class="tile"><b>${actief.length}</b><span>actieve deals</span></div>
        <div class="tile"><b>${beste ? beste.r.score.toFixed(1) : '–'}</b><span>beste score</span></div>
        <div class="tile"><b class="pos">~${eur(potentieel)}</b><span>mogelijke winst</span></div>
      </div>
      ${gedeeldStatus ? `<div class="warn" style="margin-bottom:12px">${esc(gedeeldStatus)}</div>` : ''}
      ${gedeeld && !inst.naam ? `<div class="card naamkaart" style="margin-bottom:12px"><b>Wie ben jij?</b> <span class="note">Dan zien jullie bij elke statuswijziging wie het deed.</span><div class="bar" style="margin-bottom:0"><input id="wie" placeholder="Je voornaam" style="flex:1;min-width:140px"><button id="wieOk">Opslaan</button></div></div>` : ''}
      <div class="zoekrij"><input id="zoek" type="search" placeholder="Zoek op merk, model of plaats" value="${esc(filter.q)}"><select id="sort" aria-label="Sorteren"><option value="score">Beste score</option><option value="winst">Hoogste winst</option><option value="uur">Hoogste €/uur</option><option value="km">Dichtstbij</option><option value="nieuw">Nieuwste</option></select></div>
      <div class="filters" role="toolbar" aria-label="Filter op status">
        ${chips.map(([v, t]) => `<button class="fchip ${filter.status === v ? 'on' : ''}" data-st="${v}">${t}</button>`).join('')}
        <button class="fchip ${filter.min === 7 ? 'on' : ''}" data-min="7">Score 7+</button>
      </div>
      ${filter.q.trim() && rijen.length ? zoekOpPlatforms(filter.q, false) : ''}
      <div class="cards">
      ${rijen.map(({ d, r }) => `
        <article class="card deal" data-id="${esc(d.id)}">
          <div class="dtop">
            ${ring(r.score, r.winst == null)}
            <div style="flex:1">
              <h3>${esc(d.titel)}</h3>
              <div class="meta">${esc(d.platform)} · ${esc(d.plaats || 'plaats onbekend')}${r.enkelKm != null ? ` · ${r.enkelKm} km` : ''} · ${esc(d.status || 'nieuw')}</div>
            </div>
            ${fotos(d)[0] ? `<img class="thumb" src="${esc(fotos(d)[0])}" alt="" loading="lazy">` : ''}
          </div>
          ${r.winst == null ? `<div class="todo">Nog uitzoeken: geen verkoopprijs bekend. Tik op Details en vul "Verkoop voor" in.</div>` : `
          ${koopVerkoop(d, r)}
          <div class="labels">${labels(d, r, true)}</div>`}
          <div class="acts duim">${d.url ? `<a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener">${IC.link}Bekijk</a>` : ''}<button class="ghost" data-bod="${esc(d.id)}">${IC.kopie}Bod</button>
            <select class="statuskies" data-sid="${esc(d.id)}" aria-label="Status">${STATUSSEN.map(v => `<option value="${v}" ${d.status === v ? 'selected' : ''}>${v.charAt(0).toUpperCase() + v.slice(1)}</option>`).join('')}</select></div>
        </article>`).join('') || (filter.q.trim() ? zoekOpPlatforms(filter.q, true) : '<div class="card note">Geen deals met dit filter.</div>')}
      </div>`;
    app.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { filter.status = b.dataset.st; lijst(); });
    $('#sort').value = filter.sort; $('#sort').onchange = e => { filter.sort = e.target.value; lijst(); };
    let zt; $('#zoek').oninput = e => { clearTimeout(zt); zt = setTimeout(() => { filter.q = e.target.value; const pos = e.target.selectionStart; lijst(); const z = $('#zoek'); z.focus(); try { z.setSelectionRange(pos, pos); } catch {} }, 250); };
    if ($('#wieOk')) $('#wieOk').onclick = () => { const v = $('#wie').value.trim(); if (!v) return; inst.naam = v; schrijf(SKEY, inst); lijst(); };
    app.querySelectorAll('[data-min]').forEach(b => b.onclick = () => { filter.min = filter.min ? 0 : 7; lijst(); });
    app.querySelectorAll('.deal').forEach(el => el.onclick = e => { if (!e.target.closest('a,button,select')) location.hash = '#/deal/' + el.dataset.id; });
    app.querySelectorAll('[data-bod]').forEach(b => b.onclick = async () => { const d = deals.find(x => x.id === b.dataset.bod); try { await navigator.clipboard.writeText(DF.conceptBericht(d, bereken(d))); b.textContent = 'Gekopieerd ✓'; } catch { location.hash = '#/deal/' + d.id; } });
    app.querySelectorAll('[data-sid]').forEach(sel => sel.onchange = () => { const d = deals.find(x => x.id === sel.dataset.sid); d.status = sel.value; d.statusDoor = inst.naam; d.statusOp = new Date().toISOString(); opslaan(d); lijst(); });
  }

  // ---------- Foto's ----------
  const MAXFOTO = 4;
  const fotoOk = f => typeof f === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f);
  const fotos = d => (Array.isArray(d.fotos) ? d.fotos : []).filter(fotoOk);
  function verklein(file, max = 640) {
    return new Promise((ok, fout) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.7)); };
      img.onerror = () => { URL.revokeObjectURL(url); fout(new Error('geen afbeelding')); };
      img.src = url;
    });
  }

  // ---------- Iconen en score-ring ----------
  const IC = {
    ok: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    let: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5l6 11H2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 7v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="11.6" r=".9" fill="currentColor"/></svg>',
    nee: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    km: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 10-9 0C3.5 9.8 8 14 8 14z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="6.5" r="1.6" fill="currentColor"/></svg>',
    klok: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.8V8l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    link: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9 3h4v4M13 3L7.5 8.5M11 9.5V13H3V5h3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    kopie: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="8" height="8" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3 10.5V4.6C3 3.7 3.7 3 4.6 3h5.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  };
  function ring(score, geen, groot) {
    const z = groot ? 64 : 52, r = z / 2 - 4, o = 2 * Math.PI * r, v = geen ? 0 : Math.max(0, Math.min(1, score / 10));
    const k = geen ? 'lo' : score >= 7 ? 'hi' : score >= 5 ? 'mid' : 'lo';
    return `<div class="ring r-${k}" style="width:${z}px;height:${z}px" aria-label="Score ${geen ? 'onbekend' : score.toFixed(1)} van 10">
      <svg viewBox="0 0 ${z} ${z}"><circle cx="${z / 2}" cy="${z / 2}" r="${r}" class="rt"/><circle cx="${z / 2}" cy="${z / 2}" r="${r}" class="rv" stroke-dasharray="${(o * v).toFixed(1)} ${o.toFixed(1)}" transform="rotate(-90 ${z / 2} ${z / 2})"/></svg>
      <b>${geen ? '?' : score.toFixed(1)}</b></div>`;
  }

  // Gekleurde labels: waarom is de score hoog of laag?
  function labels(d, r, kaart) {
    const L = [];
    const add = (k, t) => L.push(`<span class="lbl-${k}">${k === 'neutraal' ? IC.km : IC[k]}${t.replace(/ ?[✓⚠]/g, '')}</span>`);
    if (r.winst == null) return '';
    if (!kaart) add(r.perUur >= 50 ? 'ok' : r.perUur >= 30 ? 'let' : 'nee', `~${eur(r.perUur)}/u`);
    if (r.winst >= 200) add('ok', 'Winst ≥ €200 ✓'); else if (r.winst < 50) add('nee', 'Weinig winst');
    if (r.enkelKm != null) add(r.enkelKm > 60 ? 'let' : 'neutraal', `${r.enkelKm} km`);
    const s = r.schatting || {};
    if (d.verkoopprijsHandmatig > 0) add('let', 'Eigen schatting');
    else {
      const n = (s.vraag?.n || 0) + (s.verkocht?.n || 0);
      if (n < 3) add('let', `Weinig vergelijkingen (${n}) ⚠`);
      if (!s.verkocht?.n) add('let', 'Geen echte verkopen ⚠');
      if (s.zekerheidLabel === 'hoog') add('ok', 'Zekere schatting ✓');
    }
    if (/defect/i.test((d.titel || '') + (d.notitie || ''))) add('nee', 'Defect');
    else if (d.reparatie > 0) add('let', `Reparatie ${eur(d.reparatie)}`);
    return L.join('');
  }

  // Inkoop → verkoop = winst, zoals je het zelf uitrekent. Kosten apart eronder.
  function koopVerkoop(d, r, groot) {
    const bruto = Math.round(r.verkoopprijs - d.vraagprijs);
    return `<div class="kvrij${groot ? ' groot' : ''}">
      <div><span>Inkoop</span><b>${eur(d.vraagprijs)}</b></div>
      <div><span>Verkoop</span><b>~${eur(Math.round(r.verkoopprijs))}</b></div>
      <div class="w"><span>Winst</span><b class="${bruto > 0 ? 'pos' : 'neg'}">~${eur(bruto)}</b></div>
    </div>
    <div class="${groot ? 'note kvnet' : 'kpis'}">${groot ? `Na kosten (brandstof${r.kosten.reparatie ? ', reparatie' : ''}${r.kosten.platform ? ', platform' : ''}${r.kosten.verzending ? ', verzending' : ''}: ${eur(r.totKosten)}) houd je ~<b>${eur(r.winst)}</b> over (${bereik(r.winstLaag, r.winstHoog)}).` : `<span class="kpi">${IC.ok}Netto <b>~${eur(r.winst)}</b></span><span class="kpi">${IC.klok}<b>~${eur(r.perUur)}</b>/uur</span><span class="kpi dim">${r.uren.toFixed(1).replace('.', ',')} u</span>`}</div>`;
  }

  // ---------- Detail ----------
  function bandBalk(r) {
    const lo = Math.min(r.winstLaag, 0), hi = Math.max(r.winstHoog, 0) || 1, span = hi - lo || 1;
    const x = v => ((v - lo) / span) * 100;
    return `<div class="range" aria-label="Winst tussen ${eur(r.winstLaag)} en ${eur(r.winstHoog)}">
      <i class="${r.winst < 0 ? 'neg' : ''}" style="left:${x(r.winstLaag)}%;width:${x(r.winstHoog) - x(r.winstLaag)}%"></i>
      ${lo < 0 ? `<span class="nul" style="left:${x(0)}%"></span>` : ''}
      <em style="left:${x(r.winst)}%"></em>
      <span class="lbl top" style="left:${Math.min(88, Math.max(12, x(r.winst)))}%">verwacht ~${eur(r.winst)}</span>
      <span class="lbl" style="left:${Math.max(8, x(r.winstLaag))}%">${eur(r.winstLaag)}</span>
      <span class="lbl" style="left:${Math.min(92, x(r.winstHoog))}%">${eur(r.winstHoog)}</span>
    </div>`;
  }

  function detail(id) {
    const d = deals.find(x => x.id === id);
    if (!d) return (location.hash = '#/');
    const r = bereken(d), s = r.schatting;
    const handmatig = d.verkoopprijsHandmatig > 0;
    const geenData = r.winst == null;
    app.innerHTML = `
      <a class="back" href="#/">← Alle deals</a>
      <section class="card hero">
        <div class="dtop">
          ${ring(r.score, geenData, true)}
          <div style="flex:1"><h2>${esc(d.titel)}</h2>
            <div class="meta">${esc(d.platform)} · ${esc(d.plaats || '?')}${r.enkelKm != null ? ` · ${r.enkelKm} km` : ''} · toegevoegd ${new Date(d.toegevoegd).toLocaleString('nl-NL', { dateStyle: 'short', timeStyle: 'short' })}${d.door ? ' door ' + esc(d.door) : ''}</div>
          </div>
        </div>
        ${geenData ? `<div class="todo">Nog uitzoeken: voeg via Bewerken vergelijkingsprijzen of een eigen verkoopprijs toe.</div>` : `
        ${koopVerkoop(d, r, true)}
        <div class="labels">${labels(d, r)}</div>
        ${bandBalk(r)}
        <div class="stats">
          <div class="stat"><b>~${eur(r.perUur)}</b><span>per uur (${bereik(r.perUurLaag, r.perUurHoog)})</span></div>
          <div class="stat"><b>${r.uren.toFixed(1)} u</b><span>totale tijd</span></div>
          <div class="stat"><b>${dagen(r)}</b><span>verkooptijd${d.verkoopDagenHandmatig > 0 ? ' (eigen)' : ''}</span></div>
          <div class="stat"><b>${r.marge ?? '–'}%</b><span>marge</span></div>
        </div>`}
        <p class="why">${esc(r.onderbouwing)}</p>
        ${d.notitie ? `<div class="warn"><b>Notitie:</b> ${esc(d.notitie)}</div>` : ''}
        <div class="acts">${advKnop(d, 'Naar advertentie')}<a class="btn ghost" href="#bericht-kaart" id="naarBericht">Bericht aan verkoper</a><button class="ghost" id="bewerk">Bewerken</button></div>
      </section>
      <section class="card" style="margin-top:12px">
        <h2 class="k">Foto's</h2>
        ${fotos(d).length ? `<div class="fotos">${fotos(d).map((f, i) => `<figure><img src="${esc(f)}" alt="Foto ${i + 1}" data-groot="${i}"><button class="ghost fotoweg" data-weg="${i}" aria-label="Foto verwijderen">×</button></figure>`).join('')}</div>` : `<p class="note" style="margin-top:0">Nog geen foto's. Voeg bijvoorbeeld een screenshot van de advertentie toe.</p>`}
        ${fotos(d).length < MAXFOTO ? `<label class="btn ghost" style="margin-top:10px">+ Foto toevoegen<input type="file" id="fotoIn" accept="image/*" multiple hidden></label>` : ''}
        <span class="note" id="fotoTekst"></span>
      </section>
      <section class="card" style="margin-top:12px">
        <h2 class="k">Status</h2>
        <div class="seg">${STATUSSEN.map(x => `<button data-status="${x}" class="${x === d.status ? 'on' : ''}">${x}</button>`).join('')}</div>
        ${d.statusOp ? `<p class="note" style="margin:8px 0 0">Laatst gewijzigd ${new Date(d.statusOp).toLocaleString('nl-NL', { dateStyle: 'short', timeStyle: 'short' })}${d.statusDoor ? ' door ' + esc(d.statusDoor) : ''}.</p>` : ''}
      </section>
      <div class="det">
        <section class="card">
          <h2 class="k">Rekensom</h2>
          <table class="bon">
            <tr><td>Verkoopprijs ${handmatig ? '<span class="sub">(eigen schatting)</span>' : ''}<br><span class="sub">${r.verkoopprijs ? (handmatig ? bereik(Math.round(r.verkoopprijs * 0.8), Math.round(r.verkoopprijs * 1.2)) : bereik(s.laag, s.hoog)) : 'onbekend'}</span></td><td>~${eur(r.verkoopprijs)}</td></tr>
            <tr><td>Aankoop (vraagprijs)</td><td>− ${eur(d.vraagprijs)}</td></tr>
            <tr><td>Brandstof <span class="sub">${d.brandstofHandmatig > 0 ? '(eigen bedrag)' : `${r.retourKm ?? '?'} km retour`}</span></td><td>− ${eur(r.kosten.brandstof)}</td></tr>
            <tr><td>Reparaties <span class="sub">(schatting)</span></td><td>− ${eur(r.kosten.reparatie)}</td></tr>
            <tr><td>Verzending</td><td>− ${eur(r.kosten.verzending)}</td></tr>
            <tr><td>Platformkosten</td><td>− ${eur(r.kosten.platform)}</td></tr>
            <tr class="tot"><td>Netto winst</td><td class="${r.winst > 0 ? 'pos' : 'neg'}">~${eur(r.winst)}</td></tr>
          </table>
          <h2 class="k" style="margin-top:16px">Tijd</h2>
          <table class="bon">
            <tr><td>Rijden <span class="sub">${r.enkelKm ?? '?'} km enkel, vanaf ${esc(DF.HOME.naam)}</span></td><td>${r.reisUren != null ? Math.round(r.reisUren * 60) + ' min' : '?'}</td></tr>
            <tr><td>Werk <span class="sub">bekijken, schoonmaken, advertentie, verkoop${d.extraUren ? ', reparatie' : ''}</span></td><td>${(r.uren - (r.reisUren || 0)).toFixed(1)} u</td></tr>
            <tr class="tot"><td>Totaal</td><td>${r.uren.toFixed(1)} u</td></tr>
          </table>
          <p class="note">Bedragen met ~ zijn schattingen, geen feiten. Kosten pas je aan via Bewerken (per deal) of Instellingen (tarief per km, werkuren).</p>
        </section>
        <section class="card">
          <h2 class="k">Waar komt de schatting vandaan?</h2>
          <p class="meta" style="margin:0">Zekerheid <b>${handmatig ? 'laag (eigen schatting)' : s.zekerheidLabel}</b>${s.n ? ` (${Math.round(s.zekerheid * 100)}%)` : ''}. ${esc(s.uitleg)}</p>
          <div class="kv">
            <div><b>${s.vraag && s.vraag.n ? `${s.vraag.n}× · mediaan ${eur(s.vraag.mediaan)}` : 'geen'}</b><span>vraagprijzen nu te koop</span></div>
            <div><b>${s.vraag && s.vraag.n ? `${s.vraag.nieuwste}–${s.vraag.oudste} dagen` : '–'}</b><span>leeftijd vraagprijzen</span></div>
            <div><b>${s.verkocht && s.verkocht.n ? `${s.verkocht.n}× · mediaan ${eur(s.verkocht.mediaan)}` : 'geen gevonden'}</b><span>echte verkopen</span></div>
            <div><b>${s.verkocht && s.verkocht.n ? `${s.verkocht.nieuwste}–${s.verkocht.oudste} dagen` : '–'}</b><span>leeftijd verkopen</span></div>
          </div>
          ${s.n && !(s.verkocht && s.verkocht.n) ? '<div class="warn">Alleen vraagprijzen, geen echte verkopen: de schatting kan te hoog zijn.</div>' : ''}
          <div class="scroll"><table class="comp"><tr><th>Prijs</th><th>Soort</th><th>Datum</th><th>Bron</th></tr>
          ${(d.comps || []).slice().sort((a, b) => (a.soort === 'verkocht' ? 0 : 1) - (b.soort === 'verkocht' ? 0 : 1)).map(c => `<tr><td>${eur(c.prijs)}</td><td>${c.soort === 'verkocht' ? '<b>verkocht</b>' : 'vraag'}</td><td style="white-space:nowrap">${esc(c.datum)}</td><td>${esc(c.bron)}</td></tr>`).join('') || '<tr><td colspan="4">Geen vergelijkingen</td></tr>'}
          </table></div>
          ${r.scoreDelen.length ? `<h2 class="k" style="margin-top:16px">Opbouw score</h2><div class="bars">${r.scoreDelen.map(([n, v, m]) => `<div><span>${n}</span><span>${v.toFixed(1)} / ${m}</span></div><div class="meter"><i style="width:${(v / m) * 100}%"></i></div>`).join('')}</div>` : ''}
        </section>
      </div>
      <section class="card" id="bericht-kaart" style="margin-top:12px">
        <h2 class="k">Bericht aan verkoper</h2>
        <p class="note" style="margin-top:0">Controleer en verstuur zelf via het platform. Voorgesteld openingsbod: <b>${eur(DF.voorstelBod(d.vraagprijs))}</b>.</p>
        <textarea id="bericht">${esc(DF.conceptBericht(d, r))}</textarea>
        <div class="bar"><button id="kopie">Kopiëren</button>${advKnop(d, 'Naar advertentie')}</div>
      </section>
      <div class="bar"><button class="ghost" id="weg" style="color:var(--bad)">Deal verwijderen</button></div>
      <div class="actiebalk">${d.url ? `<a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener">${IC.link}Advertentie</a>` : ''}<button class="ghost" id="bodSnel">${IC.kopie}Bod</button>
        <select class="statuskies" id="statusSnel" aria-label="Status">${STATUSSEN.map(v => `<option value="${v}" ${d.status === v ? 'selected' : ''}>${v.charAt(0).toUpperCase() + v.slice(1)}</option>`).join('')}</select></div>`;
    document.body.classList.add('met-actiebalk');
    $('#bodSnel').onclick = async e => { try { await navigator.clipboard.writeText($('#bericht').value); e.currentTarget.lastChild.textContent = 'Gekopieerd'; } catch { $('#bericht-kaart').scrollIntoView({ behavior: 'smooth' }); } };
    $('#statusSnel').onchange = e => { d.status = e.target.value; d.statusDoor = inst.naam; d.statusOp = new Date().toISOString(); opslaan(d); detail(id); };
    $('#kopie').onclick = async () => { try { await navigator.clipboard.writeText($('#bericht').value); $('#kopie').textContent = 'Gekopieerd ✓'; } catch { $('#bericht').select(); } };
    $('#naarBericht').onclick = e => { e.preventDefault(); $('#bericht-kaart').scrollIntoView({ behavior: 'smooth' }); };
    app.querySelectorAll('[data-status]').forEach(b => b.onclick = () => { d.status = b.dataset.status; d.statusDoor = inst.naam; d.statusOp = new Date().toISOString(); opslaan(d); detail(id); });
    $('#bewerk').onclick = () => location.hash = '#/bewerk/' + d.id;
    app.querySelectorAll('[data-groot]').forEach(im => im.onclick = () => im.closest('figure').classList.toggle('groot'));
    app.querySelectorAll('[data-weg]').forEach(b => b.onclick = e => bevestig(e.target, 'Zeker?', () => { const l = fotos(d); l.splice(+b.dataset.weg, 1); d.fotos = l; opslaan(d); detail(id); }));
    if ($('#fotoIn')) $('#fotoIn').onchange = async e => {
      const l = fotos(d), files = [...e.target.files].slice(0, MAXFOTO - l.length);
      toon($('#fotoTekst'), 'Bezig…');
      try { for (const f of files) l.push(await verklein(f)); d.fotos = l; opslaan(d); detail(id); }
      catch { toon($('#fotoTekst'), 'Deze foto kon niet worden gelezen.'); }
    };
    $('#weg').onclick = e => bevestig(e.target, 'Nogmaals klikken om te verwijderen', () => { verwijder(d.id); location.hash = '#/'; });
  }

  // ---------- Toevoegen / bewerken ----------
  function compRij(c = {}) {
    return `<div class="row3 comp">
      <div><label>Prijs €</label><input type="number" class="cp" value="${esc(c.prijs ?? '')}"></div>
      <div><label>Soort</label><select class="cs"><option value="vraag" ${c.soort !== 'verkocht' ? 'selected' : ''}>vraag</option><option value="verkocht" ${c.soort === 'verkocht' ? 'selected' : ''}>verkocht</option></select></div>
      <div><label>Datum</label><input type="date" class="cd" value="${esc(c.datum || new Date().toISOString().slice(0, 10))}"></div>
      <div class="bron"><label>Bron</label><input class="cb" value="${esc(c.bron || '')}" placeholder="bv. Marktplaats, eBay verkocht"></div>
      <div><button type="button" class="ghost small cx">✕</button></div></div>`;
  }
  function formulier(id) {
    const d = id ? deals.find(x => x.id === id) : { platform: 'Marktplaats', verkoopkans: 'middel', reparatie: 0, verzending: 0, platformPct: 0, platformVast: 0, extraUren: 0, comps: [{}, {}] };
    if (!d) return (location.hash = '#/');
    const kmKnop = k => `<button type="button" class="fchip ${+d.afstandKm === k ? 'on' : ''}" data-km="${k}">${k ? k + ' km' : 'Breda'}</button>`;
    app.innerHTML = `
      <div class="card snel"><h2 style="margin-top:0">${id ? 'Deal bewerken' : 'Snel beoordelen'}</h2>
        <label>Link naar advertentie</label>
        <input id="url" value="${esc(d.url || '')}" placeholder="Plak hier de link" inputmode="url">
        <label>Wat is het?</label>
        <input id="titel" value="${esc(d.titel || '')}" placeholder="bv. Stihl MS 261 kettingzaag">
        <div class="row"><div><label>Inkoop (vraagprijs) €</label><input id="vraagprijs" type="number" inputmode="decimal" value="${esc(d.vraagprijs ?? '')}" placeholder="200"></div>
          <div><label>Verkoop voor €</label><input id="verkoopprijsHandmatig" type="number" inputmode="decimal" value="${esc(d.verkoopprijsHandmatig || '')}" placeholder="400"></div></div>
        <label>Afstand vanaf Breda (enkele reis)</label>
        <div class="filters kmrij">${[0, 10, 25, 50, 75, 100].map(kmKnop).join('')}<input id="afstandKm" type="number" inputmode="numeric" value="${esc(d.afstandKm || '')}" placeholder="km" style="width:80px"></div>
        <div id="voorbeeld"></div>
      </div>
      <details class="card meer"${(d.comps || []).some(c => c.prijs) ? ' open' : ''}><summary>Vergelijkingsprijzen (optioneel, voor een betere schatting)</summary>
        <p class="note">Weet je de verkoopprijs niet zeker? Voeg vraagprijzen en echte verkoopprijzen toe. Dan rekent de app zelf de verkoopprijs uit (laat "Verkoop voor" dan leeg).</p>
        <div id="comps">${(d.comps || []).map(compRij).join('')}</div>
        <button type="button" class="ghost small" id="plus">+ vergelijking</button>
      </details>
      <details class="card meer"><summary>Meer opties (kosten, verkoopkans, plaats)</summary>
        <div class="row"><div><label>Platform</label><input id="platform" value="${esc(d.platform || '')}" list="platforms"></div>
          <div><label>Plaats</label><input id="plaats" value="${esc(d.plaats || '')}" list="plaatsen"></div></div>
        <datalist id="platforms">${['Marktplaats', '2dehands', 'Facebook Marketplace', 'Kleinanzeigen', 'eBay', 'Troostwijk', 'BVA Auctions', 'Catawiki'].map(p => `<option>${p}</option>`).join('')}</datalist>
        <datalist id="plaatsen">${Object.keys(DF.PLAATSEN).map(p => `<option>${p.replace(/(^|\s)\S/g, c => c.toUpperCase())}</option>`).join('')}</datalist>
        <div class="row"><div><label>Verkoopkans</label><select id="verkoopkans">${['hoog', 'middel', 'laag'].map(x => `<option ${x === d.verkoopkans ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
          <div><label>Reparaties €</label><input id="reparatie" type="number" inputmode="decimal" value="${esc(d.reparatie)}"></div></div>
        <div class="row"><div><label>Verzending €</label><input id="verzending" type="number" inputmode="decimal" value="${esc(d.verzending)}"></div>
          <div><label>Extra werkuren</label><input id="extraUren" type="number" step="0.5" inputmode="decimal" value="${esc(d.extraUren)}"></div></div>
        <div class="row"><div><label>Platformkosten %</label><input id="platformPct" type="number" inputmode="decimal" value="${esc(d.platformPct)}"></div>
          <div><label>Platformkosten vast €</label><input id="platformVast" type="number" inputmode="decimal" value="${esc(d.platformVast)}"></div></div>
        <div class="row"><div><label>Brandstof € (leeg = automatisch)</label><input id="brandstofHandmatig" type="number" inputmode="decimal" value="${esc(d.brandstofHandmatig || '')}"></div>
          <div><label>Verkooptijd dagen (leeg = automatisch)</label><input id="verkoopDagenHandmatig" type="number" inputmode="numeric" value="${esc(d.verkoopDagenHandmatig || '')}"></div></div>
      </details>
      <div class="bar plakbalk"><button id="opslaan">Opslaan</button><button class="ghost" id="annuleer">Annuleren</button></div>`;
    const lees = () => {
      const num = k => +$('#' + k).value || 0;
      return {
        url: $('#url').value.trim(), titel: $('#titel').value.trim() || 'Naamloze deal', platform: $('#platform').value.trim(),
        vraagprijs: num('vraagprijs'), plaats: $('#plaats').value.trim(), afstandKm: num('afstandKm'), verkoopkans: $('#verkoopkans').value,
        reparatie: num('reparatie'), verzending: num('verzending'), platformPct: num('platformPct'), platformVast: num('platformVast'),
        extraUren: num('extraUren'), verkoopprijsHandmatig: num('verkoopprijsHandmatig'),
        brandstofHandmatig: num('brandstofHandmatig'), verkoopDagenHandmatig: num('verkoopDagenHandmatig'),
        comps: [...app.querySelectorAll('.comp')].map(r => ({ prijs: +r.querySelector('.cp').value || 0, soort: r.querySelector('.cs').value, datum: r.querySelector('.cd').value, bron: r.querySelector('.cb').value.trim() })).filter(c => c.prijs > 0),
      };
    };
    const toonVoorbeeld = () => {
      const t = lees(); const r = bereken(t);
      $('#voorbeeld').innerHTML = t.vraagprijs && r.winst != null ? koopVerkoop(t, r, true) + `<div class="labels">${labels(t, r)}</div>`
        : `<p class="note">Vul inkoop en verkoop in, dan zie je hier direct je winst.</p>`;
    };
    app.addEventListener('input', toonVoorbeeld);
    app.querySelectorAll('[data-km]').forEach(b => b.onclick = () => { $('#afstandKm').value = b.dataset.km || ''; app.querySelectorAll('[data-km]').forEach(x => x.classList.toggle('on', x === b)); toonVoorbeeld(); });
    const koppel = () => app.querySelectorAll('.cx').forEach(b => b.onclick = () => b.closest('.comp').remove());
    koppel();
    $('#plus').onclick = () => { $('#comps').insertAdjacentHTML('beforeend', compRij()); koppel(); };
    $('#url').oninput = e => { const l = DF.leesLink(e.target.value); if (!l) return; $('#platform').value = l.platform; if (!$('#titel').value) $('#titel').value = l.titel; };
    toonVoorbeeld();
    $('#annuleer').onclick = () => history.back();
    $('#opslaan').onclick = () => {
      const nieuw = Object.assign(d, lees());
      if (!id) {
        Object.assign(nieuw, { id: 'd' + Date.now(), toegevoegd: new Date().toISOString(), door: inst.naam, status: 'nieuw' });
        deals.push(nieuw);
        meld(nieuw);
      }
      opslaan(nieuw);
      location.hash = '#/deal/' + nieuw.id;
    };
  }

  // ---------- Meldingen (lokaal, op dit toestel) ----------
  async function meld(d) {
    const r = bereken(d);
    if (r.score < inst.meldDrempel || !('Notification' in self) || Notification.permission !== 'granted') return;
    const tekst = `Score ${r.score.toFixed(1)} · netto ${eur(r.winst)} · ${eur(r.perUur)}/u`;
    try { const reg = await navigator.serviceWorker.ready; reg.showNotification('💎 Kansrijke deal: ' + d.titel, { body: tekst, icon: 'icon-192.png', data: { url: '#/deal/' + d.id } }); }
    catch { new Notification('💎 Kansrijke deal: ' + d.titel, { body: tekst }); }
  }

  // ---------- Instellingen ----------
  function instellingen() {
    const perm = 'Notification' in self ? Notification.permission : 'niet ondersteund';
    app.innerHTML = `
      <div class="card"><h2 style="margin-top:0">Instellingen <span class="note" style="font-weight:400;font-size:12px">versie 16</span></h2>
        <label>Jouw naam (zichtbaar bij deals die je toevoegt)</label><input id="naam" value="${esc(inst.naam)}">
        <div class="row"><div><label>Kosten per km (brandstof + slijtage) €</label><input id="kmPrijs" type="number" step="0.01" value="${esc(inst.kmPrijs)}"></div>
          <div><label>Standaard werkuren per deal</label><input id="handelingUren" type="number" step="0.5" value="${esc(inst.handelingUren)}"></div></div>
        <label>Melding vanaf score</label><input id="meldDrempel" type="number" step="0.5" value="${esc(inst.meldDrempel)}">
        <div class="bar"><button id="bewaarInst">Opslaan</button></div>
      </div>
      <div class="card"><h2 style="margin-top:0">Licht of donker</h2>
        <div class="kleuren">${[['light', 'Licht'], ['dark', 'Donker'], ['auto', 'Zoals telefoon']].map(([v, t]) => `<button data-thema="${v}" class="${(document.documentElement.dataset.theme || 'auto') === v ? 'on' : ''}">${t}</button>`).join('')}</div>
      </div>
      <div class="card"><h2 style="margin-top:0">Kleur van de app</h2>
        <div class="kleuren">${[['oranje', 'Oranje', '#ff6a1a'], ['paars', 'Paars', '#6d28d9'], ['goud', 'Goud', '#c9a227'], ['roze', 'Roze', '#db2777']].map(([v, t, c]) => `<button data-kleur="${v}" class="${(document.documentElement.dataset.kleur || 'oranje') === v ? 'on' : ''}"><i style="background:${c}"></i>${t}</button>`).join('')}</div>
      </div>
      <div class="card"><h2 style="margin-top:0">Meldingen</h2>
        <p class="note">Status: <b>${perm}</b>. In deze versie krijg je een melding op dit toestel wanneer een nieuw toegevoegde deal boven de drempel scoort. Op iPhone werkt dit alleen nadat de app via Deel → "Zet op beginscherm" is geïnstalleerd (iOS 16.4+).</p>
        <div class="bar"><button id="perm" class="ghost">Meldingen toestaan</button><button id="testmeld" class="ghost">Testmelding</button></div>
      </div>
      <div class="card"><h2 style="margin-top:0">Delen met je zakenpartner</h2>
        <p class="note">${gedeeld ? 'De lijst is gedeeld: deals, statussen en wijzigingen zien jullie allebei direct. Geef je partner toegang via de Delen-knop van deze pagina (minimaal Bijdrager), anders kan die alleen meekijken.' : 'Nog geen gedeelde online lijst: gegevens en dealstatussen staan op dit toestel. Tijdelijk delen: exporteer het bestand en stuur het door; de ander importeert het (deals worden samengevoegd).'}</p>
        <div class="bar"><button id="exp" class="ghost">Exporteren</button><label class="ghost" style="margin:0"><input type="file" id="imp" accept=".json" style="display:none"><span id="impTekst" style="display:inline-block;padding:9px 14px;border-radius:8px;background:var(--chip);color:var(--ink);cursor:pointer">Importeren</span></label></div>
      </div>
      <div class="card"><h2 style="margin-top:0">Rekenregels</h2>
        <p class="note">Afstand: hemelsbreed vanaf ${DF.HOME.naam} × ${DF.DEFAULTS.wegFactor}, rijtijd bij ${DF.DEFAULTS.gemSnelheid} km/u. Vraagprijzen tellen -${DF.DEFAULTS.vraagKorting * 100}% mee en alleen de goedkoopste helft telt; minder dan 3 vergelijkingen = score max 5; verkochte prijzen tellen zwaarder; data ouder dan ~90 dagen telt half.<br>
        Score (max 10): winst per uur tot 4 punten (vol bij €75/u, €50/u ≈ 2,7), absolute winst tot 3 (vol bij €250), verkoopkans tot 2, zekerheid van de schatting tot 1. Richtlijn, geen harde grens.</p>
        ${gedeeld ? '' : '<div class="bar"><button id="reset" class="ghost" style="color:var(--bad)">Voorbeelddata herstellen</button></div>'}
      </div>`;
    $('#bewaarInst').onclick = () => { ['naam', 'kmPrijs', 'handelingUren', 'meldDrempel'].forEach(k => inst[k] = k === 'naam' ? $('#' + k).value.trim() : +$('#' + k).value); schrijf(SKEY, inst); $('#bewaarInst').textContent = 'Opgeslagen ✓'; };
    app.querySelectorAll('[data-thema]').forEach(b => b.onclick = () => { const v = b.dataset.thema; if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v; try { localStorage.setItem('df.thema', v); } catch {} instellingen(); });
    app.querySelectorAll('[data-kleur]').forEach(b => b.onclick = () => { const v = b.dataset.kleur; if (v === 'oranje') delete document.documentElement.dataset.kleur; else document.documentElement.dataset.kleur = v; try { localStorage.setItem('df.kleur', v); } catch {} instellingen(); });
    $('#perm').onclick = async () => { if ('Notification' in self) { await Notification.requestPermission(); instellingen(); } };
    $('#testmeld').onclick = () => { const top = deals.map(d => ({ d, s: bereken(d).score })).sort((a, b) => b.s - a.s)[0]; if (top) { const keep = inst.meldDrempel; inst.meldDrempel = 0; meld(top.d); inst.meldDrempel = keep; } };
    $('#exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(deals, null, 2)], { type: 'application/json' })); a.download = 'diamond-finder-deals.json'; a.click(); };
    $('#imp').onchange = async e => {
      try { const lijst = JSON.parse(await e.target.files[0].text()); let n = 0, m = 0; lijst.forEach(d => { if (!d || !d.id) return; const eigen = deals.find(x => x.id === d.id); if (!eigen) { deals.push(d); opslaan(d); n++; } else if (d.statusOp && (!eigen.statusOp || d.statusOp > eigen.statusOp)) { Object.assign(eigen, { status: d.status, statusOp: d.statusOp, statusDoor: d.statusDoor }); opslaan(eigen); m++; } }); bewaar(); toon($('#impTekst'), n + ' deal(s) toegevoegd, ' + m + ' status(sen) bijgewerkt'); }
      catch { toon($('#impTekst'), 'Bestand niet leesbaar'); }
    };
    if ($('#reset')) $('#reset').onclick = e => bevestig(e.target, 'Nogmaals klikken: alles vervangen', () => { deals = JSON.parse(JSON.stringify(self.DEMO_DEALS)); bewaar(); location.hash = '#/'; });
  }

  // ---------- Zoeken op de platforms ----------
  const IDEEEN = ['Stihl', 'Husqvarna', 'Makita', 'Hilti', 'Festool', 'trilplaat', 'aggregaat', 'kloofmachine', 'buitenboordmotor', 'iPad', 'MacBook', 'Vespa Sprint', 'VW Transporter', 'e-bike', 'moet weg', 'opruiming'];
  const plusQ = q => encodeURIComponent(q.trim()).replace(/%20/g, '+');
  function platformLinks(q, km) {
    const m = km * 1000, leeg = !q.trim();
    return {
      mp: leeg ? 'https://www.marktplaats.nl/' : `https://www.marktplaats.nl/q/${plusQ(q)}/#distanceMeters:${m}|postcode:4823MC|sortBy:SORT_INDEX|sortOrder:DECREASING`,
      h2: leeg ? 'https://www.2dehands.be/' : `https://www.2dehands.be/q/${plusQ(q)}/#distanceMeters:${m}|postcode:2320|sortBy:SORT_INDEX|sortOrder:DECREASING`,
      fb: `https://www.facebook.com/marketplace/breda/search?query=${encodeURIComponent(q.trim())}&radius=${km}&sortBy=creation_time_descend`
    };
  }
  function zoekOpPlatforms(q, geenDeals) {
    const km = +(lees('df.zoek', { km: 75 }).km || 75), L = platformLinks(q, km);
    return `<div class="card platzoek"><b>${geenDeals ? `"${esc(q)}" zit nog niet in je deals.` : `Meer "${esc(q)}" zoeken?`}</b> <span class="note">Zoek het binnen ${km} km van Breda op:</span>
      <div class="bar" style="margin-bottom:0"><a class="btn" href="${esc(L.mp)}" target="_blank" rel="noopener">Marktplaats ↗</a><a class="btn ghost" href="${esc(L.h2)}" target="_blank" rel="noopener">2dehands ↗</a><a class="btn ghost" href="${esc(L.fb)}" target="_blank" rel="noopener">Facebook ↗</a></div></div>`;
  }
  function zoeken() {
    const z = lees('df.zoek', { q: '', km: 75 });
    app.innerHTML = `
      <div class="card"><h2 style="margin-top:0">Zoeken op Marktplaats, 2dehands en Facebook</h2>
        <label>Wat zoek je?</label>
        <input id="zq" value="${esc(z.q)}" placeholder="bv. Stihl MS 261, iPad, trilplaat" enterkeyhint="search">
        <label>Afstand vanaf Breda</label>
        <select id="zkm">${[25, 50, 75, 100, 150].map(k => `<option value="${k}" ${+z.km === k ? 'selected' : ''}>${k} km</option>`).join('')}</select>
        <div class="bar">
          <a class="btn" id="zMP" target="_blank" rel="noopener">Marktplaats ↗</a>
          <a class="btn ghost" id="z2H" target="_blank" rel="noopener">2dehands ↗</a>
          <a class="btn ghost" id="zFB" target="_blank" rel="noopener">Facebook ↗</a>
        </div>
        <p class="note">Opent de zoekresultaten, nieuwste eerst. Iets gevonden? Kopieer de link en kies <b>Beoordelen</b> om de winst uit te rekenen.</p>
      </div>
      <div class="card" style="margin-top:12px"><h2 class="k" style="margin-top:0">Ideeën die vaak geld opleveren</h2>
        <div class="filters" style="flex-wrap:wrap">${IDEEEN.map(t => `<button class="fchip" data-idee="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      </div>`;
    const zet = () => {
      const q = $('#zq').value, km = +$('#zkm').value; schrijf('df.zoek', { q, km });
      const L = platformLinks(q, km); $('#zMP').href = L.mp; $('#z2H').href = L.h2; $('#zFB').href = L.fb;
    };
    $('#zq').oninput = zet; $('#zkm').onchange = zet;
    $('#zq').onkeydown = e => { if (e.key === 'Enter') { zet(); $('#zMP').click(); } };
    app.querySelectorAll('[data-idee]').forEach(b => b.onclick = () => { $('#zq').value = b.dataset.idee; zet(); });
    zet();
  }

  // ---------- Router ----------
  function route() {
    document.body.classList.remove('met-actiebalk');
    const h = location.hash.slice(2).split('/');
    const v = h[0] || '';
    document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.dataset.v === (v === '' ? 'lijst' : v)));
    if (v === 'deal') detail(h[1]); else if (v === 'nieuw') formulier(); else if (v === 'bewerk') formulier(h[1]);
    else if (v === 'instellingen') instellingen(); else if (v === 'zoek') zoeken(); else lijst();
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  route();
  // Online proef: gedeelde lijst via de db-capability van de pagina.
  if (self.DF_GEDEELD && self.claude && self.claude.use) (async () => {
    const db = await self.claude.use('db').catch(() => null);
    if (!db) { gedeeldStatus = 'Gedeelde lijst niet beschikbaar (niet ingelogd of geen toegang). Je ziet een lokale kopie.'; route(); return; }
    gedeeld = db; deals = []; gedeeldStatus = 'Gedeelde lijst laden…'; route();
    const timer = setTimeout(() => { gedeeldStatus = 'De gedeelde lijst reageert nog niet; wat je ziet kan verouderd zijn.'; route(); }, 10000);
    db.collection('deals').onSnapshot(snap => {
      deals = snap.docs.map(x => Object.assign({}, x.data(), { id: x.id }));
      if (!snap.metadata.fromCache) { clearTimeout(timer); gedeeldStatus = ''; }
      const v = location.hash.slice(2).split('/')[0];
      const bezig = ['nieuw', 'bewerk', 'instellingen'].includes(v) || (document.activeElement && ['TEXTAREA', 'INPUT', 'SELECT'].includes(document.activeElement.tagName));
      if (!bezig) { const y = scrollY; route(); scrollTo(0, y); }
    }, e => { clearTimeout(timer); gedeeldStatus = 'Verbinding met de gedeelde lijst verbroken (' + e.code + '). Herlaad de pagina.'; route(); });
  })();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
