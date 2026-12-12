const { call, store, cacheStore, files } = require('./mock');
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

const MK = A(M, {
  aktion: 'markt_speichern',
  markt: { name: 'WM Test', datum_von: heute, datum_bis: heute, zeiten: [{ datum: heute, von: '08:00', bis: '22:00' }] }
}).markt_id;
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
const q = (who, id, typ, data) =>
  call(
    {
      aktion: 'sync',
      benutzer_id: who.benutzer_id,
      geraet_id: who.geraet_id,
      eintraege: [{ id, typ, benutzer_id: who.benutzer_id, t: Date.now(), data }]
    },
    true
  );
const nachrichtenAn = who => store['Nachrichten'].slice(1).filter(z => z[col('Nachrichten', 'an')] === who.benutzer_id);

// --- Umbenennen ---
A(S, {
  aktion: 'schicht_speichern',
  schicht: { schicht_id: 'ph1', stand_id: SID, datum: heute, von: '10:00', bis: '12:00', aufgabe: 'Kasse', platzhalter: 'Hugo Klein' }
});
ok(!A(M, { aktion: 'benutzer_umbenennen', ziel_id: H.benutzer_id, name: 'Hugo Klein' }).ok, 'Umbenennen nur Admin');
ok(!A(F, { aktion: 'benutzer_umbenennen', ziel_id: H.benutzer_id, name: 'hanna' }).ok, 'Name schon vergeben');
const n0 = nachrichtenAn(H).length;
r = A(F, { aktion: 'benutzer_umbenennen', ziel_id: H.benutzer_id, name: 'Hugo Klein' });
ok(r.ok && r.name === 'Hugo Klein' && r.zugeordnet.schichten === 1, 'Umbenannt, Platzhalter-Schicht zugeordnet');
const sch = store['Schichten'].find(z => z[0] === 'ph1');
ok(sch[col('Schichten', 'benutzer_id')] === H.benutzer_id && sch[col('Schichten', 'status')] === 'geplant', 'Schicht direkt zugeordnet');
ok(nachrichtenAn(H).length === n0 + 1, 'Nachricht an die Person');
ok(call({ aktion: 'anmelden', name: 'Hugo Klein', pin: '1111', geraet_id: 'gHugo' }, true).ok, 'Anmelden mit neuem Namen, gleiche PIN');
ok(
  store['Protokoll'].slice(1).some(z => /Hugo → Hugo Klein/.test(z[3])),
  'Im Änderungslog'
);

// --- schon erledigt ---
call(
  {
    aktion: 'sync',
    benutzer_id: H2.benutzer_id,
    geraet_id: H2.geraet_id,
    eintraege: [
      {
        id: 'v1',
        typ: 'Verfuegbarkeit',
        benutzer_id: H2.benutzer_id,
        t: Date.now(),
        data: { stand_id: SID, produkt_id: 'P001', status: 'ausverkauft' }
      }
    ]
  },
  true
);
A(S, { aktion: 'hinweis_aktion', typ: 'ausverkauft', id: SID + '|P001', aktion2: 'ja' });
r = q(S, 'e1', 'Aktion', { aktion: 'hinweis_aktion', typ: 'ausverkauft', id: SID + '|P001', aktion2: 'ja' });
ok(r.erledigt.includes('e1') && !r.fehler.length, 'Schon bestätigt: kein Fehler');

// --- persönlicher Datenstand ---
let vH = A(H, { aktion: 'stammdaten' }, false).v,
  vS = A(S, { aktion: 'stammdaten' }, false).v;
A(S, { aktion: 'nachricht_gelesen', id: 'alle' });
ok(A(H, { aktion: 'stammdaten', v: vH }, false).gleich, 'Gelesen bei anderen: kein Neuladen');
r = A(S, { aktion: 'stammdaten', v: vS }, false);
ok(!r.gleich, 'Eigenes Gelesen: neuer Stand');
vS = r.v;
A(F, { aktion: 'nachricht_senden', titel: 'Hallo', text: 'x', ziel: { art: 'personen' }, personen: [H.benutzer_id] });
r = A(H, { aktion: 'stammdaten', v: vH }, false);
ok(!r.gleich && r.nachrichten.some(n => n.titel === 'Hallo'), 'Neue Nachricht: Empfänger lädt neu');
ok(A(S, { aktion: 'stammdaten', v: vS }, false).gleich, 'Andere nicht');

// --- gemeinsamer Teil im Zwischenspeicher ---
const vorher = Object.keys(cacheStore).filter(k => /^stamm_.*_n$/.test(k)).length;
const a1 = A(H, { aktion: 'stammdaten' }, false),
  a2 = A(H2, { aktion: 'stammdaten' }, false);
ok(
  Object.keys(cacheStore).some(k => /^stamm_/.test(k)) && JSON.stringify(a1.produkte) === JSON.stringify(a2.produkte) && a1.hash === a2.hash,
  'Gemeinsamer Teil zwischengespeichert'
);
A(M, { aktion: 'produkt_speichern', produkt: { name: 'Neuer Punsch', kategorie: 'Getränke', preis: 300 } });
ok(
  A(H, { aktion: 'stammdaten' }, false).produkte.some(p => p.name === 'Neuer Punsch'),
  'Nach Änderung neu gebaut'
);

// --- Abgleich bringt Daten mit ---
r = call({ aktion: 'sync', benutzer_id: H.benutzer_id, geraet_id: H.geraet_id, mit_stamm: true, stamm_v: '', stamm_hash: '', eintraege: [] }, true);
ok(r.ok && r.stamm && r.stamm.ok && r.stamm.produkte && r.stamm.v === r.v, 'Sync-Antwort enthält Stammdaten');
r = call(
  { aktion: 'sync', benutzer_id: H.benutzer_id, geraet_id: H.geraet_id, mit_stamm: true, stamm_v: r.v, stamm_hash: r.stamm.hash, eintraege: [] },
  true
);
ok(r.stamm && r.stamm.gleich, 'Sync ohne Änderung: kurze Stammdaten');

// --- Warteschlange: Nachricht, Doppelte, Foto ---
const nH = nachrichtenAn(H).length;
const nachricht = {
  aktion: 'nachricht_senden',
  titel: 'Schichtwechsel',
  text: 'a',
  ziel: { art: 'stand', wert: SID },
  personen: [H.benutzer_id],
  bild: 'AAAA'
};
A(S, {
  aktion: 'schicht_speichern',
  schicht: { schicht_id: 'hh', stand_id: SID, datum: heute, von: '14:00', bis: '16:00', aufgabe: 'Kasse', benutzer_id: H.benutzer_id }
});
r = q(M, 'n1', 'Aktion', Object.assign({}, nachricht));
r = q(M, 'n1', 'Aktion', Object.assign({}, nachricht));
const msgs = nachrichtenAn(H).filter(z => z[col('Nachrichten', 'titel')] === 'Schichtwechsel');
ok(r.erledigt.includes('n1') && msgs.length === 1, 'Nachricht über Warteschlange, Wiederholung nicht doppelt');
ok(msgs[0] && /^nachricht_/.test(msgs[0][col('Nachrichten', 'bild')]), 'Foto vorab gespeichert');
r = q(M, 'n2', 'Aktion', {
  aktion: 'nachricht_senden',
  titel: 'Trick',
  text: '',
  ziel: { art: 'stand', wert: SID },
  personen: [H.benutzer_id],
  bild_datei: msgs[0][col('Nachrichten', 'bild')]
});
ok(nachrichtenAn(H).find(z => z[col('Nachrichten', 'titel')] === 'Trick')[col('Nachrichten', 'bild')] === '', 'Fremder Dateiname wird ignoriert');

// --- Warteschlange: Produkt neu mit ID, Stand speichern ---
const anz = () => store['Produkte'].slice(1).filter(z => z[0]).length,
  p0 = anz();
const pd = {
  aktion: 'produkt_speichern',
  neu: true,
  produkt: { produkt_id: 'PX7K2M9Q', name: 'Bratapfel', kategorie: 'Gebäck', preis: 300, aktiv: true, beschreibung: '', info_dateien: [] },
  bild: { data: 'BBBB' }
};
q(M, 'p1', 'Aktion', JSON.parse(JSON.stringify(pd)));
q(M, 'p2', 'Aktion', JSON.parse(JSON.stringify(pd)));
const pz = store['Produkte'].find(z => z[0] === 'PX7K2M9Q');
ok(anz() === p0 + 1 && /^px7k2m9q_/.test(pz[col('Produkte', 'bild')]), 'Neues Produkt mit Geräte-ID und Bild, nicht doppelt');
r = q(M, 's1', 'Aktion', {
  aktion: 'stand_speichern',
  stand: { stand_id: SID, markt_id: MK, name: 'Café Süd' }
});
ok(r.erledigt.includes('s1') && store['Stände'].find(z => z[0] === SID)[col('Stände', 'name')] === 'Café Süd', 'Stand über Warteschlange');

// --- Fehler: Glockennachricht ---
const nM = nachrichtenAn(H).length;
r = q(H, 'f1', 'Aktion', { aktion: 'produkt_speichern', produkt: { name: 'X', kategorie: 'Gebäck', preis: 1 } });
ok(
  r.fehler.length === 1 &&
    nachrichtenAn(H).length === nM + 1 &&
    /Nicht gespeichert: Produkt X/.test(nachrichtenAn(H).at(-1)[col('Nachrichten', 'titel')]),
  'Abgelehnt: Nachricht an die Glocke'
);

// --- direkte Aufrufe: Anfrage-ID ---
