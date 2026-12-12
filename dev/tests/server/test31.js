// Version 3.1: Vorlage Marktleitung, Hinweise mit Absender/Empfänger/Ort, Werkstatt-Figur
const { call, store } = require('./mock');
const ok = (c, m) => {
  console.log((c ? 'OK  ' : 'FAIL') + ' ' + m);
  if (!c) process.exitCode = 1;
};
const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const A = (who, p, post = true) => call(Object.assign({}, p, who), post);
let r = call({ aktion: 'anmelden', name: 'Fritz', pin: '1234', geraet_id: 'gF' }, true);
const F = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gF' };
ok(call({ aktion: 'ping' }).version === '3.1', 'Version 3.1');
const neu = (name, rolle) => {
  const t = A(F, { aktion: 'einladung_erstellen', name }).token;
  const x = call({ aktion: 'registrieren', token: t, pin: '1111', geraet_id: 'g' + name }, true);
  if (rolle) A(F, { aktion: 'benutzer_aendern', ziel_id: x.benutzer.benutzer_id, rolle });
  return { benutzer_id: x.benutzer.benutzer_id, geraet_id: 'g' + name };
};
const M = neu('Mara', 'Marktleitung'),
  S = neu('Sina', 'Standleitung'),
  H = neu('Hugo');

// Vorlage Marktleitung: Produkte nur vorschlagen
let st = A(M, { aktion: 'stammdaten' }, false);
ok(st.benutzer.rechte.produkte === 'vorschlagen' && !st.benutzer.angepasst, 'Marktleitung: Produkte vorschlagen, nicht angepasst');
r = A(M, { aktion: 'produkt_speichern', produkt: { name: 'Apfelpunsch', kategorie: 'Getränke', preis: 300 } });
ok(r.ok && r.vorschlag, 'Marktleitung schlägt neues Produkt vor');
r = A(H, { aktion: 'produkt_speichern', produkt: { name: 'X', kategorie: 'Getränke', preis: 1 } });
ok(!r.ok, 'Helfer ohne Produktrecht: kein Vorschlag');

// Hinweise: von, an, Ort
const MK = A(F, { aktion: 'markt_speichern', markt: { name: 'WM Test', datum_von: heute, datum_bis: heute } }).markt_id;
const SID = A(F, { aktion: 'stand_speichern', stand: { markt_id: MK, name: 'Mandelhütte' } }).stand_id;
A(F, { aktion: 'verantwortung', art: 'stand', ref_id: SID, ziel_id: S.benutzer_id, modus: 'teilen' });
let h = A(S, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'verantwortung');
ok(h && h.von === 'Fritz' && h.ort === 'Mandelhütte · WM Test', 'Verantwortung: Absender und Ort');
h = A(F, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'verantwortung' && x.fremd);
ok(h && h.an === 'Sina', 'Admin sieht fremden Hinweis mit Empfänger');
h = A(F, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'produkt');
ok(h && h.von === 'Mara' && !/Mara/.test(h.text), 'Produktvorschlag: Absender getrennt vom Text');

// Werkstatt-Figur
const fig = { an: true, figur: 'standleitung', g: 'w', teile: ['laterne'] };
ok(!A(M, { aktion: 'figur_setzen', ziel_id: H.benutzer_id, figur: fig }).ok, 'Nur Admins setzen die Figur');
ok(!A(F, { aktion: 'figur_setzen', ziel_id: H.benutzer_id, figur: [1] }).ok, 'Ungültige Figur abgelehnt');
ok(!A(F, { aktion: 'figur_setzen', ziel_id: H.benutzer_id, figur: { x: 'a'.repeat(3000) } }).ok, 'Zu große Figur abgelehnt');
r = A(F, { aktion: 'figur_setzen', ziel_id: H.benutzer_id, figur: fig });
ok(r.ok, 'Admin setzt Figur');
st = A(H, { aktion: 'stammdaten' }, false);
ok(JSON.stringify(st.benutzer.figur) === JSON.stringify(fig), 'Person bekommt ihre Figur');
const v = st.v;
A(F, { aktion: 'figur_setzen', ziel_id: H.benutzer_id, figur: { an: false } });
st = A(H, { aktion: 'stammdaten', v: v, hash: st.hash }, false);
ok(st.benutzer.figur && st.benutzer.figur.an === false, 'Änderung kommt auch beim kurzen Abgleich an');
const liste = A(F, { aktion: 'benutzer_liste' }, false).benutzer;
ok(liste.find(b => b.benutzer_id === H.benutzer_id).figur.an === false, 'Admin-Liste enthält Figur');
A(F, { aktion: 'figur_setzen', ziel_id: H.benutzer_id, figur: null });
ok(A(H, { aktion: 'stammdaten' }, false).benutzer.figur === null, 'Figur entfernt');
ok(store.Benutzer[0].includes('figur'), 'Spalte figur angelegt');
// Über die Warteschlange (so sendet die App)
r = call({ aktion: 'sync', geraet_id: F.geraet_id, eintraege: [{ id: 'f1', typ: 'Aktion', benutzer_id: F.benutzer_id, data: { aktion: 'figur_setzen', ziel_id: H.benutzer_id, figur: { an: true, g: 'w' } } }] }, true);
st = A(H, { aktion: 'stammdaten' }, false);
ok(st.benutzer.figur && st.benutzer.figur.g === 'w', 'Figur über die Warteschlange gesetzt');
