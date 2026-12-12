const { call, store } = require('./mock');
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
  L = neu('Lars', 'Standleitung'),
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
A(M, { aktion: 'verantwortung', art: 'stand', ref_id: SID, ziel_id: S.benutzer_id, modus: 'teilen' });
A(S, {
  aktion: 'hinweis_aktion',
  typ: 'verantwortung',
  id: A(S, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'verantwortung').id,
  aktion2: 'ja'
});
// --- Kassieren ohne Einteilung: Bon mit Hinweis, Standleitung bestätigt ---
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
    summe: 250,
    gegeben: 250,
    rueckgeld: 0,
    status: 'ok',
    art: 'kasse',
    positionen: [{ produkt_id: 'P001', produktname: 'X', kategorie: 'Gebäck', einzelpreis: 250, menge: 1, zeilensumme: 250 }]
  }
});
call({ aktion: 'sync', benutzer_id: H.benutzer_id, geraet_id: H.geraet_id, eintraege: [bon('B1', H)] }, true);
const vk = () => store['Verkäufe'].slice(1).filter(z => z[0]);
ok(
  vk()
    .find(z => z[0] === 'B1')
    [col('Verkäufe', 'hinweis')].includes('nicht eingeteilt'),
  'Bon ohne Einteilung: Hinweis'
);
let h = A(S, { aktion: 'hinweise' }, false).hinweise.filter(x => x.typ === 'bon');
ok(h.length === 1 && !h[0].freigabe, 'Standleitung sieht den Bon');
A(S, { aktion: 'hinweis_aktion', typ: 'bon', id: 'B1', aktion2: 'ja' });
ok(!A(S, { aktion: 'hinweise' }, false).hinweise.some(x => x.typ === 'bon'), 'Bestätigt');
// eingeteilt (frühe Schicht): Kassieren den ganzen Tag ohne Hinweis
A(S, {
  aktion: 'schicht_speichern',
  schicht: { schicht_id: 'hf1', stand_id: SID, datum: heute, ganz: false, von: '08:00', bis: '09:00', benutzer_id: H.benutzer_id }
});
ok(A(H, { aktion: 'stammdaten' }, false).zugang[SID] === heute, 'Zugang den ganzen Tag');
call({ aktion: 'sync', benutzer_id: H.benutzer_id, geraet_id: H.geraet_id, eintraege: [bon('B2', H)] }, true);
ok(!/nicht eingeteilt/.test(vk().find(z => z[0] === 'B2')[col('Verkäufe', 'hinweis')]), 'Eingeteilt: kein Hinweis');
// --- Eigene Schicht löschen: direkt ---
const nachrichtenAn = who => store['Nachrichten'].slice(1).filter(z => z[col('Nachrichten', 'an')] === who.benutzer_id);
A(S, {
  aktion: 'schicht_speichern',
  schicht: { schicht_id: 'hx1', stand_id: SID, datum: heute, ganz: false, von: '09:00', bis: '10:00', benutzer_id: L.benutzer_id }
});
r = A(L, { aktion: 'schicht_loeschen', schicht_id: 'hx1' });
ok(r.ok && !store['Schichten'].some(z => z[0] === 'hx1'), 'Eigene Schicht: direkt gelöscht');
// --- Zeiten am Markt, gelten für alle Stände ---
const mz = () => store['Märkte'].find(z => z[0] === MK)[col('Märkte', 'marktzeiten')];
const mk = { markt_id: MK, name: 'WM Test', datum_von: heute, datum_bis: heute };
ok(
  /^\d{4}-\d{2}-\d{2} 10:00-20:00$/.test(
    A(M, { aktion: 'stammdaten' })
      .maerkte.find(m => m.markt_id === MK)
      .zeiten.map(z => z.datum + ' ' + z.von + '-' + z.bis)
      .join('; ')
  ),
  'Ohne Zeiten: 10–20 Uhr'
);
r = A(M, {
  aktion: 'markt_speichern',
  markt: Object.assign({}, mk, {
    zeiten: [
      { datum: heute, von: '08:00', bis: '10:00' },
      { datum: '2030-01-01', von: '08:00', bis: '10:00' }
    ]
  })
});
ok(r.ok && mz() === heute + ' 08:00-10:00', 'Marktzeiten gespeichert, Tage außerhalb fallen weg: ' + mz());
r = A(M, { aktion: 'markt_speichern', markt: Object.assign({}, mk, { zeiten: [{ datum: heute, von: '10:00', bis: '08:00' }] }) });
ok(!r.ok && /Zeiten/.test(r.fehler), 'Ende vor Beginn abgelehnt');
r = A(M, { aktion: 'markt_speichern', markt: Object.assign({}, mk, { datum_bis: '2020-01-01' }) });
ok(!r.ok && /Bis liegt vor Von/.test(r.fehler), 'Bis vor Von abgelehnt');
r = A(M, { aktion: 'markt_speichern', markt: Object.assign({}, mk, { zeiten: [{ datum: heute, von: '08:00', bis: '10:00' }] }) });
ok(!('standzeiten' in A(M, { aktion: 'stammdaten' }).staende[0]), 'Stände ohne eigene Zeiten');
// --- Preisvorschlag durch Produktverantwortliche, übernehmen mit Bearbeiten ---
const PID = A(M, {
  aktion: 'produkt_speichern',
  produkt: { name: 'Bratapfel', kategorie: 'Gebäck', preis: 300, verantwortlich_id: H.benutzer_id }
}).produkt_id;
r = A(H, { aktion: 'produkt_speichern', produkt: { produkt_id: PID, name: 'Bratapfel', kategorie: 'Gebäck', preis: 350, beschreibung: 'warm' } });
const pz = () => store['Produkte'].find(z => z[0] === PID),
  pc = c => col('Produkte', c);
ok(
  r.preis_vorschlag && Number(pz()[pc('preis')]) === 3 && Number(pz()[pc('offen_preis')]) === 3.5 && pz()[pc('beschreibung')] === 'warm',
  'Preis als Vorschlag, Beschreibung direkt'
);
h = A(M, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'produktaenderung' && x.id === PID);
ok(
  h && h.preis === 350 && !A(H, { aktion: 'hinweise' }, false).hinweise.some(x => x.typ === 'produktaenderung' && x.id === PID),
  'Preisvorschlag nur bei der Marktleitung'
);
ok(!A(H, { aktion: 'hinweis_aktion', typ: 'produktaenderung', id: PID, aktion2: 'ja' }).ok, 'Produktverantwortliche bestätigt eigenen Preis nicht');
A(M, {
  aktion: 'produkt_speichern',
  vorschlag_uebernehmen: true,
  produkt: { produkt_id: PID, name: 'Bratapfel', kategorie: 'Gebäck', preis: 340, beschreibung: 'warm' }
});
ok(
  Number(pz()[pc('preis')]) === 3.4 &&
    pz()[pc('offen_am')] === '' &&
    nachrichtenAn(H).some(z => z[col('Nachrichten', 'titel')] === 'Änderung übernommen'),
  'Bearbeitet übernommen, Vorschlag geschlossen'
);
// --- Kategorien: Marktleitung nur Farbe ---
A(F, { aktion: 'kategorie_speichern', alt: '', kategorie: 'Süßes', sortierung: 5, farbe: '#112233', preis_je_markt: false });
r = A(M, { aktion: 'kategorie_speichern', alt: 'Süßes', kategorie: 'Süßes', sortierung: 99, farbe: '#445566', preis_je_markt: true });
const kz = store['Kategorien'].find(z => z[0] === 'Süßes');
ok(!r.ok && kz[col('Kategorien', 'farbe')] === '#112233', 'Kategorien nur Admin');
// --- Auswertung mit Pfand ---
const pos = (id, p) => ({
  id,
  typ: 'Bon',
  benutzer_id: S.benutzer_id,
  t: Date.now(),
  data: {
    bon_id: id,
    zeit: new Date().toISOString(),
    stand_id: SID,
    benutzer_id: S.benutzer_id,
    geraet_id: S.geraet_id,
    anzahl_artikel: 1,
    summe: p.reduce((a, x) => a + x[2], 0),
    status: 'ok',
    art: 'kasse',
    positionen: p.map((x, i) => ({
      produkt_id: x[0],
      produktname: x[1],
      kategorie: x[3] || 'Getränke',
      einzelpreis: x[2],
      menge: 1,
      zeilensumme: x[2]
    }))
  }
});
call(
  {
    aktion: 'sync',
    benutzer_id: S.benutzer_id,
    geraet_id: S.geraet_id,
    eintraege: [
      pos('C1', [
        ['G1', 'Glühwein', 350],
        ['PF', 'Pfand Tasse', 300, 'Pfand']
      ]),
      pos('C2', [['PF', 'Pfand Tasse', -300, 'Pfand']]),
      pos('C3', [
        ['G1', 'Glühwein', 350],
        ['PF', 'Pfand Tasse', 300, 'Pfand']
      ])
    ]
  },
  true
);
r = A(M, { aktion: 'auswertung', markt_id: MK }, false);
const w = r.werte[Object.keys(r.werte)[0]];
ok(
  r.ok && w.pfand.ein === 600 && w.pfand.zurueck === 300 && w.produkte.G1.menge === 2 && !w.produkte.PF,
  'Auswertung: Pfand getrennt (600 ein, 300 zurück), Produkte ohne Pfand'
);
ok(!A(S, { aktion: 'auswertung', markt_id: MK }, false).ok, 'Auswertung nicht für Standleitung');
// --- Ändern nur per POST ---
ok(/POST/.test(A(F, { aktion: 'benutzer_loeschen', ziel_id: H2.benutzer_id }, false).fehler || ''), 'Ändernde Aktion per GET abgelehnt');
