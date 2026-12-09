/* Moderne Oberfläche „Lichterzoom“ (umschaltbar unter Anzeige): Ebenen Kasse › Stand › Markt › Verein › Mein Bereich.
   Im Bild wischen wechselt die Ebene, die Trennleiste darunter öffnet das große Menü. Funktionen wie in der klassischen Oberfläche. */
const modern = () => S.ui === 'modern';
const LZ = ['', 'lz_stand', 'lz_markt', 'lz_verein', 'lz_ich'];
const LZ_NAME = ['Kasse', 'Stand', 'Markt', 'Verein', 'Mein Bereich'];
/* Unterseiten: zu welcher Ebene sie gehören (Kopf und Zurück) */
const LZ_SEITE = {
  staende: 0,
  standbons: 1,
  checkliste: 1,
  vorlagen: 1,
  standedit: 1,
  preise: 1,
  plan: 2,
  struktur: 2,
  marktedit: 2,
  kopieren: 2,
  auswertung: 2,
  rundschreiben: 3,
  rueckmeldungen: 3,
  einstellungen: 3,
  kategorien: 3,
  personen: 3,
  personenadmin: 3,
  log: 3,
  lasttest: 3,
  saison: 3,
  produkt: 3,
  bons: 4,
  schichten: 4,
  aufgaben: 4,
  anzeige: 4,
  feedback: 4,
  profil: 4
};

/* Fotos: je Ebene ein Bild, Mein Bereich = Verein-Bild mit HUD. Koordinaten als Anteil von Breite/Höhe. */
const LZ_FOTO = ['kasse', 'stand', 'markt', 'verein', 'verein'];
const LZ_FOKUS = { kasse: [0.345, 0.47], stand: [0.5, 0.45], markt: [0.55, 0.62], verein: [0.5, 0.35] };
/* Leuchtpunkte im Bild der Ebene darüber: Hütten am Dorfplatz (Stände), Dörfer (Märkte); 'u' = Name unter dem Licht */
const LZ_ORTE = {
  markt: [
    [0.515, 0.7],
    [0.19, 0.56],
    [0.86, 0.64]
  ],
  verein: [
    [0.765, 0.565],
    [0.225, 0.265, 'u']
  ]
};
/* Lichter im Foto (Größe in % der Bildbreite, Punkte x,y in %) */
const LZ_FUNKEN = {
  kasse: [3.6, '77.1,20.7 63.4,20.4 61.5,39.4 25.4,5.8 78.5,39.8 70.9,66.6 59.2,49.1 83.8,48.2 87.5,40.5 36.7,16.4 71.5,43.9 73.9,52.3'],
  stand: [
    3.4,
    '54.8,36.5 23.6,39.3 94.9,53.6 84.6,24.2 91.4,29.3 71.8,13.1 24.2,23.2 32.4,18.3 48.1,7.4 75,37.2 78.3,18.7 40,12.9 16.1,28 65.1,7.6 55,2.6 19.5,69.7 94.9,42.8 10.8,39.8'
  ],
  markt: [
    1.3,
    '30.6,12.1 57.3,68.3 53.1,45.9 79.7,82.1 50.9,50.9 55.5,52.1 27.5,50.6 41.4,92.6 88.5,76.2 42.2,17.1 53.1,41.5 90,75 47.7,62.3 84.8,79.9 11.4,15.8 53.1,61.8 58.5,60.9 54.8,39.9 43.1,91.7 50.7,41.9 55.3,69.9 51.5,36.4 53,56.9 55.4,43.8'
  ],
  verein: [
    1.1,
    '47.6,49.5 47.6,37.2 86.8,63.7 98.1,49.9 65.2,62.1 62.7,60.2 86.1,69.4 68.1,57.1 70.4,62.2 66.2,54.5 64.4,60 74.8,65.6 76.8,50.1 60.6,57 83.5,54.8 10.1,26.2 92.8,52.3 57.1,49.3 86.3,55.8 10.3,21.3 73.4,60.4 71.2,59.5 37.4,29.4 39,34.6'
  ]
};
/* HUD: Zonen der beiden Dörfer (Polygone in %) und Platz der Beschriftung */
const LZ_ZONEN = [
  { p: '52,56 57,43 95,41 99.5,56 95,73 57,74', t: 'right:2%;top:20%' },
  { p: '5,25 11,14 41,13 45,25 41,35 11,36', t: 'left:9%;top:37%' }
];
const LZ_FX = [
  ['schnee', 'Schnee'],
  ['funkeln', 'Funkeln'],
  ['drift', 'Drift'],
  ['hud', 'HUD']
];
const lzFotoUrl = f => 'szenen/' + f + '.webp';
const lzAus = k => (S.lzAus || []).includes(k);
const lzFxKlassen = () =>
  S.ruhig
    ? ''
    : LZ_FX.filter(([k]) => !lzAus(k))
        .map(([k]) => ' lzfx-' + k)
        .join('');
const lzBewegt = () => !S.ruhig && !!Element.prototype.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;

const lzMaerkte = () => MAERKTE().filter(m => !m.archiviert && STAENDE().some(s => s.markt_id === m.markt_id));
function lzMarkt() {
  const l = lzMaerkte();
  if (!l.some(m => m.markt_id === ui.mz)) ui.mz = ((stand() && marktVon(stand())) || l[0] || {}).markt_id;
  return ui.mz;
}
const lzStaende = mid => STAENDE().filter(s => s.markt_id === mid);
function lzMarktSetzen(mid) {
  ui.mz = mid;
  ui.pm = mid;
  ui.aw = { markt: mid, tag: 'gesamt' };
}
function lzStandSetzen(sid) {
  if (S.stand_id !== sid) {
    S.cart = {};
    ui.kat = 'Alle';
    ui.q = '';
    ui.rueckgeld = null;
  }
  S.stand_id = sid;
  const st = stand(sid);
  if (st) lzMarktSetzen(st.markt_id);
}
const lzStandFrei = sid => eingeteilt(sid) || leitet(sid) || darfStand(sid);

/* Kacheln je Ebene, aus derselben Gliederung wie das klassische Menü */
function lzKacheln(i) {
  const g = gruppen();
  const org = (g.find(x => x.titel === 'Organisation') || { teile: [] }).teile;
  const teil = t => ((org.find(x => x.titel === t || x.titel.indexOf(t + ' ·') === 0) || {}).items || []).filter(x => x[0].indexOf('~stand:') !== 0);
  const extra = k =>
    g
      .filter(x => !x.titel)
      .flatMap(x => x.items)
      .filter(x => x[0] === k);
  if (i === 1) return teil('Stand').concat([['schichten', I.cal, 'Meine Schichten']]);
  if (i === 2) return teil('Markt');
  if (i === 3) return teil('Verein').concat(extra('personen'), extra('~produkte'));
  if (i === 4) {
    const n = meineAufgaben().length;
    return [
      ['bons', I.receipt, 'Meine Bons'],
      ['schichten', I.cal, 'Meine Schichten'],
      n && ['aufgaben', I.list, 'Meine Aufgaben', n],
      meineProdukte().length && ['~meine', I.tag, 'Meine Produkte'],
      ['anzeige', I.eye, 'Anzeige'],
      ['feedback', I.chat, 'Rückmeldung'],
      ['~logout', I.out, 'Abmelden']
    ].filter(Boolean);
  }
  return [];
}
/* Markt und Verein erscheinen auch ohne Kacheln, sobald es mehr als einen Stand bzw. Markt zur Wahl gibt */
const lzEbenen = () =>
  [0, 1, 2, 3, 4].filter(
    i => i === 0 || i === 1 || i === 4 || lzKacheln(i).length || (i === 2 && lzStaende(lzMarkt()).length > 1) || (i === 3 && lzMaerkte().length > 1)
  );
/* Seiten, die an mehreren Ebenen hängen (z. B. Meine Schichten): die Ebene, aus der man kam, gilt */
function lzSeiteEbene(name) {
  const q = ui.lzQ;
  if (q && q.seite === name && q.e != null) return q.e;
  return LZ_SEITE[name] != null ? LZ_SEITE[name] : ui.lzE || 0;
}
function lzEbene() {
  if (!ui.page) return ui.service === 'alle' ? 3 : ui.service === 'meine' ? 4 : 0;
  const i = LZ.indexOf(ui.page);
  return i > 0 ? i : lzSeiteEbene(ui.page);
}
const lzUnterseite = () => !!(ui.page ? LZ.indexOf(ui.page) < 1 : ui.service);
/* Zurück aus einer Unterseite ohne eigene Elternseite: zur Ebene */
const lzZurueck = name => {
  const i = lzSeiteEbene(name);
  return i ? LZ[i] : 'kasse';
};
/* Vor einem Ebenenwechsel: alte Ebene und Kopfhöhe merken (für die Kamerafahrt) */
function lzVon(alt) {
  const k = app.querySelector('[data-lzkopf]');
  ui.lzAlt = alt;
  ui.lzH = k ? k.offsetHeight : null;
}
/* Produkte (Ansicht über der Kasse) schließen: zurück in die Ebene, aus der sie geöffnet wurden */
function lzServiceZu() {
  const i = ui.service === 'meine' ? 4 : ui.service === 'alle' ? 3 : 0;
  ui.service = null;
  ui.lzDir = 'l';
  verlassen(() => (i ? go(LZ[i]) : home()));
}
function lzZu(i) {
  const alt = lzEbene();
  if (i === alt && !lzUnterseite()) return;
  ui.lzDir = i < alt ? 'l' : 'r';
  if (!lzUnterseite()) lzVon(alt);
  verlassen(() => (i ? go(LZ[i]) : home()));
}
function lzSchritt(d) {
  const l = lzEbenen(),
    k = l.indexOf(lzEbene());
  if (l[k + d] != null) lzZu(l[k + d]);
}
/* Markt im Bild gewählt: hinein in den Markt, ohne Markt-Ebene gleich in den einzigen Stand */
function lzMarktWahl(mid) {
  lzMarktSetzen(mid);
  const st = lzStaende(mid),
    mit = lzEbenen().includes(2);
  if (!mit && st.length === 1) lzStandSetzen(st[0].stand_id);
  lzZu(mit ? 2 : 1);
}

/* Auswahl im Bild: Stände auf der Markt-Ebene, Märkte auf der Verein-Ebene */
function lzDrei(liste, sel, n = 3) {
  const l = liste.slice(0, n);
  if (sel && !l.some(x => x.id === sel)) l[n - 1] = liste.find(x => x.id === sel) || l[n - 1];
  return l.filter(Boolean);
}
function lzAuswahl(i) {
  if (i === 2)
    return {
      art: 'st',
      l: lzStaende(lzMarkt()).map(s => ({ id: s.stand_id, n: s.name, matt: !lzStandFrei(s.stand_id) })),
      sel: S.stand_id
    };
  if (i === 3) return { art: 'mk', l: lzMaerkte().map(m => ({ id: m.markt_id, n: m.name })), sel: lzMarkt() };
  return null;
}
/* Position des gewählten Stands bzw. Markts im Foto (markt bzw. verein) */
function lzOrt(f) {
  const a = lzAuswahl(f === 'markt' ? 2 : 3),
    o = LZ_ORTE[f];
  const k = lzDrei(a.l, a.sel, o.length).findIndex(x => x.id === a.sel);
  return k >= 0 ? o[k] : f === 'markt' ? [0.55, 0.65] : [0.5, 0.5];
}
/* Kamerafahrt: Punkt im Foto darüber (a) entspricht Punkt b im Foto der Ebene, s = Vergrößerung */
function lzAnker(c) {
  if (c === 'kasse') return { a: [0.255, 0.515], b: [0.345, 0.47], s: 2.4 };
  if (c === 'stand') return { a: lzOrt('markt'), b: [0.5, 0.6], s: 5 };
  return { a: lzOrt('verein'), b: [0.55, 0.62], s: 5 };
}
function lzTitel(i) {
  const st = stand(),
    m = MAERKTE().find(x => x.markt_id === lzMarkt());
  if (i === 0) return st ? [st.name, (marktVon(st) || {}).name || ''] : ['Stand wählen', ''];
  if (i === 1) return st && st.markt_id === lzMarkt() ? [st.name, m ? m.name : ''] : ['Stand', m ? m.name : ''];
  if (i === 2) return [m ? m.name : 'Markt', 'Markt'];
  return ['Verein', gruppeName(S.user.gruppe_id)];
}
function lzOben(i) {
  const n = hinweisZahl();
  return `<div class="lzoben">
    <button class="lzlogo" data-home aria-label="Zur Kasse"><img src="icon-192.png" alt=""></button>
    ${chipHtml()}
    <button class="lzglocke${n ? ' neu' : ''}" data-go="hinweise" aria-label="${n ? n + ' neue Nachrichten' : 'Nachrichten'}">${I.bell}${n ? `<b>${n}</b>` : ''}</button>
    <span class="lzfrei"></span>
    <span class="lzpunkte">${lzEbenen()
      .map(k => `<button data-lze="${k}" aria-label="${LZ_NAME[k]}"${k === i ? ' aria-current="true"' : ''}><span></span></button>`)
      .join('')}</span>
  </div>`;
}

/* ---------- Szenen: Foto als Bühne (deckend zugeschnitten), darin Lichter, Leuchtpunkte und HUD ---------- */
const lzFotoVon = (e, ort) => (ort === 'g' ? (e <= 1 ? 'markt' : 'verein') : LZ_FOTO[e]);
const lzKette = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, k) => a + (b > a ? k : -k));
const lzPlan = {};
function lzFunkenHtml(f) {
  const [g, p] = LZ_FUNKEN[f];
  return `<span class="lzfunken" style="--s:${g}%">${p
    .split(' ')
    .map((xy, k) => {
      const [x, y] = xy.split(',');
      return `<i style="left:${x}%;top:${y}%;--d:${((k * 0.83) % 3.1).toFixed(2)}s"></i>`;
    })
    .join('')}</span>`;
}
function lzOrteHtml(i) {
  const a = lzAuswahl(i),
    o = LZ_ORTE[LZ_FOTO[i]];
  return lzDrei(a.l, a.sel, o.length)
    .map((x, k) => {
      const [ox, oy, u] = o[k];
      return `<button class="lzort${u ? ' u' : ''}${x.matt ? ' matt' : ''}" style="left:${ox * 100}%;top:${oy * 100}%" data-lz${a.art}="${esc(x.id)}" aria-pressed="${x.id === a.sel}"><i></i><b>${esc(x.n)}</b></button>`;
    })
    .join('');
}
/* Ketten-Szenen: unten die höhere Ebene; was erst später sichtbar wird, beginnt unsichtbar. innen: Zusatz je Foto */
function lzSzenenHtml(kette, ort, innen = {}) {
  const fotos = [];
  kette.forEach(e => {
    const f = lzFotoVon(e, ort);
    if (!fotos.some(x => x.f === f)) fotos.push({ f, e });
  });
  const start = fotos[0].f;
  return fotos
    .sort((a, b) => b.e - a.e)
    .map(({ f }) => {
      const fk = ort === 'g' && LZ_ORTE[f] ? lzOrt(f) : LZ_FOKUS[f];
      return `<div class="lzszene" data-lzf="${f}"><div class="lzbuehne" style="--fx:${fk[0]};--fy:${fk[1]}${f === start ? '' : ';opacity:0'}"><div class="lzdrift"><img src="${lzFotoUrl(f)}" alt="" draggable="false">${lzFunkenHtml(f)}${innen[f] || ''}</div></div></div>`;
    })
    .join('');
}

/* ---------- HUD in Mein Bereich: echte Werte ---------- */
const lzUms = { zeit: 0, werte: {}, laden: false };
async function lzUmsatzLaden() {
  if (!kann('auswertung') || lzUms.laden || Date.now() - lzUms.zeit < 120000) return;
  lzUms.laden = true;
  const ms = lzMaerkte();
  const r = await Promise.all(ms.map(m => api({ aktion: 'auswertung', markt_id: m.markt_id }).catch(() => null)));
  r.forEach((x, k) => {
    if (x && x.ok) lzUms.werte[ms[k].markt_id] = awSummen(x, 'gesamt').gesamt;
  });
  const gut = r.some(x => x && x.ok);
  lzUms.zeit = gut ? Date.now() : Date.now() - 90000;
  lzUms.laden = false;
  if (!gut || ui.page !== 'lz_ich' || ui.lzGross) return;
  if (lzPlan.laeuft) lzPlan.danach = true;
  else render();
}
function lzPersonen(mid) {
  const p = new Set();
  ((D && D.schichten) || []).forEach(s => {
    if (s.datum === today() && s.status !== 'abgelehnt' && (s.markt_id || (stand(s.stand_id) || {}).markt_id) === mid)
      p.add(s.benutzer_id || 'p:' + s.platzhalter);
  });
  return p.size;
}
function lzSchichtText() {
  const ich = S.user.benutzer_id,
    h = today();
  const s = ((D && D.schichten) || [])
    .filter(x => x.benutzer_id === ich && x.status !== 'abgelehnt' && x.datum >= h)
    .sort((a, b) => (a.datum + (a.von || '')).localeCompare(b.datum + (b.von || '')))[0];
  if (!s) return 'keine';
  const ort = (stand(s.stand_id) || {}).name || (MAERKTE().find(m => m.markt_id === s.markt_id) || {}).name || '';
  return [s.datum === h ? 'Heute' : fmtDate(s.datum), s.ganz ? 'ganztags' : s.von + '–' + s.bis, ort].filter(Boolean).join(' · ');
}
const lzZahl = (w, e) => `<span class="lzzahl" data-w="${w}"${e ? ' data-eur' : ''}>${e ? eur(w) : w}</span>`;
/* Teil auf dem Foto (Zonen, Beschriftungen) */
function lzHudBild(verdeckt) {
  const ms = lzMaerkte().slice(0, 2),
    plan = kann('plan'),
    ums = kann('auswertung');
  const zonen = ms.map((m, k) => {
    const z = LZ_ZONEN[k],
      w = lzUms.werte[m.markt_id];
    return {
      poly: `<polygon points="${z.p}"></polygon>`,
      tag: `<div class="lztag" style="${z.t}"><b>${esc(m.name)}</b><span>${lzStaende(m.markt_id).length} Stände${plan ? ` · ${lzZahl(lzPersonen(m.markt_id))} Pers.` : ''}</span>${ums && w != null ? `<span>${lzZahl(w, true)}</span>` : ''}</div>`
    };
  });
  return `<div class="lzhud"${verdeckt}><svg class="lzhudsvg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${zonen.map(z => z.poly).join('')}<path class="lzkreuz" d="M47 41h-3M50 38.5V36M53 41h3M50 43.5V46"></path></svg>${zonen.map(z => z.tag).join('')}</div>`;
}
/* Teil am Kopf (Rahmen, persönliche Werte, Summe) */
function lzHudRahmen(verdeckt) {
  const a = meineAufgaben().length,
    ums = kann('auswertung'),
    w = Object.values(lzUms.werte);
  return `<div class="lzhud lzhudrahmen"${verdeckt} aria-hidden="true"><i></i><i></i><i></i><i></i><span class="lzscan"></span>
    <div class="lzhudpanel"><b class="lzhudname">${esc(S.user.name)}<small>${esc(rolleText())}</small></b><small>Schicht</small><b>${esc(lzSchichtText())}</b><small>Aufgaben</small><b>${a ? lzZahl(a) : 'keine'}</b>${
      ums
        ? `<small>Umsatz Σ</small><b>${
            w.length
              ? lzZahl(
                  w.reduce((x, y) => x + y, 0),
                  true
                )
              : '…'
          }</b>`
        : ''
    }</div></div>`;
}
/* Aufbau zeichnen: Rahmen, Zonen, Zahlen zählen hoch */
function lzHudZeichnen(box) {
  if (S.ruhig || lzAus('hud')) return;
  box.querySelectorAll('.lzhud').forEach(h => h.classList.add('zeichnen'));
  box.querySelectorAll('.lzzahl').forEach(el => {
    const w = +el.dataset.w,
      e = 'eur' in el.dataset,
      t0 = performance.now();
    const f = t => {
      const p = Math.min(1, (t - t0) / 900),
        v = Math.round(w * (1 - Math.pow(1 - p, 3)));
      el.textContent = e ? eur(v) : v;
      if (p < 1 && el.isConnected) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
}

/* ---------- Kamerafahrt ---------- */
const lzEase = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lzGlatt = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/* Zoom von Ebene zu Ebene, über alle Zwischenbilder; Rückgabe: Dauer in ms */
function lzFahrt(box, kette, ort) {
  const schritte = [];
  for (let n = 1; n < kette.length; n++) {
    const a = kette[n - 1],
      b = kette[n],
      fa = lzFotoVon(a, ort),
      fb = lzFotoVon(b, ort);
    if (fa !== fb) schritte.push({ p: a > b ? fa : fb, c: a > b ? fb : fa, rein: a > b });
    else if (ort === 'k' && a + b === 7) schritte.push({ hud: b === 4 });
  }
  if (!schritte.length) return 0;
  const zooms = schritte.filter(st => st.hud == null),
    dz = schritte.length === 1 ? 900 : 560;
  const buehne = f => box.querySelector(`.lzszene[data-lzf="${f}"] .lzbuehne`);
  const anims = [];
  let t0 = 0;
  schritte.forEach(st => {
    const d = st.hud != null ? 420 : dz,
      opt = { duration: d, delay: t0, fill: 'forwards' };
    t0 += d;
    if (st.hud != null) {
      box
        .querySelectorAll('.lzhud')
        .forEach(h =>
          anims.push(h.animate([{ opacity: st.hud ? 0 : 1 }, { opacity: st.hud ? 1 : 0 }], Object.assign({ easing: 'ease-in-out' }, opt)))
        );
      if (st.hud) setTimeout(() => lzHudZeichnen(box), opt.delay);
      return;
    }
    const n = zooms.indexOf(st),
      letzte = zooms.length - 1;
    const ease = letzte === 0 ? lzEase : n === 0 ? t => t * t : n === letzte ? t => 1 - (1 - t) * (1 - t) : t => t;
    const P = buehne(st.p),
      C = buehne(st.c),
      an = lzAnker(st.c);
    if (!P || !C) return;
    const rp = P.getBoundingClientRect(),
      rc = C.getBoundingClientRect();
    const A = [rp.left + an.a[0] * rp.width, rp.top + an.a[1] * rp.height],
      B = [rc.left + an.b[0] * rc.width, rc.top + an.b[1] * rc.height];
    const kp = [],
      kc = [];
    for (let j = 0; j <= 24; j++) {
      const t = j / 24,
        u = st.rein ? ease(t) : 1 - ease(t);
      const z = Math.pow(an.s, u),
        w = (z - 1) / (an.s - 1),
        k = z / an.s;
      const X = A[0] + (B[0] - A[0]) * w,
        Y = A[1] + (B[1] - A[1]) * w;
      kp.push({
        offset: t,
        opacity: 1,
        transform: `translate(${X - rp.left - z * an.a[0] * rp.width}px,${Y - rp.top - z * an.a[1] * rp.height}px) scale(${z})`
      });
      kc.push({
        offset: t,
        opacity: lzGlatt(0.1, 0.55, u),
        '--m': (8 + 92 * lzGlatt(0.3, 1, u)).toFixed(1) + '%',
        transform: `translate(${X - rc.left - k * an.b[0] * rc.width}px,${Y - rc.top - k * an.b[1] * rc.height}px) scale(${k})`
      });
    }
    C.classList.add('lzmaske');
    anims.push(P.animate(kp, opt), C.animate(kc, opt));
  });
  const ziel = lzFotoVon(kette[kette.length - 1], ort),
    lauf = {};
  lzPlan.laeuft = lauf;
  box.classList.add('lzfahrt');
  Promise.all(anims.map(a => a.finished)).then(
    () => {
      if (lzPlan.laeuft !== lauf) return;
      lzPlan.laeuft = null;
      box.classList.remove('lzfahrt');
      box.querySelectorAll('.lzszene').forEach(s => s.dataset.lzf !== ziel && s.remove());
      if (ort === 'k' && kette[kette.length - 1] !== 4) box.querySelectorAll('.lzhud').forEach(h => h.remove());
      box.querySelectorAll('.lzbuehne, .lzhud').forEach(el => {
        el.style.opacity = '';
        el.classList.remove('lzmaske');
      });
      anims.forEach(a => a.cancel());
      if (lzPlan.danach) {
        lzPlan.danach = false;
        render();
      }
    },
    () => {}
  );
  return t0;
}

function lzKopf() {
  const i = lzEbene(),
    unter = lzUnterseite();
  if (ui.lzQ && ui.lzQ.seite !== ui.page) ui.lzQ = null;
  const neu = render.page !== ui.page;
  if (neu) ui.lzKlein = false;
  app.classList.toggle('lzklein', !!ui.lzKlein && !unter);
  ui.lzE = i;
  const ein = ui.lzDir ? ' von' + ui.lzDir : '';
  const kette = !unter && ui.lzAlt != null && ui.lzAlt !== i && lzBewegt() ? lzKette(ui.lzAlt, i) : [i];
  lzPlan.k = kette.length > 1 ? { kette, h: ui.lzH } : null;
  ui.lzDir = ui.lzAlt = ui.lzH = null;
  const hud = !unter && kette.includes(4),
    verdeckt = hud && kette[0] !== 4 ? ' style="opacity:0"' : '';
  lzPlan.hud = hud && i === 4 && neu && kette.length === 1;
  if (i === 4 && !unter) lzUmsatzLaden();
  const innen = {};
  if (!unter && (i === 2 || i === 3)) innen[LZ_FOTO[i]] = lzOrteHtml(i);
  if (hud) innen.verein = (innen.verein || '') + lzHudBild(verdeckt);
  const szene = lzSzenenHtml(kette, 'k', innen) + '<div class="lzschnee" aria-hidden="true"></div>' + (hud ? lzHudRahmen(verdeckt) : '');
  if (unter) return `<header class="lzkopf schmal e${i}" data-lzkopf>${szene}${lzOben(i)}</header>`;
  const a = lzAuswahl(i),
    n = a ? a.l.length - LZ_ORTE[LZ_FOTO[i]].length : 0;
  const titel = i === 4 ? '' : `<div class="lztitel${ein}"><b>${esc(lzTitel(i)[0])}</b><small>${esc(lzTitel(i)[1])}</small></div>`;
  return `<header class="lzkopf e${i}" data-lzkopf>
    ${szene}
    ${lzOben(i)}
    ${titel}
    ${n > 0 ? `<button class="lzchip lzmehr" data-lzmehr>+${n}</button>` : ''}
  </header>
  <button class="lzleiste" data-lzauf aria-label="Menü"><span></span></button>`;
}

/* Ebenen-Seiten: Kacheln; Markt/Verein ohne Kacheln zeigen die Auswahl */
function lzKachelHtml(i) {
  const k = lzKacheln(i);
  if (!k.length && (i === 2 || i === 3)) {
    const a = lzAuswahl(i);
    return `<div class="lzkacheln">${a.l
      .map(
        x =>
          `<button class="lzkachel${x.matt ? ' matt' : ''}" data-lz${a.art}="${esc(x.id)}" aria-pressed="${x.id === a.sel}"><span class="ic">${i === 2 ? I.pin : I.cal}</span><span class="t">${esc(x.n)}</span></button>`
      )
      .join('')}</div>`;
  }
  const ohne = i === 1 && !(stand() && stand().markt_id === lzMarkt());
  return `<div class="lzkacheln">${k
    .filter(x => !ohne || x[0] === 'schichten')
    .map(
      x =>
        `<button class="lzkachel" data-lzk="${esc(x[0])}"><span class="ic">${x[1]}</span><span class="t">${esc(x[2])}</span>${x[3] ? `<span class="dbadge">${x[3]}</span>` : ''}</button>`
    )
    .join('')}</div>`;
}
function lzKachelKlick(k, e) {
  if (k === '~produkte') return produkteOeffnen('alle');
  if (k === '~meine') return produkteOeffnen('meine');
  if (k === '~logout') {
    if (VORSCHAU) return uebungBeenden(false);
    if (S.queue.length && !confirmLogout()) return;
    return logout();
  }
  ui.lzQ = { seite: k, e: e != null ? e : lzEbene() };
  go(k);
}
const lzKachelBind = root => root.querySelectorAll('[data-lzk]').forEach(b => b.addEventListener('click', () => lzKachelKlick(b.dataset.lzk)));
const lzFuss = () => `<div class="lzfuss">${DEMO ? demoHtml() : ''}<p class="hint">Version ${APP_VERSION}</p></div>`;
[1, 2, 3, 4].forEach(i => {
  P[LZ[i]] = {
    titel: LZ_NAME[i],
    klasse: 'lzseite',
    body: () => lzKachelHtml(i) + (i === 4 ? lzFuss() : ''),
    bind: root => {
      lzKachelBind(root);
      if (i === 4 && DEMO) bindDemo(root);
    }
  };
});

/* Großes Menü: Stände bzw. Märkte als Karte, Ebene wechseln bleibt im Menü, Schließen übernimmt die Auswahl */
function lzGrossHtml() {
  if (!ui.lzGross) return '';
  const g = ui.lzGross,
    i = g.e;
  const mid = g.mk || lzMarkt();
  let karten;
  if (i <= 1)
    karten = lzStaende(mid).map(s => {
      const an = (g.st || S.stand_id) === s.stand_id;
      const info = eingeteilt(s.stand_id) ? 'heute eingeteilt' : leitet(s.stand_id) ? 'Leitung' : naechsteZeit(s);
      return `<button class="lzkarte${an ? ' an' : ''}${lzStandFrei(s.stand_id) ? '' : ' matt'}" data-lzgst="${esc(s.stand_id)}">${I.pin}<b>${esc(s.name)}</b><small>${esc(info)}</small></button>`;
    });
  else if (i === 2)
    karten = lzMaerkte().map(
      m =>
        `<button class="lzkarte${m.markt_id === mid ? ' an' : ''}" data-lzgmk="${esc(m.markt_id)}">${I.cal}<b>${esc(m.name)}</b><small>${esc([fmtDate(m.datum_von), m.datum_bis !== m.datum_von && fmtDate(m.datum_bis)].filter(Boolean).join(' – '))}</small></button>`
    );
  else karten = lzKacheln(i).map(x => `<button class="lzkarte" data-lzgk="${esc(x[0])}">${x[1]}<b>${esc(x[2])}</b></button>`);
  const m = MAERKTE().find(x => x.markt_id === mid);
  const unter = i <= 1 ? (m ? m.name : '') : i === 2 ? gruppeName(S.user.gruppe_id) : i === 4 ? S.user.name : '';
  const l = lzEbenen(),
    k = l.indexOf(i);
  const dir = g.dir ? ' von' + g.dir : '';
  const kette = g.alt != null && g.alt !== i && lzBewegt() ? lzKette(g.alt, i) : [i];
  lzPlan.g = kette.length > 1 ? kette : null;
  const auf = g.auf;
  g.dir = g.alt = null;
  g.auf = false;
  return `<div class="lzgross e${i}${auf ? ' auf' : ''}" data-lzgross>
    ${lzSzenenHtml(kette, 'g')}<div class="lzschnee" aria-hidden="true"></div>
    <div class="lzgkopf"><button data-lzgs="-1" aria-label="Ebene zurück"${k > 0 ? '' : ' disabled'}>${I.back}</button><div class="lzgtitel${dir}"><b>${LZ_NAME[i]}</b><small>${esc(unter)}</small></div><button class="vor" data-lzgs="1" aria-label="Ebene vor"${k < l.length - 1 ? '' : ' disabled'}>${I.back}</button></div>
    <nav class="lzgebenen" aria-label="Ebenen">${l.map(x => `<button data-lzge="${x}" aria-pressed="${x === i}">${LZ_NAME[x]}</button>`).join('')}</nav>
    <div class="lzkarten${dir}">${karten.join('') || listeLeer('Nichts zu wählen')}</div>
    <button class="lzleiste unten" data-lzzu aria-label="Menü schließen"><span></span></button>
  </div>`;
}
function lzGrossZu() {
  const el = app.querySelector('[data-lzgross]');
  if (!el || el.classList.contains('zu')) return;
  if (S.ruhig) return lzGrossFertig();
  el.classList.add('zu');
  setTimeout(lzGrossFertig, 260);
}
function lzGrossFertig() {
  const g = ui.lzGross;
  if (!g) return;
  ui.lzGross = null;
  const alt = lzEbene(),
    war = lzUnterseite();
  if (g.mk) lzMarktSetzen(g.mk);
  if (g.st) lzStandSetzen(g.st);
  const i = g.e;
  if (i === alt && !war) return render();
  ui.lzDir = i < alt ? 'l' : 'r';
  if (!war) lzVon(alt);
  verlassen(() => (i ? go(LZ[i]) : home()));
}

/* Wischen: Finger (Touch) oder Maus; fn(dx, dy, start) am Ende der Bewegung */
function lzGeste(el, fn, beimStart) {
  let s0 = null;
  const an = (x, y, t) => {
    s0 = Object.assign({ x, y }, beimStart ? beimStart(t) : {});
  };
  const ende = (x, y) => {
    if (!s0) return;
    const st = s0;
    s0 = null;
    fn(x - st.x, y - st.y, st);
  };
  el.addEventListener(
    'touchstart',
    e => {
      if (e.touches.length === 1) an(e.touches[0].clientX, e.touches[0].clientY, e.target);
      else s0 = null;
    },
    { passive: true }
  );
  el.addEventListener('touchend', e => ende(e.changedTouches[0].clientX, e.changedTouches[0].clientY), { passive: true });
  el.addEventListener('touchcancel', () => (s0 = null), { passive: true });
  el.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    an(e.clientX, e.clientY, e.target);
    window.addEventListener('pointerup', x => ende(x.clientX, x.clientY), {
      once: true,
      capture: true
    });
  });
}
const lzQuer = (dx, dy) => Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4;
const lzRunter = (dx, dy) => dy > 60 && dy > Math.abs(dx) * 1.4;
/* Liegt der Start in etwas, das selbst waagrecht scrollt (z. B. Personalplan)? */
function lzScrolltQuer(t, bis) {
  for (let el = t; el && el !== bis; el = el.parentElement)
    if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  return false;
}
/* Trennleiste: antippen oder ziehen (nach unten öffnen, nach oben schließen) */
function lzLeiste(el, auf, fn) {
  let y0 = null;
  el.addEventListener('pointerdown', e => {
    y0 = e.clientY;
    e.stopPropagation();
    try {
      el.setPointerCapture(e.pointerId);
    } catch (err) {}
  });
  el.addEventListener('pointerup', e => {
    e.stopPropagation();
    if (y0 == null) return;
    const dy = e.clientY - y0;
    y0 = null;
    if (auf ? dy > -10 : dy < 10) fn();
  });
}
/* Fotos einmal laden und dekodiert halten, damit das Neuzeichnen nicht flackert */
function lzVorladen() {
  if (lzVorladen.l) return;
  lzVorladen.l = ['kasse', 'stand', 'markt', 'verein'].map(f => {
    const im = new Image();
    im.src = lzFotoUrl(f);
    if (im.decode) im.decode().catch(() => {});
    return im;
  });
}
function lzBind(root) {
  lzVorladen();
  /* Effekte laufen über das Neuzeichnen hinweg weiter */
  app.style.setProperty('--lzt', (performance.now() / 1000).toFixed(2));
  const unter = lzUnterseite();
  const auf = () => {
    ui.lzGross = { e: lzEbene(), auf: true };
    render();
  };
  const zurueck = () => {
    const b = root.querySelector('.page [data-back]');
    if (b) b.click();
    else if (ui.service) lzServiceZu();
  };
  const kopf = root.querySelector('[data-lzkopf]');
  if (kopf) {
    lzGeste(kopf, (dx, dy) => {
      if (lzQuer(dx, dy)) return unter ? dx > 0 && zurueck() : lzSchritt(dx < 0 ? 1 : -1);
      if (!unter && lzRunter(dx, dy)) auf();
    });
    lzPlan.laeuft = null;
    const p = lzPlan.k;
    lzPlan.k = null;
    if (p) {
      const t = lzFahrt(kopf, p.kette, 'k');
      if (t && p.h && p.h !== kopf.offsetHeight && !app.classList.contains('lzklein'))
        kopf.animate([{ height: p.h + 'px' }, { height: kopf.offsetHeight + 'px' }], { duration: Math.min(t, 700), easing: 'ease-in-out' });
    }
    if (lzPlan.hud) lzHudZeichnen(kopf);
  }
  /* Arbeitsfläche: beim Scrollen geht das Bild nach oben weg; ganz oben nochmal herunterziehen öffnet das Menü */
  const sc = root.querySelector('#gw') || root.querySelector('#pb');
  if (sc && !unter) {
    sc.addEventListener(
      'scroll',
      () => {
        const k = sc.scrollTop > 24 ? true : sc.scrollTop <= 2 ? false : !!ui.lzKlein;
        if (k === !!ui.lzKlein) return;
        ui.lzKlein = k;
        app.classList.toggle('lzklein', k);
      },
      { passive: true }
    );
    lzGeste(
      sc,
      (dx, dy, st) => st.oben && lzRunter(dx, dy) && auf(),
      () => ({ oben: sc.scrollTop <= 0 && !ui.lzKlein })
    );
  }
  /* Unterseiten: nach rechts wischen = zurück */
  const pg = unter && (root.querySelector('.page') || root.querySelector('#gw'));
  if (pg)
    lzGeste(
      pg,
      (dx, dy, st) => !st.quer && lzQuer(dx, dy) && dx > 0 && zurueck(),
      t => ({ quer: lzScrolltQuer(t, pg) })
    );
  root.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', () => verlassen(home)));
  root.querySelectorAll('.lzoben [data-go]').forEach(b => b.addEventListener('click', () => verlassen(() => go(b.dataset.go))));
  root.querySelectorAll('[data-lze]').forEach(b => b.addEventListener('click', () => lzZu(+b.dataset.lze)));
  /* Leuchtpunkt bzw. Auswahl antippen: wählen und hineinzoomen */
  root.querySelectorAll('[data-lzst]').forEach(b =>
    b.addEventListener('click', () => {
      lzStandSetzen(b.dataset.lzst);
      lzZu(1);
      loadImages();
    })
  );
  root.querySelectorAll('[data-lzmk]').forEach(b => b.addEventListener('click', () => lzMarktWahl(b.dataset.lzmk)));
  const leiste = root.querySelector('[data-lzauf]');
  if (leiste) lzLeiste(leiste, true, auf);
  const mehr = root.querySelector('[data-lzmehr]');
  if (mehr) mehr.addEventListener('click', auf);
  const gr = root.querySelector('[data-lzgross]');
  if (!gr) return;
  if (lzPlan.g) lzFahrt(gr, lzPlan.g, 'g');
  lzPlan.g = null;
  const ebene = d => {
    const l = lzEbenen(),
      k = l.indexOf(ui.lzGross.e);
    if (l[k + d] == null) return;
    ui.lzGross.alt = ui.lzGross.e;
    ui.lzGross.e = l[k + d];
    ui.lzGross.dir = d > 0 ? 'r' : 'l';
    render();
  };
  const liste = gr.querySelector('.lzkarten');
  lzGeste(
    gr,
    (dx, dy, st) => {
      if (lzQuer(dx, dy)) return ebene(dx < 0 ? 1 : -1);
      if (st.unten && dy < -60 && -dy > Math.abs(dx) * 1.4) lzGrossZu();
    },
    t => ({
      unten: !liste.contains(t) || liste.scrollTop + liste.clientHeight >= liste.scrollHeight - 2
    })
  );
  gr.querySelectorAll('[data-lzgs]').forEach(b => b.addEventListener('click', () => ebene(+b.dataset.lzgs)));
  gr.querySelectorAll('[data-lzge]').forEach(b =>
    b.addEventListener('click', () => {
      const n = +b.dataset.lzge;
      if (n === ui.lzGross.e) return;
      ui.lzGross.dir = n > ui.lzGross.e ? 'r' : 'l';
      ui.lzGross.alt = ui.lzGross.e;
      ui.lzGross.e = n;
      render();
    })
  );
  gr.querySelectorAll('[data-lzgst]').forEach(b =>
    b.addEventListener('click', () => {
      ui.lzGross.st = b.dataset.lzgst;
      render();
    })
  );
  gr.querySelectorAll('[data-lzgmk]').forEach(b =>
    b.addEventListener('click', () => {
      ui.lzGross.mk = b.dataset.lzgmk;
      ui.lzGross.st = null;
      render();
    })
  );
  gr.querySelectorAll('[data-lzgk]').forEach(b =>
    b.addEventListener('click', () => {
      const e = ui.lzGross.e;
      ui.lzGross = null;
      lzKachelKlick(b.dataset.lzgk, e);
    })
  );
  lzLeiste(gr.querySelector('[data-lzzu]'), false, lzGrossZu);
}
