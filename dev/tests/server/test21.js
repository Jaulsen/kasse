const { call, store } = require('./mock');
const ok = (c, m) => {
  console.log((c ? 'OK  ' : 'FAIL') + ' ' + m);
  if (!c) process.exitCode = 1;
};
const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const morgen = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(
  new Date(Date.now() + 864e5)
);
let r = call({ aktion: 'anmelden', name: 'Fritz', pin: '1234', geraet_id: 'gF' }, true);
const F = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gF' };
const tok = call(Object.assign({ aktion: 'einladung_erstellen', name: 'Hans' }, F), true).token;
r = call({ aktion: 'registrieren', token: tok, pin: '4444', geraet_id: 'gH' }, true);
const H = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gH' };
const zeiten = [
  { datum: heute, von: '08:00', bis: '22:00' },
  { datum: morgen, von: '10:00', bis: '20:00' }
];
const MK = call(Object.assign({ aktion: 'markt_speichern', markt: { name: 'M', datum_von: heute, datum_bis: morgen } }, F), true).markt_id;
const S1 = call(Object.assign({ aktion: 'stand_speichern', stand: { markt_id: MK, name: 'A', standzeiten: zeiten } }, F), true).stand_id;
const S2 = call(Object.assign({ aktion: 'stand_speichern', stand: { markt_id: MK, name: 'B', standzeiten: zeiten } }, F), true).stand_id;
const MK2 = call(Object.assign({ aktion: 'markt_speichern', markt: { name: 'N', datum_von: heute, datum_bis: heute } }, F), true).markt_id;
const aktion = (who, d, id) =>
  call({ aktion: 'sync', geraet_id: who.geraet_id, eintraege: [{ id, typ: 'Aktion', benutzer_id: who.benutzer_id, data: d }] }, true);
const zeile = id => store['Schichten'].slice(1).find(z => z[0] === id);
const col = c => store['Schichten'][0].indexOf(c);
// Selbst eintragen: Markt und Tag, ganzer Tag, ohne Stand, gilt sofort
r = aktion(H, { aktion: 'schicht_speichern', schicht: { schicht_id: 'h1', markt_id: MK, datum: heute, ganz: true } }, 'q1');
ok(
  r.erledigt[0] === 'q1' && zeile('h1') && zeile('h1')[col('status')] === 'geplant' && !zeile('h1')[col('stand_id')],
  'Eingetragen für den Markt, gilt sofort'
);
let st = call(Object.assign({ aktion: 'stammdaten' }, H));
ok(st.zugang[S1] === heute && st.zugang[S2] === heute, 'Ohne Stand: kassieren an allen Ständen des Markts');
ok(
  st.schichten.some(s => s.schicht_id === 'h1' && s.ganz && s.markt_id === MK),
  'Schicht mit Markt und ganzem Tag'
);
// Zweiter Eintrag am selben Tag ersetzt den ersten (ein Eintrag je Tag)
r = aktion(
  H,
  { aktion: 'schicht_speichern', schicht: { schicht_id: 'h2', markt_id: MK, datum: heute, ganz: false, von: '12:00', bis: '16:00' } },
  'q2'
);
ok(r.erledigt.length === 1 && !zeile('h2') && zeile('h1')[col('von')] === '12:00', 'Selber Tag: Zeit geändert statt doppelt');
// Zeiten prüfen
ok(
  !call(Object.assign({ aktion: 'schicht_speichern', schicht: { markt_id: MK, datum: morgen, ganz: false, von: '14:00', bis: '12:00' } }, H), true)
    .ok,
  'Zeitfenster prüfen'
);
// Anderer Markt am selben Tag zur selben Zeit: abgelehnt, sonst erlaubt
ok(
  !call(Object.assign({ aktion: 'schicht_speichern', schicht: { markt_id: MK2, datum: heute, ganz: true } }, H), true).ok,
  'Ganzer Tag in einem anderen Markt: abgelehnt'
);
r = call(Object.assign({ aktion: 'schicht_speichern', schicht: { markt_id: MK2, datum: heute, ganz: false, von: '17:00', bis: '19:00' } }, H), true);
ok(r.ok, 'Anderer Markt, andere Zeit: erlaubt ' + (r.fehler || ''));
// Helfer: keinen Stand und keine anderen Personen
ok(
  !call(Object.assign({ aktion: 'schicht_speichern', schicht: { markt_id: MK, datum: morgen, ganz: true, benutzer_id: F.benutzer_id } }, H), true).ok,
  'Helfer trägt niemand anderen ein'
);
call(Object.assign({ aktion: 'schicht_speichern', schicht: { markt_id: MK, stand_id: S2, datum: morgen, ganz: true } }, H), true);
ok(
  call(Object.assign({ aktion: 'stammdaten' }, H)).schichten.some(s => s.datum === morgen && !s.stand_id),
  'Stand legt nur die Leitung fest'
);
// Leitung ordnet den Stand zu
r = call(
  Object.assign(
    {
      aktion: 'schicht_speichern',
      schicht: { schicht_id: 'h1', markt_id: MK, stand_id: S1, datum: heute, ganz: false, von: '12:00', bis: '16:00', benutzer_id: H.benutzer_id }
    },
    F
  ),
  true
);
st = call(Object.assign({ aktion: 'stammdaten' }, H));
ok(r.ok && st.zugang[S1] === heute && !st.zugang[S2], 'Mit Stand: nur dort kassieren');
// Eigener Eintrag ändert die Zeit, der Stand bleibt
call(Object.assign({ aktion: 'schicht_speichern', schicht: { markt_id: MK, datum: heute, ganz: false, von: '11:00', bis: '15:00' } }, H), true);
ok(zeile('h1')[col('stand_id')] === S1 && zeile('h1')[col('von')] === '11:00', 'Stand bleibt bei eigener Änderung');
ok(
  !call(Object.assign({ aktion: 'schicht_speichern', schicht: { markt_id: MK, datum: heute, ganz: true } }, H), true).ok,
  'Ganzer Tag kollidiert mit dem anderen Markt'
);
// Platzhalter, danach registriert: direkt verknüpft
call(Object.assign({ aktion: 'schicht_speichern', schicht: { markt_id: MK, datum: morgen, ganz: true, platzhalter: 'Lena' } }, F), true);
const tL = call(Object.assign({ aktion: 'einladung_erstellen', name: 'Lena' }, F), true).token;
const L = call({ aktion: 'registrieren', token: tL, pin: '5555', geraet_id: 'gL' }, true).benutzer;
ok(
  call(Object.assign({ aktion: 'stammdaten' }, F)).schichten.some(s => s.benutzer_id === L.benutzer_id && s.datum === morgen && !s.platzhalter),
  'Platzhalter direkt verknüpft'
);
// Löschen: eigene direkt, fremde nur mit Personalplan
ok(
  !call(Object.assign({ aktion: 'schicht_loeschen', schicht_id: 'h1' }, { benutzer_id: L.benutzer_id, geraet_id: 'gL' }), true).ok,
  'Fremde Schicht nicht löschbar ohne Recht'
);
r = aktion(H, { aktion: 'schicht_loeschen', schicht_id: 'h1' }, 'q3');
ok(r.erledigt.length === 1 && !zeile('h1'), 'Eigene Schicht direkt gelöscht');
r = aktion(F, { aktion: 'schicht_loeschen', schicht_id: 'gibtsnicht' }, 'q4');
ok(r.erledigt.length === 1, 'Löschen bereits gelöschter Schicht ist ok');
r = aktion(H, { aktion: 'plan_kopieren', stand_id: S1 }, 'q5');
ok(r.fehler.length === 1, 'nicht erlaubte Aktion abgelehnt');
// Stammdaten
st = call(Object.assign({ aktion: 'stammdaten' }, F));
const st2 = call(Object.assign({ aktion: 'stammdaten', hash: st.hash }, F));
ok(st2.unveraendert && st2.schichten.length === st.schichten.length && st.schichten.length >= 2, 'Schichten auch bei unverändertem Hash');
// Schichten aus 2.x mit Stand, ohne Markt, zählen weiter; abgelehnte nicht
store['Schichten'].push(
  store['Schichten'][0].map(
    c => ({ schicht_id: 'alt1', stand_id: S2, datum: morgen, von: '10:00', bis: '12:00', benutzer_id: H.benutzer_id, status: 'geplant' })[c] || ''
  )
);
store['Schichten'].push(
  store['Schichten'][0].map(
    c => ({ schicht_id: 'alt2', stand_id: S1, datum: heute, von: '10:00', bis: '12:00', benutzer_id: L.benutzer_id, status: 'abgelehnt' })[c] || ''
  )
);
st = call(Object.assign({ aktion: 'stammdaten' }, F));
ok(
  st.schichten.some(s => s.schicht_id === 'alt1' && s.markt_id === MK) && !st.schichten.some(s => s.schicht_id === 'alt2'),
  'Alte Schichten: Markt über den Stand, abgelehnte fallen weg'
);
