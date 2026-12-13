/* Moderne Oberfläche „Lichterzoom“ (umschaltbar unter Anzeige): Ebenen Kasse › Stand › Markt › Verein › Mein Bereich.
   Im Bild wischen wechselt die Ebene, die Trennleiste darunter öffnet das große Menü. Funktionen wie in der klassischen Oberfläche. */
const modern = () => S.ui === 'modern';
const LZ = ['', 'lz_stand', 'lz_markt', 'lz_verein', 'lz_ich'];
const LZ_NAME = ['Kasse', 'Stand', 'Markt', 'Übersicht', 'Mein Bereich'];
/* Unterseiten: zu welcher Ebene sie gehören (Kopf und Zurück) */
const LZ_SEITE = {
  staende: 0,
  standbons: 1,
  checkliste: 1,
  vorlagen: 1,
  standedit: 1,
  preise: 1,
  plan: 2,
  staendeedit: 2,
  marktedit: 2,
  kopieren: 2,
  auswertung: 2,
  rundschreiben: 3,
  maerkte: 3,
  rueckmeldungen: 3,
  einstellungen: 3,
  kategorien: 3,
  personen: 3,
  personenadmin: 3,
  log: 3,
  lasttest: 3,
  saison: 3,
  produkt: 3,
  schichten: 4,
  aufgaben: 4,
  anzeige: 4,
  feedback: 4,
  profil: 4
};

/* Fotos: je Ebene ein Bild, Mein Bereich = Verein-Bild mit HUD. Koordinaten als Anteil von Breite/Höhe. */
const LZ_FOTO = ['kasse', 'stand', 'markt', 'verein', 'verein'];
const LZ_FOKUS = { kasse: [0.345, 0.47], stand: [0.5, 0.62], markt: [0.5, 0.52], verein: [0.5, 0.42] };
/* Seitenverhältnis der Fotos (Breite / Höhe); Kasse im Querformat, die übrigen im Hochformat */
const LZ_AR = { kasse: 1.5572, stand: 0.4621, markt: 0.4621, verein: 0.4621 };
/* Leuchtpunkte im Bild der Ebene darüber: Hütten am Dorfplatz (Stände), Dörfer (Märkte); 'u' = Name unter dem Licht */
const LZ_ORTE = {
  markt: [
    [0.19, 0.435],
    [0.2775, 0.3075],
    [0.4725, 0.295]
  ],
  verein: [
    [0.5975, 0.4908],
    [0.32, 0.18, 'u']
  ]
};
/* Lichter im Foto (Größe in % der Bildbreite, Punkte x,y in %) */
const LZ_FUNKEN = {
  kasse: [3.6, '16.3,18.0 25.0,6.1 4.9,48.6 30.3,18.8 63.8,11.1 4.2,70.0 41.8,18.9 43.5,55.9 38.1,2.2 61.3,22.0 11.1,28.1 32.0,33.5'],
  stand: [
    2.6,
    '22.2,32.2 72.7,47.2 29.7,32.2 5.8,94.0 66.2,47.4 52.9,33.2 4.4,36.5 80.2,50.7 93.9,25.1 68.9,32.9 80.9,21.6 36.2,35.9 37.2,18.3 53.9,14.4 94.5,15.2 10.9,24.5 67.6,18.0 22.9,21.8 45.7,30.2 27.0,50.9 56.3,52.8 5.5,64.6'
  ],
  markt: [
    2.2,
    '48.8,20.1 91.5,30.5 37.2,26.9 15.0,56.6 7.5,42.8 67.6,90.7 91.5,72.8 15.4,78.2 96.6,38.2 79.5,98.9 58.0,26.4 90.4,48.2 8.2,30.8 87.4,64.8 22.5,24.5 40.3,41.4 20.5,38.4 98.3,44.4 85.0,52.3 66.6,22.4 74.4,63.5 29.0,38.5'
  ],
  verein: [
    2,
    '16.8,56.3 33.8,30.6 63.2,23.3 51.7,26.2 4.9,41.6 58.1,29.4 48.2,21.4 81.8,66.6 56.0,58.6 13.0,51.6 31.6,59.1 18.6,47.2 26.8,27.1 98.3,69.8 42.9,28.3 24.2,43.1 93.1,54.5 51.5,37.7 37.5,13.0 60.5,42.6 46.0,57.3 6.1,46.8'
  ]
};
/* Antippbare Gegenstände im Bild: Kachel-Schlüssel, Tippfläche (x, y, Breite, Höhe in % des Bildes), Gold-Kontur (Bild), Lage der Beschriftung in der Tippfläche (%, sonst unten mittig) */
const LZ_OBJ = {
  stand: [
    ['~kassieren', [7.86, 44.94, 40, 16.55], 'stand_kasse'],
    ['standedit', [49.06, 39.34, 48.03, 21.45], 'stand_produkte'],
    ['schichten', [66.84, 76.3, 27.95, 14.93], 'stand_kalender'],
    ['checkliste', [9.83, 70.5, 29.57, 16.9], 'stand_checkliste']
  ],
  markt: [
    ['plan', [3.08, 65.44, 34.7, 18.01], 'markt_personen'],
    ['staendeedit', [54.1, 21.25, 42.99, 23.54], 'markt_kran', [31, 71]],
    ['auswertung', [62.99, 70.1, 19.91, 6.24], 'markt_geld']
  ]
};
/* Zuschnitt der Konturen und Zierbilder (x, y, Breite, Höhe in % des Vollbilds) */
const LZ_MA = {
  stand_kasse: [8.38, 45.14, 39.06, 16.15],
  stand_produkte: [49.57, 39.57, 47.09, 21.01],
  stand_kalender: [67.26, 76.5, 27.09, 14.53],
  stand_checkliste: [10.26, 70.73, 28.72, 16.47],
  markt_personen: [3.5, 65.68, 33.85, 17.58],
  markt_kran: [54.62, 21.45, 42.05, 23.14],
  markt_geld: [63.5, 70.34, 18.97, 5.77],
  hud_dorf1: [0.77, 25.36, 99.23, 45.66],
  hud_dorf2: [1.62, 8.18, 58.8, 14.57],
  hud_erk1: [11.28, 25.59, 80.68, 28.75],
  hud_erk2: [6.84, 8.25, 32.65, 13.63],
  hud_rand: [0.6, 11.69, 98.8, 42.73],
  hud_kreuz: [44.7, 25.04, 10.6, 3.95],
  markt_ohnestern: [90.43, 35.19, 9.57, 6.6],
  lilie: [90.43, 35.19, 9.57, 6.6],
  markt_huette1_essen: [6.24, 37.4, 27.26, 11.41],
  markt_huette2_handwerk: [21.28, 28.71, 19.23, 6.44],
  baum_lichter_1: [62.99, 35.98, 37.01, 42.02],
  baum_lichter_2: [62.99, 35.98, 37.01, 42.02],
  baum_lichter_3: [62.99, 35.98, 37.01, 42.02],
  baum_lichter_4: [62.99, 35.98, 37.01, 42.02],
  hud_skala: [96.32, 31.79, 2.56, 15.4]
};
/* HUD in Mein Bereich: Rahmen (x, y, Breite in % des Vollbilds) */
const LZ_HUD = { m1: [37.6, 30.4, 35], m2: [4, 23.1, 35] };
const LZ_FX = [
  ['schnee', 'Schnee'],
  ['funkeln', 'Funkeln'],
  ['drift', 'Drift'],
  ['hud', 'HUD']
];
/* Lebensmittelstand: im Sortiment die Kategorie „Lebensmittel“ (auch über „Alle“) */
const LZ_ESSEN = 'lebensmittel';
function lzEssen(sid) {
  const s = stand(sid);
  if (!s) return false;
  const l = s.kategorien === 'ALLE' ? KATS().map(k => k.kategorie) : s.kategorien;
  return l.some(k => String(k).toLowerCase() === LZ_ESSEN);
}
const LZ_ESSEN_BILD = { stand: 'stand_essen', stand_produkte: 'stand_essen_produkte' };
const lzFotoUrl = f => 'szenen/' + (LZ_ESSEN_BILD[f] && lzEssen(S.stand_id) ? LZ_ESSEN_BILD[f] : f) + '.webp';
const lzAus = k => (S.lzAus || []).includes(k);
const lzFxKlassen = () =>
  S.ruhig
    ? ''
    : LZ_FX.filter(([k]) => !lzAus(k))
        .map(([k]) => ' lzfx-' + k)
        .join('');
const lzBewegt = () => !S.ruhig && !!Element.prototype.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Märkte nach Marktzeit: laufende und kommende zuerst (der nächste vorn), danach vergangene (der jüngste vorn) */
const lzMarktTage = m => {
  const z = (m.zeiten || []).map(x => x.datum).sort();
  return [z[0] || m.datum_von || '', z[z.length - 1] || m.datum_bis || m.datum_von || ''];
};
const lzMaerkte = () => {
  const h = today();
  return MAERKTE()
    .filter(m => !m.archiviert && STAENDE().some(s => s.markt_id === m.markt_id))
    .map(m => ({ m, t: lzMarktTage(m) }))
    .sort((a, b) => {
      const va = a.t[1] < h,
        vb = b.t[1] < h;
      if (va !== vb) return va ? 1 : -1;
      return va ? b.t[1].localeCompare(a.t[1]) : a.t[0].localeCompare(b.t[0]) || a.m.name.localeCompare(b.m.name);
    })
    .map(x => x.m);
};
function lzMarkt() {
  const l = lzMaerkte();
  if (!l.some(m => m.markt_id === ui.mz)) ui.mz = ((stand() && marktVon(stand())) || l[0] || {}).markt_id;
  return ui.mz;
}
const lzStaende = mid =>
  STAENDE()
    .filter(s => s.markt_id === mid)
    .sort((a, b) => a.name.localeCompare(b.name));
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
  const teil = t => (org.find(x => x.titel === t) || {}).items || [];
  const extra = k =>
    g
      .filter(x => !x.titel)
      .flatMap(x => x.items)
      .filter(x => x[0] === k);
  if (i === 1) return teil('Stand').concat([['schichten', I.cal, 'Meine Schichten']]);
  if (i === 2) return teil('Markt');
  // Übersicht: Märkte bearbeiten und anlegen direkt im Bild, die Kachel zeigt nur noch das Archiv
  if (i === 3)
    return teil('Märkte')
      .map(x => (x[0] === 'maerkte' ? ['~archiv', x[1], 'Archiv'] : x))
      .concat(extra('personen'), extra('~produkte'));
  if (i === 4) {
    const n = meineAufgaben().length;
    return [
      ['schichten', I.cal, 'Meine Schichten'],
      n && ['aufgaben', I.list, 'Meine Aufgaben', n],
      meineProdukte().length && ['~meine', I.tag, 'Meine Produkte'],
      ['anzeige', I.eye, 'Anzeige'],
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
/* Was im Bild als Leuchtpunkt steht (k = Platz im Bild): Märkte fest nach Marktzeit (unten der nächste, oben der folgende).
   Stände mit dem gewählten: Hütte 2 und 1 nehmen Lebensmittelstände, die übrigen füllen 1, 2, 3 auf (Hütte 3 nur Handwerk) */
function lzImBild(i, a) {
  if (i !== 2) return a.l.slice(0, LZ_ORTE[LZ_FOTO[i]].length).map((x, k) => Object.assign({ k }, x));
  const vorn = l => l.slice().sort((x, y) => (y.id === a.sel) - (x.id === a.sel));
  const essen = vorn(a.l.filter(x => x.essen)),
    rest = vorn(a.l.filter(x => !x.essen)),
    platz = [null, essen[0], null];
  if (essen[1]) platz[0] = essen[1];
  [0, 1, 2].forEach(k => {
    if (!platz[k] && rest.length) platz[k] = rest.shift();
  });
  return platz.map((x, k) => x && Object.assign({ k }, x)).filter(Boolean);
}
/* Hütten im Markt-Bild: Hütte 1 als Lebensmittelstand, Hütte 2 als Handwerk, je nach Stand */
function lzHuettenHtml() {
  const l = lzImBild(2, lzAuswahl(2)),
    an = k => l.find(x => x.k === k);
  return (an(0) && an(0).essen ? lzMaBild('markt_huette1_essen') : '') + (an(1) && !an(1).essen ? lzMaBild('markt_huette2_handwerk') : '');
}
function lzAuswahl(i) {
  if (i === 2)
    return {
      art: 'st',
      l: lzStaende(lzMarkt()).map(s => ({ id: s.stand_id, n: s.name, matt: !lzStandFrei(s.stand_id), essen: lzEssen(s.stand_id) })),
      sel: S.stand_id
    };
  if (i === 3) return { art: 'mk', l: lzMaerkte().map(m => ({ id: m.markt_id, n: m.name })), sel: lzMarkt() };
  return null;
}
/* Position des gewählten Stands bzw. Markts im Foto (markt bzw. verein) */
/* Kamerafahrt: Punkt im Foto darüber (a) entspricht Punkt b im Foto der Ebene, s = Vergrößerung */
const LZ_ANKER = {
  markt: [
    { b: [0.5, 0.5], s: 3.2 },
    { b: [0.5, 0.5], s: 4 },
    { b: [0.5, 0.5], s: 4.6 }
  ],
  verein: [
    { b: [0.5, 0.45], s: 2.14 },
    { b: [0.5, 0.58], s: 3 }
  ]
};
function lzAnker(c) {
  const f = c === 'stand' ? 'markt' : 'verein',
    a = lzAuswahl(f === 'markt' ? 2 : 3),
    x = lzImBild(f === 'markt' ? 2 : 3, a).find(y => y.id === a.sel),
    k = x ? x.k : 0;
  return Object.assign({ a: x ? LZ_ORTE[f][k] : [0.5, 0.5] }, LZ_ANKER[f][k]);
}
function lzTitel(i) {
  const st = stand(),
    m = MAERKTE().find(x => x.markt_id === lzMarkt());
  if (i === 0) return st ? [st.name, (marktVon(st) || {}).name || ''] : ['Stand wählen', ''];
  if (i === 1) return st && st.markt_id === lzMarkt() ? [st.name, m ? m.name : ''] : ['Stand', m ? m.name : ''];
  if (i === 2) return [m ? m.name : 'Markt', 'Marktseite'];
  return ['Übersicht', gruppeName(S.user.gruppe_id)];
}
const lzStift = x => `<button class="lzstift" data-lzmed="${esc(x.id)}" aria-label="${esc(x.n)} bearbeiten">${I.edit}</button>`;
/* Stift: Markt bearbeiten, zurück in die Übersicht */
async function lzMarktBearbeiten(mid) {
  if (!(L.struktur && L.struktur.ok)) await strukturLaden();
  const m = ((L.struktur && L.struktur.maerkte) || []).find(x => x.markt_id === mid);
  if (m) verlassen(() => marktBearbeiten(m, LZ[3]));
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
const lzFotoVon = e => LZ_FOTO[e];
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
  return lzImBild(i, a)
    .map(x => {
      const [ox, oy, u] = o[x.k];
      const ort = `<button class="lzort${u ? ' u' : ''}${x.matt ? ' matt' : ''}" style="left:${ox * 100}%;top:${oy * 100}%" data-lz${a.art}="${esc(x.id)}" aria-pressed="${x.id === a.sel}"><i></i><b>${esc(x.n)}</b></button>`;
      // Übersicht: Stift daneben, wenn man den Markt bearbeiten darf
      return a.art === 'mk' && darfMarkt(x.id)
        ? `<span class="lzortpaar${u ? ' u' : ''}" style="left:${ox * 100}%;top:${oy * 100}%">${ort.replace(/ style="[^"]*"/, '')}${lzStift(x)}</span>`
        : ort;
    })
    .join('');
}
/* Ketten-Szenen: unten die höhere Ebene; was erst später sichtbar wird, beginnt unsichtbar. innen: Zusatz je Foto */
function lzSzenenHtml(kette, ort, innen = {}) {
  const fotos = [];
  kette.forEach(e => {
    const f = lzFotoVon(e);
    if (!fotos.some(x => x.f === f)) fotos.push({ f, e });
  });
  const start = fotos[0].f;
  return fotos
    .sort((a, b) => b.e - a.e)
    .map(({ f }) => {
      const fk = LZ_FOKUS[f];
      return `<div class="lzszene" data-lzf="${f}" style="--ar:${LZ_AR[f]}"><div class="lzbuehne" style="--fx:${fk[0]};--fy:${fk[1]}${f === start ? '' : ';opacity:0'}"><div class="lzdrift"><img src="${lzFotoUrl(f)}" alt="" draggable="false">${lzFunkenHtml(f)}${innen[f] || ''}</div></div></div>`;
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
  if (!gut || ui.page !== 'lz_ich') return;
  if (lzPlan.laeuft) lzPlan.danach = true;
  else lzNeuNachHud();
}
/* Neuzeichnen erst nach dem Aufbau des HUD, sonst bricht der Aufbau mittendrin ab */
function lzNeuNachHud() {
  const w = (lzPlan.hudEnde || 0) - performance.now();
  if (w > 0) setTimeout(lzNeuNachHud, w + 50);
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
const lzZahl = (w, e) => `<span class="lzzahl" data-w="${w}"${e ? ' data-eur' : ''}>${e ? eur(w) : w}</span>`;
/* Zierbild (Kontur, Umrandung) in der Größe und Lage des Zuschnitts */
const lzMaBild = (k, klasse = 'lzzier') => {
  const [x, y, w, h] = LZ_MA[k];
  return `<img class="${klasse}" src="${lzFotoUrl(k)}" alt="" draggable="false" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">`;
};
const lzSchild = (k, inhalt) => {
  const [x, y, w] = LZ_HUD[k];
  return `<div class="lzsch ${k}" style="left:${x}%;top:${y}%;width:max(${w}%, 140px)">${inhalt}</div>`;
};
/* Schilder in Mein Bereich bleiben am Dorf, aber immer ganz sichtbar (Bildausschnitt und Drift verschieben sie) */
function lzSchilderHalten(kopf) {
  const l = [...kopf.querySelectorAll('.lzsch.m1, .lzsch.m2')];
  const schritt = () => {
    if (!kopf.isConnected) return;
    const k = kopf.getBoundingClientRect();
    l.forEach(el => {
      const r = el.getBoundingClientRect(),
        f = r.width / (el.offsetWidth || 1) || 1,
        alt = parseFloat(el.dataset.dx || 0);
      // Lage ohne Verschiebung, dann so weit schieben wie nötig
      const li = r.left - alt * f,
        re = r.right - alt * f;
      const d = li < k.left + 8 ? k.left + 8 - li : re > k.right - 8 ? k.right - 8 - re : 0;
      const dx = d / f;
      if (Math.abs(dx - alt) < 0.5) return;
      el.dataset.dx = dx;
      el.style.translate = dx.toFixed(1) + 'px 0';
    });
    if (lzBewegt() && !lzAus('drift')) requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
}
/* Info-Feld „Ich“: fest oben rechts im Kopf, nicht am Bild */
function lzIchHtml(verdeckt) {
  const a = meineAufgaben().length;
  return `<div class="lzhud lzhudfix"${verdeckt} aria-hidden="true"><div class="lzsch ich"><small class="lzbereich">Mein Bereich</small><b class="lzich">${esc(S.user.name)}</b><div class="lzzeilen"><small>Rolle</small><b>${esc(
    rolleText()
  )}</b><small>Aufgaben</small><b>${a ? lzZahl(a) : 'keine'}</b></div></div></div>`;
}
/* HUD in Mein Bereich: Rahmen, Schilder und Zierbilder im Foto, Werte live */
function lzHudHtml(verdeckt) {
  const ms = lzMaerkte().slice(0, 2),
    plan = kann('plan'),
    ums = kann('auswertung');
  const schilder = ms.map((m, k) => {
    const x = lzUms.werte[m.markt_id];
    return lzSchild(
      'm' + (k + 1),
      `<b>${esc(m.name)}</b><span>${lzStaende(m.markt_id).length} Stände${plan ? ` · ${lzZahl(lzPersonen(m.markt_id))} Pers.` : ''}</span>${ums && x != null ? `<span>${lzZahl(x, true)}</span>` : ''}`
    );
  });
  const dorf = ms.map((m, k) => lzMaBild('hud_dorf' + (k + 1)) + lzMaBild('hud_erk' + (k + 1), 'lzzier lzerk')).join('');
  return `<div class="lzhud"${verdeckt} aria-hidden="true">${dorf}${lzMaBild('hud_rand')}${lzMaBild('hud_kreuz', 'lzzier lzkreuz')}${lzBewegt() ? '<button class="lzei" data-lzei="kreuz" tabindex="-1" style="left:44%;top:23.5%;width:12%;height:7%"></button><span class="lzping"></span>' : ''}${lzMaBild('hud_skala')}${schilder.join('')}<span class="lzscan"></span></div>`;
}
/* Antippbare Gegenstände im Bild (Stand, Markt): nur was die Rolle darf, mit Gold-Kontur */
function lzObjHtml(i) {
  const f = LZ_FOTO[i],
    ok = {};
  lzKacheln(i).forEach(x => (ok[x[0]] = x[2]));
  if (i === 1) ok['~kassieren'] = 'Kassieren';
  const ohne = i === 1 && !(stand() && stand().markt_id === lzMarkt());
  return (LZ_OBJ[f] || [])
    .filter(o => ok[o[0]] && (!ohne || o[0] === 'schichten'))
    .map(
      ([k, [x, y, w, h], bild, t]) =>
        `${lzMaBild(bild, 'lzkontur')}<button class="lzobj" data-lzk="${k}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-label="${esc(ok[k])}"><span class="lzobjt"${t ? ` style="left:${t[0]}%;top:${t[1]}%"` : ''}>${esc(ok[k])}</span></button>`
    )
    .join('');
}
/* ---------- Versteckt ---------- */
function lzEiHtml(i) {
  if (!lzBewegt()) return '';
  const ei = (k, x, y, w, h) => `<button class="lzei" data-lzei="${k}" tabindex="-1" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></button>`;
  if (i === 2)
    return `${[1, 2, 3, 4].map(k => lzMaBild('baum_lichter_' + k, 'lzzier lzwelle w' + k)).join('')}${lzMaBild('markt_ohnestern', 'lzzier lzeistern')}${lzMaBild('lilie', 'lzzier lzlilie')}${ei('baum', 70, 46, 30, 18)}`;
  return `<span class="lzklang"></span>${ei('turm', 72.5, 27, 10, 13)}`;
}
let lzEiTipps = [];
function lzEi(b) {
  const k = b.dataset.lzei,
    box = b.parentElement;
  if (k === 'baum') {
    const t = performance.now();
    lzEiTipps = lzEiTipps.filter(x => t - x < 1500).concat(t);
    if (lzEiTipps.length < 3) return;
    lzEiTipps = [];
    box.classList.add('lzei-an');
    if (navigator.vibrate) navigator.vibrate([20, 60, 20, 60, 40]);
    return;
  }
  box.classList.remove('lzei-an');
  void box.offsetWidth;
  box.classList.add('lzei-an');
  clearTimeout(b._t);
  b._t = setTimeout(() => box.classList.remove('lzei-an'), k === 'turm' ? 4200 : 1700);
  if (k === 'turm') {
    if (navigator.vibrate) navigator.vibrate([70, 330, 70, 330, 70]);
    lzGlocke(3);
  } else if (navigator.vibrate) navigator.vibrate(25);
}
/* Glockenschlag, mit Web Audio erzeugt */
function lzGlocke(n) {
  try {
    const A = window.AudioContext || window.webkitAudioContext;
    const ctx = lzGlocke.ctx || (lzGlocke.ctx = new A());
    if (ctx.state === 'suspended') ctx.resume();
    for (let s = 0; s < n; s++) {
      const t0 = ctx.currentTime + 0.05 + s * 1.1;
      [0.5, 1, 1.19, 1.5, 2, 2.74].forEach((f, k) => {
        const o = ctx.createOscillator(),
          g = ctx.createGain();
        o.frequency.value = 392 * f;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.12 / (k + 1), t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.6 / (1 + k * 0.4));
        o.connect(g).connect(ctx.destination);
        o.start(t0);
        o.stop(t0 + 2.8);
      });
    }
  } catch (e) {}
}
/* Aufbau zeichnen: Rahmen, Zonen, Zahlen zählen hoch */
function lzHudZeichnen(box) {
  if (S.ruhig || lzAus('hud')) return;
  lzPlan.hudEnde = performance.now() + 1500;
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
      fa = lzFotoVon(a),
      fb = lzFotoVon(b);
    if (fa !== fb) schritte.push({ p: a > b ? fa : fb, c: a > b ? fb : fa, rein: a > b });
    else if (ort === 'k' && a + b === 7) schritte.push({ hud: b === 4 });
  }
  if (!schritte.length) return 0;
  if (lzSprung(kette)) return lzSprungFahrt(box, kette, ort);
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
      C = buehne(st.c);
    if (!P || !C) return;
    if (st.c === 'kasse') return anims.push(...lzKassenFlug(box, P, C, st.rein, opt, ease));
    const an = lzAnker(st.c);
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
  return lzFahrtEnde(box, kette, ort, anims, t0);
}
/* Stand ↔ Kasse: die Registrierkasse fliegt als Ausschnitt aus dem Stand-Bild an ihren Platz im Kopfbild, die Bilder blenden über */
const LZ_REGISTER = { stand: [0.095, 0.455, 0.365, 0.152], kasse: [0.2204, 0.3134, 0.2454, 0.3443] };
function lzKassenFlug(box, P, C, rein, opt, ease) {
  const rp = P.getBoundingClientRect(),
    rc = C.getBoundingClientRect(),
    rb = box.getBoundingClientRect();
  const feld = (r, [x, y, w, h]) => ({ x: r.left - rb.left + x * r.width, y: r.top - rb.top + y * r.height, w: w * r.width, h: h * r.height });
  const a = feld(rp, LZ_REGISTER.stand),
    b = feld(rc, LZ_REGISTER.kasse);
  const flug = document.createElement('div');
  flug.className = 'lzflug';
  flug.style.cssText = `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px`;
  flug.innerHTML = `<img src="${lzFotoUrl('stand')}" alt="" style="width:${rp.width}px;height:${rp.height}px;left:${-LZ_REGISTER.stand[0] * rp.width}px;top:${-LZ_REGISTER.stand[1] * rp.height}px">`;
  box.appendChild(flug);
  const kf = [],
    kp = [],
    kc = [];
  for (let j = 0; j <= 20; j++) {
    const t = j / 20,
      u = rein ? ease(t) : 1 - ease(t),
      k = 1 + (b.w / a.w - 1) * u;
    kf.push({ offset: t, opacity: 1 - lzGlatt(0.78, 1, u), transform: `translate(${(b.x - a.x) * u}px,${(b.y - a.y) * u}px) scale(${k})` });
    kp.push({ offset: t, opacity: 1 - lzGlatt(0, rein ? 0.35 : 0.3, u) });
    kc.push({ offset: t, opacity: lzGlatt(0.35, 0.9, u) });
  }
  const f = flug.animate(kf, opt),
    weg = () => flug.remove();
  f.finished.then(weg, weg);
  return [f, P.animate(kp, opt), C.animate(kc, opt)];
}
/* Sprung über mehrere Bilder (Ebenen-Punkte): ohne Zwischenbilder, Start zoomt weg, Ziel blendet ein */
const lzSprung = kette => new Set(kette.map(lzFotoVon)).size > 2;
function lzSprungFahrt(box, kette, ort) {
  const a = kette[0],
    b = kette[kette.length - 1],
    fa = lzFotoVon(a),
    fb = lzFotoVon(b),
    rein = b < a,
    d = 650,
    opt = { duration: d, fill: 'forwards', easing: 'cubic-bezier(.45,0,.25,1)' };
  const sz = f => box.querySelector(`.lzszene[data-lzf="${f}"]`);
  const A = sz(fa),
    B = sz(fb);
  const anims = [];
  if (A)
    anims.push(
      A.animate(
        [
          { transform: 'scale(1)', opacity: 1 },
          { transform: `scale(${rein ? 1.25 : 0.85})`, opacity: 0 }
        ],
        opt
      )
    );
  if (B) {
    B.querySelector('.lzbuehne').style.opacity = '';
    anims.push(
      B.animate(
        [
          { transform: `scale(${rein ? 0.85 : 1.15})`, opacity: 0 },
          { transform: 'scale(1)', opacity: 1 }
        ],
        opt
      )
    );
  }
  if (ort === 'k' && (a === 4 || b === 4)) {
    box.querySelectorAll('.lzhud').forEach(h => anims.push(h.animate([{ opacity: a === 4 ? 1 : 0 }, { opacity: b === 4 ? 1 : 0 }], opt)));
    if (b === 4) setTimeout(() => lzHudZeichnen(box), d);
  }
  return lzFahrtEnde(box, kette, ort, anims, d);
}
function lzFahrtEnde(box, kette, ort, anims, t0) {
  const ziel = lzFotoVon(kette[kette.length - 1]),
    lauf = {};
  lzPlan.laeuft = lauf;
  box.classList.add('lzfahrt');
  Promise.all(anims.map(a => a.finished)).then(
    () => {
      if (lzPlan.laeuft !== lauf) return;
      lzPlan.laeuft = null;
      box.classList.remove('lzfahrt', 'lzueber');
      box.querySelectorAll('.warten').forEach(el => el.classList.remove('warten'));
      box.querySelectorAll('.lzszene').forEach(s => (s.dataset.lzf !== ziel ? s.remove() : (s.style.bottom = s.style.height = '')));
      if (ort === 'k' && kette[kette.length - 1] !== 4) box.querySelectorAll('.lzhud').forEach(h => h.remove());
      box.querySelectorAll('.lzbuehne, .lzhud').forEach(el => {
        el.style.opacity = '';
        el.classList.remove('lzmaske');
      });
      anims.forEach(a => a.cancel());
      if (lzPlan.danach) {
        lzPlan.danach = false;
        lzNeuNachHud();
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
  if (unter || ui.lzE !== i) ui.lzWahl = false;
  ui.lzE = i;
  /* Mein Bereich als Werkstatt (freigeschaltet): eigener Kopf mit Hinfahrt aus der Ebene, aus der man kommt */
  if (i === 4 && !unter && wsAn() && wsKatalog()) {
    const von = ui.lzAlt;
    ui.lzDir = ui.lzAlt = ui.lzH = null;
    lzPlan.k = null;
    lzPlan.hud = false;
    app.classList.remove('lzunter', 'lzrueck', 'lzgezogen', 'lzzugbild');
    ui.lzRueck = ui.lzGezogen = false;
    return wsKopfHtml(von, lzOben(4));
  }
  const ein = ui.lzDir ? ' von' + ui.lzDir : '';
  const kette = !unter && ui.lzAlt != null && ui.lzAlt !== i && lzBewegt() ? lzKette(ui.lzAlt, i) : [i];
  lzPlan.k = kette.length > 1 ? { kette, h: ui.lzH } : null;
  ui.lzDir = ui.lzAlt = ui.lzH = null;
  const hud = !unter && kette.includes(4),
    verdeckt = hud && kette[0] !== 4 ? ' style="opacity:0"' : '';
  lzPlan.hud = hud && i === 4 && neu && kette.length === 1;
  if (i === 4 && !unter) lzUmsatzLaden();
  const innen = {};
  if (!unter && i === 1) innen.stand = lzObjHtml(1);
  if (kette.some(e => LZ_FOTO[e] === 'markt')) innen.markt = lzHuettenHtml();
  if (!unter && i === 2) innen.markt += lzOrteHtml(2) + lzObjHtml(2) + lzEiHtml(2);
  if (!unter && i === 3) innen.verein = lzOrteHtml(3) + lzEiHtml(3);
  if (hud) innen.verein = (innen.verein || '') + lzHudHtml(verdeckt);
  const ichFeld = hud ? lzIchHtml(verdeckt) : '';
  const szene =
    lzSzenenHtml(lzSprung(kette) ? [kette[0], kette[kette.length - 1]] : kette, 'k', innen) + '<div class="lzschnee" aria-hidden="true"></div>';
  app.classList.toggle('lzunter', unter);
  app.classList.toggle('lzrueck', !!ui.lzRueck);
  app.classList.toggle('lzgezogen', !!ui.lzGezogen);
  app.classList.remove('lzzugbild');
  ui.lzRueck = ui.lzGezogen = false;
  /* Unterseite: Glaskarten über dem unscharfen Bild der Ebene */
  if (unter)
    return `<div class="lzhinter" aria-hidden="true"><img src="${i === 4 && wsAn() && wsKatalog() ? wsBild(wsKatalog().szene.innen) : lzFotoUrl(LZ_FOTO[i])}" alt="" style="object-position:${LZ_FOKUS[LZ_FOTO[i]].map(v => v * 100 + '%').join(' ')}"></div><header class="lzkopf schmal e${i}" data-lzkopf>${lzOben(i)}</header>`;
  const a = lzAuswahl(i),
    rest = a ? a.l.filter(x => !lzImBild(i, a).some(y => y.id === x.id)) : [],
    n = rest.length;
  const voll = i > 0,
    titel = i === 4 ? '' : `<div class="lztitel${ein}"><b>${esc(lzTitel(i)[0])}</b><small>${esc(lzTitel(i)[1])}</small></div>`;
  const unten =
    i >= 3
      ? `<div class="lzvollunten${kette.length > 1 ? ' warten' : ein}">${lzKachelHtml(i)}${i === 4 ? lzFuss() : ''}</div>`
      : i === 1
        ? lzBonsKachel().replace('class="lzbons"', `class="lzbons${kette.length > 1 ? ' warten' : ein}"`)
        : '';
  return `<header class="lzkopf${voll ? ' voll' : ''} e${i}" data-lzkopf>
    ${szene}${ichFeld}
    ${lzOben(i)}
    ${titel}
    ${n > 0 ? `<button class="lzmehr" data-lzmehr><i></i>+${n}</button>` : ''}
    ${i === 3 && R().markt ? `<button class="lzplus${n > 0 ? ' unter' : ''}" data-lzplus aria-label="Neuer Markt">${I.plus}</button>` : ''}
    ${unten}
    ${n > 0 && ui.lzWahl ? lzWahlHtml(Object.assign({}, a, { l: rest })) : ''}
  </header>`;
}

/* Verein und Mein Bereich: halbtransparente Kacheln über dem Bild */
function lzKachelHtml(i) {
  return `<div class="lzkacheln">${lzKacheln(i)
    .map(
      x =>
        `<button class="lzkachel" data-lzk="${esc(x[0])}"><span class="ic">${x[1]}</span><span class="t">${esc(x[2])}</span>${x[3] ? `<span class="dbadge">${x[3]}</span>` : ''}</button>`
    )
    .join('')}</div>`;
}
/* Stand: Bons verwalten als Glaskachel unten (neben der Laterne), mit Zahl offener Bon-Hinweise */
function lzBonsKachel() {
  if (!(stand() && stand().markt_id === lzMarkt() && lzKacheln(1).some(x => x[0] === 'standbons'))) return '';
  const n = (D.hinweise || []).filter(h => h.typ === 'bon' && !h.fremd && h.stand_id === S.stand_id).length;
  return `<div class="lzbons"><button class="lzkachel" data-lzk="standbons"><span class="ic">${I.receipt}</span><span class="t">Bons verwalten</span>${n ? `<span class="dbadge">${n}</span>` : ''}</button></div>`;
}
function lzKachelKlick(k, e) {
  if (k === '~kassieren') return lzZu(0);
  if (k === '~produkte') return produkteOeffnen('alle');
  if (k === '~meine') return produkteOeffnen('meine');
  if (k === '~archiv') {
    ui.lzQ = { seite: 'maerkte', e: 3 };
    return go('maerkte', 'archiv');
  }
  if (k === '~logout') {
    if (!confirmLogout()) return;
    return VORSCHAU ? uebungBeenden(false) : logout();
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
    body: () => ''
  };
});

/* „+N“: schlichte Auswahlliste aller Stände bzw. Märkte */
function lzWahlHtml(a) {
  return `<div class="lzwahl" data-lzwahl><div class="lzwliste">${a.l
    .map(
      x =>
        `<div class="lzwreihe"><button class="lzwzeile${x.id === a.sel ? ' an' : ''}${x.matt ? ' matt' : ''}" data-lz${a.art}="${esc(x.id)}">${a.art === 'st' ? I.pin : I.cal}<b>${esc(x.n)}</b></button>${a.art === 'mk' && darfMarkt(x.id) ? lzStift(x) : ''}</div>`
    )
    .join('')}</div></div>`;
}

/* Wischen: Finger (Touch) oder Maus; fn(dx, dy, start) am Ende der Bewegung */
function lzGeste(el, fn, beimStart, nurMaus) {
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
  if (!nurMaus) {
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
  }
  el.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    an(e.clientX, e.clientY, e.target);
    window.addEventListener('pointerup', x => ende(x.clientX, x.clientY), {
      once: true,
      capture: true
    });
  });
}
/* Ziel von „Zurück“: Elternseite oder Ebene */
function lzZurueckZiel() {
  if (!ui.page) return null;
  const p = P[ui.page],
    e = p && p.eltern && (typeof p.eltern === 'function' ? p.eltern() : p.eltern);
  return e || lzZurueck(ui.page);
}
/* Beim Ziehen liegt das Ziel schon darunter: die Elternseite oder das scharfe Bild der Ebene */
function lzUnterlage(pg, an) {
  const alt = app.querySelector('.lzunterlage');
  if (alt) alt.remove();
  app.classList.remove('lzzugbild');
  if (!an) return;
  const z = lzZurueckZiel();
  if (z && P[z] && LZ.indexOf(z) < 0) {
    try {
      const r = pg.getBoundingClientRect(),
        ra = app.getBoundingClientRect();
      app.insertAdjacentHTML(
        'beforeend',
        `<div class="lzunterlage" aria-hidden="true" style="top:${r.top - ra.top}px;left:${r.left - ra.left}px;width:${r.width}px;height:${r.height}px">${seite(z)[0].replace(' rein"', '"')}</div>`
      );
      return;
    } catch (e) {}
  }
  app.classList.add('lzzugbild');
}
/* Seite mit dem Finger nach rechts hinausschieben: weit genug oder schnell = zurück, sonst zurückfedern */
function lzZiehen(pg, zurueck) {
  let x0 = 0,
    y0 = 0,
    t0 = 0,
    zug = null,
    dx = 0;
  const setze = (x, weich) => {
    pg.style.transition = weich ? 'transform .22s cubic-bezier(.2,.8,.2,1)' : 'none';
    pg.style.transform = x ? `translateX(${x}px)` : '';
  };
  pg.addEventListener(
    'touchstart',
    e => {
      zug = e.touches.length === 1 && !lzScrolltQuer(e.target, pg) ? null : false;
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      t0 = performance.now();
      dx = 0;
    },
    { passive: true }
  );
  pg.addEventListener(
    'touchmove',
    e => {
      if (zug === false) return;
      dx = e.touches[0].clientX - x0;
      const dy = e.touches[0].clientY - y0;
      if (zug === null) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        zug = dx > 0 && dx > Math.abs(dy) * 1.4;
        if (!zug) return;
        pg.classList.add('lzzug');
        lzUnterlage(pg, true);
      }
      if (e.cancelable) e.preventDefault();
      setze(Math.max(0, dx));
    },
    { passive: false }
  );
  const los = () => {
    if (!zug) return (zug = null);
    zug = null;
    const w = pg.offsetWidth,
      v = dx / Math.max(1, performance.now() - t0);
    if (dx > w * 0.3 || (dx > 40 && v > 0.5)) {
      setze(w, true);
      setTimeout(() => {
        ui.lzGezogen = true;
        zurueck();
        if (pg.isConnected) {
          setze(0, true);
          pg.classList.remove('lzzug');
          lzUnterlage(pg, false);
        }
      }, 200);
    } else {
      setze(0, true);
      pg.classList.remove('lzzug');
      setTimeout(() => !pg.classList.contains('lzzug') && lzUnterlage(pg, false), 230);
    }
  };
  pg.addEventListener('touchend', los, { passive: true });
  pg.addEventListener('touchcancel', los, { passive: true });
  /* Maus: wie bisher wischen */
  lzGeste(
    pg,
    (dx, dy, st) => !st.quer && lzQuer(dx, dy) && dx > 0 && zurueck(),
    t => ({ quer: lzScrolltQuer(t, pg) }),
    true
  );
}
const lzQuer = (dx, dy) => Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4;
/* Liegt der Start in etwas, das selbst waagrecht scrollt (z. B. Personalplan)? */
function lzScrolltQuer(t, bis) {
  for (let el = t; el && el !== bis; el = el.parentElement)
    if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  return false;
}
/* Fotos einmal laden und dekodiert halten, damit das Neuzeichnen nicht flackert */
function lzVorladen() {
  if (wsAn()) wsVorladen();
  if (lzVorladen.l) return;
  const essen = STAENDE().some(x => lzEssen(x.stand_id)) ? ['szenen/stand_essen.webp', 'szenen/stand_essen_produkte.webp'] : [];
  lzVorladen.l = ['kasse', 'stand', 'markt', 'verein', ...Object.keys(LZ_MA).filter(k => /^(stand|markt)_/.test(k))]
    .map(lzFotoUrl)
    .concat(essen)
    .map(url => {
      const im = new Image();
      im.src = url;
      if (im.decode) im.decode().catch(() => {});
      return im;
    });
}
function lzBind(root) {
  lzVorladen();
  /* Effekte laufen über das Neuzeichnen hinweg weiter */
  app.style.setProperty('--lzt', (performance.now() / 1000).toFixed(2));
  const unter = lzUnterseite();
  const zurueck = () => {
    ui.lzRueck = true;
    const b = root.querySelector('.page [data-back]');
    if (b) b.click();
    else if (ui.service) lzServiceZu();
  };
  const kopf = root.querySelector('[data-lzkopf]');
  if (kopf) {
    lzGeste(
      kopf,
      (dx, dy, st) => !st.liste && lzQuer(dx, dy) && (unter ? dx > 0 && zurueck() : lzSchritt(dx < 0 ? 1 : -1)),
      t => ({ liste: !!t.closest('.lzwahl') })
    );
    lzPlan.laeuft = null;
    const p = lzPlan.k;
    lzPlan.k = null;
    if (p) {
      /* Kopf wechselt die Höhe ohne Layout-Animation: jedes Bild behält während der Fahrt die Höhe seiner Ebene */
      const h = kopf.offsetHeight;
      if (p.h && p.h !== h) {
        const hk = Math.min(p.h, h),
          hv = Math.max(p.h, h);
        kopf.classList.add('lzueber');
        kopf.querySelectorAll('.lzszene').forEach(sz => {
          sz.style.bottom = 'auto';
          sz.style.height = (sz.dataset.lzf === 'kasse' ? hk : hv) + 'px';
        });
      }
      lzFahrt(kopf, p.kette, 'k');
    }
    if (lzPlan.hud) lzHudZeichnen(kopf);
    wsBind(kopf);
    if (ui.wsWolkenWeg) {
      ui.wsWolkenWeg = false;
      wsWolkenAb(kopf);
    }
    if (kopf.querySelector('.lzsch.m1, .lzsch.m2')) lzSchilderHalten(kopf);
  }
  /* Arbeitsfläche: erst geht das Bild weg, dann scrollen die Produkte; ganz oben weiter herunterziehen holt das Bild zurück */
  const sc = root.querySelector('#gw') || root.querySelector('#pb');
  if (sc && !unter) {
    const klein = k => {
      if (k === !!ui.lzKlein) return;
      ui.lzKlein = k;
      app.classList.toggle('lzklein', k);
    };
    sc.addEventListener('scroll', () => sc.scrollTop > 24 && klein(true), { passive: true });
    let y0 = null,
      fest = false,
      frei = null;
    /* Geste gehört dem Bild: Liste festhalten, auch gegen Nachlaufen */
    const halten = e => {
      if (e.cancelable) e.preventDefault();
      sc.style.overflowY = 'hidden';
      clearTimeout(frei);
      frei = setTimeout(() => (sc.style.overflowY = ''), 300);
    };
    sc.addEventListener(
      'touchstart',
      e => {
        y0 = e.touches.length === 1 && sc.scrollTop <= 0 ? e.touches[0].clientY : null;
        fest = false;
      },
      { passive: true }
    );
    sc.addEventListener(
      'touchmove',
      e => {
        if (fest) return halten(e);
        if (y0 == null) return;
        const dy = e.touches[0].clientY - y0;
        if (!dy) return;
        y0 = null;
        if (dy < 0 === !!ui.lzKlein) return;
        fest = true;
        halten(e);
        klein(dy < 0);
      },
      { passive: false }
    );
    sc.addEventListener(
      'wheel',
      e => {
        if (sc.scrollTop > 0 || e.deltaY > 0 === !!ui.lzKlein || !e.deltaY) return;
        e.preventDefault();
        klein(e.deltaY > 0);
      },
      { passive: false }
    );
  }
  /* Unterseiten: die Seite folgt dem Finger nach rechts und gibt den Weg zurück frei */
  const pg = unter && (root.querySelector('.page') || root.querySelector('#gw'));
  if (pg) {
    lzZiehen(pg, zurueck);
    root.querySelectorAll('.page [data-back]').forEach(b => b.addEventListener('pointerdown', () => (ui.lzRueck = true)));
  }
  root.querySelectorAll('[data-lzei]').forEach(b =>
    b.addEventListener('click', e => {
      e.stopPropagation();
      lzEi(b);
    })
  );
  lzKachelBind(root);
  if (DEMO && !unter && lzEbene() === 4) bindDemo(root);
  root.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', () => verlassen(home)));
  root.querySelectorAll('.lzoben [data-go]').forEach(b => b.addEventListener('click', () => verlassen(() => go(b.dataset.go))));
  root.querySelectorAll('[data-lze]').forEach(b => b.addEventListener('click', () => lzZu(+b.dataset.lze)));
  /* Leuchtpunkt bzw. Auswahl antippen: wählen und hineinzoomen */
  root.querySelectorAll('[data-lzst]').forEach(b =>
    b.addEventListener('click', () => {
      ui.lzWahl = false;
      lzStandSetzen(b.dataset.lzst);
      lzZu(1);
      loadImages();
    })
  );
  root.querySelectorAll('[data-lzmk]').forEach(b =>
    b.addEventListener('click', () => {
      ui.lzWahl = false;
      lzMarktWahl(b.dataset.lzmk);
    })
  );
  root.querySelectorAll('[data-lzmed]').forEach(b =>
    b.addEventListener('click', () => {
      ui.lzWahl = false;
      lzMarktBearbeiten(b.dataset.lzmed);
    })
  );
  const plus = root.querySelector('[data-lzplus]');
  if (plus) plus.addEventListener('click', () => go('marktneu', LZ[3]));
  const mehr = root.querySelector('[data-lzmehr]');
  if (mehr)
    mehr.addEventListener('click', () => {
      ui.lzWahl = !ui.lzWahl;
      render();
    });
  const wahl = root.querySelector('[data-lzwahl]');
  if (wahl)
    wahl.addEventListener('click', e => {
      if (e.target !== wahl) return;
      ui.lzWahl = false;
      render();
    });
}
