/* Weihnachtsmarkt-Kasse · App 3.1 · Kern: Zustand, Abgleich, Rahmen, Seitenleiste, Kasse */
'use strict';

const CFG = window.KASSE_CONFIG || {};
const API = (CFG.API_URL || '').trim();
/* Vorschau (Seitenversion): läuft immer im Übungsmodus, mit eigenen Speicherplätzen */
const VORSCHAU = !!CFG.VORSCHAU;
const PRE = VORSCHAU ? 'wmk3-' : 'wmk-';
/* Übungsmodus: die App läuft komplett auf dem Gerät, nichts geht ins Sheet */
const UEBUNG =
  VORSCHAU ||
  (() => {
    try {
      return /[?&]uebung=1/.test(location.search) && !!sessionStorage.getItem('wmk-uebung');
    } catch (e) {
      return false;
    }
  })();
const DEMO = !API || UEBUNG;
const APP_VERSION = VORSCHAU ? '3.1 Vorschau' : '3.1';
const GRUPPE = 'Stamm',
  GRUPPEN = 'Stämme';
const KEY_STATE = UEBUNG ? PRE + 'ueb' : 'wmk-v2',
  KEY_DATA = UEBUNG ? PRE + 'ueb-stamm' : 'wmk-stamm-v2';
const ROLLEN = ['Helfer', 'Standleitung', 'Marktleitung', 'Admin'];
/* Rechte zum Anpassen: [Schlüssel, Bezeichnung, Stufen (leer = an/aus)] */
const RECHTE = [
  ['kassieren', 'Kassieren'],
  ['stand', 'Stand einrichten', [['alle', 'alle Stände']]],
  [
    'markt',
    'Markt einrichten',
    [
      ['neu', 'Märkte anlegen'],
      ['alle', 'alle Märkte']
    ]
  ],
  ['plan', 'Personalplan'],
  ['bons', 'Bons verwalten'],
  ['auswertung', 'Auswertung'],
  ['nachrichten', 'Nachrichten senden'],
  ['einladen', 'Personen einladen'],
  ['vergeben', 'Rechte vergeben'],
  [
    'produkte',
    'Produkte',
    [
      ['vorschlagen', 'vorschlagen'],
      ['verwalten', 'verwalten']
    ]
  ],
  ['admin', 'Admin (Verein)']
];
const STUFEN = Object.fromEntries(RECHTE.filter(r => r[2]).map(r => [r[0], [''].concat(r[2].map(x => x[0]))]));
const ALLES = { kassieren: true, plan: true, bons: true, nachrichten: true, einladen: true, vergeben: true, auswertung: true };
/* Rollen sind Vorlagen (wie auf der Schnittstelle) */
const VORLAGEN = {
  Helfer: { kassieren: true },
  Standleitung: { kassieren: true, plan: true, bons: true, nachrichten: true, einladen: true, vergeben: true, produkte: 'vorschlagen' },
  Marktleitung: Object.assign({}, ALLES, { produkte: 'vorschlagen', stand: 'alle', markt: 'neu' }),
  Admin: Object.assign({}, ALLES, { admin: true, produkte: 'verwalten', stand: 'alle', markt: 'alle' })
};
/* a enthält höchstens die Rechte von b */
const rechteTeil = (a, b) => RECHTE.every(([k]) => (STUFEN[k] ? STUFEN[k].indexOf(a[k] || '') <= STUFEN[k].indexOf(b[k] || '') : !a[k] || b[k]));

/* ---------- Hilfen ---------- */
function uid() {
  try {
    return crypto.randomUUID();
  } catch (e) {
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }
}
const eur = c => (c / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const fmtTime = iso => new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const fmtClock = iso => new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const fmtDate = d => (d ? new Date(d + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }) : '');
/* Uhrzeit: weicht die Uhr des Handys von Google ab, gilt die Zeit von Google */
const jetzt = () => new Date(Date.now() + (Math.abs((S && S.uhr) || 0) > 120000 ? S.uhr : 0));
const today = () => jetzt().toLocaleDateString('sv-SE');
const nowMin = () => {
  const d = jetzt();
  return d.getHours() * 60 + d.getMinutes();
};
const toMin = hm => {
  const p = String(hm || '').split(':');
  return Number(p[0]) * 60 + Number(p[1] || 0);
};
const initials = n =>
  n
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();
function lsGet(k) {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch (e) {
    return null;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {
    console.warn('Speichern fehlgeschlagen', e);
  }
}

const idbOeffnen = name => {
  let dbp = null;
  const open = () =>
    dbp ||
    (dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open(name, 1);
        r.onupgradeneeded = () => r.result.createObjectStore('d');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) {
        rej(e);
      }
    }));
  return {
    put: (k, v) =>
      open()
        .then(
          db =>
            new Promise(res => {
              const t = db.transaction('d', 'readwrite');
              t.objectStore('d').put(v, k);
              t.oncomplete = res;
              t.onerror = res;
            })
        )
        .catch(() => {}),
    all: () =>
      open()
        .then(
          db =>
            new Promise(res => {
              const out = {};
              const c = db.transaction('d', 'readonly').objectStore('d').openCursor();
              c.onsuccess = () => {
                const cur = c.result;
                if (cur) {
                  out[cur.key] = cur.value;
                  cur.continue();
                } else res(out);
              };
              c.onerror = () => res(out);
            })
        )
        .catch(() => ({}))
  };
};
const IDB = idbOeffnen(PRE + 'dateien');
const IMG = {};

/* ---------- Zustand ---------- */
const defaultState = () => ({
  user: null,
  geraet_id: uid(),
  stand_id: null,
  bons: [],
  queue: [],
  fehlerlog: [],
  cart: {},
  nachtrag: null,
  korrektur: null,
  zugang: {},
  letzterAbgleich: null,
  letzterFehler: null,
  schrift: 1,
  kachel: 2,
  uhr: 0,
  installGezeigt: false,
  autoStand: null,
  rundgang: false
});
let S = Object.assign(defaultState(), lsGet(KEY_STATE) || {});
let D = lsGet(KEY_DATA);
// Datenbestand aus 2.x (anderes Format) nicht weiterverwenden, beim ersten Abgleich neu laden
if (D && !/^3\./.test(String(D.version || ''))) D = null;
let ui = {
  page: null,
  drawer: false,
  acc: null,
  overlay: null,
  animDone: null,
  toast: null,
  toastNew: false,
  busy: false,
  kat: 'Alle',
  q: '',
  payGiven: null,
  payParts: [],
  payInput: '',
  confirm: null,
  msg: null,
  loginMsg: null
};
let net = { syncing: false, ok: null, langsam: false };
const OV = {}; // Fenster über der Kasse (Warenkorb, Bezahlen, Info): { titel, body, footer, bind }
const P = {}; // Seiten: { titel, eltern, body, leiste, bind, open, form }

function save() {
  const alt = Date.now() - 3 * 864e5;
  S.bons = S.bons.slice(-300);
  S.fehlerlog = (S.fehlerlog || []).filter(f => new Date(f.zeit).getTime() > alt).slice(-30);
  lsSet(KEY_STATE, S);
}
function keepDevice() {
  return {
    geraet_id: S.geraet_id,
    queue: S.queue,
    fehlerlog: S.fehlerlog,
    letzterAbgleich: S.letzterAbgleich,
    schrift: S.schrift,
    kachel: S.kachel,
    ruhig: S.ruhig,
    ui: S.ui,
    lzAus: S.lzAus,
    uhr: S.uhr,
    installGezeigt: S.installGezeigt,
    rundgang: S.rundgang
  };
}

const E = () =>
  (D && D.einstellungen) || {
    schnellbetraege: [0.5, 1, 2, 5, 10, 20, 50],
    storno_anzahl: 2,
    abgleich_sekunden: 60,
    app_titel: 'Weihnachtsmarkt-Kasse',
    puffer_min: 30
  };
const KATS = () => (D && D.kategorien) || [];
const PRODS = () => (D && D.produkte) || [];
const STAENDE = () => (D && D.staende) || [];
const MAERKTE = () => (D && D.maerkte) || [];
const kat = name => KATS().find(k => k.kategorie === name) || { farbe: '#5E6A61', sortierung: 99 };
const stand = (id = S.stand_id) => STAENDE().find(s => s.stand_id === id);
const marktVon = st => st && MAERKTE().find(m => m.markt_id === st.markt_id);
const prod = pid => PRODS().find(p => p.produkt_id === pid);
const standName = id => {
  const s = stand(id);
  return s ? s.name : '';
};
const role = () => (S.user && S.user.rolle) || 'Helfer';
/* Eigene Rechte (Rolle als Vorlage, ggf. angepasst) */
const R = () => (S.user && S.user.rechte) || {};
const kann = k => !!R()[k];
const leitet = (sid = S.stand_id) => !!(sid && D && D.rechte && D.rechte.staende.includes(sid));
const eigeneHinweise = () => ((D && D.hinweise) || []).filter(h => !h.fremd);
const fremdeHinweise = () => ((D && D.hinweise) || []).filter(h => h.fremd);
const ungelesen = () => ((D && D.nachrichten) || []).filter(n => !n.gelesen);
const hinweisZahl = () => eigeneHinweise().length + ungelesen().length;
const meineProdukte = () => (S.user ? PRODS().filter(p => p.verantwortlich_id === S.user.benutzer_id) : []);
const darfStand = (sid = S.stand_id) => !!(sid && D && D.rechte && (D.rechte.stand_aendern || []).includes(sid));
const darfMarkt = mid => !!(mid && D && D.rechte && (D.rechte.markt_aendern || []).includes(mid));
const verantwortliche = (art, ref) => ((D && D.verantwortung) || {})[art + ':' + ref] || [];
const personName = id => {
  const p = ((D && D.personen) || []).find(x => x.benutzer_id === id);
  return p ? p.name : id === (S.user && S.user.benutzer_id) ? S.user.name : '';
};
const meineAufgaben = () => ((D && D.checklisten) || []).filter(c => c.zustaendig_id === (S.user && S.user.benutzer_id) && !c.erledigt);
const online = () => net.ok !== false;
const GRUPPEN_L = () => (D && D.gruppen) || [];
const gruppeName = id => (GRUPPEN_L().find(g => g.gruppe_id === id) || {}).name || '';
/* Eigene Schicht heute mit zugeordnetem Stand (für den Start an diesem Stand) */
function schichtJetzt() {
  const pf = E().puffer_min || 30,
    m = nowMin(),
    ich = S.user && S.user.benutzer_id;
  return ((D && D.schichten) || []).find(
    s => s.benutzer_id === ich && s.datum === today() && s.stand_id && (s.ganz || (m >= toMin(s.von) - pf && m <= toMin(s.bis) + pf))
  );
}
/* Kassieren: mit Recht an allen Ständen, an denen man heute eingeteilt ist (den ganzen Tag), oder als Leitung */
function eingeteilt(sid) {
  const ich = S.user && S.user.benutzer_id,
    m = (stand(sid) || {}).markt_id;
  // ohne zugeordneten Stand: an allen Ständen des Markts
  return ((D && D.schichten) || []).some(
    s => s.benutzer_id === ich && s.datum === today() && (s.stand_id ? s.stand_id === sid : (s.markt_id || (stand(s.stand_id) || {}).markt_id) === m)
  );
}
const darfKassieren = (sid = S.stand_id) =>
  !!sid && kann('kassieren') && ((S.zugang || {})[sid] === today() || eingeteilt(sid) || leitet(sid) || darfStand(sid));

function preis(p, st = stand()) {
  if (!p) return 0;
  if (st && kat(p.kategorie).preis_je_markt) {
    const x = (D.preise || []).find(r => r.markt_id === st.markt_id && r.produkt_id === p.produkt_id);
    if (x) return x.preis;
  }
  return p.preis;
}
function availOf(sid, pid) {
  for (let i = S.queue.length - 1; i >= 0; i--) {
    const q = S.queue[i];
    if (q.typ === 'Verfuegbarkeit' && q.data.stand_id === sid && q.data.produkt_id === pid) return q.data.status;
  }
  const v = ((D && D.verfuegbarkeit) || []).find(x => x.stand_id === sid && x.produkt_id === pid);
  return v ? v.status : 'verfuegbar';
}
/* Spende: vorhandenes Produkt „Spende“ mit freiem Betrag, nur über das Herz erreichbar; im Warenkorb unter SPENDE (Betrag in Cent) */
const SPENDE = '~spende';
const istSpende = p => !!p && /^\s*spende\s*$/i.test(p.name || '');
const spendeProd = () => PRODS().find(istSpende) || { produkt_id: 'SPENDE', name: 'Spende', kategorie: 'Spende', preis: 0 };
function sortimentFor(st) {
  if (!st) return [];
  return PRODS()
    .filter(p => !istSpende(p) && (st.kategorien === 'ALLE' || st.kategorien.includes(p.kategorie)))
    .sort((a, b) => kat(a.kategorie).sortierung - kat(b.kategorie).sortierung || a.sortierung - b.sortierung);
}
/* Zeiten legt der Markt fest; sie gelten für alle seine Stände */
const marktZeiten = mid => (MAERKTE().find(m => m.markt_id === mid) || {}).zeiten || [];
function inMarktzeit(st, d = new Date()) {
  const tag = d.toLocaleDateString('sv-SE'),
    m = d.getHours() * 60 + d.getMinutes(),
    pf = E().puffer_min || 30;
  return (st ? marktZeiten(st.markt_id) : []).some(z => z.datum === tag && m >= toMin(z.von) - pf && m <= toMin(z.bis) + pf);
}
function cartLines() {
  const l = Object.entries(S.cart)
    .filter(([pid, q]) => pid !== SPENDE && q > 0 && prod(pid))
    .map(([pid, menge]) => {
      const p = prod(pid);
      const e = preis(p);
      return { p, menge, einzel: e, summe: e * menge };
    });
  const sp = S.cart[SPENDE];
  if (sp > 0) l.push({ p: spendeProd(), menge: 1, einzel: sp, summe: sp, spende: true });
  return l;
}
const cartTotal = () => cartLines().reduce((a, l) => a + l.summe, 0);
const cartCount = () => cartLines().reduce((a, l) => a + l.menge, 0);
const imgUrl = (ordner, name) => {
  const x = IMG[ordner + ':' + name];
  return x ? x.url : (DEMO && window.KASSE_DEMO && window.KASSE_DEMO.bilder[name]) || '';
};

/* ---------- Schnittstelle ---------- */
function uhrPruefen(r, t0) {
  if (!r || !r.zeit) return;
  const t1 = Date.now(),
    server = new Date(r.zeit).getTime();
  if (isNaN(server) || t1 - t0 > 8000) return;
  S.uhr = Math.round(server - (t0 + t1) / 2);
}
async function api(params, post) {
  const p = Object.assign({ benutzer_id: S.user ? S.user.benutzer_id : '', geraet_id: S.geraet_id }, params);
  const t0 = Date.now();
  if (DEMO) {
    await new Promise(r => setTimeout(r, window.DEMO_LATENZ || 150));
    if (window.DEMO_NETZ === false) {
      net.ok = false;
      throw new TypeError('offline');
    }
    net.ok = true;
    net.langsam = false;
    const r = window.DEMO_SERVER.call(p, post);
    uhrPruefen(r, t0);
    return r;
  }
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 60000);
  try {
    let res;
    if (post)
      res = await fetch(API, {
        method: 'POST',
        body: JSON.stringify(p),
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        signal: ctl.signal,
        redirect: 'follow'
      });
    else res = await fetch(API + (API.includes('?') ? '&' : '?') + new URLSearchParams(p).toString(), { signal: ctl.signal, redirect: 'follow' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = await res.text();
    let j;
    try {
      j = JSON.parse(text);
    } catch (e) {
      throw new Error('Antwort der Schnittstelle unlesbar');
    }
    net.ok = true;
    net.langsam = false;
    uhrPruefen(j, t0);
    return j;
  } catch (e) {
    if (navigator.onLine === false || e instanceof TypeError) net.ok = false;
    else if (e.name === 'AbortError' || /HTTP/.test(e.message)) net.langsam = true;
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
/* Diese Aufrufe tragen eine Kennung: nach einer Zeitüberschreitung führt der Server sie nicht doppelt aus */
const EINMALIG = [
  'code_erzeugen',
  'einladung_erstellen',
  'nachricht_senden',
  'produkt_speichern',
  'stand_speichern',
  'markt_speichern',
  'benutzer_umbenennen'
];
const anfragen = {};
async function call(params, post) {
  const k = EINMALIG.includes(params.aktion) ? params.aktion : null;
  if (k) params = Object.assign({ anfrage_id: (anfragen[k] = anfragen[k] || uid()) }, params);
  try {
    const r = await api(params, post);
    if (k) delete anfragen[k];
    if (!r.ok) toast(esc(r.fehler === 'NICHT_ANGEMELDET' ? 'Bitte neu anmelden' : r.fehler));
    return r;
  } catch (e) {
    toast(esc(netzFehler(e)));
    return { ok: false };
  }
}
/* Kein Netz oder Schnittstelle zu langsam bzw. gestört */
const netzFehler = e =>
  net.ok === false ? 'Kein Netz' : e.name === 'AbortError' || /HTTP/.test(e.message) ? 'Schnittstelle antwortet nicht' : e.message;
/* fn ausführen, sobald alles aus der Warteschlange übertragen ist */
function nachAbgleich(fn, n = 0) {
  if (!net.syncing && !S.queue.length) return fn();
  if (n > 150) return;
  if (!net.syncing && S.queue.length && n % 10 === 0) sync();
  setTimeout(() => nachAbgleich(fn, n + 1), 400);
}

/* Knopf sperren, solange eine Anfrage läuft: kein doppeltes Auslösen */
async function tue(btn, fn) {
  if (!btn || btn.dataset.busy) return;
  btn.dataset.busy = '1';
  btn.classList.add('busy');
  btn.disabled = true;
  try {
    await fn();
  } finally {
    if (btn.isConnected) {
      delete btn.dataset.busy;
      btn.classList.remove('busy');
      btn.disabled = false;
    }
  }
}

/* Warteschlange: alles, was nicht auf die Antwort warten muss, wirkt sofort und wird im Hintergrund übertragen */
function enqueue(typ, data) {
  const en = { id: uid(), typ, data, benutzer_id: S.user ? S.user.benutzer_id : '', t: Date.now() };
  S.queue.push(en);
  lokal(en);
  save();
  clearTimeout(enqueue.t);
  enqueue.t = setTimeout(sync, 400);
}
const aktion = (name, data) => enqueue('Aktion', Object.assign({ aktion: name }, data));
/* Was ein Eintrag der Warteschlange betrifft (für „Nicht übernommen“), z. B. „Verantwortung Mandelhütte (WM Test), zweite Person“ */
function eintragText(q) {
  if (!q) return '';
  const d = q.data || {},
    st = id => {
      const s = stand(id),
        m = s && marktVon(s);
      return s ? s.name + (m ? ' (' + m.name + ')' : '') : '';
    },
    mk = id => (MAERKTE().find(m => m.markt_id === id) || {}).name || '';
  if (q.typ === 'Bon') return 'Bon ' + eur(d.summe) + (st(d.stand_id) ? ' · ' + st(d.stand_id) : '');
  if (q.typ === 'Storno') return 'Storno';
  if (q.typ === 'Verfuegbarkeit') return ((prod(d.produkt_id) || {}).name || 'Produkt') + ' · ' + st(d.stand_id);
  if (q.typ === 'Rueckmeldung') return 'Rückmeldung';
  const VW = { teilen: 'zweite Person', abgeben: 'abgeben', zuruecktreten: 'zurücktreten', entfernen: 'entfernen' };
  const n = {
    verantwortung: () =>
      'Verantwortung ' +
      (d.art === 'markt' ? mk(d.ref_id) : st(d.ref_id)) +
      (VW[d.modus] ? ', ' + VW[d.modus] : '') +
      (d.ziel_id && personName(d.ziel_id) ? ' (' + personName(d.ziel_id) + ')' : ''),
    produkt_speichern: () => 'Produkt ' + ((d.produkt || {}).name || ''),
    stand_speichern: () => 'Stand ' + ((d.stand || {}).name || ''),
    preis_speichern: () => 'Preis ' + ((prod(d.produkt_id) || {}).name || ''),
    schicht_speichern: () => 'Schicht',
    schicht_loeschen: () => 'Schicht löschen',
    checkpunkt_speichern: () => 'Aufgabe',
    checkpunkt_haken: () => 'Aufgabe abhaken',
    checkpunkt_loeschen: () => 'Aufgabe löschen',
    benutzer_aendern: () => 'Rechte ' + (personName(d.ziel_id) || ''),
    figur_setzen: () => 'Werkstatt ' + (personName(d.ziel_id) || ''),
    nachricht_senden: () => 'Nachricht',
    hinweis_aktion: () => 'Nachricht bestätigen',
    rueckmeldung_status: () => 'Rückmeldung'
  }[d.aktion];
  return n ? n().trim() : '';
}

/* Wirkung einer Aktion sofort auf die lokalen Daten anwenden */
function lokal(en) {
  if (!D || en.typ !== 'Aktion') return;
  const d = en.data;
  if (d.aktion === 'schicht_speichern') {
    // wie auf der Schnittstelle: ein Eintrag je Person, Markt und Tag
    const s = d.schicht,
      l = D.schichten || (D.schichten = []);
    const bid = s.benutzer_id === undefined ? S.user.benutzer_id : s.benutzer_id;
    const mid = s.markt_id || (stand(s.stand_id) || {}).markt_id;
    const name = bid ? personName(bid) || S.user.name : s.platzhalter;
    const i = l.findIndex(
      x =>
        x.schicht_id === s.schicht_id ||
        ((x.markt_id || (stand(x.stand_id) || {}).markt_id) === mid &&
          x.datum === s.datum &&
          (bid ? x.benutzer_id === bid : !x.benutzer_id && x.name === name))
    );
    const alt = i >= 0 ? l[i] : {};
    const neu = Object.assign({}, alt, s, {
      schicht_id: alt.schicht_id || s.schicht_id,
      markt_id: mid,
      benutzer_id: bid,
      stand_id: s.stand_id !== undefined ? s.stand_id : alt.stand_id || '',
      ganz: s.ganz !== false,
      von: s.ganz !== false ? '' : s.von,
      bis: s.ganz !== false ? '' : s.bis,
      name,
      platzhalter: !bid,
      lokal: true
    });
    if (i >= 0) l[i] = neu;
    else l.push(neu);
  } else if (d.aktion === 'schicht_loeschen') {
    D.schichten = (D.schichten || []).filter(x => x.schicht_id !== d.schicht_id);
  } else if (d.aktion === 'nachricht_gelesen') {
    (D.nachrichten || []).forEach(n => {
      if (d.id === 'alle' || n.id === d.id) n.gelesen = true;
    });
  } else if (d.aktion === 'checkpunkt_speichern') {
    const p = d.punkt,
      l = D.checklisten || (D.checklisten = []);
    const i = l.findIndex(x => x.punkt_id === p.punkt_id);
    const neu = Object.assign({ erledigt: false, sortierung: (l.length + 1) * 10 }, i >= 0 ? l[i] : {}, p, {
      zustaendig: p.zustaendig_id ? personName(p.zustaendig_id) : p.platzhalter || '',
      platzhalter: !p.zustaendig_id && !!p.platzhalter
    });
    if (i >= 0) l[i] = neu;
    else l.push(neu);
  } else if (d.aktion === 'checkpunkt_loeschen') {
    D.checklisten = (D.checklisten || []).filter(x => x.punkt_id !== d.punkt_id);
  } else if (d.aktion === 'checkpunkt_haken') {
    const c = (D.checklisten || []).find(x => x.punkt_id === d.punkt_id);
    if (c) {
      c.erledigt = d.erledigt;
      c.erledigt_von = S.user.name;
    }
  } else if (d.aktion === 'hinweis_aktion') {
    D.hinweise = (D.hinweise || []).filter(h => !(h.typ === d.typ && h.id === d.id));
    if (d.typ === 'schicht' || d.typ === 'verknuepfung') {
      const s = (D.schichten || []).find(x => x.schicht_id === d.id);
      if (s && d.aktion2 === 'ja' && s.ersetzt) {
        const alt = s.ersetzt;
        s.ersetzt = '';
        D.schichten = D.schichten.filter(x => x.schicht_id !== alt);
      }
      if (s) {
        if (d.aktion2 === 'ja') s.status = 'geplant';
        else if (d.typ === 'schicht') s.status = 'abgelehnt';
        else {
          s.status = 'geplant';
          s.benutzer_id = '';
          s.platzhalter = true;
        }
      }
    }
    if (d.typ === 'ausverkauft' && d.aktion2 === 'nein') {
      const [sid, pid] = d.id.split('|');
      D.verfuegbarkeit = (D.verfuegbarkeit || []).filter(v => !(v.stand_id === sid && v.produkt_id === pid));
    }
  }
}
async function sync() {
  clearTimeout(sync.nochmal);
  if (net.syncing) {
    net.again = true;
    return;
  }
  if (!S.user && !S.queue.length) return;
  const angemeldet = S.user && S.user.status === 'aktiv';
  net.syncing = true;
  paintChip();
  if (S.user && !D) render();
  let changed = false,
    vNachSync = null;
  try {
    let stamm = null;
    while (S.queue.length) {
      const batch = S.queue.slice(0, batch1(S.queue));
      // letzte Übertragung: neue Daten gleich mitbringen lassen
      const letzte = batch.length === S.queue.length && S.user && angemeldet;
      const r = await api(
        Object.assign(
          { aktion: 'sync', eintraege: batch },
          letzte ? { mit_stamm: true, stamm_v: D ? D.v || '' : '', stamm_hash: D ? D.hash || '' : '' } : {}
        ),
        true
      );
      if (!r.ok) throw new Error(r.fehler || 'Abgleich abgelehnt');
      vNachSync = r.v || null;
      stamm = r.stamm || null;
      const done = new Set(r.erledigt || []);
      (r.fehler || []).forEach(f => {
        done.add(f.id);
        changed = true;
        const was = eintragText(S.queue.find(q => q.id === f.id));
        S.fehlerlog.push({ zeit: new Date().toISOString(), typ: f.typ, was, fehler: f.fehler });
        toast('Nicht gespeichert: ' + esc((was ? was + ': ' : '') + f.fehler));
      });
      // Bestätigtes bis zum nächsten Stammdaten-Abruf behalten, sonst springt die Anzeige kurz zurück
      S.queue
        .filter(q => done.has(q.id) && q.typ === 'Verfuegbarkeit' && D)
        .forEach(q => {
          const l = D.verfuegbarkeit || (D.verfuegbarkeit = []),
            x = l.find(v => v.stand_id === q.data.stand_id && v.produkt_id === q.data.produkt_id);
          if (x) x.status = q.data.status;
          else l.push({ stand_id: q.data.stand_id, produkt_id: q.data.produkt_id, status: q.data.status });
        });
      S.queue = S.queue.filter(q => !done.has(q.id));
      save();
      if (!done.size) break;
    }
    if (!S.user) return;
    if (S.queue.length) throw new Error('Übertragung unvollständig');
    if (stamm && (stamm.ok || stamm.abgemeldet)) {
      net.stammZeit = Date.now();
      const vorher = JSON.stringify([D, S.user, S.zugang]);
      applyStamm(stamm);
      changed = changed || vorher !== JSON.stringify([D, S.user, S.zugang]);
      S.letzterAbgleich = new Date().toISOString();
      S.letzterFehler = null;
      save();
      loadImages();
      return;
    }
    // Nur Bons übertragen und nichts Neues: Stammdaten nicht erneut holen
    if (vNachSync && D && D.v === vNachSync && angemeldet && Date.now() - (net.stammZeit || 0) < 300000) {
      S.letzterAbgleich = new Date().toISOString();
      S.letzterFehler = null;
      save();
      return;
    }
    const st = await api({ aktion: 'stammdaten', hash: angemeldet && D ? D.hash || '' : '', v: angemeldet && D ? D.v || '' : '' });
    net.stammZeit = Date.now();
    const vorher = JSON.stringify([D, S.user, S.zugang]);
    applyStamm(st);
    changed = changed || vorher !== JSON.stringify([D, S.user, S.zugang]);
    S.letzterAbgleich = new Date().toISOString();
    S.letzterFehler = null;
    save();
    loadImages();
  } catch (e) {
    S.letzterFehler = e.name === 'AbortError' ? 'Schnittstelle antwortet nicht (Zeitüberschreitung)' : String(e.message || e);
    save();
    // nach einem Fehler bald erneut versuchen, nicht erst beim nächsten Takt
    clearTimeout(sync.nochmal);
    sync.nochmal = setTimeout(() => {
      if (!document.hidden) sync();
    }, 10000);
  } finally {
    net.syncing = false;
    softRender(changed || !D);
    if (net.again) {
      net.again = false;
      setTimeout(sync, 50);
    }
  }
}

function applyStamm(st) {
  if (!st.ok) {
    if (st.abgemeldet || st.fehler === 'NICHT_ANGEMELDET') {
      ui.loginMsg = 'Auf einem anderen Gerät angemeldet.';
      S = Object.assign(defaultState(), keepDevice());
      D = null;
      ui.page = null;
      ui.drawer = false;
      ui.overlay = null;
    } else throw new Error(st.fehler);
    return;
  }
  if (!st.version || !/^3\./.test(String(st.version))) throw new Error('Schnittstelle ist noch Version ' + (st.version || '1.x'));
  if (st.benutzer)
    Object.assign(S.user, {
      rolle: st.benutzer.rolle,
      rechte: st.benutzer.rechte || {},
      angepasst: !!st.benutzer.angepasst,
      status: st.benutzer.status,
      name: st.benutzer.name,
      gruppe_id: st.benutzer.gruppe_id || ''
    });
  if (!st.benutzer || st.benutzer.status !== 'aktiv') return;
  if (st.gleich && D) {
    D.v = st.v;
    autoStand();
    return;
  } // nichts geändert
  if (!(st.unveraendert && D)) {
    D = {
      einstellungen: st.einstellungen,
      kategorien: st.kategorien,
      produkte: st.produkte,
      maerkte: st.maerkte,
      staende: st.staende,
      preise: st.preise,
      verfuegbarkeit: st.verfuegbarkeit,
      gruppen: st.gruppen || [],
      hash: st.hash
    };
  }
  Object.assign(D, {
    version: st.version,
    v: st.v || '',
    rechte: st.rechte,
    hinweise: st.hinweise || [],
    nachrichten: st.nachrichten || [],
    schichten: st.schichten || [],
    personen: st.personen || [],
    checklisten: st.checklisten || [],
    verantwortung: st.verantwortung || {},
    vorlagen: st.vorlagen || []
  });
  S.queue.forEach(lokal);
  lsSet(KEY_DATA, D);
  S.zugang = st.zugang || {};
  if (S.stand_id && !stand()) S.stand_id = null;
  autoStand();
}
/* Wer gerade eine Schicht hat, landet am Stand dieser Schicht */
function autoStand() {
  const s = schichtJetzt();
  if (!s || S.autoStand === s.schicht_id || !stand(s.stand_id)) return;
  S.autoStand = s.schicht_id;
  if (S.stand_id === s.stand_id || cartCount() || S.nachtrag || ui.page || ui.overlay) return;
  S.stand_id = s.stand_id;
  S.cart = {};
  ui.kat = 'Alle';
  ui.q = '';
  setTimeout(() => toast('Deine Schicht: ' + esc(standName(s.stand_id))), 50);
}
/* Fotos machen Einträge groß: dann weniger je Übertragung */
function batch1(q) {
  let n = 0,
    g = 0;
  for (const e of q) {
    const b = e.data && e.data.bild;
    g += typeof b === 'string' ? b.length : b && b.data ? b.data.length : 300;
    n++;
    if (n >= 40 || g > 2500000) break;
  }
  return Math.max(1, n);
}

async function loadImages() {
  if (DEMO || !D || loadImages.running) return;
  loadImages.running = true;
  try {
    const want = { bilder: new Map(), info: new Map() };
    const liste = ui.service ? serviceProdukte() : S.stand_id ? sortimentFor(stand()) : [];
    const fehlt = (k, t) => !IMG[k] || (t && IMG[k].t !== t);
    liste.forEach(p => {
      if (p.bild && fehlt('bilder:' + p.bild, p.bild_t)) want.bilder.set(p.bild, p.bild_t);
      (p.info || []).forEach(i => {
        if (i.typ === 'bild' && fehlt('info:' + i.name, i.t)) want.info.set(i.name, i.t);
      });
    });
    for (const ordner of ['bilder', 'info']) {
      const names = [...want[ordner].keys()];
      for (let i = 0; i < names.length; i += 8) {
        const r = await api({ aktion: 'dateien', ordner, namen: names.slice(i, i + 8).join('|') });
        if (!r.ok) break;
        let neu = 0;
        for (const [n, f] of Object.entries(r.dateien || {})) {
          if (!f.data) continue;
          const v = { t: f.t, url: 'data:' + f.mime + ';base64,' + f.data };
          IMG[ordner + ':' + n] = v;
          IDB.put(ordner + ':' + n, v);
          neu++;
        }
        if (neu) softRender(true);
      }
    }
  } catch (e) {
    /* später erneut */
  } finally {
    loadImages.running = false;
  }
}

/* Einzelne Bilder nachladen, z. B. für Vorschläge (nur im Speicher) */
async function bilderHolen(namen) {
  const n = [...new Set(namen.filter(x => x && !IMG['bilder:' + x]))].slice(0, 8);
  if (!n.length || DEMO) return;
  try {
    const r = await api({ aktion: 'dateien', ordner: 'bilder', namen: n.join('|') });
    Object.entries((r && r.dateien) || {}).forEach(([k, f]) => {
      if (f.data) IMG['bilder:' + k] = { t: f.t, url: 'data:' + f.mime + ';base64,' + f.data };
    });
    softRender(true);
  } catch (e) {}
}

/* ---------- Symbole ---------- */
const svg = (d, w = 2) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>', 2.2),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.4),
  netz: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="15" width="3.6" height="5" rx="1"/><rect x="8.5" y="11" width="3.6" height="9" rx="1"/><rect x="14" y="7" width="3.6" height="13" rx="1"/><rect x="19.5" y="3" width="3.6" height="17" rx="1" opacity=".55"/></svg>',
  netzAus:
    '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="15" width="3.6" height="5" rx="1"/><rect x="8.5" y="11" width="3.6" height="9" rx="1" opacity=".35"/><rect x="14" y="7" width="3.6" height="13" rx="1" opacity=".35"/><path d="M15 3l7 7M22 3l-7 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 2.2),
  bell: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  cart: svg('<path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>'),
  receipt: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
  chat: svg('<path d="M4 5h16v11H9l-5 4z"/>'),
  box: svg('<path d="m3 7 9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 2.2),
  herz: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  chart: svg('<path d="M5 20V10M12 20V4M19 20v-7"/>', 2.2),
  pin: svg('<path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
  users: svg(
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.6 3.5 5.2"/>'
  ),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6.5 8-6.5s7 2.5 8 6.5"/>'),
  cal: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  list: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', 2.2),
  tag: svg('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>'),
  key: svg('<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>'),
  eye: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  send: svg('<path d="M3 11 21 3l-8 18-2-8z"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  euro: svg('<path d="M17 6a7 7 0 1 0 0 12M4 10h9M4 14h9"/>'),
  check: svg('<path d="m5 12 5 5 9-10"/>', 2.4),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>', 2.2),
  play: svg('<path d="M7 5v14l12-7z"/>'),
  tool: svg('<path d="M14 6a4 4 0 0 0 5 5l-9 9-3-3 9-9a4 4 0 0 0-2-2z"/>'),
  out: svg('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>'),
  back: svg('<path d="m15 5-7 7 7 7"/>', 2.4),
  down: svg('<path d="m6 9 6 6 6-6"/>', 2.4),
  sync: svg('<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M4 4v4h4M20 20v-4h-4"/>'),
  gear: svg(
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    1.6
  )
};

/* ---------- Rahmen ---------- */
const app = document.getElementById('app');
const ladeHtml = '<div class="skelett" aria-label="Lädt"><span></span><span></span><span></span></div>';
const spinHtml = '<p class="center"><span class="spin"></span></p>';
const listeLeer = t => `<p class="empty">${esc(t)}</p>`;

/* Verbindungsanzeige: Balken wie beim Handyempfang, Zahl = noch nicht übertragene Einträge */
function chipHtml() {
  const n = S.queue.length,
    off = !online();
  const langsam = !off && net.langsam;
  const label = off
    ? 'Offline' + (n ? ', ' + n + ' wartend' : '')
    : langsam
      ? 'Schnittstelle antwortet nicht' + (n ? ', ' + n + ' wartend' : '')
      : n
        ? n + ' werden übertragen'
        : 'Verbunden, alles übertragen';
  if (modern())
    return `<button class="lznetz${off ? ' off' : n || langsam ? ' wait' : ''}${net.syncing ? ' busy' : ''}" id="chip" data-go="abgleich" aria-label="${label}"><i></i>${off ? 'Offline' : langsam ? 'Langsam' : n ? n + ' wartend' : 'Online'}</button>`;
  return `<button class="netz${off ? ' off' : n || langsam ? ' wait' : ''}${net.syncing ? ' busy' : ''}" id="chip" data-go="abgleich" aria-label="${label}" title="${label}">${off ? I.netzAus : I.netz}${n ? `<span class="nz num">${n}</span>` : ''}</button>`;
}
function paintChip() {
  const c = document.getElementById('chip');
  if (!c) return;
  c.outerHTML = chipHtml();
  const n = document.getElementById('chip');
  if (n) n.addEventListener('click', () => go('abgleich'));
}
function softRender(changed) {
  const ae = document.activeElement;
  const tippt = ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && ae.id !== 'c-in' && ae.id !== 'q';
  const form = (ui.page && P[ui.page] && P[ui.page].form) || (ui.overlay && OV[ui.overlay] && OV[ui.overlay].form);
  if (!changed || tippt || form) return paintChip();
  render();
}

const dock = () => window.innerWidth >= 900;
/* Seiten, die wie Überlagerungen wirken: danach bleibt die Kasse, wie sie war */
const UEBERLAGERT = ['hinweise', 'abgleich', 'rundschreiben', 'feedback'];
function leistenFarbe(f) {
  const m = document.querySelector('meta[name="theme-color"]');
  if (m && m.content !== f) m.content = f;
}
function render() {
  save();
  const lz = modern();
  const gedockt = !lz && !!(S.user && D && S.user.status === 'aktiv' && dock());
  const lzk = lz ? ' ui-modern' + lzFxKlassen() + (ui.page && LZ.indexOf(ui.page) > 0 ? ' lzvoll' : '') : '';
  app.className = 'schrift-' + (S.schrift || 1) + ' kachel-' + (S.kachel || 2) + (gedockt ? ' dock' : '') + (S.ruhig ? ' ruhig' : '') + lzk;
  document.body.classList.toggle('lzbody', lz);
  leistenFarbe(lz ? '#0C1628' : '#1F6E24');
  if (VORSCHAU && !uebungDaten().rolle) return renderVorschauStart();
  const t = einladungToken();
  if (t && !S.user) return renderRegistrierung(t);
  if (!S.user) return renderStart();
  if (S.user.status === 'gesperrt') return renderInfo('Zugang gesperrt');
  if (!D) return renderErsteDaten();
  if (
    GRUPPEN_L().length &&
    !S.user.gruppe_id &&
    !(kann('admin') && ['einstellungen', 'personen', 'maerkte', 'staendeedit', 'marktedit'].includes(ui.page))
  )
    return renderGruppeWaehlen();
  if (S.stand_id && !stand()) S.stand_id = null;
  if (ui.page && (!P[ui.page] || (P[ui.page].stand && !S.stand_id))) ui.page = null;
  if (gedockt) ui.drawer = false;

  const keep = sel => {
    const el = app.querySelector(sel);
    return el ? [el.scrollTop, el.scrollLeft] : null;
  };
  const pos = {
    gw: keep('#gw'),
    chips: keep('.filters .chips'),
    pb: keep('#pb'),
    page: render.page,
    dr: keep('.drawer .dbody'),
    sb: keep('.sheet .body'),
    ov: render.ov
  };
  // Kasse nach einem anderen Menü (nicht nach Nachrichten/Abgleich): ganz oben, ohne Kategorie/Suche; der Warenkorb bleibt
  if (ui.page ? !UEBERLAGERT.includes(ui.page) : ui.service) ui.kasseNeu = true;
  else if (!ui.page && ui.kasseNeu) {
    ui.kasseNeu = false;
    ui.kat = 'Alle';
    ui.q = '';
    ui.lzKlein = false;
    render.gw = null;
    pos.gw = pos.chips = null;
  }
  // Kassenliste: Position merken, auch über Unterseiten hinweg (z. B. Produkt bearbeiten)
  if (pos.gw) render.gw = { pos: pos.gw, stand: S.stand_id, service: !!ui.service, kat: ui.kat };
  else if (render.gw && render.gw.stand === S.stand_id && render.gw.service === !!ui.service && render.gw.kat === ui.kat) pos.gw = render.gw.pos;

  let main, bindMain;
  if (ui.page) {
    [main, bindMain] = seite(ui.page);
    render.svc = false;
  } else if (!S.stand_id && !ui.service) {
    [main, bindMain] = seite('staende');
  } else {
    [main, bindMain] = kasse();
  }

  const st = stand(),
    m = marktVon(st);
  const abw = Math.abs(S.uhr || 0) > 300000 ? Math.round(Math.abs(S.uhr) / 60000) : 0;
  const kopf = lz
    ? lzKopf()
    : `<header class="top">
      <button class="logo" data-home aria-label="Zur Kasse"><img src="icon-192.png" alt=""></button>
      <button class="where" data-ort aria-label="${esc(ortZiel()[1])}">
        <small>${esc(m ? m.name : S.user.name)}</small><span>${esc(st ? st.name : 'Stand wählen')}</span></button>
      ${chipHtml()}
      <button class="iconbtn bellbtn${hinweisZahl() ? ' neu' : ''}" data-go="hinweise" aria-label="${hinweisZahl() ? hinweisZahl() + ' neue Nachrichten' : 'Nachrichten'}">${I.bell}${hinweisZahl() ? `<span class="badge">${hinweisZahl()}</span>` : ''}${fremdeHinweise().length ? `<span class="badge grau">${fremdeHinweise().length}</span>` : ''}</button>
      <button class="iconbtn profbtn${ui.page === 'profil' ? ' auf' : ''}" data-go="profil" aria-label="Persönlich">${esc(initials(S.user.name) || '?')}</button>
      ${gedockt ? '' : `<button class="iconbtn${ui.drawer ? ' auf' : ''}" data-burger aria-label="${ui.drawer ? 'Menü schließen' : 'Menü'}" aria-expanded="${ui.drawer}">${ui.drawer ? I.x : I.menu}</button>`}
    </header>`;
  app.innerHTML = `${kopf}
    ${uebungBand()}
    ${frLeiste()}
    ${abw ? `<div class="banner warn">Uhrzeit am Handy weicht ${abw} Min. ab</div>` : ''}
    ${main}
    ${!lz && (ui.drawer || gedockt) ? drawerHtml(gedockt) : ''}`;
  if (!ui.drawer) ui.drawerShown = false;
  bindMain(app);
  bindUebungBand(app);
  bindFrLeiste(app);
  if (lz) lzBind(app);
  else {
    app.querySelector('[data-home]').addEventListener('click', () => verlassen(home));
    app.querySelector('[data-ort]').addEventListener('click', () =>
      verlassen(() => {
        if (ui.page !== 'staende') ui.ortVon = ui.page;
        go(ortZiel()[0]);
      })
    );
    const bu = app.querySelector('[data-burger]');
    if (bu)
      bu.addEventListener('click', () => {
        ui.drawer = !ui.drawer;
        drawerUmschalten();
      });
    app.querySelectorAll('.top [data-go]').forEach(b => b.addEventListener('click', () => verlassen(() => go(b.dataset.go))));
    if (ui.drawer || gedockt) bindDrawer(gedockt);
  }
  renderSheet();
  rueckgeldFenster();
  if (ui.tour) tourZeichnen();
  if (ui.toast) app.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${ui.toast}</div>`); // Hinweis überlebt das Neuzeichnen
  const restore = (sel, v) => {
    const el = app.querySelector(sel);
    if (el && v) {
      el.scrollTop = v[0];
      el.scrollLeft = v[1];
    }
  };
  restore('#gw', pos.gw);
  restore('.filters .chips', pos.chips);
  restore('.drawer .dbody', pos.dr);
  if (pos.page === ui.page) restore('#pb', pos.pb);
  if (pos.ov === ui.overlay) restore('.sheet .body', pos.sb);
  render.page = ui.page;
  render.ov = ui.overlay;
  nachSpeichernPruefen();
  if (!S.installGezeigt && installMoeglich() && !ui.overlay && !ui.page) setTimeout(installHinweis, 800);
  else if (!S.rundgang && !ui.tour && !UEBUNG && !ui.overlay && !ui.page && app.querySelector('.grid .tile'))
    setTimeout(() => {
      if (!S.rundgang && !ui.page && !ui.overlay) tourStarten();
    }, 600);
}
/* Menü auf- und zuklappen, ohne die Seite neu aufzubauen (Eingaben bleiben erhalten) */
function drawerUmschalten() {
  const alt = app.querySelector('[data-dscrim]');
  if (alt) alt.remove();
  const bu = app.querySelector('[data-burger]');
  if (bu) {
    bu.classList.toggle('auf', ui.drawer);
    bu.innerHTML = ui.drawer ? I.x : I.menu;
    bu.setAttribute('aria-expanded', ui.drawer);
    bu.setAttribute('aria-label', ui.drawer ? 'Menü schließen' : 'Menü');
  }
  if (!ui.drawer) {
    ui.drawerShown = false;
    return;
  }
  app.insertAdjacentHTML('beforeend', drawerHtml(false));
  bindDrawer(false);
}

/* Tipp auf Markt/Stand oben: Stand wählen */
function ortZiel() {
  return ['staende', 'Stand wählen'];
}

/* Seite: Kopf mit Titel (und Zurück bei Unterseiten), Inhalt, feste Leiste unten */
function seite(name) {
  const p = P[name];
  const titel = typeof p.titel === 'function' ? p.titel() : p.titel;
  const eltern =
    (p.eltern && (typeof p.eltern === 'function' ? p.eltern() : p.eltern)) ||
    (modern() && ui.page === name && LZ.indexOf(name) < 1 ? lzZurueck(name) : null);
  const leiste = p.leiste ? p.leiste() : '';
  const html = `<section class="page${p.klasse ? ' ' + p.klasse : ''}${render.page !== name ? ' rein' : ''}" aria-label="${esc(titel)}">
      <div class="phead">${eltern ? `<button class="pback" data-back aria-label="Zurück">${I.back}</button>` : ''}<h1>${esc(titel)}</h1>${p.kopf ? p.kopf() : ''}</div>
      <div class="pbody" id="pb">${p.body()}</div>
      ${leiste ? `<div class="pbar">${leiste}</div>` : ''}
    </section>`;
  return [
    html,
    root => {
      const s = root.querySelector('.page');
      const b = s.querySelector('[data-back]');
      if (b)
        b.addEventListener('click', () =>
          verlassen(() => (eltern === 'kasse' ? home() : eltern === '~service' ? zurueckZuProdukten() : go(eltern, { zurueck: true })))
        );
      s.querySelectorAll('[data-go]').forEach(x => x.addEventListener('click', () => verlassen(() => go(x.dataset.go))));
      aenderungMerken(s, name);
      if (p.bind) p.bind(s);
    }
  ];
}

/* ---------- Ungespeicherte Änderungen: beim Verlassen nachfragen ---------- */
const SICHERN = '[data-spe], [data-x="spe"], [data-send]';
const KEINE_AENDERUNG = '[data-go], [data-back], [data-x="abbr"], [data-nav], [data-zoom], [data-x="del"], [data-del], [data-delfrage], [data-nein]';
function aenderungMerken(s, name) {
  if (ui.dirtyPage !== name) {
    ui.dirty = false;
    ui.dirtyPage = name;
  }
  const merke = e => {
    if (e.isTrusted === false) return;
    const t = e.target;
    if (t.closest && t.closest('[data-sofort]')) return; // wirkt sofort, kein Speichern nötig
    if (e.type === 'click') {
      const b = t.closest('button, [role="button"], label');
      if (!b || !b.closest('.pbody')) return;
      if (b.matches('[data-x="abbr"]')) {
        ui.dirty = false;
        return;
      }
      if (b.matches(SICHERN)) {
        ui.speichert = Date.now();
        return;
      }
      if (b.matches(KEINE_AENDERUNG)) return;
    }
    ui.dirty = true;
    ui.speichert = 0;
  };
  s.addEventListener('input', merke, true);
  s.addEventListener('change', merke, true);
  s.addEventListener('click', merke, true);
  const sb = s.querySelector('.pbar');
  if (sb)
    sb.addEventListener(
      'click',
      e => {
        if (e.target.closest(SICHERN)) ui.speichert = Date.now();
      },
      true
    );
}
const formAktiv = () => {
  const p = ui.page && P[ui.page];
  return !!(p && p.form && app.querySelector('.page ' + SICHERN.split(', ').join(', .page ')));
};
const ungespeichert = () => !!(ui.dirty && ui.dirtyPage === ui.page && formAktiv() && !(ui.speichert && Date.now() - ui.speichert < 30000));
function verlassen(fn) {
  if (!ungespeichert()) return fn();
  ui.ziel = fn;
  const alt = app.querySelector('[data-ungesp]');
  if (alt) alt.remove();
  if (ui.drawer && !dock()) {
    ui.drawer = false;
    drawerUmschalten();
  }
  app.insertAdjacentHTML(
    'beforeend',
    `<div class="scrim" data-ungesp><section class="sheet anim" role="dialog" aria-modal="true" aria-label="Änderungen speichern?">
    <header><h2>Änderungen speichern?</h2><button class="close" data-u="zu" aria-label="Schließen">×</button></header>
    <footer><button class="btn ghost" data-u="weg">Verwerfen</button><button class="btn" style="flex:1" data-u="ja">Speichern</button></footer></section></div>`
  );
  const r = app.querySelector('[data-ungesp]');
  const zu = () => r.remove();
  r.addEventListener('click', e => {
    if (e.target === r) zu();
  });
  r.querySelector('[data-u="zu"]').addEventListener('click', zu);
  r.querySelector('[data-u="weg"]').addEventListener('click', () => {
    zu();
    ui.dirty = false;
    const p = P[ui.page];
    if (p && p.verwerfen) p.verwerfen();
    const f = ui.ziel;
    ui.ziel = null;
    f();
  });
  r.querySelector('[data-u="ja"]').addEventListener('click', () => {
    zu();
    const b = app.querySelector('.page ' + SICHERN.split(', ').join(', .page '));
    if (!b) return;
    ui.nachSpeichern = { fn: ui.ziel, t: Date.now(), seite: ui.page };
    ui.ziel = null;
    b.click();
  });
}
/* Nach „Speichern“ im Rückfragefenster: weiter zum eigentlichen Ziel, sobald gespeichert ist */
function nachSpeichernPruefen() {
  const n = ui.nachSpeichern;
  if (!n) return;
  if (Date.now() - n.t > 20000) {
    ui.nachSpeichern = null;
    return;
  }
  if (ui.page === n.seite && formAktiv() && ui.dirty) return;
  ui.nachSpeichern = null;
  ui.dirty = false;
  setTimeout(n.fn, 0);
}
function gespeichert() {
  ui.dirty = false;
  nachSpeichernPruefen();
}

function go(name, data) {
  if (ui.nachSpeichern && ui.page === ui.nachSpeichern.seite && !OV[name]) {
    const f = ui.nachSpeichern.fn;
    ui.nachSpeichern = null;
    ui.dirty = false;
    return f();
  }
  ui.drawer = false;
  ui.confirm = null;
  if (OV[name]) {
    if (OV[name].open) OV[name].open(data);
    ui.overlay = name;
    return render();
  }
  if (!P[name]) return;
  if (P[name].stand && !S.stand_id) name = 'staende';
  if (name !== 'staende') ui.ortVon = null;
  ui.overlay = null;
  const vorher = ui.page;
  ui.page = name;
  if (vorher !== name) {
    ui.dirty = false;
    ui.dirtyPage = name;
  }
  const r = P[name].open ? P[name].open(data) : null;
  if (typeof r === 'string' && P[r] && r !== name) return go(r, data);
  if (vorher !== name) {
    try {
      history.pushState({ page: name }, '');
    } catch (e) {}
  }
  render();
  const pb = app.querySelector('#pb');
  if (pb && vorher !== name) pb.scrollTop = 0;
}
function home() {
  if (ui.nachSpeichern && ui.page === ui.nachSpeichern.seite) {
    const f = ui.nachSpeichern.fn;
    ui.nachSpeichern = null;
    ui.dirty = false;
    return f();
  }
  ui.drawer = false;
  ui.overlay = null;
  ui.confirm = null;
  ui.dirty = false;
  ui.service = null;
  ui.ortVon = null;
  if (ui.page) {
    ui.page = null;
    try {
      history.pushState({ page: null }, '');
    } catch (e) {}
  }
  render();
}

let toastTimer = null;
function toast(msg) {
  ui.toast = msg;
  const alt = app.querySelector('.toast');
  if (alt) alt.remove();
  app.insertAdjacentHTML('beforeend', `<div class="toast anim" role="status">${msg}</div>`);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    ui.toast = null;
    const t = app.querySelector('.toast');
    if (t) t.remove();
  }, 2800);
}

/* ---------- Seitenleiste ---------- */
function eintrag(name, ic, text, badge) {
  return `<button class="ditem${ui.page === name || (!ui.page && name === 'kasse') ? ' aktiv' : ''}" data-dgo="${name}"><span class="ic">${ic}</span><span>${esc(text)}</span>${badge ? `<span class="dbadge">${badge}</span>` : ''}</button>`;
}
/* Seitenleiste nach Inhalten: Kasse · Organisation (Stand, Markt, Märkte) · Personen & Rechte · Produkte.
   Was nur einen selbst betrifft, liegt im Profil (Name oben). Jeder Bereich erscheint nur mit den passenden Rechten. */
function gruppen() {
  const r = R(),
    sid = S.stand_id,
    l = leitet(sid),
    rr = (D && D.rechte) || {};
  const stand =
    sid && (l || darfStand(sid))
      ? [
          l && kann('bons') && ['standbons', I.receipt, 'Bons verwalten'],
          ['checkliste', I.list, 'Aufgabenliste'],
          ['standedit', I.edit, 'Stand einrichten']
        ].filter(Boolean)
      : [];
  const markt = [
    planMaerkte().length && ['plan', I.users, 'Personalplan'],
    (r.markt || r.stand || (rr.markt_aendern || []).length || (rr.stand_aendern || []).length) && ['staendeedit', I.pin, 'Stände bearbeiten'],
    kann('auswertung') && ['auswertung', I.chart, 'Auswertung']
  ].filter(Boolean);
  const verein = [
    darfMaerkte() && ['maerkte', I.cal, 'Märkte verwalten'],
    r.admin && ['rueckmeldungen', I.chat, 'Rückmeldungen verwalten'],
    r.admin && ['einstellungen', I.gear, 'Einstellungen']
  ].filter(Boolean);
  return [
    { items: [['kasse', I.cart, 'Kasse']] },
    {
      titel: 'Organisation',
      teile: [
        { titel: 'Stand', items: stand },
        { titel: 'Markt', items: markt },
        { titel: 'Märkte', items: verein }
      ].filter(t => t.items.length)
    },
    { items: [(kann('vergeben') || kann('einladen') || r.admin) && ['personen', I.users, 'Personen & Rechte']].filter(Boolean) },
    { items: [r.produkte && ['~produkte', I.tag, 'Produkte bearbeiten']].filter(Boolean) }
  ].filter(g => (g.teile ? g.teile.length : g.items.length));
}
function eintragX(i) {
  if (i[0] === '~produkte')
    return `<button class="ditem${ui.service === 'alle' && !ui.page ? ' aktiv' : ''}" data-produkte="alle"><span class="ic">${i[1]}</span><span>${esc(i[2])}</span></button>`;
  return eintrag(...i);
}
const rolleText = () => role() + (S.user && S.user.angepasst ? ' · angepasst' : '');
function drawerInhalt() {
  // Bereiche als getönte Kästen, Überschrift mit dem gerade Gewählten
  const st = stand(),
    wahl = { Stand: st && st.name, Markt: (marktVon(st) || {}).name, Märkte: S.user.gruppe_id && gruppeName(S.user.gruppe_id) },
    farbe = { Stand: 'gr', Markt: 'bl', Märkte: 'ge' };
  return `<button class="dhead" data-dgo="profil"><b>${esc(S.user.name)}</b><small>${esc(role())}</small></button>
    <div class="dbody">
      ${gruppen()
        .map((g, n, l) =>
          g.teile
            ? `<h4>${esc(g.titel)}</h4>${g.teile
                .map(
                  t =>
                    `<div class="dbox ${farbe[t.titel] || ''}"><div class="dsub"><b>${esc(t.titel)}</b>${wahl[t.titel] ? ' · ' + esc(wahl[t.titel]) : ''}</div><div class="dsec">${t.items.map(eintragX).join('')}</div></div>`
                )
                .join('')}`
            : `<div class="dsec${n && l[n - 1].teile ? ' strich' : ''}">${g.items.map(eintragX).join('')}</div>`
        )
        .join('')}
    <div class="dfoot">
      ${DEMO ? demoHtml() : ''}
      <p class="hint">Version ${APP_VERSION}</p>
    </div></div>`;
}
function drawerHtml(gedockt) {
  if (gedockt) return `<nav class="drawer docked" data-dnav aria-label="Menü">${drawerInhalt()}</nav>`;
  const anim = !ui.drawerShown;
  ui.drawerShown = true;
  return `<div class="dscrim${anim ? ' anim' : ''}" data-dscrim><nav class="drawer" data-dnav aria-label="Menü">${drawerInhalt()}</nav></div>`;
}
function bindDrawer(gedockt) {
  const nav = app.querySelector('[data-dnav]');
  const sc = app.querySelector('[data-dscrim]');
  if (sc && !sc.dataset.bound) {
    sc.dataset.bound = '1';
    sc.addEventListener('click', e => {
      if (e.target === sc) {
        ui.drawer = false;
        drawerUmschalten();
      }
    });
  }
  nav
    .querySelectorAll('[data-dgo]')
    .forEach(b => b.addEventListener('click', () => verlassen(() => (b.dataset.dgo === 'kasse' ? home() : go(b.dataset.dgo)))));
  nav.querySelectorAll('[data-produkte]').forEach(b => b.addEventListener('click', () => verlassen(() => produkteOeffnen(b.dataset.produkte))));
  if (DEMO) bindDemo(nav);
}
function confirmLogout() {
  return window.confirm(
    (S.queue.length ? S.queue.length + (S.queue.length === 1 ? ' Eintrag ist' : ' Einträge sind') + ' noch nicht übertragen. ' : '') + 'Abmelden?'
  );
}
function standWaehlen(id) {
  if (S.stand_id !== id) {
    S.cart = {};
    ui.kat = 'Alle';
    ui.q = '';
    ui.rueckgeld = null;
  }
  S.stand_id = id;
  ui.drawer = false;
  ui.service = null;
  ui.overlay = null;
  // über Stand oben gewechselt: zurück in den Menüpunkt, falls er am neuen Stand erlaubt ist
  const ziel = ui.ortVon;
  ui.ortVon = null;
  const st = stand();
  if (st) lzMarktSetzen(st.markt_id);
  ui.page = null;
  if (ziel && zurueckErlaubt(ziel)) go(ziel);
  else render();
  loadImages();
}
const STANDSEITEN = ['standbons', 'checkliste', 'standedit', 'plan', 'staendeedit', 'auswertung', 'maerkte'];
function zurueckErlaubt(name) {
  if (!P[name]) return false;
  if (!STANDSEITEN.includes(name)) return true;
  return gruppen().some(g => (g.teile ? g.teile.flatMap(t => t.items) : g.items).some(i => i[0] === name));
}
function demoHtml() {
  // Übung: Rollen bis zur eigenen; Vorschau: alle
  const bis = UEBUNG && !VORSCHAU ? ROLLEN.indexOf(uebungDaten().rolle) : ROLLEN.length - 1;
  const rollen = ROLLEN.filter((r, i) => i <= bis);
  if (UEBUNG)
    return rollen.length > 1
      ? `<div class="demo"><div class="row">Rolle<div class="seg">${rollen.map(r => `<button data-role="${r}" aria-pressed="${role() === r}">${r.replace('leitung', '-L.')}</button>`).join('')}</div></div></div>`
      : '';
  return `<div class="demo"><div class="row">Rolle<div class="seg">${rollen.map(r => `<button data-role="${r}" aria-pressed="${role() === r}">${r.replace('leitung', '-L.')}</button>`).join('')}</div></div>
    <div class="row">Netz<div class="seg"><button data-net="1" aria-pressed="${window.DEMO_NETZ !== false}">Online</button><button data-net="0" aria-pressed="${window.DEMO_NETZ === false}">Offline</button></div></div>
    <button class="btn ghost sm" data-dreset>Demo zurücksetzen</button></div>`;
}
function bindDemo(root) {
  root.querySelectorAll('[data-role]').forEach(b =>
    b.addEventListener('click', async () => {
      window.DEMO_SERVER.setRolle(S.user.benutzer_id, b.dataset.role);
      await sync();
      render();
    })
  );
  root.querySelectorAll('[data-net]').forEach(b =>
    b.addEventListener('click', () => {
      window.DEMO_NETZ = b.dataset.net === '1';
      if (window.DEMO_NETZ) net.ok = null;
      render();
      sync();
    })
  );
  const r = root.querySelector('[data-dreset]');
  if (r)
    r.addEventListener('click', () => {
      window.DEMO_SERVER.reset();
      localStorage.removeItem(KEY_STATE);
      lsSet(KEY_DATA, null);
      location.reload();
    });
}

/* ---------- Übungsmodus: echte Produkte, Übungsmarkt, alles nur auf diesem Gerät ---------- */
const UEB_KEYS = [PRE + 'ueb', PRE + 'ueb-stamm', PRE + 'ueb-sheet'];
function uebungDaten() {
  try {
    return JSON.parse(VORSCHAU ? localStorage.getItem(PRE + 'uebung') : sessionStorage.getItem('wmk-uebung')) || {};
  } catch (e) {
    return {};
  }
}
function uebungLeeren() {
  UEB_KEYS.forEach(k => {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  });
}
function uebungStarten() {
  if (!D || !S.user) return;
  const daten = { name: S.user.name, rolle: role(), produkte: PRODS(), kategorien: KATS() };
  try {
    sessionStorage.setItem('wmk-uebung', JSON.stringify(daten));
  } catch (e) {
    return toast('Übung nicht möglich');
  }
  uebungLeeren();
  location.href = location.pathname + '?uebung=1';
}
function uebungBeenden(neu) {
  uebungLeeren();
  if (neu) return location.reload();
  try {
    if (VORSCHAU) localStorage.removeItem(PRE + 'uebung');
    else sessionStorage.removeItem('wmk-uebung');
  } catch (e) {}
  location.href = location.pathname;
}
function uebungBand() {
  if (!UEBUNG) return '';
  return VORSCHAU
    ? `<div class="banner uebung"><span>Vorschau 3.1 · nichts wird gespeichert</span><button data-ueneu>Neu starten</button><button data-uende>Rolle</button></div>`
    : `<div class="banner uebung"><span>Übung · nichts wird gespeichert</span><button data-ueneu>Neu starten</button><button data-uende>Beenden</button></div>`;
}
function bindUebungBand(root) {
  const n = root.querySelector('[data-ueneu]');
  if (n) n.addEventListener('click', () => uebungBeenden(true));
  const e = root.querySelector('[data-uende]');
  if (e) e.addEventListener('click', () => uebungBeenden(false));
}
/* Vorschau: Rolle wählen; echte Produkte, wenn die App auf diesem Gerät schon benutzt wurde, sonst Beispieldaten */
function renderVorschauStart() {
  app.innerHTML = `<div class="screen"><div class="start login">${loginKopf()}
    <p class="info-msg">Vorschau 3.1 · nichts wird gespeichert</p>
    ${ROLLEN.map(r => `<button class="btn wide ghost" data-vr="${r}">${r}</button>`).join('')}</div></div>`;
  app.querySelectorAll('[data-vr]').forEach(b => b.addEventListener('click', () => vorschauStarten(b.dataset.vr)));
}
function vorschauStarten(rolle) {
  const live = lsGet('wmk-stamm-v2'),
    wer = (lsGet('wmk-v2') || {}).user;
  const q = live && Array.isArray(live.produkte) && live.produkte.length ? live : null;
  lsSet(PRE + 'uebung', {
    name: (wer && wer.name) || 'Ich',
    rolle,
    produkte: q ? q.produkte : [],
    kategorien: q ? q.kategorien : []
  });
  uebungLeeren();
  location.reload();
}

/* ---------- Rundgang: Schritt für Schritt durch die Oberfläche ---------- */
function tourSchritte() {
  const r = R();
  if (modern())
    return [
      ['.lztitel', 'Dein Stand. Im Bild wischen: Ebene wechseln.'],
      ['.grid .tile', 'Antippen = in den Warenkorb. Lange drücken = eins weniger.'],
      ['.cell .info', 'Infos zum Produkt. Hier auch „Ausverkauft“ melden.'],
      ['#q', 'Suchen, auch bei Tippfehlern.'],
      ['[data-pay]', 'Kassieren: gegebene Scheine antippen, die App rechnet das Rückgeld. Passend? Einfach „Passend bezahlt“.'],
      ['.lastbon, .bar .sum', 'Falsch gebucht? Den letzten Bon kannst du hier korrigieren.'],
      ['#chip', 'Verbindung. Ohne Netz geht alles weiter.'],
      ['.lzglocke', 'Glocke: Nachrichten und Bestätigungen.'],
      [
        '.lzpunkte',
        'Ebenen: ' +
          lzEbenen()
            .map(i => LZ_NAME[i])
            .join(', ') +
          '.'
      ],
      ['.lzmehr', 'Weitere Stände bzw. Märkte.']
    ];
  return [
    ['.where', 'Dein Stand. Antippen: Stand wechseln.'],
    ['.grid .tile', 'Antippen = in den Warenkorb. Lange drücken = eins weniger.'],
    ['.cell .info', 'Infos zum Produkt. Hier auch „Ausverkauft“ melden.'],
    ['#q', 'Suchen, auch bei Tippfehlern.'],
    ['[data-pay]', 'Kassieren: gegebene Scheine antippen, die App rechnet das Rückgeld. Passend? Einfach „Passend bezahlt“.'],
    ['.lastbon, .bar .sum', 'Falsch gebucht? Den letzten Bon kannst du hier korrigieren.'],
    ['#chip', 'Verbindung. Eine Zahl heißt: noch nicht übertragen. Ohne Netz geht alles weiter.'],
    ['.bellbtn', 'Glocke: Nachrichten, Bestätigungen und Rückmeldungen.'],
    ['.profbtn', 'Dein Bereich: Schichten, Stand wählen, Anzeige, Abmelden.'],
    [
      '[data-burger], .drawer.docked',
      'Menü: ' +
        [
          'Kasse',
          (r.plan || r.bons || r.stand || r.markt) && 'Stand und Markt',
          (r.admin || darfMaerkte()) && 'Märkte',
          (r.vergeben || r.einladen) && 'Personen & Rechte',
          r.produkte && 'Produkte bearbeiten'
        ]
          .filter(Boolean)
          .join(', ') +
        '.'
    ]
  ];
}
function tourStarten() {
  ui.drawer = false;
  ui.overlay = null;
  if (ui.page) {
    ui.page = null;
    try {
      history.pushState({ page: null }, '');
    } catch (e) {}
  }
  ui.tour = { i: 0 };
  S.rundgang = true;
  save();
  render();
}
function tourZeichnen() {
  const alt = app.querySelector('[data-tour]');
  if (alt) alt.remove();
  const t = ui.tour;
  if (!t) return;
  const schritte = tourSchritte();
  let ziel = null;
  while (t.i < schritte.length && !(ziel = [...app.querySelectorAll(schritte[t.i][0])].find(e => e.getBoundingClientRect().width))) t.i++;
  const ende = t.i >= schritte.length;
  const a = app.getBoundingClientRect(),
    r = ziel ? ziel.getBoundingClientRect() : null;
  const loch = r
    ? `<div class="tourloch" style="left:${r.left - a.left - 6}px;top:${r.top - a.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px"></div>`
    : '<div class="tourloch voll"></div>';
  const unten = r && r.top - a.top < a.height / 2;
  const pos = r ? (unten ? `top:${Math.min(r.bottom - a.top + 16, a.height - 200)}px` : `bottom:${a.bottom - r.top + 16}px`) : 'top:30%';
  app.insertAdjacentHTML(
    'beforeend',
    `<div class="tour" data-tour>${loch}<div class="tourbox" style="${pos}">
    ${ende ? `<b>Fertig</b><p>${UEBUNG ? 'Probier alles aus, es wird nichts gespeichert.' : 'Ausprobieren ohne Risiko: im Übungsmodus.'}</p>` : `<small>${t.i + 1} / ${schritte.length}</small><p>${esc(schritte[t.i][1])}</p>`}
    <div class="acts">${
      ende
        ? `<button class="btn ghost sm" data-tz="ende">Schließen</button>${!UEBUNG ? '<button class="btn sm" style="margin-left:auto" data-tz="ueben">Jetzt üben</button>' : ''}`
        : `<button class="btn ghost sm" data-tz="ende">Überspringen</button><button class="btn sm" style="margin-left:auto" data-tz="weiter">Weiter</button>`
    }</div></div></div>`
  );
  const el = app.querySelector('[data-tour]');
  el.querySelectorAll('[data-tz]').forEach(b =>
    b.addEventListener('click', () => {
      const k = b.dataset.tz;
      if (k === 'weiter') {
        t.i++;
        return tourZeichnen();
      }
      ui.tour = null;
      el.remove();
      if (k === 'ueben') uebungStarten();
    })
  );
}

/* ---------- Fenster über der Kasse ---------- */
function renderSheet() {
  if (!ui.overlay || !OV[ui.overlay]) return;
  const o = OV[ui.overlay];
  const html = o.screen
    ? `<div class="screen" data-ov>${o.body()}</div>`
    : `<div class="scrim" data-scrim><section class="sheet${ui.animDone !== ui.overlay ? ' anim' : ''}" role="dialog" aria-modal="true" aria-label="${esc(o.titel())}">
      <header><h2>${esc(o.titel())}</h2><button class="close" data-close aria-label="Schließen">×</button></header>
      <div class="body">${o.body()}</div>${o.footer ? (f => (f ? `<footer>${f}</footer>` : ''))(o.footer()) : ''}</section></div>`;
  app.insertAdjacentHTML('beforeend', html);
  ui.animDone = ui.overlay;
  const root = app.querySelector('[data-scrim], [data-ov]');
  root.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeOverlay));
  if (root.matches('[data-scrim]'))
    root.addEventListener('click', e => {
      if (e.target === root) closeOverlay();
    });
  if (o.bind) o.bind(root);
}
function closeOverlay() {
  const o = OV[ui.overlay];
  ui.overlay = (o && o.zurueck && o.zurueck()) || null;
  ui.confirm = null;
  render();
}

/* ---------- Anmeldung, Registrierung ---------- */
function einladungToken() {
  const m = /[?&#]e=([A-Za-z0-9]+)/.exec(location.search + location.hash);
  return m ? m[1] : null;
}
const loginKopf = () => `<img class="corner" src="logo.png" alt="Pfadfinderbund Süd"><h1 class="apptitle">${esc(E().app_titel)}</h1>`;
function renderStart(err) {
  app.innerHTML = `<div class="screen"><form class="start login" id="reg" novalidate>
    ${loginKopf()}
    ${ui.loginMsg ? `<p class="info-msg">${esc(ui.loginMsg)}</p>` : ''}
    <div class="field"><label for="r-name">Name</label><input id="r-name" autocomplete="username" autocapitalize="words"></div>
    <div class="field"><label for="r-pin">PIN</label><input id="r-pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6"></div>
    ${err ? `<p class="err">${esc(err)}</p>` : ''}
    <button class="btn wide${ui.busy ? ' busy' : ''}" type="submit" ${ui.busy ? 'disabled' : ''}>Anmelden</button>
    ${DEMO ? '<p class="hint center">Demo · Fritz, Anna, Ben · PIN beliebig</p>' : ''}
  </form></div>`;
  document.getElementById('reg').addEventListener('submit', e => {
    e.preventDefault();
    if (ui.busy) return;
    login(document.getElementById('r-name').value.trim().replace(/\s+/g, ' '), document.getElementById('r-pin').value.trim());
  });
}
async function login(name, pin) {
  if (name.length < 2) return renderStart('Bitte Namen eingeben.');
  if (!/^\d{4,6}$/.test(pin)) return renderStart('PIN: 4–6 Ziffern.');
  ui.busy = true;
  renderStart();
  document.getElementById('r-name').value = name;
  let r;
  try {
    r = await api({ aktion: 'anmelden', name, pin }, true);
  } catch (e) {
    ui.busy = false;
    return renderStart('Kein Netz.');
  }
  ui.busy = false;
  if (!r.ok) return renderStart(r.fehler);
  angemeldet(r.benutzer);
}
function angemeldet(b) {
  ui.loginMsg = null;
  S = Object.assign(defaultState(), keepDevice());
  S.user = { benutzer_id: b.benutzer_id, name: b.name, rolle: b.rolle, rechte: b.rechte || {}, angepasst: !!b.angepasst, status: b.status };
  D = null;
  lsSet(KEY_DATA, null);
  Object.assign(ui, { page: null, drawer: false, acc: null, overlay: null });
  if (einladungToken()) history.replaceState(null, '', location.pathname);
  save();
  render();
  sync();
}
function logout() {
  S = Object.assign(defaultState(), keepDevice());
  D = null;
  lsSet(KEY_DATA, null);
  Object.assign(ui, { page: null, drawer: false, acc: null, overlay: null });
  render();
}

async function renderRegistrierung(token, err) {
  if (!renderRegistrierung.info || renderRegistrierung.info.token !== token) {
    app.innerHTML = `<div class="screen"><div class="start login">${loginKopf()}${spinHtml}</div></div>`;
    let r;
    try {
      r = await api({ aktion: 'einladung_info', token });
    } catch (e) {
      r = { ok: false, fehler: 'Kein Netz.' };
    }
    renderRegistrierung.info = { token, r };
  }
  const r = renderRegistrierung.info.r;
  if (!r.ok) {
    app.innerHTML = `<div class="screen"><div class="start login">${loginKopf()}<p class="err">${esc(r.fehler)}</p><button class="btn ghost wide" id="zl">Zur Anmeldung</button></div></div>`;
    document.getElementById('zl').addEventListener('click', () => {
      history.replaceState(null, '', location.pathname);
      renderRegistrierung.info = null;
      render();
    });
    return;
  }
  app.innerHTML = `<div class="screen"><form class="start login" id="rf" novalidate>
    ${loginKopf()}
    <div class="field"><label>Name</label><input value="${esc(r.name)}" readonly></div>
    <div class="field"><label for="p1">PIN wählen (4–6 Ziffern)</label><input id="p1" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div>
    <div class="field"><label for="p2">PIN wiederholen</label><input id="p2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div>
    ${err ? `<p class="err">${esc(err)}</p>` : ''}
    <button class="btn wide${ui.busy ? ' busy' : ''}" type="submit" ${ui.busy ? 'disabled' : ''}>Registrieren</button>
  </form></div>`;
  document.getElementById('rf').addEventListener('submit', async e => {
    e.preventDefault();
    if (ui.busy) return;
    const p1 = document.getElementById('p1').value.trim(),
      p2 = document.getElementById('p2').value.trim();
    if (!/^\d{4,6}$/.test(p1)) return renderRegistrierung(token, 'PIN: 4–6 Ziffern.');
    if (p1 !== p2) return renderRegistrierung(token, 'PINs stimmen nicht überein.');
    ui.busy = true;
    renderRegistrierung(token);
    let res;
    try {
      res = await api({ aktion: 'registrieren', token, pin: p1 }, true);
    } catch (x) {
      res = { ok: false, fehler: 'Kein Netz.' };
    }
    ui.busy = false;
    if (!res.ok) return renderRegistrierung(token, res.fehler);
    renderRegistrierung.info = null;
    angemeldet(res.benutzer);
  });
}
function renderInfo(text) {
  app.innerHTML = `<div class="screen"><div class="start"><h1>${esc(text)}</h1><button class="btn ghost wide" id="lo">Abmelden</button></div></div>`;
  document.getElementById('lo').addEventListener('click', () => confirmLogout() && logout());
}
function renderErsteDaten() {
  app.innerHTML = `<div class="screen"><div class="start">${loginKopf()}
    ${net.syncing || (!S.letzterFehler && !S.letzterAbgleich) ? spinHtml : `<p class="err">${esc(S.letzterFehler || 'Keine Daten')}</p><button class="btn wide" id="rt">Erneut</button>`}
    <div class="whoami"><span>${esc(S.user.name)}</span><button class="mini-btn" id="lo">Abmelden</button></div></div></div>`;
  const rt = document.getElementById('rt');
  if (rt) rt.addEventListener('click', () => sync());
  document.getElementById('lo').addEventListener('click', () => confirmLogout() && logout());
}

/* Erste Anmeldung nach Einführung der Stämme: einmal selbst zuordnen */
function renderGruppeWaehlen() {
  app.innerHTML = `<div class="screen"><div class="start login">${loginKopf()}
    <h2 style="margin:0">${GRUPPE} wählen</h2>
    <div class="gwahl">${GRUPPEN_L()
      .map(g => `<button class="btn ghost wide" data-gw="${esc(g.gruppe_id)}">${esc(g.name)}</button>`)
      .join('')}</div>
    <div class="whoami"><span>${esc(S.user.name)}</span><button class="mini-btn" id="lo">Abmelden</button></div></div></div>`;
  app.querySelectorAll('[data-gw]').forEach(b =>
    b.addEventListener('click', () =>
      tue(b, async () => {
        const r = await call({ aktion: 'gruppe_waehlen', gruppe_id: b.dataset.gw }, true);
        if (r.ok) {
          S.user.gruppe_id = r.benutzer.gruppe_id;
          D.v = '';
          await sync();
          render();
        }
      })
    )
  );
  document.getElementById('lo').addEventListener('click', () => confirmLogout() && logout());
}

/* ---------- Auf den Startbildschirm (sonst löscht Safari nach 7 Tagen die Daten) ---------- */
let installEvent = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvent = e;
});
const istIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installiert = () => window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
const installMoeglich = () => !DEMO && !installiert() && (istIOS() || !!installEvent);
function installHinweis() {
  if (S.installGezeigt || !installMoeglich() || ui.overlay || ui.page) return;
  S.installGezeigt = true;
  save();
  go('install');
}
OV.install = {
  titel: () => 'Auf den Startbildschirm',
  body: () =>
    istIOS() && !installEvent
      ? `<div class="install"><img src="icon-192.png" alt=""><ol><li>Unten auf <b>Teilen</b> ${I.send}</li><li><b>Zum Home-Bildschirm</b></li></ol></div>`
      : `<div class="install"><img src="icon-192.png" alt=""><p style="margin:0">Kasse als App installieren</p></div>`,
  footer: () =>
    `<button class="btn ghost" data-close>Später</button>${installEvent ? '<button class="btn" style="flex:1" data-x="inst">Installieren</button>' : ''}`,
  bind: root => {
    const b = root.querySelector('[data-x="inst"]');
    if (b)
      b.addEventListener('click', async () => {
        try {
          installEvent.prompt();
          await installEvent.userChoice;
        } catch (e) {}
        installEvent = null;
        closeOverlay();
      });
  }
};

/* ---------- Stand wählen (Startseite ohne Stand) ---------- */
function naechsteZeit(st) {
  const t = today();
  const z = marktZeiten(st.markt_id).find(x => x.datum >= t);
  return z ? (z.datum === t ? 'heute ' : fmtDate(z.datum) + ' ') + z.von + '–' + z.bis : '';
}
P.staende = {
  titel: 'Stand wählen',
  body: () => {
    const gruppen = MAERKTE()
      .map(m => ({ m, st: STAENDE().filter(s => s.markt_id === m.markt_id) }))
      .filter(g => g.st.length);
    if (!gruppen.length) return listeLeer('Kein Stand');
    return gruppen
      .map(
        g =>
          `<div class="mgroup"><h3>${esc(g.m.name)}</h3>${g.st
            .map(
              s => `<button class="mbtn" data-stand="${esc(s.stand_id)}" aria-current="${s.stand_id === S.stand_id}">
        <b>${esc(s.name)}</b><span class="muted">${esc(naechsteZeit(s))}</span>
        ${leitet(s.stand_id) ? '<span class="pill s" style="align-self:flex-start">Leitung</span>' : eingeteilt(s.stand_id) ? '<span class="pill ok" style="align-self:flex-start">heute eingeteilt</span>' : ''}
      </button>`
            )
            .join('')}</div>`
      )
      .join('');
  },
  bind: root => root.querySelectorAll('[data-stand]').forEach(b => b.addEventListener('click', () => standWaehlen(b.dataset.stand)))
};

/* ---------- Kasse ---------- */
/* Produkte (alle) und Meine Produkte: gleiche Kacheln wie die Kasse, Antippen bearbeitet */
/* Aus „Produkt bearbeiten“ zurück in die Produktübersicht: Kategorie, Suche und Position bleiben */
function zurueckZuProdukten() {
  ui.page = null;
  ui.overlay = null;
  ui.dirty = false;
  try {
    history.pushState({ page: null }, '');
  } catch (e) {}
  render();
}
function produkteOeffnen(art) {
  ui.service = art;
  ui.page = null;
  ui.overlay = null;
  ui.drawer = false;
  ui.kat = 'Alle';
  ui.q = '';
  try {
    history.pushState({ page: null }, '');
  } catch (e) {}
  produkteLaden().then(() => {
    if (ui.service && !ui.page) render();
    loadImages();
  });
  render();
}
function zelleHtml(p, st) {
  if (ui.service) {
    const src = p._bildUrl || (p.bild ? imgUrl('bilder', p.bild) : '');
    return `<div class="cell" data-cell="${esc(p.produkt_id)}"><button class="tile${p.aktiv === false ? ' out' : ''}" data-p="${esc(p.produkt_id)}" aria-label="${esc(p.name)} bearbeiten">
      <span class="pic" style="background:${esc(kat(p.kategorie).farbe || '#5E6A61')}">${src ? `<img src="${src}" alt="">` : esc(initials(p.name))}${p.aktiv === false ? '<span class="tag">deaktiviert</span>' : ''}</span>
      <span class="tx"><span class="nm">${esc(p.name)}</span><span class="pr num">${eur(p.preis)}</span></span></button></div>`;
  }
  const n = S.cart[p.produkt_id] || 0,
    pr = preis(p, st);
  const av = availOf(st.stand_id, p.produkt_id),
    out = av !== 'verfuegbar';
  const src = p.bild ? imgUrl('bilder', p.bild) : '';
  return `<div class="cell" data-cell="${esc(p.produkt_id)}"><button class="tile${n ? ' in' : ''}${out ? ' out' : ''}" data-p="${esc(p.produkt_id)}" aria-label="${esc(p.name)}, ${eur(pr)}${n ? ', ' + n + ' im Warenkorb' : ''}${out ? ', ausverkauft' : ''}">
      <span class="pic" style="background:${esc(kat(p.kategorie).farbe || '#5E6A61')}">${src ? `<img src="${src}" alt="">` : esc(initials(p.name))}${out ? `<span class="tag">${av === 'nicht_da' ? 'ausgeblendet' : 'ausverkauft'}</span>` : ''}</span>
      ${n ? `<span class="qty num">${n}</span>` : ''}
      <span class="tx"><span class="nm">${esc(p.name)}</span><span class="pr num${pr < 0 ? ' neg' : ''}">${eur(pr)}</span></span>
    </button><button class="info" data-info="${esc(p.produkt_id)}" aria-label="Infos zu ${esc(p.name)}">i</button>${n ? `<button class="tiledel" data-tdel="${esc(p.produkt_id)}" aria-label="${esc(p.name)} entfernen">${I.trash}</button>` : ''}</div>`;
}
function bindZelle(c) {
  const t = c.querySelector('.tile'),
    pid = t.dataset.p;
  if (ui.service) {
    t.addEventListener('click', () => openProdukt(pid, null));
    return;
  }
  if (!darfKassieren() && !S.nachtrag) {
    t.addEventListener('click', () => go('info', pid));
    c.querySelector('[data-info]').addEventListener('click', () => go('info', pid));
    return;
  }
  let timer = null,
    long = false;
  t.addEventListener('pointerdown', () => {
    long = false;
    timer = setTimeout(() => {
      if (mehrfingerAktiv()) return;
      long = true;
      change(pid, -1);
    }, 480);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => t.addEventListener(ev, () => clearTimeout(timer)));
  t.addEventListener('contextmenu', e => e.preventDefault());
  t.addEventListener('click', () => {
    if (long) {
      long = false;
      return;
    }
    if (mehrfingerAktiv()) return;
    change(pid, +1);
  });
  c.querySelector('[data-info]').addEventListener('click', () => go('info', pid));
  const d = c.querySelector('[data-tdel]');
  if (d)
    d.addEventListener('click', () => {
      const alt = S.cart[pid] || 0;
      delete S.cart[pid];
      pfandMit(pid, -alt);
      kasseAktualisieren([pid, pfandVon(pid)]);
    });
}
/* Letzter eigener Bon an diesem Stand (zum Korrigieren) */
function letzterBon() {
  if (S.nachtrag || S.korrektur) return null;
  const b = myBons()[0];
  if (
    !b ||
    b.stand_id !== S.stand_id ||
    b.status !== 'ok' ||
    !stornoable().includes(b.bon_id) ||
    Date.now() - new Date(b.zeit).getTime() > 20 * 60000
  )
    return null;
  return b;
}
function fussHtml() {
  if (ui.service || (!darfKassieren() && !S.nachtrag)) return '';
  const total = cartTotal(),
    count = cartCount(),
    payout = total < 0,
    lb = letzterBon(),
    modus = S.nachtrag || S.korrektur;
  return `${lb && !count ? `<div class="lastbon"><span class="num">Letzter Bon ${eur(lb.summe)} · ${fmtClock(lb.zeit)}</span><button class="mini-btn" data-korr="${esc(lb.bon_id)}">Korrigieren</button></div>` : ''}
  <div class="bar">
    <button class="sum${payout ? ' payout' : ''}" data-cart ${count ? '' : 'disabled'}>
      <small>${payout ? 'Auszahlung · ' : ''}${count} Artikel</small>
      <b class="num">${payout ? '↑ ' + eur(-total) : eur(total)}</b>
    </button>
    <button class="btn ghost herzbtn${S.cart[SPENDE] ? ' an' : ''}" data-spende aria-label="Spende">${I.herz}</button>
    <button class="btn${payout && !modus ? ' payout' : ''}" data-pay ${count ? '' : 'disabled'}>${modus ? 'Speichern' : payout ? 'Auszahlen' : 'Kassieren'}</button>
  </div>`;
}
function bindFuss(root) {
  const c = root.querySelector('[data-cart]');
  if (!c) return;
  c.addEventListener('click', () => go('cart'));
  root.querySelector('[data-pay]').addEventListener('click', () => (S.nachtrag || S.korrektur ? saveBon() : go('pay')));
  root.querySelector('[data-spende]').addEventListener('click', () => {
    ui.spZurueck = null;
    go('spende');
  });
  const k = root.querySelector('[data-korr]');
  if (k)
    k.addEventListener('click', () => {
      ui.korr = { bon_id: k.dataset.korr };
      go('korrigieren');
    });
}
/* Rückgeld als Fenster: schließt bei der nächsten Berührung */
function rueckgeldFenster() {
  const r = ui.rueckgeld;
  if (!r || ui.page || ui.overlay || !app.querySelector('#kf')) return;
  app.insertAdjacentHTML(
    'beforeend',
    `<div class="rgpop" data-rgpop role="status"><div class="rgkarte${r.aus ? ' aus' : r.diff ? ' diff' : ''}">${
      r.aus
        ? `<small>Auszahlen</small><b class="num">↑ ${eur(r.betrag)}</b>`
        : r.diff
          ? `<small>${r.betrag > 0 ? 'Nachkassieren' : 'Zurückgeben'}</small><b class="num">${eur(Math.abs(r.betrag))}</b>`
          : `<small>Rückgeld</small><b class="num">${eur(r.betrag)}</b><span class="num">gegeben ${eur(r.gegeben)}</span>`
    }</div></div>`
  );
  const el = app.querySelector('[data-rgpop]');
  const zu = e => {
    e.preventDefault();
    e.stopPropagation();
    ui.rueckgeld = null;
    el.remove();
  };
  el.addEventListener('pointerdown', zu);
  el.addEventListener('click', zu);
}
/* Suchfeld mit großem X zum Leeren; beim Tippen nur neu zeichnen und Cursor behalten */
function suchfeld(id, wert, label) {
  return `<label class="search">${I.search}<input id="${id}" type="search" placeholder="Suchen" value="${esc(wert)}" aria-label="${esc(label)}" autocomplete="off">${wert ? `<button class="qx" type="button" data-qx="${id}" aria-label="Suche leeren">${I.x}</button>` : ''}</label>`;
}
function bindSuchfeld(root, id, setzen) {
  const el = root.querySelector('#' + id);
  if (!el) return;
  el.addEventListener('input', () => {
    setzen(el.value);
    const pos = el.selectionStart;
    render();
    const n = document.getElementById(id);
    if (n) {
      n.focus();
      n.setSelectionRange(pos, pos);
    }
  });
  const x = root.querySelector(`[data-qx="${id}"]`);
  if (x)
    x.addEventListener('click', e => {
      e.preventDefault();
      setzen('');
      render();
      const n = document.getElementById(id);
      if (n) n.focus();
    });
}
/* Suche: Name, Suchbegriffe, Beschreibung, Kategorie; immer tolerant gegen Tippfehler und ähnlichen Klang */
const norm = t =>
  String(t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9 ]+/g, ' ');
const klang = w =>
  w
    .replace(/ae/g, 'e')
    .replace(/oe/g, 'o')
    .replace(/ue/g, 'u')
    .replace(/sch/g, 's')
    .replace(/ck/g, 'k')
    .replace(/c(?!h)/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/tz/g, 'z')
    .replace(/dt/g, 't')
    .replace(/ie/g, 'i')
    .replace(/y/g, 'i')
    .replace(/v/g, 'f')
    .replace(/qu/g, 'kw')
    .replace(/([aeiou])h(?![aeiou])/g, '$1')
    .replace(/(.)\1+/g, '$1');
function abstand(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  // Levenshtein mit Vertauschung (Damerau, eingeschränkt)
  const m = a.length,
    n = b.length,
    d = Array.from({ length: m + 1 }, (_, i) => {
      const r = new Array(n + 1).fill(0);
      r[0] = i;
      return r;
    });
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) {
      const k = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + k);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[m][n];
}
/* Wort x passt zu Wort y: gleich, Anfang, oder wenige Fehler (auch am Wortanfang beim Weitertippen) */
function wortPasst(x, y) {
  if (y.includes(x)) return true;
  const erl = x.length >= 7 ? 2 : x.length >= 3 ? 1 : 0;
  if (!erl) return false;
  if (x.length >= 4) for (let l = x.length - 1; l <= x.length + 1; l++) if (l > 0 && l <= y.length && abstand(x, y.slice(0, l)) <= erl) return true;
  return abstand(x, y) <= erl;
}
const suchCache = new Map();
function trifft(p, q) {
  const w = norm(q).trim().split(/\s+/).filter(Boolean);
  if (!w.length) return true;
  const roh = norm([p.name, p.suchbegriffe, p.beschreibung, p.kategorie].join(' '));
  let woerter = suchCache.get(roh);
  if (!woerter) {
    const r = roh.split(/\s+/).filter(Boolean);
    woerter = { r, k: r.map(klang), t: roh };
    suchCache.set(roh, woerter);
  }
  return w.every(x => woerter.t.includes(x) || woerter.r.some(y => wortPasst(x, y)) || woerter.k.some(y => wortPasst(klang(x), y)));
}
function serviceProdukte() {
  const alle = (L.produkte && L.produkte.produkte) || PRODS().map(p => Object.assign({ aktiv: true }, p));
  const ich = S.user && S.user.benutzer_id;
  return alle
    .filter(p => !p.vorschlag && (ui.service !== 'meine' || p.verantwortlich_id === ich))
    .slice()
    .sort(
      (a, b) =>
        kat(a.kategorie).sortierung - kat(b.kategorie).sortierung ||
        a.kategorie.localeCompare(b.kategorie) ||
        (a.aktiv === false) - (b.aktiv === false) ||
        a.sortierung - b.sortierung ||
        a.name.localeCompare(b.name)
    );
}
function kasse() {
  const st = stand();
  const sortiment = ui.service ? serviceProdukte() : sortimentFor(st);
  const cats = [...new Set(sortiment.map(p => p.kategorie))];
  if (ui.kat !== 'Alle' && !cats.includes(ui.kat)) ui.kat = 'Alle';
  let items = ui.service ? sortiment : sortiment.filter(p => availOf(st.stand_id, p.produkt_id) !== 'nicht_da');
  const q = ui.q.trim();
  if (q) {
    const genau = p => (norm([p.name, p.suchbegriffe].join(' ')).includes(norm(q).trim()) ? 0 : 1);
    items = items.filter(p => trifft(p, q)).sort((a, b) => genau(a) - genau(b));
  } else if (ui.kat !== 'Alle') items = items.filter(p => p.kategorie === ui.kat);
  let grid = '',
    last = null;
  const grouped = !q && ui.kat === 'Alle' && cats.length > 1;
  for (const p of items) {
    if (grouped && p.kategorie !== last) {
      grid += `<div class="grouphead">${esc(p.kategorie)}</div>`;
      last = p.kategorie;
    }
    grid += zelleHtml(p, st);
  }
  if (!items.length) grid = listeLeer(q ? 'Nichts gefunden' : 'Keine Produkte');
  const ansehen = !ui.service && !S.nachtrag && !darfKassieren();
  const ausserhalb = !S.nachtrag && !S.korrektur && !ui.service && !ansehen && !inMarktzeit(st);
  // Suche erst bei vielen Produkten, beim Bearbeiten immer
  const mitSuche = !!q || !!ui.service || sortiment.length >= 20;
  const svcTitel = ui.service === 'meine' ? 'Meine Produkte' : 'Produkte bearbeiten';
  const html = `
  ${ui.service ? `<section class="page svcseite${render.svc ? '' : ' rein'}" aria-label="${svcTitel}"><div class="phead"><button class="pback" data-back data-endsvc aria-label="Zurück">${I.back}</button><h1>${svcTitel}</h1></div>` : ''}
  ${S.nachtrag ? `<div class="banner"><span>Nachtrag · ${fmtTime(S.nachtrag.zeit)}</span><button data-endnt>Beenden</button></div>` : ''}
  ${S.korrektur ? `<div class="banner korr"><span>Korrektur · Bon ${eur(S.korrektur.summe)} von ${fmtClock(S.korrektur.zeit)}</span><button data-endkorr>Abbrechen</button></div>` : ''}
  ${ansehen ? '<div class="banner">Nur ansehen</div>' : ausserhalb ? '<div class="banner">Außerhalb der Marktzeit</div>' : ''}
  <div class="filters">
    ${mitSuche ? `<div class="suchzeile">${suchfeld('q', ui.q, 'Produkt suchen')}</div>` : ''}
    <div class="chips" role="toolbar" aria-label="Kategorien">${['Alle', ...cats].map(c => `<button class="chip" data-k="${esc(c)}" aria-pressed="${!q && ui.kat === c}">${esc(c)}</button>`).join('')}</div>
  </div>
  <div class="gridwrap${ui.service ? ' service' : ''}" id="gw">${ui.service === 'alle' && R().produkte ? `<button class="neuprod" data-neuprod>${I.plus}<span>Neues Produkt</span></button>` : ''}<div class="grid">${grid}</div></div>
  ${ui.service ? '</section>' : `<div class="kfuss" id="kf">${fussHtml()}</div>`}`;
  render.svc = !!ui.service;
  return [
    html,
    root => {
      if (mitSuche)
        bindSuchfeld(root, 'q', v => {
          ui.q = v;
        });
      root.querySelectorAll('[data-k]').forEach(b =>
        b.addEventListener('click', () => {
          ui.kat = b.dataset.k;
          ui.q = '';
          render();
          document.getElementById('gw').scrollTop = 0;
        })
      );
      root.querySelectorAll('.cell[data-cell]').forEach(bindZelle);
      bindFuss(root);
      const sv = root.querySelector('[data-endsvc]');
      if (sv) sv.addEventListener('click', () => (modern() ? lzServiceZu() : home()));
      const np = root.querySelector('[data-neuprod]');
      if (np) np.addEventListener('click', () => openProdukt(null, null));
      const nt = root.querySelector('[data-endnt]');
      if (nt)
        nt.addEventListener('click', () => {
          S.nachtrag = null;
          S.cart = {};
          render();
        });
      const ek = root.querySelector('[data-endkorr]');
      if (ek)
        ek.addEventListener('click', () => {
          S.korrektur = null;
          S.cart = {};
          render();
        });
    }
  ];
}
/* Nur die getippte Kachel und die Summe neu zeichnen: schnell auch auf älteren Handys */
function kasseAktualisieren(pids) {
  const kf = app.querySelector('#kf');
  if (ui.page || ui.overlay || !kf || !S.stand_id || app.querySelector('[data-scrim], [data-ov]')) return render();
  const st = stand();
  [...new Set(pids.filter(Boolean))].forEach(pid => {
    const c = app.querySelector(`.cell[data-cell="${CSS.escape(pid)}"]`),
      p = prod(pid);
    if (!c || !p) return;
    c.insertAdjacentHTML('afterend', zelleHtml(p, st));
    const neu = c.nextElementSibling;
    c.remove();
    bindZelle(neu);
  });
  kf.innerHTML = fussHtml();
  bindFuss(kf);
  const sum = kf.querySelector('.bar .sum b');
  if (sum) sum.classList.add('hupf'); // kurzes Hüpfen der Summe
  save();
}
/* Pfand: gekoppeltes Produkt kommt automatisch mit */
const pfandVon = pid => {
  const p = prod(pid);
  return p && p.pfand_id && prod(p.pfand_id) ? p.pfand_id : null;
};
function pfandMit(pid, d) {
  const pf = pfandVon(pid);
  if (!pf || !d) return;
  const n = Math.max(0, (S.cart[pf] || 0) + d);
  if (n) S.cart[pf] = n;
  else delete S.cart[pf];
}
function change(pid, d) {
  if (d > 0 && availOf(S.stand_id, pid) !== 'verfuegbar') return go('info', pid);
  const alt = S.cart[pid] || 0,
    n = Math.max(0, alt + d);
  if (n) S.cart[pid] = n;
  else delete S.cart[pid];
  if (n !== alt) pfandMit(pid, n - alt);
  kasseAktualisieren([pid, pfandVon(pid)]);
}

function linesHtml() {
  return `<div class="lines">${cartLines()
    .map(l =>
      l.spende
        ? `<div class="line spende"><div class="n"><b>${I.herz}Spende</b></div><div></div><div class="ls num">${eur(l.summe)}</div>
    <button class="del" data-del="${SPENDE}" aria-label="Spende entfernen">${I.trash}</button></div>`
        : `<div class="line">
    <div class="n"><b>${esc(l.p.name)}</b><small class="num">${l.menge} × ${eur(l.einzel)}</small></div>
    <div class="step"><button data-dec="${esc(l.p.produkt_id)}" aria-label="weniger">−</button><span class="num">${l.menge}</span><button data-inc="${esc(l.p.produkt_id)}" aria-label="mehr">+</button></div>
    <div class="ls num${l.summe < 0 ? ' neg' : ''}">${eur(l.summe)}</div>
    <button class="del" data-del="${esc(l.p.produkt_id)}" aria-label="entfernen">${I.trash}</button></div>`
    )
    .join('')}</div>`;
}
function bindLines(root) {
  root.querySelectorAll('[data-inc]').forEach(b =>
    b.addEventListener('click', () => {
      const id = b.dataset.inc;
      S.cart[id] = (S.cart[id] || 0) + 1;
      pfandMit(id, 1);
      render();
    })
  );
  root.querySelectorAll('[data-dec]').forEach(b =>
    b.addEventListener('click', () => {
      const id = b.dataset.dec;
      S.cart[id] = (S.cart[id] || 0) - 1;
      if (S.cart[id] <= 0) delete S.cart[id];
      pfandMit(id, -1);
      if (!cartCount()) ui.overlay = null;
      render();
    })
  );
  root.querySelectorAll('[data-del]').forEach(b =>
    b.addEventListener('click', () => {
      const id = b.dataset.del,
        alt = S.cart[id] || 0;
      delete S.cart[id];
      pfandMit(id, -alt);
      if (!cartCount()) ui.overlay = null;
      render();
    })
  );
}

OV.cart = {
  titel: () => 'Warenkorb',
  body: () => {
    const t = cartTotal();
    return cartLines().length
      ? linesHtml() +
          `<div class="line" style="border:0"><div class="n"><b>${t < 0 ? 'Auszahlen' : 'Summe'}</b></div><div class="ls num${t < 0 ? ' neg' : ''}" style="font-size:20px">${eur(Math.abs(t))}</div></div>`
      : listeLeer('Leer');
  },
  footer: () => {
    const m = S.nachtrag || S.korrektur;
    return `<button class="btn ghost" data-x="clear">Leeren</button><button class="btn${cartTotal() < 0 && !m ? ' payout' : ''}" style="flex:1" data-x="topay">${m ? 'Speichern' : cartTotal() < 0 ? 'Auszahlen' : 'Kassieren'}</button>`;
  },
  bind: root => {
    bindLines(root);
    root.querySelector('[data-x="clear"]').addEventListener('click', () => {
      S.cart = {};
      ui.overlay = null;
      render();
    });
    root.querySelector('[data-x="topay"]').addEventListener('click', () => {
      if (S.nachtrag || S.korrektur) saveBon();
      else go('pay');
    });
  }
};

const scheinText = v => (v < 1 ? Math.round(v * 100) + ' ct' : (Number.isInteger(v) ? v : v.toFixed(2).replace('.', ',')) + ' €');
/* Bezahlen als Rechnung: gegeben − zu zahlen = Rückgeld / es fehlt (feste Höhe, nichts verschiebt sich) */
function rechnungHtml() {
  const total = cartTotal(),
    g = ui.payGiven;
  if (g == null) return `<div class="rechnung"><div class="rz mitte"><small>Zu zahlen</small><b class="num">${eur(total)}</b></div></div>`;
  const rest = g - total;
  return `<div class="rechnung voll"><div class="rz"><small>Gegeben</small><b class="num">${eur(g)}</b></div><span class="op">−</span>
    <div class="rz"><small>Zu zahlen</small><b class="num">${eur(total)}</b></div><span class="op">=</span>
    ${
      rest > 0
        ? `<button class="rz zurueck mitherz${ui.spWahl ? ' an' : ''}" data-sprest aria-label="Rückgeld ${eur(rest)}, als Spende"><small>Rückgeld ${I.herz}</small><b class="num">${eur(rest)}</b></button>`
        : `<div class="rz ${rest < 0 ? 'fehlt' : 'zurueck'}"><small>${rest < 0 ? 'Es fehlt' : 'Rückgeld'}</small><b class="num">${eur(Math.abs(rest))}</b></div>`
    }</div>${
      ui.spWahl && rest > 0
        ? `<div class="spwahl"><button class="btn sm" data-sp="rest">${I.herz}Rest ${eur(rest)}</button><button class="btn ghost sm" data-sp="betrag">Betrag</button></div>`
        : ''
    }`;
}
OV.pay = {
  open: () => {
    ui.spWahl = false;
    // zurück aus „Spende: Betrag“: gegebenes Geld bleibt
    if (ui.payBehalten) return (ui.payBehalten = false);
    ui.payGiven = null;
    ui.payParts = [];
    ui.payInput = '';
  },
  titel: () => (cartTotal() < 0 ? 'Auszahlen' : 'Kassieren'),
  body: () => {
    const total = cartTotal(),
      payout = total < 0;
    const notes = (E().schnellbetraege || [0.5, 1, 2, 5, 10, 20, 50]).slice().sort((a, b) => a - b);
    return `${linesHtml()}
      ${
        payout
          ? `<div class="due payout"><small>Auszahlen</small><b class="num">↑ ${eur(-total)}</b></div>`
          : `${rechnungHtml()}
      <div class="cash">${notes
        .map(v => {
          const c = Math.round(v * 100),
            n = ui.payParts.filter(x => x === c).length;
          return `<button data-g="${c}">${scheinText(v)}${n ? `<span class="cnt">${n}×</span>` : ''}</button>`;
        })
        .join('')}</div>
      <div class="givenrow"><input id="g-in" inputmode="decimal" placeholder="Betrag" aria-label="Gegebener Betrag" value="${esc(ui.payInput)}">
        <span>${ui.payParts.length ? `<button class="mini-btn" data-x="undo" aria-label="Letzten Betrag entfernen">↶</button>` : ''}${ui.payGiven != null ? '<button class="mini-btn" data-x="reset">Zurücksetzen</button>' : ''}</span></div>`
      }`;
  },
  footer: () => {
    const t = cartTotal(),
      short = t >= 0 && ui.payGiven != null && ui.payGiven < t;
    return `<button class="btn ghost" data-close>Zurück</button><button class="btn${t < 0 ? ' payout' : ''}" style="flex:1" data-x="save" ${short ? 'disabled' : ''}>${t < 0 ? 'Ausgezahlt' : ui.payGiven == null ? 'Passend bezahlt' : 'Bezahlt'}</button>`;
  },
  bind: root => {
    bindLines(root);
    root.querySelectorAll('[data-g]').forEach(b =>
      b.addEventListener('click', () => {
        ui.payParts.push(+b.dataset.g);
        ui.payGiven = ui.payParts.reduce((a, x) => a + x, 0);
        ui.payInput = '';
        render();
      })
    );
    const gi = root.querySelector('#g-in');
    if (gi)
      gi.addEventListener('input', () => {
        ui.payInput = gi.value;
        const v = parseFloat(gi.value.replace(',', '.'));
        ui.payGiven = isNaN(v) ? null : Math.round(v * 100);
        ui.payParts = [];
        const pos = gi.selectionStart;
        render();
        const n = app.querySelector('#g-in');
        n.focus();
        n.setSelectionRange(pos, pos);
      });
    const x = (k, f) => {
      const b = root.querySelector(`[data-x="${k}"]`);
      if (b) b.addEventListener('click', f);
    };
    x('undo', () => {
      ui.payParts.pop();
      ui.payGiven = ui.payParts.length ? ui.payParts.reduce((a, v) => a + v, 0) : null;
      render();
    });
    x('reset', () => {
      ui.payGiven = null;
      ui.payParts = [];
      ui.payInput = '';
      render();
    });
    x('save', saveBon);
    const sr = root.querySelector('[data-sprest]');
    if (sr)
      sr.addEventListener('click', () => {
        ui.spWahl = !ui.spWahl;
        render();
      });
    root.querySelectorAll('[data-sp]').forEach(b =>
      b.addEventListener('click', () => {
        const rest = ui.payGiven - cartTotal();
        if (b.dataset.sp === 'rest') {
          S.cart[SPENDE] = (S.cart[SPENDE] || 0) + rest;
          ui.spWahl = false;
          return render();
        }
        ui.spZurueck = 'pay';
        ui.spMax = rest;
        go('spende');
      })
    );
  }
};
/* Spende mit freiem Betrag (Herz neben „Kassieren“ oder Teil des Rückgelds) */
OV.spende = {
  open: () => {
    ui.spInput = '';
  },
  titel: () => 'Spende',
  body: () => {
    const max = ui.spZurueck === 'pay' ? ui.spMax : 0;
    const werte = [50, 100, 200, 500, 1000, 2000].filter(c => !max || c < max);
    return `${max ? `<p class="muted">Rückgeld ${eur(max)}</p>` : S.cart[SPENDE] ? `<p class="muted">Bisher ${eur(S.cart[SPENDE])}</p>` : ''}
      <div class="cash">${werte.map(c => `<button data-spb="${c}">${scheinText(c / 100)}</button>`).join('')}</div>
      <div class="givenrow"><input id="sp-in" inputmode="decimal" placeholder="Betrag" aria-label="Spendenbetrag" value="${esc(ui.spInput)}"></div>`;
  },
  footer: () => `<button class="btn ghost" data-x="spzu">Zurück</button><button class="btn" style="flex:1" data-x="spok">Hinzufügen</button>`,
  bind: root => {
    const fertig = c => {
      if (!(c > 0)) return toast('Betrag prüfen');
      S.cart[SPENDE] = (S.cart[SPENDE] || 0) + c;
      zurueck();
    };
    const zurueck = () => {
      if (ui.spZurueck === 'pay') {
        ui.payBehalten = true;
        ui.spZurueck = null;
        return go('pay');
      }
      ui.overlay = null;
      render();
    };
    root.querySelectorAll('[data-spb]').forEach(b => b.addEventListener('click', () => fertig(+b.dataset.spb)));
    const i = root.querySelector('#sp-in');
    i.addEventListener('input', () => (ui.spInput = i.value));
    i.addEventListener('keydown', e => {
      if (e.key === 'Enter') fertig(Math.round(parseFloat(i.value.replace(',', '.')) * 100));
    });
    root.querySelector('[data-x="spok"]').addEventListener('click', () => fertig(Math.round(parseFloat((i.value || '').replace(',', '.')) * 100)));
    root.querySelector('[data-x="spzu"]').addEventListener('click', zurueck);
  }
};

function saveBon() {
  const lines = cartLines();
  if (!lines.length) return;
  const total = cartTotal(),
    nt = S.nachtrag,
    ko = S.korrektur;
  const gegeben = nt || ko ? null : total < 0 ? 0 : ui.payGiven == null ? total : ui.payGiven;
  const bon = {
    bon_id: uid(),
    zeit: nt ? nt.zeit : ko ? ko.zeit : jetzt().toISOString(),
    stand_id: nt ? nt.stand_id : ko ? ko.stand_id : S.stand_id,
    benutzer_id: S.user.benutzer_id,
    geraet_id: S.geraet_id,
    anzahl_artikel: cartCount(),
    summe: total,
    gegeben,
    rueckgeld: nt || ko ? null : total < 0 ? -total : gegeben - total,
    status: 'ok',
    art: nt ? 'nachtrag' : 'kasse',
    korrektur_von: ko ? ko.bon_id : '',
    positionen: lines.map((l, i) => ({
      pos_nr: i + 1,
      produkt_id: l.p.produkt_id,
      produktname: l.p.name,
      kategorie: l.p.kategorie,
      einzelpreis: l.einzel,
      menge: l.menge,
      zeilensumme: l.summe
    }))
  };
  // Korrektur: erst jetzt den alten Bon stornieren
  if (ko) stornoEnqueue(ko.bon_id, true);
  S.bons.push(bon);
  S.cart = {};
  ui.overlay = null;
  S.nachtrag = null;
  S.korrektur = null;
  ui.rueckgeld = nt
    ? null
    : ko
      ? total !== ko.summe
        ? { diff: true, betrag: total - ko.summe }
        : null
      : total < 0
        ? { aus: true, betrag: -total }
        : bon.rueckgeld > 0
          ? { betrag: bon.rueckgeld, gegeben: ui.payGiven }
          : null;
  if (nt) S.nachtrag = nt; // Nachtrag: mehrere Bons nacheinander
  enqueue('Bon', bon);
  if (ko && ko.zurueck) {
    const r = ui.rueckgeld;
    ui.rueckgeld = null;
    go(ko.zurueck);
    toast(r ? 'Korrigiert · ' + eur(Math.abs(r.betrag)) + (r.betrag > 0 ? ' nachkassieren' : ' zurückgeben') : 'Korrigiert');
    return;
  }
  render();
  if (nt) toast(`Nachtrag ${eur(total)}`);
  else if (ko && !ui.rueckgeld) toast('Korrigiert');
}
/* Bon korrigieren: Inhalt in den Warenkorb, beim Speichern wird der alte storniert; die Uhrzeit bleibt */
function korrekturStarten(b, zurueck) {
  S.cart = {};
  (b.pos || b.positionen || []).forEach(p => {
    const e = p.einzel != null ? p.einzel : p.einzelpreis;
    if (istSpende({ name: p.name || p.produktname }) || (istSpende(prod(p.produkt_id)) && e != null))
      S.cart[SPENDE] = (S.cart[SPENDE] || 0) + (e || 0) * (p.menge || 1);
    else if (prod(p.produkt_id)) S.cart[p.produkt_id] = (S.cart[p.produkt_id] || 0) + p.menge;
  });
  S.korrektur = { bon_id: b.bon_id, zeit: b.zeit, stand_id: b.stand_id || S.stand_id, summe: b.summe, zurueck: zurueck || null };
  S.nachtrag = null;
  ui.rueckgeld = null;
  ui.service = null;
  ui.overlay = null;
  if (S.stand_id !== S.korrektur.stand_id) S.stand_id = S.korrektur.stand_id;
  home();
}
OV.korrigieren = {
  titel: () => 'Bon korrigieren?',
  body: () => {
    const b = ui.korr && (ui.korr.bon || S.bons.find(x => x.bon_id === ui.korr.bon_id));
    return b
      ? `<p style="margin:0;font-size:18px"><b class="num">${eur(b.summe)}</b> · ${fmtClock(b.zeit)}</p><span class="muted">${esc(typeof b.positionen === 'string' ? b.positionen : b.positionen.map(p => p.menge + '× ' + p.produktname).join(', '))}</span>`
      : '';
  },
  footer: () => `<button class="btn ghost" data-close>Abbrechen</button><button class="btn" style="flex:1" data-x="ja">Ändern</button>`,
  bind: root =>
    root.querySelector('[data-x="ja"]').addEventListener('click', () => {
      const b = ui.korr && (ui.korr.bon || S.bons.find(x => x.bon_id === ui.korr.bon_id));
      if (!b) return closeOverlay();
      korrekturStarten(b, ui.korr.zurueck);
    })
};

/* ---------- Info und Bild ---------- */
OV.info = {
  open: pid => {
    ui.info = pid;
  },
  titel: () => (prod(ui.info) || {}).name || '',
  body: () => {
    const p = prod(ui.info);
    if (!p) return '';
    const pics = [];
    if (p.bild) pics.push({ src: imgUrl('bilder', p.bild), name: p.name });
    (p.info || []).filter(i => i.typ === 'bild').forEach(i => pics.push({ src: imgUrl('info', i.name), name: i.name }));
    const av = availOf(S.stand_id, p.produkt_id);
    const verf = !darfKassieren()
      ? ''
      : leitet()
        ? `<div class="seg avail">${[
            ['verfuegbar', 'Verfügbar'],
            ['ausverkauft', 'Ausverkauft'],
            ['nicht_da', 'Ausblenden']
          ]
            .map(([k, t]) => `<button data-v="${k}" aria-pressed="${av === k}">${t}</button>`)
            .join('')}</div>`
        : av === 'verfuegbar'
          ? '<button class="btn ghost wide" data-v="ausverkauft">Ausverkauft melden</button>'
          : '<div class="info-msg">Ausverkauft gemeldet</div>';
    return `<div class="infohead"><b class="num">${eur(preis(p))}</b><span class="muted">${esc(p.kategorie)}</span></div>
      ${verf}
      ${p.verantwortlich ? `<p class="muted" style="margin:0">Verantwortlich: ${esc(p.verantwortlich)}</p>` : ''}
      ${pics.length ? `<div class="gallery">${pics.map(x => `<figure>${x.src ? `<button class="zoom" data-zoom="${esc(x.src)}"><img src="${x.src}" alt="${esc(x.name)}"></button>` : `<div class="ph">${spinHtml}</div>`}</figure>`).join('')}</div>` : ''}
      ${p.beschreibung ? `<p class="desc">${esc(p.beschreibung)}</p>` : ''}
      ${(p.info || [])
        .filter(i => i.typ === 'dok')
        .map(d =>
          d.url
            ? `<a class="doc" href="${esc(d.url)}" target="_blank" rel="noopener"><span class="ic">PDF</span><span>${esc(d.name)}</span></a>`
            : `<div class="doc"><span class="ic">PDF</span><span>${esc(d.name)}</span></div>`
        )
        .join('')}`;
  },
  footer: () =>
    `<button class="btn ghost" data-close${darfKassieren() ? '' : ' style="flex:1"'}>Schließen</button>${darfKassieren() ? `<button class="btn" style="flex:1" data-x="add" ${availOf(S.stand_id, ui.info) !== 'verfuegbar' ? 'disabled' : ''}>+ 1</button>` : ''}`,
  bind: root => {
    root.querySelectorAll('[data-v]').forEach(b =>
      b.addEventListener('click', () => {
        if (b.getAttribute('aria-pressed') === 'true') return;
        if (b.dataset.v === 'verfuegbar') return verfuegbarkeit('verfuegbar');
        ui.verfNeu = b.dataset.v;
        go('verfFrage');
      })
    );
    root.querySelectorAll('[data-zoom]').forEach(b =>
      b.addEventListener('click', () => {
        ui.zoom = b.dataset.zoom;
        go('bild');
      })
    );
    const add = root.querySelector('[data-x="add"]');
    if (add)
      add.addEventListener('click', () => {
        ui.overlay = null;
        change(ui.info, +1);
      });
  }
};
function verfuegbarkeit(status) {
  enqueue('Verfuegbarkeit', { stand_id: S.stand_id, produkt_id: ui.info, status, geaendert_am: new Date().toISOString() });
  if (status !== 'verfuegbar') delete S.cart[ui.info];
  ui.overlay = 'info';
  render();
  toast(status === 'verfuegbar' ? 'Wieder verfügbar' : status === 'ausverkauft' ? 'Als ausverkauft gemeldet' : 'Ausgeblendet');
}
OV.verfFrage = {
  zurueck: () => 'info',
  titel: () => (ui.verfNeu === 'nicht_da' ? 'Ausblenden?' : 'Ausverkauft melden?'),
  body: () =>
    `<p style="margin:0;font-size:18px"><b>${esc((prod(ui.info) || {}).name)}</b> ${ui.verfNeu === 'nicht_da' ? 'an diesem Stand ausblenden?' : 'ist wirklich ausverkauft?'}</p>`,
  footer: () =>
    `<button class="btn ghost" data-close>Abbrechen</button><button class="btn danger" style="flex:1" data-x="ja">${ui.verfNeu === 'nicht_da' ? 'Ausblenden' : 'Ja, ausverkauft'}</button>`,
  bind: root => root.querySelector('[data-x="ja"]').addEventListener('click', () => verfuegbarkeit(ui.verfNeu))
};
OV.bild = {
  screen: true,
  zurueck: () => (ui.page ? null : 'info'),
  body: () => `<div class="zoomview"><img src="${ui.zoom}" alt=""><button class="close big" data-close aria-label="Schließen">×</button></div>`
};

/* ---------- Start ---------- */
let wakeLock = null;
async function keepAwake() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible' && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => {
        wakeLock = null;
      });
    }
  } catch (e) {}
}

window.addEventListener('DOMContentLoaded', async () => {
  if (VORSCHAU) Object.assign(IMG, await idbOeffnen('wmk-dateien').all()); // Bilder der App auf diesem Gerät mitbenutzen
  if (!DEMO || UEBUNG) Object.assign(IMG, await IDB.all());
  if (S.user && !S.user.status) S.user = null;
  if (D && !Array.isArray(D.hinweise)) D.hinweise = [];
  try {
    history.replaceState({ page: null }, '');
  } catch (e) {}
  if (UEBUNG && !S.user && uebungDaten().name) {
    try {
      const r = await api({ aktion: 'anmelden', name: uebungDaten().name, pin: '0000' }, true);
      if (r.ok) return angemeldet(r.benutzer);
    } catch (e) {}
  }
  render();
  if (S.user || S.queue.length) sync();
  // Abgleich: Leitungen öfter (Hinweise), wer nur kassiert seltener; Bons gehen trotzdem sofort raus
  const every = () => {
    const b = Math.max(20, E().abgleich_sekunden || 60);
    return (D && D.rechte && D.rechte.staende.length ? b : b * 2) * 1000;
  };
  (function loop() {
    setTimeout(() => {
      if (!document.hidden) sync();
      loop();
    }, every());
  })();
  window.addEventListener('online', () => {
    net.ok = null;
    sync();
  });
  window.addEventListener('offline', () => {
    net.ok = false;
    paintChip();
  });
  window.addEventListener('popstate', e => {
    if (app.querySelector('[data-ungesp]')) {
      app.querySelector('[data-ungesp]').remove();
      try {
        history.pushState({ page: ui.page }, '');
      } catch (x) {}
      return;
    }
    if (ui.drawer) {
      ui.drawer = false;
      return drawerUmschalten();
    }
    if (ui.overlay) {
      ui.overlay = null;
      return render();
    }
    const p = e.state && e.state.page;
    const weiter = () => {
      ui.page = p && P[p] ? p : null;
      render();
    };
    if (ungespeichert()) {
      try {
        history.pushState({ page: ui.page }, '');
      } catch (x) {}
      return verlassen(weiter);
    }
    weiter();
  });
  let breit = dock();
  window.addEventListener('resize', () => {
    if (dock() !== breit) {
      breit = dock();
      const a = document.activeElement;
      if (!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render();
    }
  });
  try {
    if (navigator.storage && navigator.storage.persist && !DEMO) navigator.storage.persist();
  } catch (e) {}
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      keepAwake();
      sync();
    }
  });
  keepAwake();
  if ('serviceWorker' in navigator && !DEMO) {
    try {
      navigator.serviceWorker.register('sw.js');
    } catch (e) {}
  }
});
