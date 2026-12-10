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
    [0.58, 0.47],
    [0.32, 0.18, 'u']
  ]
};
/* Lichter im Foto (Größe in % der Bildbreite, Punkte x,y in %) */
const LZ_FUNKEN = {
  kasse: [3.6, '77.1,20.7 63.4,20.4 61.5,39.4 25.4,5.8 78.5,39.8 70.9,66.6 59.2,49.1 83.8,48.2 87.5,40.5 36.7,16.4 71.5,43.9 73.9,52.3'],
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
    '41.3,44.9 16.7,56.2 51.9,50.9 56.0,58.5 81.9,66.5 50.5,61.8 58.0,39.5 78.5,35.2 98.3,69.8 24.6,17.5 99.3,49.4 31.4,59.1 78.8,48.2 28.7,46.3 45.7,57.3 4.8,41.5 66.2,41.5 50.2,18.3 58.4,24.3 33.8,30.3 88.4,45.3 33.8,16.9'
  ]
};
/* Antippbare Gegenstände im Bild: Kachel-Schlüssel, Tippfläche (x, y, Breite, Höhe in % des Bildes), Gold-Kontur (Bild) */
const LZ_OBJ = {
  stand: [
    ['standbons', [7.86, 44.94, 40, 16.55], 'stand_kasse'],
    ['standedit', [49.06, 39.34, 48.03, 21.45], 'stand_produkte'],
    ['schichten', [66.84, 76.3, 27.95, 14.93], 'stand_kalender'],
    ['checkliste', [9.83, 70.5, 29.57, 16.9], 'stand_checkliste']
  ],
  markt: [
    ['plan', [3.08, 65.44, 34.7, 18.01], 'markt_personen'],
    ['struktur', [54.1, 21.25, 42.99, 23.54], 'markt_kran'],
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
  hud_skala: [96.32, 31.79, 2.56, 15.4]
};
/* HUD in Mein Bereich: Rahmen (x, y, Breite in % des Vollbilds) */
const LZ_HUD = { ich: [51.3, 12.2, 44.7], m1: [37.6, 25.6, 35], m2: [1.7, 25, 35] };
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
  return k >= 0 ? o[k] : [0.5, 0.5];
}
/* Kamerafahrt: Punkt im Foto darüber (a) entspricht Punkt b im Foto der Ebene, s = Vergrößerung */
function lzAnker(c) {
  if (c === 'kasse') return { a: [0.278, 0.532], b: [0.345, 0.47], s: 3 };
  if (c === 'stand') return { a: lzOrt('markt'), b: [0.5, 0.56], s: 4.5 };
  return { a: lzOrt('verein'), b: [0.5, 0.58], s: 3 };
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
function lzSchichtText(kurz) {
  const ich = S.user.benutzer_id,
    h = today();
  const s = ((D && D.schichten) || [])
    .filter(x => x.benutzer_id === ich && x.status !== 'abgelehnt' && x.datum >= h)
    .sort((a, b) => (a.datum + (a.von || '')).localeCompare(b.datum + (b.von || '')))[0];
  if (!s) return 'keine';
  const ort = (stand(s.stand_id) || {}).name || (MAERKTE().find(m => m.markt_id === s.markt_id) || {}).name || '';
  return [s.datum === h ? 'Heute' : fmtDate(s.datum), s.ganz ? 'ganztags' : s.von + '–' + s.bis, !kurz && ort].filter(Boolean).join(' · ');
}
const lzZahl = (w, e) => `<span class="lzzahl" data-w="${w}"${e ? ' data-eur' : ''}>${e ? eur(w) : w}</span>`;
/* Zierbild (Kontur, Umrandung) in der Größe und Lage des Zuschnitts */
const lzMaBild = (k, klasse = 'lzzier') => {
  const [x, y, w, h] = LZ_MA[k];
  return `<img class="${klasse}" src="${lzFotoUrl(k)}" alt="" draggable="false" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">`;
};
const lzSchild = (k, inhalt) => {
  const [x, y, w] = LZ_HUD[k];
  return `<div class="lzsch ${k}" style="${k === 'ich' ? `right:${(100 - x - w).toFixed(1)}%` : `left:${x}%`};top:${y}%;width:max(${w}%, ${k === 'ich' ? 190 : 140}px)">${inhalt}</div>`;
};
/* HUD in Mein Bereich: Rahmen, Schilder und Zierbilder im Foto, Werte live */
function lzHudHtml(verdeckt) {
  const ms = lzMaerkte().slice(0, 2),
    plan = kann('plan'),
    ums = kann('auswertung'),
    a = meineAufgaben().length,
    w = Object.values(lzUms.werte);
  const schilder = ms.map((m, k) => {
    const x = lzUms.werte[m.markt_id];
    return lzSchild(
      'm' + (k + 1),
      `<b>${esc(m.name)}</b><span>${lzStaende(m.markt_id).length} Stände${plan ? ` · ${lzZahl(lzPersonen(m.markt_id))} Pers.` : ''}</span>${ums && x != null ? `<span>${lzZahl(x, true)}</span>` : ''}`
    );
  });
  const ich = lzSchild(
    'ich',
    `<b class="lzich">${esc(S.user.name)}<small>${esc(rolleText())}</small></b><div class="lzzeilen"><small>Schicht</small><b>${esc(lzSchichtText(true))}</b><small>Aufgaben</small><b>${a ? lzZahl(a) : 'keine'}</b>${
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
    }</div>`
  );
  const dorf = ms.map((m, k) => lzMaBild('hud_dorf' + (k + 1)) + lzMaBild('hud_erk' + (k + 1), 'lzzier lzerk')).join('');
  return `<div class="lzhud"${verdeckt} aria-hidden="true">${dorf}${lzMaBild('hud_rand')}${lzMaBild('hud_kreuz')}${lzMaBild('hud_skala')}${schilder.join('')}${ich}<span class="lzscan"></span></div>`;
}
/* Antippbare Gegenstände im Bild (Stand, Markt): nur was die Rolle darf, mit Gold-Kontur */
function lzObjHtml(i) {
  const f = LZ_FOTO[i],
    ok = {};
  lzKacheln(i).forEach(x => (ok[x[0]] = x[2]));
  const ohne = i === 1 && !(stand() && stand().markt_id === lzMarkt());
  return (LZ_OBJ[f] || [])
    .filter(o => ok[o[0]] && (!ohne || o[0] === 'schichten'))
    .map(
      ([k, [x, y, w, h], bild]) =>
        `${lzMaBild(bild, 'lzkontur')}<button class="lzobj" data-lzk="${k}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-label="${esc(ok[k])}"><span class="lzobjt">${esc(ok[k])}</span></button>`
    )
    .join('');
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
  if (!unter && i === 1) innen.stand = lzObjHtml(1);
  if (!unter && i === 2) innen.markt = lzOrteHtml(2) + lzObjHtml(2);
  if (!unter && i === 3) innen.verein = lzOrteHtml(3);
  if (hud) innen.verein = (innen.verein || '') + lzHudHtml(verdeckt);
  const szene = lzSzenenHtml(kette, 'k', innen) + '<div class="lzschnee" aria-hidden="true"></div>';
  if (unter) return `<header class="lzkopf schmal e${i}" data-lzkopf>${szene}${lzOben(i)}</header>`;
  const a = lzAuswahl(i),
    n = a ? a.l.length - LZ_ORTE[LZ_FOTO[i]].length : 0;
  const voll = i > 0,
    titel = i === 4 ? '' : `<div class="lztitel${ein}"><b>${esc(lzTitel(i)[0])}</b><small>${esc(lzTitel(i)[1])}</small></div>`;
  const unten = i >= 3 ? `<div class="lzvollunten${kette.length > 1 ? '' : ein}">${lzKachelHtml(i)}${i === 4 ? lzFuss() : ''}</div>` : '';
  return `<header class="lzkopf${voll ? ' voll' : ''} e${i}" data-lzkopf>
    ${szene}
    ${lzOben(i)}
    ${titel}
    ${n > 0 ? `<button class="lzchip lzmehr" data-lzmehr>+${n}</button>` : ''}
    ${unten}
  </header>
  <button class="lzleiste" data-lzauf aria-label="Menü"><span></span></button>`;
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
    body: () => ''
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
  lzVorladen.l = ['kasse', 'stand', 'markt', 'verein', ...Object.keys(LZ_MA).filter(k => /^(stand|markt)_/.test(k))].map(f => {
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
    lzGeste(
      kopf,
      (dx, dy, st) => {
        if (lzQuer(dx, dy)) return unter ? dx > 0 && zurueck() : lzSchritt(dx < 0 ? 1 : -1);
        if (!unter && !st.liste && lzRunter(dx, dy)) auf();
      },
      t => ({ liste: !!t.closest('.lzvollunten') })
    );
    lzPlan.laeuft = null;
    const p = lzPlan.k;
    lzPlan.k = null;
    if (p) {
      const t = lzFahrt(kopf, p.kette, 'k');
      if (t && p.h && p.h !== kopf.offsetHeight && !app.classList.contains('lzklein'))
        kopf.animate(
          [
            { height: p.h + 'px', maxHeight: p.h + 'px' },
            { height: kopf.offsetHeight + 'px', maxHeight: kopf.offsetHeight + 'px' }
          ],
          { duration: Math.min(t, 700), easing: 'ease-in-out' }
        );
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
  lzKachelBind(root);
  if (DEMO && !unter && lzEbene() === 4) bindDemo(root);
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
