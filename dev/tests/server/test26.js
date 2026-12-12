const { call, store, cacheStore } = require('./mock');
const ok = (c, m) => {
  console.log((c ? 'OK  ' : 'FAIL') + ' ' + m);
  if (!c) process.exitCode = 1;
};
const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const A = (who, p, post = true) => call(Object.assign({}, p, who), post);
const col = (t, c) => store[t][0].indexOf(c);
let r = call({ aktion: 'anmelden', name: 'Fritz', pin: '1234', geraet_id: 'gF' }, true);
const F = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gF' };
ok(call({ aktion: 'ping' }).version === '3.1', 'Version 3.0');
const neu = (name, rolle) => {
  const t = A(F, { aktion: 'einladung_erstellen', name }).token;
  const x = call({ aktion: 'registrieren', token: t, pin: '1111', geraet_id: 'g' + name }, true);
  if (rolle) A(F, { aktion: 'benutzer_aendern', ziel_id: x.benutzer.benutzer_id, rolle });
  return { benutzer_id: x.benutzer.benutzer_id, geraet_id: 'g' + name };
};
const M = neu('Mara', 'Marktleitung'),
  S = neu('Sina', 'Standleitung'),
  S2 = neu('Sepp', 'Standleitung'),
  H = neu('Hugo'),
  H2 = neu('Hanna');
// Marktleitung mit angepassten Rechten: Produkte verwalten (ab 3.1 nicht mehr in der Vorlage)
A(F, {
  aktion: 'benutzer_aendern',
  ziel_id: M.benutzer_id,
  rolle: 'Marktleitung',
  rechte: {
    kassieren: true,
    plan: true,
    bons: true,
    nachrichten: true,
    einladen: true,
    vergeben: true,
    auswertung: true,
    produkte: 'verwalten',
    stand: 'alle',
    markt: 'neu'
  }
});

const MK = A(M, { aktion: 'markt_speichern', markt: { name: 'WM Test', datum_von: heute, datum_bis: heute } }).markt_id;
const SID = A(M, {
  aktion: 'stand_speichern',
  stand: { markt_id: MK, name: 'Café' }
}).stand_id;
let v = A(M, { aktion: 'verantwortung', art: 'stand', ref_id: SID, ziel_id: S.benutzer_id, modus: 'teilen' });
let h = A(S, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'verantwortung');
A(S, { aktion: 'hinweis_aktion', typ: 'verantwortung', id: h.id, aktion2: 'ja' });
A(S, {
  aktion: 'schicht_speichern',
  schicht: { schicht_id: 'h1', stand_id: SID, datum: heute, von: '10:00', bis: '14:00', aufgabe: 'Kasse', benutzer_id: H.benutzer_id }
});

// Produkte: Suchbegriffe, Sortierung nur Admin, Kategorien nur Admin
r = A(M, {
  aktion: 'produkt_speichern',
  produkt: { name: 'Glühwein rot', kategorie: 'Getränke', preis: 350, sortierung: 99, suchbegriffe: 'Punsch, heißer Wein' }
});
const PID = r.produkt_id,
  P = store['Produkte'],
  cp = c => col('Produkte', c);
const zeile = () => P.find(z => z[0] === PID);
ok(
  zeile()[cp('suchbegriffe')] === 'Punsch, heißer Wein' && Number(zeile()[cp('sortierung')]) !== 99,
  'Suchbegriffe gespeichert, Sortierung der Marktleitung ignoriert'
);
ok(
  A(H, { aktion: 'stammdaten' }, false).produkte.find(p => p.produkt_id === PID).suchbegriffe === 'Punsch, heißer Wein',
  'Suchbegriffe in Stammdaten'
);
A(F, {
  aktion: 'produkt_speichern',
  produkt: { produkt_id: PID, name: 'Glühwein rot', kategorie: 'Getränke', preis: 350, sortierung: 5, suchbegriffe: 'Punsch' }
});
ok(Number(zeile()[cp('sortierung')]) === 5, 'Admin setzt Sortierung');
ok(
  !A(M, { aktion: 'kategorie_speichern', kategorie: 'Neu', sortierung: 1 }).ok &&
    A(F, { aktion: 'kategorie_speichern', kategorie: 'Neu', sortierung: 1 }).ok &&
    A(F, { aktion: 'kategorie_speichern', alt: 'Neu', kategorie: 'Neu3', sortierung: 1 }).ok,
  'Kategorien nur Admin'
);

// Protokoll
A(F, { aktion: 'benutzer_aendern', ziel_id: H2.benutzer_id, rolle: 'Standleitung' });
A(M, { aktion: 'preis_speichern', markt_id: MK, produkt_id: PID, preis: 400, stand_id: SID });
const bon = (id, who) => ({
  id,
  typ: 'Bon',
  benutzer_id: who.benutzer_id,
  t: Date.now(),
  data: {
    bon_id: id,
    zeit: new Date().toISOString(),
    stand_id: SID,
    benutzer_id: who.benutzer_id,
    geraet_id: who.geraet_id,
    anzahl_artikel: 1,
    summe: 350,
    gegeben: 350,
    rueckgeld: 0,
    status: 'ok',
    art: 'kasse',
    positionen: [{ produkt_id: PID, produktname: 'Glühwein rot', kategorie: 'Getränke', einzelpreis: 350, menge: 1, zeilensumme: 350 }]
  }
});
call({ aktion: 'sync', geraet_id: H.geraet_id, eintraege: [bon('B1', H)] }, true);
call(
  {
    aktion: 'sync',
    geraet_id: S.geraet_id,
    eintraege: [{ id: 's1', typ: 'Storno', benutzer_id: S.benutzer_id, t: Date.now(), data: { bon_id: 'B1' } }]
  },
  true
);
// Korrektur: neuer Bon mit ursprünglicher Zeit und Verweis
const k = bon('B2', S);
k.data.korrektur_von = 'B1';
k.data.zeit = store['Verkäufe'].find(z => z[0] === 'B1')[col('Verkäufe', 'zeit')].toISOString();
call({ aktion: 'sync', geraet_id: S.geraet_id, eintraege: [k] }, true);
ok(store['Verkäufe'].find(z => z[0] === 'B2')[col('Verkäufe', 'korrektur_von')] === 'B1', 'Korrektur verweist auf ursprünglichen Bon');
const log = A(F, { aktion: 'protokoll' }, false).eintraege;
ok(
  ['Personen', 'Preise', 'Storno', 'Produkte', 'Märkte', 'Stände', 'Verantwortung'].every(kat => log.some(e => e.kategorie === kat)),
  'Protokoll: alle Kategorien: ' + [...new Set(log.map(e => e.kategorie))].join(',')
);
ok(log.some(e => /Hanna: Rolle Helfer → Standleitung/.test(e.text)) && log.some(e => /Bon von Hugo/.test(e.text)), 'Protokoll mit lesbarem Text');
ok(!A(M, { aktion: 'protokoll' }, false).ok, 'Protokoll nur Admin');
for (let i = 0; i < 105; i++) A(M, { aktion: 'preis_speichern', markt_id: MK, produkt_id: PID, preis: 400 + i, stand_id: SID });
const preise = store['Protokoll'].filter(z => z[0] === 'Preise');
ok(preise.length === 100 && preise.some(z => /5,04 €/.test(z[3])), 'Je Kategorie höchstens 100, älteste ersetzt');

// Nachrichten
ok(!A(S2, { aktion: 'nachricht_senden', titel: 'x', ziel: { art: 'stand', wert: SID } }).ok, 'Nicht verantwortliche Standleitung schreibt nicht');
r = A(S, { aktion: 'empfaenger', ziel: { art: 'stand', wert: SID } }, false);
ok(r.ok && r.personen.some(p => p.name === 'Hugo') && !r.personen.some(p => p.name === 'Hanna'), 'Empfänger: Leute des Stands');
r = A(S, { aktion: 'nachricht_senden', titel: 'Morgen', text: 'Zeile 1\nZeile 2', ziel: { art: 'stand', wert: SID }, personen: [H.benutzer_id] });
ok(r.ok && r.anzahl === 1, 'Verantwortliche schreibt an ausgewählte Person');
ok(!A(S, { aktion: 'nachricht_senden', titel: 'x', ziel: { art: 'alle' } }).ok, 'Verantwortliche nicht an alle');
r = A(F, {
  aktion: 'nachricht_senden',
  titel: 'Foto',
  text: '',
  ziel: { art: 'personen' },
  personen: [H.benutzer_id, H2.benutzer_id],
  bild: Buffer.from('jpg').toString('base64')
});
ok(r.ok && r.anzahl === 2, 'Admin an Personen mit Foto');
let n = A(H, { aktion: 'stammdaten' }, false).nachrichten;
const nf = n.find(x => x.titel === 'Foto');
ok(nf && nf.bild && n.find(x => x.titel === 'Morgen').text === 'Zeile 1\nZeile 2', 'Empfänger sieht Foto-Hinweis und Zeilenumbruch');
ok(A(H, { aktion: 'nachricht_bild', id: nf.id }, false).ok && !A(S2, { aktion: 'nachricht_bild', id: nf.id }, false).ok, 'Foto nur für Empfänger');
// 7 Tage sichtbar, 30 Tage löschen
const N = store['Nachrichten'],
  cn = c => col('Nachrichten', c);
N.push(['alt1', H.benutzer_id, 'Uralt', '', '', new Date(Date.now() - 40 * 864e5), new Date(Date.now() - 39 * 864e5), '']);
N.push(['alt2', H.benutzer_id, 'Woche', '', '', new Date(Date.now() - 10 * 864e5), new Date(Date.now() - 9 * 864e5), '']);
N.push(['alt3', H.benutzer_id, 'Gestern', '', '', new Date(Date.now() - 2 * 864e5), new Date(Date.now() - 864e5), '']);
n = A(H, { aktion: 'stammdaten' }, false).nachrichten;
ok(n.some(x => x.titel === 'Gestern') && !n.some(x => x.titel === 'Woche'), 'Gelesene 7 Tage sichtbar');
Object.keys(cacheStore)
  .filter(x => x.startsWith('aufgeraeumt_'))
  .forEach(x => delete cacheStore[x]);
call(
  {
    aktion: 'sync',
    geraet_id: H.geraet_id,
    eintraege: [{ id: 'g1', typ: 'Aktion', benutzer_id: H.benutzer_id, t: Date.now(), data: { aktion: 'nachricht_gelesen', id: 'alle' } }]
  },
  true
);
ok(
  !store['Nachrichten'].some(z => z[0] === 'alt1') &&
    store['Nachrichten'].some(z => z[0] === 'alt2') &&
    store['Nachrichten'].some(z => z[2] === 'Morgen'),
  'Nach 30 Tagen gelöscht, Rest bleibt'
);

// Rückmeldungen: eigene nicht selbst bearbeiten
call(
  {
    aktion: 'sync',
    geraet_id: S.geraet_id,
    eintraege: [
      {
        id: 'r1',
        typ: 'Rueckmeldung',
        benutzer_id: S.benutzer_id,
        t: Date.now(),
        data: { rm_id: 'rm1', benutzer_id: S.benutzer_id, stand_id: SID, typ: 'Problem', text: 'x' }
      }
    ]
  },
  true
);
ok(
  !A(S, { aktion: 'rueckmeldung_status', rm_id: 'rm1', status: 'in Arbeit' }).ok &&
    !A(S2, { aktion: 'rueckmeldung_status', rm_id: 'rm1', status: 'in Arbeit' }).ok,
  'Rückmeldungen nur für Admins'
);
ok(
  !A(S2, { aktion: 'hinweise' }, false).hinweise.some(x => x.typ === 'rueckmeldung') && !A(S2, { aktion: 'rueckmeldungen_liste' }, false).ok,
  'Standleitung sieht keine Rückmeldungen'
);
ok(A(F, { aktion: 'rueckmeldung_status', rm_id: 'rm1', status: 'in Arbeit' }).ok, 'Admin setzt Status');
