const { call, store } = require('./mock');
const ok = (c, m) => {
  console.log((c ? 'OK  ' : 'FAIL') + ' ' + m);
  if (!c) process.exitCode = 1;
};
const H = n => store[n][0];
const col = (n, c) => H(n).indexOf(c);
const berlin = (d, o) => new Intl.DateTimeFormat('sv-SE', Object.assign({ timeZone: 'Europe/Berlin' }, o)).format(d);
const heute = berlin(new Date(), { year: 'numeric', month: '2-digit', day: '2-digit' });
const hm = d => berlin(d, { hour: '2-digit', minute: '2-digit' });
const jetzt = Date.now();

// migration on first request
let r = call({ aktion: 'ping' });
ok(
  r.version === '3.1' && store['Stände'] && store['Märkte'] && H('Stände')[0] === 'stand_id' && col('Verkäufe', 'stand_id') === 2,
  'Migration: Märkte→Stände, neue Märkte, Spalten umbenannt'
);
ok(
  store['Stände'].slice(1).every(r => r[col('Stände', 'markt_id')] === 'MK001') && store['Märkte'][1][0] === 'MK001',
  'Stände dem übernommenen Markt zugeordnet'
);
ok(/^2026-11-28 10:00-20:00; 2026-11-29 10:00-20:00$/.test(store['Stände'][1][col('Stände', 'standzeiten')]), 'Standzeiten aus Datum erzeugt');

// first login -> admin; second unknown -> rejected
r = call({ aktion: 'anmelden', name: 'Fritz', pin: '1234', geraet_id: 'gF' }, true);
ok(r.ok && r.benutzer.rolle === 'Admin', 'erste Anmeldung Admin');
const F = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gF' };
ok(!call({ aktion: 'anmelden', name: 'Fremd', pin: '1111', geraet_id: 'gX' }, true).ok, 'ohne Einladung keine Registrierung');
ok(call({ aktion: 'stammdaten', benutzer_id: 'xyz', geraet_id: 'g' }).abgemeldet, 'Stammdaten nur für Angemeldete');
ok(
  call(Object.assign({ aktion: 'stammdaten' }, F))
    .maerkte[0].zeiten.map(z => z.datum + ' ' + z.von + '-' + z.bis)
    .join('; ') === '2026-11-28 10:00-20:00; 2026-11-29 10:00-20:00',
  'Marktzeiten aus früheren Standzeiten'
);

// invite Marktleitung Maria, Standleitung Sven, Helfer Hans
const einladen = (name, von) => call(Object.assign({ aktion: 'einladung_erstellen', name }, von), true).token;
const reg = (token, pin, g) => call({ aktion: 'registrieren', token, pin, geraet_id: g }, true);
let tM = einladen('Maria', F);
ok(call({ aktion: 'einladung_info', token: tM }).name === 'Maria', 'Einladung zeigt Namen');
r = reg(tM, '2222', 'gM');
ok(r.ok && r.benutzer.status === 'aktiv', 'Registrierung sofort aktiv');
const M = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gM' };
ok(!reg(tM, '2222', 'gM2').ok, 'Einladung nur einmal');
ok(!call(Object.assign({ aktion: 'hinweise' }, F)).hinweise.some(h => h.typ === 'registrierung'), 'Keine Freigabe nötig');
ok(
  call(Object.assign({ aktion: 'benutzer_aendern', ziel_id: M.benutzer_id, rolle: 'Marktleitung' }, F), true).ok,
  'Admin macht Maria zur Marktleitung'
);
// Maria creates market + stand, assigns Sven later
r = call(Object.assign({ aktion: 'markt_speichern', markt: { name: 'WM Eberbach', ort: 'Eberbach', datum_von: heute, datum_bis: heute } }, M), true);
ok(r.ok && r.markt_id === 'MK002', 'Marktleitung legt Markt an');
const MK = r.markt_id;
const von = hm(new Date(jetzt - 3600e3)),
  bis = hm(new Date(jetzt + 3600e3));
r = call(
  Object.assign(
    {
      aktion: 'stand_speichern',
      stand: { markt_id: MK, name: 'Waffelstand', kategorien: ['Gebäck', 'Pfand'] }
    },
    M
  ),
  true
);
ok(r.ok && r.stand_id === 'S001', 'Stand angelegt');
const S1 = r.stand_id;
ok(!call(Object.assign({ aktion: 'stand_speichern', stand: { markt_id: 'MK001', name: 'X' } }, M), true).ok, 'Marktleitung nicht für fremden Markt');
// Sven Standleitung
let tS = einladen('Sven', M);
r = reg(tS, '3333', 'gS');
const SV = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gS' };
ok(
  call(Object.assign({ aktion: 'benutzer_aendern', ziel_id: SV.benutzer_id, rolle: 'Standleitung' }, M), true).ok,
  'Marktleitung vergibt Standleitung'
);
ok(!call(Object.assign({ aktion: 'benutzer_aendern', ziel_id: SV.benutzer_id, rolle: 'Admin' }, M), true).ok, 'Marktleitung darf keine Admins');
call(Object.assign({ aktion: 'verantwortung', art: 'stand', ref_id: S1, ziel_id: SV.benutzer_id, modus: 'teilen' }, M), true);
const hv = call(Object.assign({ aktion: 'hinweise' }, SV)).hinweise.find(x => x.typ === 'verantwortung');
ok(
  call(Object.assign({ aktion: 'hinweis_aktion', typ: 'verantwortung', id: hv.id, aktion2: 'ja' }, SV), true).ok,
  'Sven für den Stand verantwortlich'
);
let st = call(Object.assign({ aktion: 'stammdaten' }, SV));
ok(st.rechte.staende.join() === S1 && st.staende.some(s => s.stand_id === S1), 'Rechte nur für eigenen Stand');
// Hans helper via Sven invite
let tH = einladen('Hans', SV);
r = reg(tH, '4444', 'gH');
const HA = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gH' };
ok(!call({ aktion: 'stammdaten', benutzer_id: HA.benutzer_id, geraet_id: 'anders' }).ok, 'falsches Gerät abgewiesen');
// Schichten: je Markt und Tag, Stand legt die Leitung fest; Platzhalter, eigene Einträge gelten sofort
ok(
  call(Object.assign({ aktion: 'schicht_speichern', schicht: { stand_id: S1, datum: heute, ganz: true, benutzer_id: HA.benutzer_id } }, SV), true).ok,
  'Schicht geplant'
);
call(
  Object.assign(
    { aktion: 'schicht_speichern', schicht: { markt_id: MK, datum: heute, ganz: false, von: '18:00', bis: '20:00', platzhalter: 'Lena' } },
    SV
  ),
  true
);
ok(call(Object.assign({ aktion: 'stammdaten' }, HA)).zugang[S1] === heute, 'Zugang über Schicht ohne Code');
r = call(Object.assign({ aktion: 'schicht_speichern', schicht: { markt_id: MK, datum: heute, ganz: false, von: '14:00', bis: '16:00' } }, HA), true);
ok(r.ok, 'Helfer trägt sich selbst ein');
let tL = einladen('Lena', SV);
r = reg(tL, '5555', 'gL');
const LE = r.benutzer.benutzer_id;
const sch = call(Object.assign({ aktion: 'stammdaten' }, SV)).schichten.filter(s => s.markt_id === MK && s.datum === heute);
ok(
  sch.length === 2 &&
    sch.some(s => s.benutzer_id === LE && s.von === '18:00') &&
    sch.some(s => s.benutzer_id === HA.benutzer_id && s.von === '14:00' && s.stand_id === S1),
  'Platzhalter verknüpft; eigener Eintrag ändert die Zeit, der Stand bleibt'
);
// prices per market: Pfand category flag
ok(
  !call(
    Object.assign({ aktion: 'kategorie_speichern', alt: 'Pfand', kategorie: 'Pfand2', sortierung: 90, farbe: '#5E6A61', preis_je_markt: true }, M),
    true
  ).ok,
  'Marktleitung darf Kategorien nicht umbenennen'
);
ok(
  call(
    Object.assign({ aktion: 'kategorie_speichern', alt: 'Pfand', kategorie: 'Pfand', sortierung: 90, farbe: '#5E6A61', preis_je_markt: true }, F),
    true
  ).ok,
  'Kategorie Preis je Markt (Admin)'
);
r = call(Object.assign({ aktion: 'preis_speichern', markt_id: MK, produkt_id: 'P004', preis: 300, stand_id: S1 }, SV), true);
ok(r.ok && !r.vorschlag, 'Standverantwortlicher setzt Preis für den Markt');
st = call(Object.assign({ aktion: 'stammdaten' }, HA));
ok(
  st.preise.some(p => p.markt_id === MK && p.produkt_id === 'P004' && p.preis === 300) &&
    st.kategorien.find(k => k.kategorie === 'Pfand').preis_je_markt,
  'Preise in Stammdaten'
);
// product proposal by Standleitung
r = call(Object.assign({ aktion: 'produkt_speichern', produkt: { name: 'Nutella-Waffel', kategorie: 'Gebäck', preis: 350 } }, SV), true);
ok(r.ok && r.vorschlag, 'Standleitung schlägt neues Produkt vor');
ok(!call(Object.assign({ aktion: 'stammdaten' }, HA)).produkte.some(p => p.name === 'Nutella-Waffel'), 'Vorschlag noch nicht in der Kasse');
let hw = call(Object.assign({ aktion: 'hinweise' }, M)).hinweise || [];
ok(!hw.some(h => h.typ === 'produkt'), 'Marktleitung (nur vorschlagen) gibt nicht frei');
hw = call(Object.assign({ aktion: 'hinweise' }, F)).hinweise.filter(h => h.typ === 'produkt');
ok(hw.length === 1 && hw[0].von && hw[0].an === 'Produkte verwalten', 'Admin sieht Vorschlag mit Absender');
call(Object.assign({ aktion: 'hinweis_aktion', typ: 'produkt', id: hw[0].id, aktion2: 'ja' }, F), true);
ok(
  call(Object.assign({ aktion: 'stammdaten' }, HA)).produkte.some(p => p.name === 'Nutella-Waffel'),
  'nach Freigabe sichtbar'
);
// bons: inside time (Hans via schedule) ok; outside standzeit flagged
const bon = (id, zeit, who) => ({
  id,
  typ: 'Bon',
  benutzer_id: who.benutzer_id,
  data: {
    bon_id: id,
    zeit,
    stand_id: S1,
    benutzer_id: who.benutzer_id,
    geraet_id: who.geraet_id,
    anzahl_artikel: 1,
    summe: 250,
    gegeben: 250,
    rueckgeld: 0,
    status: 'ok',
    art: 'kasse',
    positionen: [{ produkt_id: 'P002', produktname: 'Plätzchen', kategorie: 'Gebäck', einzelpreis: 250, menge: 1, zeilensumme: 250 }]
  }
});
call(
  {
    aktion: 'sync',
    geraet_id: HA.geraet_id,
    eintraege: [bon('B1', new Date().toISOString(), HA), bon('B2', new Date(jetzt - 5 * 3600e3).toISOString(), HA)]
  },
  true
);
const V = store['Verkäufe'];
const hin = id => V.find(r => r[0] === id)[col('Verkäufe', 'hinweis')];
ok(hin('B1') === '', 'Bon in Schicht/Standzeit ohne Hinweis');
ok(/außerhalb Marktzeit/.test(hin('B2')), 'Bon außerhalb Marktzeit markiert: ' + hin('B2'));
hw = call(Object.assign({ aktion: 'hinweise' }, SV)).hinweise;
const hb = hw.find(h => h.typ === 'bon');
ok(hb && hb.id === 'B2', 'Hinweis zu bestätigen');
call(Object.assign({ aktion: 'hinweis_aktion', typ: 'bon', id: 'B2', aktion2: 'ja' }, SV), true);
ok(
  V.find(r => r[0] === 'B2')[col('Verkäufe', 'bestaetigt_von')] === SV.benutzer_id &&
    !call(Object.assign({ aktion: 'hinweise' }, SV)).hinweise.some(h => h.typ === 'bon'),
  'Bon bestätigt'
);
// ausverkauft by helper
r = call(
  {
    aktion: 'sync',
    geraet_id: HA.geraet_id,
    eintraege: [
      { id: 'v1', typ: 'Verfuegbarkeit', benutzer_id: HA.benutzer_id, data: { stand_id: S1, produkt_id: 'P002', status: 'ausverkauft' } },
      { id: 'v2', typ: 'Verfuegbarkeit', benutzer_id: HA.benutzer_id, data: { stand_id: S1, produkt_id: 'P002', status: 'nicht_da' } }
    ]
  },
  true
);
ok(r.erledigt.includes('v1') && r.fehler.length === 1, 'Helfer darf nur ausverkauft melden');
hw = call(Object.assign({ aktion: 'hinweise' }, SV)).hinweise;
const ha = hw.find(h => h.typ === 'ausverkauft');
ok(ha, 'Leitung bekommt Ausverkauft-Hinweis');
call(Object.assign({ aktion: 'hinweis_aktion', typ: 'ausverkauft', id: ha.id, aktion2: 'nein' }, SV), true);
ok(!call(Object.assign({ aktion: 'stammdaten' }, HA)).verfuegbarkeit.some(v => v.produkt_id === 'P002'), 'Leitung setzt zurück');
// storno by leitung of other's bon
r = call(
  { aktion: 'sync', geraet_id: SV.geraet_id, eintraege: [{ id: 's1', typ: 'Storno', benutzer_id: SV.benutzer_id, data: { bon_id: 'B1' } }] },
  true
);
ok(r.erledigt.length === 1, 'Standleitung storniert Bon am Stand');
{
  const bl = call(Object.assign({ aktion: 'bons_liste', stand_id: S1, datum: heute }, SV)).bons.find(b => b.bon_id === 'B1');
  ok(bl && bl.status === 'storniert' && bl.storniert_von === 'Sven' && bl.storniert_am, 'Storno: von wem und wann');
}
let tP = einladen('Paul', SV);
r = reg(tP, '6666', 'gP');
const PA = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gP' };
// struktur
st = call(Object.assign({ aktion: 'struktur' }, SV));
ok(st.staende.length === 1 && st.maerkte.length === 1, 'Struktur: Standleitung sieht nur eigenes');
st = call(Object.assign({ aktion: 'struktur' }, F));
ok(st.maerkte.length === 2 && !st.personen, 'Struktur: Admin sieht alles, ohne Personenliste');
// archive stand by Standleitung
r = call(Object.assign({ aktion: 'stand_speichern', stand: { stand_id: S1, name: 'Waffelstand', kategorien: 'ALLE', archiviert: true } }, SV), true);
ok(!r.ok && /Marktverantwortliche/.test(r.fehler), 'Standleitung kann nicht archivieren');
ok(
  call(Object.assign({ aktion: 'stand_speichern', stand: { stand_id: S1, name: 'Waffelstand', kategorien: 'ALLE', archiviert: true } }, M), true).ok,
  'Verantwortliche archiviert'
);
ok(!call(Object.assign({ aktion: 'stammdaten' }, HA)).staende.some(s => s.stand_id === S1), 'archivierter Stand verschwindet');
// login existing, wrong pin
ok(call({ aktion: 'anmelden', name: 'hans', pin: '4444', geraet_id: 'gH2' }, true).ok, 'Wiederanmeldung');
ok(call({ aktion: 'stammdaten', benutzer_id: HA.benutzer_id, geraet_id: 'gH' }).abgemeldet, 'altes Gerät abgemeldet');
