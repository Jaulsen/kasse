/* Weihnachtsmarkt-Kasse · App 3.1 · Mein Bereich als Weihnachtswerkstatt (nur moderne Oberfläche, je Person vom Admin freigeschaltet).
   Alles Sichtbare kommt aus szenen/werkstatt/katalog.json: Szene, Gegenstände, Figuren, Effekte, Teile. */
'use strict';

const WS = { kat: null, laden: null, ordner: 'szenen/werkstatt/' };
const WS_KEY = PRE + 'werkstatt';
const WS_FIGUREN = ['helfer', 'standleitung', 'marktleitung'];

/* Katalog immer frisch (Netz zuerst), ohne Netz die letzte Fassung */
function wsKatalog() {
  if (WS.kat) return WS.kat;
  if (!WS.laden) {
    WS.kat = lsGet(WS_KEY);
    WS.laden = fetch(WS.ordner + 'katalog.json', { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : null))
      .then(k => {
        if (!k || !k.szene) return;
        const neu = JSON.stringify(k) !== JSON.stringify(WS.kat);
        WS.kat = k;
        lsSet(WS_KEY, k);
        if (neu && wsAn() && lzEbene() === 4 && !lzUnterseite()) render();
      })
      .catch(() => {});
  }
  return WS.kat;
}
const wsBild = n => WS.ordner + n;
const wsFig = () => (S.user && S.user.figur) || {};
/* Werkstatt statt Mein Bereich: moderne Oberfläche, kein Admin, freigeschaltet (in der Übung immer) */
const wsAn = () => !!(S.user && modern() && !kann('admin') && (UEBUNG || VORSCHAU || wsFig().an));
/* Figur: Grundeinstellung = Rolle (Vorlage), vom Admin anpassbar */
function wsFigur() {
  const f = wsFig(),
    r = String(role()).toLowerCase();
  return { rolle: WS_FIGUREN.includes(f.figur) ? f.figur : WS_FIGUREN.includes(r) ? r : 'helfer', g: f.g === 'w' ? 'weiblich' : 'maennlich' };
}
const wsBox = p => `left:${p[0]}%;top:${p[1]}%;width:${p[2]}%;height:${p[3]}%`;
const wsImg = (bild, pos, klasse) => `<img class="${klasse || 'wsteil'}" src="${wsBild(bild)}" alt="" draggable="false" style="${wsBox(pos)}">`;

/* Sprechblase: nächste Schicht und offene Aufgaben */
function wsBlasenText() {
  const h = today(),
    ich = S.user.benutzer_id;
  const s = ((D && D.schichten) || [])
    .filter(x => x.benutzer_id === ich && x.datum >= h && x.status !== 'abgelehnt')
    .sort((a, b) => (a.datum + (a.von || '')).localeCompare(b.datum + (b.von || '')))[0];
  const teile = [];
  if (s) {
    const tag = s.datum === h ? 'Heute' : s.datum === plusTag(h, 1) ? 'Morgen' : fmtDatumKurz(s.datum);
    const ort = (stand(s.stand_id) || {}).name || (MAERKTE().find(m => m.markt_id === (s.markt_id || '')) || {}).name || '';
    teile.push(tag + (s.ganz || !s.von ? ' ganzer Tag' : ' ' + s.von + '–' + s.bis + ' Uhr') + (ort ? ' · ' + ort : ''));
  } else teile.push('Keine Schicht geplant');
  const n = meineAufgaben().length;
  teile.push(n ? n + (n === 1 ? ' Aufgabe offen' : ' Aufgaben offen') : 'Keine Aufgaben offen');
  return teile;
}
function fmtDatumKurz(d) {
  const t = new Date(d + 'T12:00:00');
  return ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][t.getDay()] + ' ' + d.slice(8, 10) + '.' + d.slice(5, 7) + '.';
}

/* Szene der Werkstatt (innen) mit Gegenständen, Figur, Teilen und Effekten */
function wsInnenHtml(k) {
  const { rolle, g } = wsFigur(),
    fd = k.figuren[rolle] || k.figuren.helfer,
    f = fd[g] || fd.maennlich,
    an = new Set(wsFig().teile || []),
    teile = (k.teile || []).filter(t => an.has(t.id));
  const teil = ebene =>
    teile
      .filter(t => (t.ebene || 'vor') === ebene)
      .map(t => {
        if (t.art === 'zubehoer') {
          const b = (t.bilder || {})[rolle + '_' + g];
          return b ? wsImg(b.bild, b.pos) : '';
        }
        return t.bild && t.pos ? wsImg(t.bild, t.pos) : '';
      })
      .join('');
  const fx = k.effekte || {},
    fe = fx.feuer;
  const funken = fe
    ? [
        [0.35, 0.42, -3, 0],
        [0.5, 0.38, 4, -0.9],
        [0.25, 0.46, 2, -1.7]
      ]
        .map(
          ([x, y, dx, d]) =>
            `<i class="wsfunke" style="left:${fe.pos[0] + fe.pos[2] * x}%;top:${fe.pos[1] + fe.pos[3] * y}%;--dx:${dx}px;animation-delay:${d}s"></i>`
        )
        .join('')
    : '';
  const ziele = k.gegenstaende
    .filter(o => o.funktion !== 'produkte' || meineProdukte().length)
    .map(o => {
      const t = o.beschriftung,
        bp = o.beschriftungPos;
      return `${o.kontur ? wsImg(o.kontur.bild, o.kontur.pos, 'lzkontur') : ''}<button class="lzobj wsziel" data-ws="${esc(o.funktion)}" style="${wsBox(o.tipp)}" aria-label="${esc(t || o.name)}">${
        t
          ? `<span class="lzobjt${o.beschriftungStil === 'tuerschild' ? ' wstuer' : ''}"${bp ? ` style="left:${bp[0]}%;top:${bp[1]}%"` : ''}>${esc(t)}</span>`
          : ''
      }</button>`;
    })
    .join('');
  const b = (k.versionsschild || {}).pos,
    bl = fd.blase || { anker: [50, 50], richtung: 'unten' };
  return `${fe ? wsImg(fe.bild, fe.pos, 'wsfeuer') + funken : ''}${teil('hinter')}
    <img class="wsteil" src="${wsBild(f.bild)}" alt="" draggable="false" style="${wsBox(f.pos)}">${f.augenZu ? wsImg(f.augenZu.bild, f.augenZu.pos, 'wszu') : ''}
    ${teil('vor')}${ziele}
    ${b ? `<div class="wsschild" style="${wsBox(b)}">Version ${esc(APP_VERSION)}</div>` : ''}
    <button class="lzobj wsfig" data-wsfig style="${wsBox(f.pos)}" aria-label="Figur"></button>
    <div class="wsblase ${bl.richtung === 'links' ? 'links' : 'unten'}${ui.wsBlase ? '' : ' weg'}" data-wsblase style="${
      bl.richtung === 'links' ? `right:${100 - bl.anker[0]}%;max-width:calc(${bl.anker[0]}% - 20px)` : `left:${bl.anker[0]}%`
    };top:${bl.anker[1]}%">${wsBlasenText().map(esc).join('<br>')}</div>`;
}
const wsSzene = (name, bild, innen, fok = [0.5, 0.42]) =>
  `<div class="lzszene wsszene" data-ws-ebene="${name}" style="--ar:0.4621"><div class="lzbuehne" style="--fx:${fok[0]};--fy:${fok[1]}"><div class="lzdrift"><img src="${bild}" alt="" draggable="false">${innen}</div></div></div>`;

/* Kopf der Ebene Mein Bereich als Werkstatt. von: Ebene, aus der man kommt (für die Hinfahrt) */
function wsKopfHtml(von, oben) {
  const k = wsKatalog();
  if (!k) return '';
  const fahrt = von != null && von !== 4 && lzBewegt();
  WS.fahrt = fahrt ? von : null;
  if (von != null && von !== 4) WS.von = von;
  const fx = k.effekte || {},
    rauch = fx.rauch
      ? `<img class="wsrauch" src="${wsBild(fx.rauch.bild)}" alt="" style="${wsBox(fx.rauch.pos)}"><img class="wsrauch b" src="${wsBild(fx.rauch.bild)}" alt="" style="${wsBox(fx.rauch.pos)}">`
      : '';
  return `<header class="lzkopf voll e4 ws${lzBewegt() ? ' wsbew' : ''}" data-lzkopf>
    ${wsSzene('innen', wsBild(k.szene.innen), wsInnenHtml(k))}
    ${wsSzene('aussen', wsBild(k.szene.aussen), rauch)}
    ${fahrt ? wsSzene('vorher', lzFotoUrl(LZ_FOTO[von]), '', LZ_FOKUS[LZ_FOTO[von]]) : ''}
    <img class="wswolke" data-ws-ebene="wolken" src="${wsBild(k.szene.wolken)}" alt=""><img class="wswolke" data-ws-ebene="wolken2" src="${wsBild(k.szene.wolkenVorn || k.szene.wolken)}" alt="">
    <div class="lzschnee" aria-hidden="true"></div>
    ${oben}
    ${DEMO ? `<div class="lzvollunten wsdemo">${lzFuss()}</div>` : ''}
  </header>`;
}

/* ---------- Fahrten: Hinfahrt (Ebene → Wolken → Außenansicht → Zoom ins Fenster), Rückfahrt spiegelbildlich ---------- */
const wsEl = (kopf, n) => kopf.querySelector(`[data-ws-ebene="${n}"]`);
const wsAni = (el, k, ms, ez) => el.animate(k, { duration: ms, easing: ez || 'ease-in-out', fill: 'forwards' });
const wsWarte = ms => new Promise(r => setTimeout(r, ms));
function wsAlles(kopf) {
  ['innen', 'aussen', 'vorher', 'wolken', 'wolken2'].forEach(n => {
    const el = wsEl(kopf, n);
    if (el) el.getAnimations().forEach(a => a.cancel());
  });
}
function wsUrsprung(kopf) {
  const k = wsKatalog(),
    b = wsEl(kopf, 'aussen').querySelector('.lzbuehne'),
    f = (k.szene && k.szene.fensterAussen) || [50, 39];
  b.style.transformOrigin = f[0] + '% ' + f[1] + '%';
  return b;
}
async function wsHinfahrt(kopf) {
  const vr = wsEl(kopf, 'vorher'),
    au = wsEl(kopf, 'aussen'),
    ws = wsEl(kopf, 'innen'),
    wo = wsEl(kopf, 'wolken'),
    wo2 = wsEl(kopf, 'wolken2');
  if (!vr) return;
  WS.abbruch = false;
  kopf.classList.add('wsfahrt');
  const ende = () => {
    wsAlles(kopf);
    [vr, au, wo, wo2].forEach(e => e && (e.style.opacity = 0));
    ws.style.opacity = 1;
    kopf.classList.remove('wsfahrt');
  };
  const weg = () => WS.abbruch || !kopf.isConnected;
  ws.style.opacity = 0;
  vr.style.opacity = 1;
  au.style.opacity = 0;
  wo.style.opacity = wo2.style.opacity = 1;
  const ez = 'cubic-bezier(.4,0,.8,.6)';
  await Promise.all([
    wsAni(vr, [{ transform: 'translateX(0)' }, { transform: 'translateX(-20%)' }], 380, ez).finished,
    wsAni(wo, [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], 380, ez).finished,
    wsAni(
      wo2,
      [
        { transform: 'translateX(150%) scale(1.25)', opacity: 0 },
        { transform: 'translateX(5%) scale(1.25)', opacity: 0.85 }
      ],
      380,
      ez
    ).finished
  ]).catch(() => {});
  if (weg()) return ende();
  vr.style.opacity = 0;
  au.style.opacity = 1;
  const b = wsUrsprung(kopf);
  wsAni(
    wo,
    [
      { transform: 'translateX(0)', opacity: 1 },
      { transform: 'translateX(-70%)', opacity: 0 }
    ],
    650,
    'cubic-bezier(.2,.6,.4,1)'
  );
  wsAni(
    wo2,
    [
      { transform: 'translateX(5%) scale(1.25)', opacity: 0.85 },
      { transform: 'translateX(-130%) scale(1.25)', opacity: 0 }
    ],
    600,
    'cubic-bezier(.2,.6,.4,1)'
  );
  const zoom = wsAni(
    b,
    [
      { transform: 'translateX(8%) scale(1)' },
      { transform: 'translateX(4%) scale(1.34)' },
      { transform: 'translateX(0) scale(1.8)' },
      { transform: 'translateX(0) scale(2.4)' },
      { transform: 'translateX(0) scale(3.2)' }
    ],
    800,
    'linear'
  ).finished;
  await wsWarte(250);
  if (weg()) return ende();
  ws.style.opacity = 1;
  wsAni(ws, [{ transform: 'scale(1.2)' }, { transform: 'scale(1)' }], 550, 'ease-out');
  wsAni(au, [{ opacity: 1 }, { opacity: 0 }], 450);
  await zoom.catch(() => {});
  b.getAnimations().forEach(a => a.cancel());
  ende();
}
/* Rückfahrt durchs Fenster, danach die Ebene darunter */
async function wsRueckfahrt(kopf, ziel) {
  const au = wsEl(kopf, 'aussen'),
    ws = wsEl(kopf, 'innen'),
    wo = wsEl(kopf, 'wolken'),
    wo2 = wsEl(kopf, 'wolken2');
  const fertig = () => {
    ui.lzDir = 'l';
    verlassen(() => (ziel ? go(LZ[ziel]) : home()));
  };
  if (!lzBewegt() || WS.rueck) return fertig();
  WS.rueck = true;
  WS.abbruch = false;
  ui.wsBlase = false;
  kopf.classList.add('wsfahrt');
  const weg = () => WS.abbruch || !kopf.isConnected;
  au.style.opacity = 1;
  const b = wsUrsprung(kopf);
  wsAni(au, [{ opacity: 0 }, { opacity: 1 }], 420);
  wsAni(
    ws,
    [
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(1.3)', opacity: 0 }
    ],
    420
  );
  const zoom = wsAni(
    b,
    [
      { transform: 'translateX(0) scale(3.2)' },
      { transform: 'translateX(0) scale(2.4)' },
      { transform: 'translateX(0) scale(1.8)' },
      { transform: 'translateX(4%) scale(1.34)' },
      { transform: 'translateX(8%) scale(1)' }
    ],
    800,
    'linear'
  ).finished;
  await wsWarte(400);
  if (!weg()) {
    wo.style.opacity = wo2.style.opacity = 1;
    wsAni(
      wo,
      [
        { transform: 'translateX(-70%)', opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 }
      ],
      650,
      'cubic-bezier(.6,0,.8,.4)'
    );
    wsAni(
      wo2,
      [
        { transform: 'translateX(-130%) scale(1.25)', opacity: 0 },
        { transform: 'translateX(5%) scale(1.25)', opacity: 0.85 }
      ],
      600,
      'cubic-bezier(.6,0,.8,.4)'
    );
    await zoom.catch(() => {});
    if (!weg()) await wsWarte(250);
  }
  WS.rueck = false;
  // Ebene darunter schiebt sich von links herein (lzDir 'l'), die Wolken ziehen dabei als Bild der neuen Ebene mit ab
  ui.wsWolkenWeg = !weg();
  fertig();
}

/* Nach dem Zeichnen: Gegenstände, Figur, Fahrt */
function wsBind(kopf) {
  if (!kopf || !kopf.classList.contains('ws')) return;
  const tipp = () => {
    if (kopf.classList.contains('wsfahrt')) WS.abbruch = true;
  };
  kopf.addEventListener('pointerdown', tipp, true);
  kopf.querySelectorAll('[data-ws]').forEach(b =>
    b.addEventListener('click', () => {
      const f = b.dataset.ws;
      if (f === 'zurueck') {
        // zurück in die Ebene, aus der man kam, sonst in die darunter
        const l = lzEbenen();
        return wsRueckfahrt(kopf, l.includes(WS.von) ? WS.von : l[l.indexOf(4) - 1] || 0);
      }
      if (f === 'schichten') return lzKachelKlick('schichten', 4);
      if (f === 'anzeige') return lzKachelKlick('anzeige', 4);
      if (f === 'produkte') return lzKachelKlick('~meine', 4);
      if (f === 'abmelden') return lzKachelKlick('~logout', 4);
    })
  );
  const blase = kopf.querySelector('[data-wsblase]');
  const fig = kopf.querySelector('[data-wsfig]');
  if (fig)
    fig.addEventListener('click', () => {
      ui.wsBlase = !ui.wsBlase;
      blase.classList.toggle('weg', !ui.wsBlase);
    });
  if (blase)
    blase.addEventListener('click', () => {
      if (meineAufgaben().length) lzKachelKlick('aufgaben', 4);
    });
  if (WS.fahrt != null) {
    WS.fahrt = null;
    wsHinfahrt(kopf);
  }
}
function wsVorladen() {
  const k = wsKatalog();
  if (!k || WS.vorgeladen) return;
  const { rolle, g } = wsFigur(),
    f = (k.figuren[rolle] || k.figuren.helfer)[g];
  WS.vorgeladen = [k.szene.innen, k.szene.aussen, k.szene.wolken, k.szene.wolkenVorn, f && f.bild, (k.effekte.feuer || {}).bild]
    .concat(k.gegenstaende.map(o => o.kontur && o.kontur.bild))
    .filter(Boolean)
    .map(n => {
      const im = new Image();
      im.src = wsBild(n);
      return im;
    });
}

/* ---------- Admin: Werkstatt je Person (unter Personen verwalten) ---------- */
OV.werkstatt = {
  open: id => {
    ui.wsPerson = id;
    wsKatalog();
  },
  titel: () => 'Werkstatt',
  body: () => {
    const p = ((L.personen && L.personen.benutzer) || []).find(x => x.benutzer_id === ui.wsPerson);
    if (!p) return '';
    const f = p.figur || {},
      k = wsKatalog(),
      an = new Set(f.teile || []);
    const schalter = (attr, wert, text) =>
      `<button class="sorti${wert ? '' : ' aus'}" ${attr} aria-pressed="${!!wert}"><span>${esc(text)}</span><span class="schalter"></span></button>`;
    return `<p class="muted" style="margin:0">${esc(p.name)}</p>
      <div class="sortiment">${schalter('data-wsan', f.an, 'Werkstatt an')}</div>
      <div class="field"><label for="ws-f">Figur</label><select id="ws-f">${optionen(
        [['', 'wie die Rolle']].concat(WS_FIGUREN.map(x => [x, x[0].toUpperCase() + x.slice(1)])),
        f.figur || ''
      )}</select></div>
      <div class="seg" id="ws-g"><button data-g="m" aria-pressed="${f.g !== 'w'}">männlich</button><button data-g="w" aria-pressed="${f.g === 'w'}">weiblich</button></div>
      ${
        k && (k.teile || []).length
          ? `<h3 class="sub">Teile</h3><div class="sortiment">${k.teile.map(t => schalter(`data-wst="${esc(t.id)}"`, an.has(t.id), t.name || t.id)).join('')}</div>`
          : ''
      }`;
  },
  bind: root => {
    const p = ((L.personen && L.personen.benutzer) || []).find(x => x.benutzer_id === ui.wsPerson);
    if (!p) return;
    const setze = aenderung => {
      const f = Object.assign({ an: false, figur: '', g: 'm', teile: [] }, p.figur || {}, aenderung);
      if (!f.figur) delete f.figur;
      p.figur = f;
      aktion('figur_setzen', { ziel_id: p.benutzer_id, figur: f });
      render();
    };
    const an = root.querySelector('[data-wsan]');
    an.addEventListener('click', () => setze({ an: !(p.figur || {}).an }));
    root.querySelector('#ws-f').addEventListener('change', e => setze({ figur: e.target.value }));
    root.querySelectorAll('#ws-g [data-g]').forEach(b => b.addEventListener('click', () => setze({ g: b.dataset.g })));
    root.querySelectorAll('[data-wst]').forEach(b =>
      b.addEventListener('click', () => {
        const t = new Set((p.figur || {}).teile || []);
        if (t.has(b.dataset.wst)) t.delete(b.dataset.wst);
        else t.add(b.dataset.wst);
        setze({ teile: [...t] });
      })
    );
  }
};
/* Nach der Rückfahrt: die Ebene darunter schiebt sich von links herein, die Wolken ziehen nach rechts ab */
function wsWolkenAb(kopf) {
  const k = wsKatalog();
  if (!k || !lzBewegt()) return;
  kopf.insertAdjacentHTML(
    'beforeend',
    `<img class="wswolke ab" src="${wsBild(k.szene.wolken)}" alt=""><img class="wswolke ab" src="${wsBild(k.szene.wolkenVorn || k.szene.wolken)}" alt="">`
  );
  const [wo, wo2] = kopf.querySelectorAll('.wswolke.ab'),
    ez = 'cubic-bezier(.2,.4,.6,1)';
  kopf.querySelectorAll('.lzszene').forEach(s => wsAni(s, [{ transform: 'translateX(-20%)' }, { transform: 'translateX(0)' }], 380, ez));
  wsAni(
    wo,
    [
      { transform: 'translateX(0)', opacity: 1 },
      { transform: 'translateX(100%)', opacity: 1 }
    ],
    380,
    ez
  );
  wsAni(
    wo2,
    [
      { transform: 'translateX(5%) scale(1.25)', opacity: 0.85 },
      { transform: 'translateX(150%) scale(1.25)', opacity: 0 }
    ],
    380,
    ez
  ).finished.then(
    () => {
      wo.remove();
      wo2.remove();
      kopf.querySelectorAll('.lzszene').forEach(s => s.getAnimations().forEach(a => a.cancel()));
    },
    () => {}
  );
}
