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
ok(r.benutzer.rechte.admin && r.benutzer.rolle === 'Admin', 'Erste Person: Admin mit allen Rechten');
const reg = (token, name) => {
  const x = call({ aktion: 'registrieren', token, pin: '1111', geraet_id: 'g' + name }, true);
  return x.ok ? { benutzer_id: x.benutzer.benutzer_id, geraet_id: 'g' + name, info: x.benutzer } : x;
};
const neu = (name, rolle, von = F, rechte) => reg(A(von, { aktion: 'einladung_erstellen', name, rolle, rechte }).token, name);
const liste = who => A(who, { aktion: 'benutzer_liste' }, false).benutzer;

// --- Einladen mit Rolle, Rechte vor der Registrierung ---
r = A(F, { aktion: 'einladung_erstellen', name: 'Lea', rolle: 'Standleitung' });
ok(r.ok && r.benutzer.status === 'eingeladen' && r.benutzer.rolle === 'Standleitung', 'Eingeladen mit Rolle');
const leaId = r.benutzer.benutzer_id,
  tLea = r.token;
ok(
  liste(F).some(b => b.name === 'Lea' && b.status === 'eingeladen'),
  'Eingeladene in der Liste'
);
r = A(F, { aktion: 'benutzer_aendern', ziel_id: leaId, rolle: 'Standleitung', rechte: { kassieren: true, plan: true, auswertung: true } });
ok(r.ok && r.benutzer.angepasst && r.benutzer.rechte.auswertung && !r.benutzer.rechte.bons, 'Rechte vor der Registrierung angepasst');
ok(!call({ aktion: 'anmelden', name: 'Lea', pin: '1111', geraet_id: 'gx' }, true).ok, 'Anmelden ohne Einladungslink nicht möglich');
ok(!A(F, { aktion: 'benutzer_aendern', ziel_id: leaId, status: 'gesperrt' }).ok, 'Sperren erst nach Registrierung');
const L = reg(tLea, 'Lea');
ok(L.info.status === 'aktiv' && L.info.rechte.auswertung && L.info.angepasst, 'Registriert: sofort aktiv mit vorab vergebenen Rechten');
ok(
  store['Nachrichten'].slice(1).some(z => z[col('Nachrichten', 'an')] === F.benutzer_id && /Registriert: Lea/.test(z[col('Nachrichten', 'titel')])),
  'Einladende Person bekommt Nachricht'
);
ok(!reg(tLea, 'Lea').benutzer_id, 'Link nur einmal');
r = A(F, { aktion: 'einladung_erstellen', name: 'Tim' });
const tim = r.benutzer.benutzer_id;
const t2 = A(F, { aktion: 'einladung_erstellen', ziel_id: tim }).token;
ok(t2 && t2 !== r.token && call({ aktion: 'einladung_info', token: t2 }).name === 'Tim', 'Neuer Link für Eingeladene');

// --- Nur eigene Rechte vergeben ---
const M = neu('Mara', 'Marktleitung'),
  S = neu('Sina', 'Standleitung');
ok(!A(S, { aktion: 'einladung_erstellen', name: 'Max', rolle: 'Marktleitung' }).ok, 'Standleitung lädt keine Marktleitung ein');
ok(!A(S, { aktion: 'einladung_erstellen', name: 'Max', rechte: { kassieren: true, auswertung: true } }).ok, 'Keine Rechte, die man nicht hat');
const H = neu('Hugo', 'Helfer', S);
ok(H.info && H.info.rolle === 'Helfer', 'Standleitung lädt Helfer ein');
ok(
  A(S, { aktion: 'benutzer_aendern', ziel_id: H.benutzer_id, rolle: 'Helfer', rechte: { kassieren: true, plan: true } }).ok,
  'Standleitung passt Helfer an (Teilmenge)'
);
ok(!A(S, { aktion: 'benutzer_aendern', ziel_id: M.benutzer_id, rolle: 'Helfer' }).ok, 'Höhere Person nicht bearbeitbar');
ok(
  !A(S, { aktion: 'benutzer_aendern', ziel_id: H.benutzer_id, gruppe_id: '' }).ok &&
    !A(S, { aktion: 'benutzer_aendern', ziel_id: H.benutzer_id, neue_pin: '9999' }).ok,
  'PIN und Gruppe nur Admin'
);
const lsS = liste(S);
ok(lsS.find(b => b.name === 'Hugo').bearbeitbar && !lsS.find(b => b.name === 'Mara').bearbeitbar, 'Liste zeigt, wen man bearbeiten darf');
ok(
  A(S, { aktion: 'benutzer_aendern', ziel_id: H.benutzer_id, status: 'gesperrt' }).ok &&
    A(S, { aktion: 'benutzer_aendern', ziel_id: H.benutzer_id, status: 'aktiv' }).ok,
  'Sperren und freigeben'
);
ok(!A(H, { aktion: 'benutzer_liste' }).ok, 'Ohne Recht keine Personenliste');
ok(!A(F, { aktion: 'benutzer_aendern', ziel_id: F.benutzer_id, rolle: 'Marktleitung' }).ok, 'Letzter Admin bleibt Admin');

// --- Markt, Stände, Schichten für mehrere Stände ---
const MK = A(M, { aktion: 'markt_speichern', markt: { name: 'WM', datum_von: heute, datum_bis: heute } }).markt_id;
const z = [{ datum: heute, von: '08:00', bis: '22:00' }];
const S1 = A(M, { aktion: 'stand_speichern', stand: { markt_id: MK, name: 'Café', standzeiten: z } }).stand_id;
const S2 = A(M, { aktion: 'stand_speichern', stand: { markt_id: MK, name: 'Punsch', standzeiten: z } }).stand_id;
const MK2 = A(F, { aktion: 'markt_speichern', markt: { name: 'Basar', datum_von: heute, datum_bis: heute } }).markt_id;
const S3 = A(F, { aktion: 'stand_speichern', stand: { markt_id: MK2, name: 'Basar', standzeiten: z } }).stand_id;
ok(!A(S, { aktion: 'markt_speichern', markt: { name: 'Neu' } }).ok, 'Ohne Recht keine Märkte anlegen');
ok(A(M, { aktion: 'stammdaten' }, false).rechte.stand_aendern.includes(S1), 'Marktleitung richtet Stände ein');
r = A(M, {
  aktion: 'schicht_speichern',
  schicht: { staende: [S1, S2], datum: heute, von: '08:00', bis: '10:00', aufgabe: 'Kasse', benutzer_id: L.benutzer_id }
});
ok(r.ok && r.schicht_ids.length === 2, 'Eine Schicht für zwei Stände');
let st = A(L, { aktion: 'stammdaten' }, false);
ok(st.zugang[S1] === heute && st.zugang[S2] === heute, 'Kassieren an beiden Ständen, den ganzen Tag');
ok(
  !A(M, {
    aktion: 'schicht_speichern',
    schicht: { staende: [S1, S3], datum: heute, von: '12:00', bis: '13:00', aufgabe: 'Kasse', benutzer_id: L.benutzer_id }
  }).ok,
  'Nur Stände eines Markts'
);
ok(
  !A(F, {
    aktion: 'schicht_speichern',
    schicht: { stand_id: S3, datum: heute, von: '09:00', bis: '11:00', aufgabe: 'Kasse', benutzer_id: L.benutzer_id }
  }).ok,
  'Anderer Markt zur selben Zeit: abgelehnt'
);
ok(
  !A(M, {
    aktion: 'schicht_speichern',
    schicht: { stand_id: S1, datum: heute, von: '09:00', bis: '11:00', aufgabe: 'Waffeln', benutzer_id: L.benutzer_id }
  }).ok,
  'Selber Stand zur selben Zeit: abgelehnt'
);

// --- Kassieren nur mit Recht ---
A(M, { aktion: 'benutzer_aendern', ziel_id: H.benutzer_id, rolle: 'Helfer', rechte: {} });
A(M, {
  aktion: 'schicht_speichern',
  schicht: { stand_id: S1, datum: heute, von: '08:00', bis: '10:00', aufgabe: 'Kasse', benutzer_id: H.benutzer_id }
});
ok(!Object.keys(A(H, { aktion: 'stammdaten' }, false).zugang).length, 'Ohne Recht Kassieren kein Zugang');
const bon = (id, who) => ({
  id,
  typ: 'Bon',
  benutzer_id: who.benutzer_id,
  t: Date.now(),
  data: {
    bon_id: id,
    zeit: new Date().toISOString(),
    stand_id: S1,
    benutzer_id: who.benutzer_id,
    geraet_id: who.geraet_id,
    anzahl_artikel: 1,
    summe: 100,
    gegeben: 100,
    rueckgeld: 0,
    status: 'ok',
    art: 'kasse',
    positionen: []
  }
});
call({ aktion: 'sync', benutzer_id: H.benutzer_id, geraet_id: H.geraet_id, eintraege: [bon('K1', H)] }, true);
ok(/ohne Recht Kassieren/.test(store['Verkäufe'].find(x => x[0] === 'K1')[col('Verkäufe', 'hinweis')]), 'Bon ohne Recht: Hinweis');

// --- Einzelne Rechte ---
ok(A(L, { aktion: 'auswertung' }, false).ok && !A(S, { aktion: 'auswertung' }, false).ok, 'Auswertung nur mit Recht');
A(F, {
  aktion: 'benutzer_aendern',
  ziel_id: S.benutzer_id,
  rolle: 'Standleitung',
  rechte: Object.assign({}, A(S, { aktion: 'stammdaten' }, false).benutzer.rechte, { stand: 'alle' })
});
st = A(S, { aktion: 'stammdaten' }, false);
ok(st.rechte.stand_aendern.includes(S1) && st.rechte.stand_aendern.includes(S2) && st.benutzer.angepasst, 'Angepasst: alle Stände einrichten');
ok(
  !A(M, { aktion: 'kategorie_speichern', kategorie: 'Neu' }).ok && A(F, { aktion: 'kategorie_speichern', kategorie: 'Neu' }).ok,
  'Kategorien nur Admin'
);
ok(!A(M, { aktion: 'benutzer_umbenennen', ziel_id: H.benutzer_id, name: 'Hugo B' }).ok, 'Umbenennen nur Admin');
ok(!A(M, { aktion: 'benutzer_loeschen', ziel_id: H.benutzer_id }).ok, 'Löschen nur Admin');
// Standleitung als Schichtaufgabe nur für Personen mit Leitungsrechten
ok(
  !A(M, {
    aktion: 'schicht_speichern',
    schicht: { stand_id: S2, datum: heute, von: '12:00', bis: '13:00', aufgabe: 'Standleitung', benutzer_id: H.benutzer_id }
  }).ok,
  'Standleitung-Schicht nur mit Leitungsrechten'
);
// Glocke: Bon-Hinweise nur mit Recht „Bons verwalten“
A(M, { aktion: 'zustaendigkeit', art: 'stand', ref_id: S1, ziel_id: L.benutzer_id, an: true });
ok(!A(L, { aktion: 'hinweise' }, false).hinweise.some(h => h.typ === 'bon'), 'Ohne „Bons verwalten“ keine Bon-Hinweise');
ok(!A(L, { aktion: 'hinweis_aktion', typ: 'bon', id: 'K1', aktion2: 'ja' }).ok, 'und keine Bestätigung');
ok(A(L, { aktion: 'plan', stand_id: S1 }, false).leitung, 'Personalplan mit Recht');
// Schicht mit eigener ID für mehrere Stände (Warteschlange): IDs ID, IDm1; Wiederholung ohne Doppelte
const q = (who, id, d) =>
  call(
    {
      aktion: 'sync',
      benutzer_id: who.benutzer_id,
      geraet_id: who.geraet_id,
      eintraege: [{ id, typ: 'Aktion', benutzer_id: who.benutzer_id, t: Date.now(), data: d }]
    },
    true
  );
const sm = {
  aktion: 'schicht_speichern',
  schicht: { schicht_id: 'mx1', staende: [S1, S2], datum: heute, von: '16:00', bis: '18:00', aufgabe: 'Kasse', benutzer_id: M.benutzer_id }
};
q(M, 'w1', sm);
q(M, 'w2', sm);
const mx = store['Schichten']
  .slice(1)
  .filter(z => /^mx1/.test(z[0]))
  .map(z => z[0] + ':' + z[1]);
ok(mx.length === 2 && mx.includes('mx1:' + S1) && mx.includes('mx1m1:' + S2), 'Mehrere Stände mit eigener ID, keine Doppelten: ' + mx.join(','));
