const { call, store } = require('./mock');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
const H = n => store[n][0];
const col = (n, c) => H(n).indexOf(c);
const berlin = (d, o) => new Intl.DateTimeFormat('sv-SE', Object.assign({ timeZone: 'Europe/Berlin' }, o)).format(d);
const heute = berlin(new Date(), { year: 'numeric', month: '2-digit', day: '2-digit' });
const hm = d => berlin(d, { hour: '2-digit', minute: '2-digit' });
const jetzt = Date.now();

// migration on first request
let r = call({ aktion: 'ping' });
ok(r.version === '2.8' && store['Stände'] && store['Märkte'] && H('Stände')[0] === 'stand_id' && col('Verkäufe', 'stand_id') === 2, 'Migration: Märkte→Stände, neue Märkte, Spalten umbenannt');
ok(store['Stände'].slice(1).every(r => r[col('Stände', 'markt_id')] === 'MK001') && store['Märkte'][1][0] === 'MK001', 'Stände dem übernommenen Markt zugeordnet');
ok(/^2026-11-28 10:00-20:00; 2026-11-29 10:00-20:00$/.test(store['Stände'][1][col('Stände', 'standzeiten')]), 'Standzeiten aus Datum erzeugt');

// first login -> admin; second unknown -> rejected
r = call({ aktion: 'anmelden', name: 'Fritz', pin: '1234', geraet_id: 'gF' }, true); ok(r.ok && r.benutzer.rolle === 'Admin', 'erste Anmeldung Admin');
const F = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gF' };
ok(!call({ aktion: 'anmelden', name: 'Fremd', pin: '1111', geraet_id: 'gX' }, true).ok, 'ohne Einladung keine Registrierung');
ok(call({ aktion: 'stammdaten', benutzer_id: 'xyz', geraet_id: 'g' }).abgemeldet, 'Stammdaten nur für Angemeldete');

// invite Marktleitung Maria, Standleitung Sven, Helfer Hans
const einladen = (name, von) => call(Object.assign({ aktion: 'einladung_erstellen', name }, von), true).token;
const reg = (token, pin, g) => call({ aktion: 'registrieren', token, pin, geraet_id: g }, true);
let tM = einladen('Maria', F); ok(call({ aktion: 'einladung_info', token: tM }).name === 'Maria', 'Einladung zeigt Namen');
r = reg(tM, '2222', 'gM'); ok(r.ok && r.benutzer.status === 'wartet', 'Registrierung wartet');
const M = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gM' };
ok(!reg(tM, '2222', 'gM2').ok, 'Einladung nur einmal');
ok(call(Object.assign({ aktion: 'stammdaten' }, M)).benutzer.status === 'wartet' && !call(Object.assign({ aktion: 'stammdaten' }, M)).produkte, 'Wartend: keine Daten');
let hw = call(Object.assign({ aktion: 'hinweise' }, F)); ok(hw.hinweise.some(h => h.typ === 'registrierung' && h.titel === 'Maria'), 'Admin sieht Registrierung');
ok(call(Object.assign({ aktion: 'hinweis_aktion', typ: 'registrierung', id: M.benutzer_id, aktion2: 'ja' }, F), true).ok, 'freigegeben');
ok(call(Object.assign({ aktion: 'benutzer_aendern', ziel_id: M.benutzer_id, rolle: 'Marktleitung' }, F), true).ok, 'Admin macht Maria zur Marktleitung');
// Maria creates market + stand, assigns Sven later
r = call(Object.assign({ aktion: 'markt_speichern', markt: { name: 'WM Eberbach', ort: 'Eberbach', datum_von: heute, datum_bis: heute } }, M), true); ok(r.ok && r.markt_id === 'MK002', 'Marktleitung legt Markt an');
const MK = r.markt_id;
const von = hm(new Date(jetzt - 3600e3)), bis = hm(new Date(jetzt + 3600e3));
r = call(Object.assign({ aktion: 'stand_speichern', stand: { markt_id: MK, name: 'Waffelstand', kategorien: ['Gebäck', 'Pfand'], standzeiten: [{ datum: heute, von, bis }] } }, M), true);
ok(r.ok && r.stand_id === 'S001', 'Stand angelegt');
const S1 = r.stand_id;
ok(!call(Object.assign({ aktion: 'stand_speichern', stand: { markt_id: 'MK001', name: 'X' } }, M), true).ok, 'Marktleitung nicht für fremden Markt');
// Sven Standleitung
let tS = einladen('Sven', M); r = reg(tS, '3333', 'gS'); const SV = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gS' };
call(Object.assign({ aktion: 'hinweis_aktion', typ: 'registrierung', id: SV.benutzer_id, aktion2: 'ja' }, M), true);
ok(call(Object.assign({ aktion: 'benutzer_aendern', ziel_id: SV.benutzer_id, rolle: 'Standleitung' }, M), true).ok, 'Marktleitung vergibt Standleitung');
ok(!call(Object.assign({ aktion: 'benutzer_aendern', ziel_id: SV.benutzer_id, rolle: 'Admin' }, M), true).ok, 'Marktleitung darf keine Admins');
ok(!call(Object.assign({ aktion: 'code_erzeugen', stand_id: S1 }, SV), true).ok, 'Standleitung ohne Zuständigkeit: kein Code');
ok(call(Object.assign({ aktion: 'zustaendigkeit', art: 'stand', ref_id: S1, ziel_id: SV.benutzer_id, an: true }, M), true).ok, 'Sven dem Stand zugeordnet');
let st = call(Object.assign({ aktion: 'stammdaten' }, SV)); ok(st.rechte.staende.join() === S1 && st.staende.some(s => s.stand_id === S1), 'Rechte nur für eigenen Stand');
// Hans helper via Sven invite
let tH = einladen('Hans', SV); r = reg(tH, '4444', 'gH'); const HA = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gH' };
ok(call(Object.assign({ aktion: 'hinweise' }, SV)).hinweise.some(h => h.titel === 'Hans'), 'Sven sieht seine Einladung');
call(Object.assign({ aktion: 'hinweis_aktion', typ: 'registrierung', id: HA.benutzer_id, aktion2: 'ja' }, SV), true);
ok(!call({ aktion: 'stammdaten', benutzer_id: HA.benutzer_id, geraet_id: 'anders' }).ok, 'falsches Gerät abgewiesen');
// schedule: placeholder "Lena", helper proposal, Hans planned now
ok(call(Object.assign({ aktion: 'schicht_speichern', schicht: { stand_id: S1, datum: heute, von, bis, aufgabe: 'Kasse', benutzer_id: HA.benutzer_id } }, SV), true).ok, 'Schicht geplant');
ok(!call(Object.assign({ aktion: 'schicht_speichern', schicht: { stand_id: S1, datum: heute, von, bis, aufgabe: 'Standleitung', benutzer_id: HA.benutzer_id } }, SV), true).ok, 'Aufgabe Standleitung nur mit Rolle');
call(Object.assign({ aktion: 'schicht_speichern', schicht: { stand_id: S1, datum: heute, von: '18:00', bis: '20:00', aufgabe: 'Waffeln', platzhalter: 'Lena' } }, SV), true);
ok(call(Object.assign({ aktion: 'stammdaten' }, HA)).zugang[S1] === heute, 'Zugang über Schicht ohne Code');
r = call(Object.assign({ aktion: 'schicht_speichern', schicht: { stand_id: S1, datum: heute, von: '14:00', bis: '16:00', aufgabe: 'Punsch' } }, HA), true); ok(r.ok, 'Helfer schlägt sich vor');
let tL = einladen('Lena', SV); r = reg(tL, '5555', 'gL'); const LE = r.benutzer.benutzer_id;
hw = call(Object.assign({ aktion: 'hinweise' }, SV)).hinweise;
ok(hw.some(h => h.typ === 'schicht') && hw.some(h => h.typ === 'verknuepfung'), 'Hinweise: Vorschlag + Platzhalter-Verknüpfung');
hw.filter(h => h.typ === 'schicht' || h.typ === 'verknuepfung').forEach(h => call(Object.assign({ aktion: 'hinweis_aktion', typ: h.typ, id: h.id, aktion2: 'ja' }, SV), true));
let plan = call(Object.assign({ aktion: 'plan', stand_id: S1 }, SV)); ok(plan.schichten.length === 3 && plan.schichten.every(s => s.status === 'geplant') && plan.schichten.some(s => s.name === 'Lena' && !s.platzhalter), 'Plan bestätigt, Lena verknüpft');
ok(!call(Object.assign({ aktion: 'plan', stand_id: S1 }, HA)).personen, 'Helfer sieht Plan ohne Personenliste');
// prices per market: Pfand category flag
ok(!call(Object.assign({ aktion: 'kategorie_speichern', alt: 'Pfand', kategorie: 'Pfand2', sortierung: 90, farbe: '#5E6A61', preis_je_markt: true }, M), true).ok, 'Marktleitung darf Kategorien nicht umbenennen');
ok(call(Object.assign({ aktion: 'kategorie_speichern', alt: 'Pfand', kategorie: 'Pfand', sortierung: 90, farbe: '#5E6A61', preis_je_markt: true }, F), true).ok, 'Kategorie Preis je Markt (Admin)');
r = call(Object.assign({ aktion: 'preis_speichern', markt_id: MK, produkt_id: 'P004', preis: 300, stand_id: S1 }, SV), true); ok(r.ok && r.vorschlag, 'Standleitung (nicht verantwortlich) schlägt Preis vor');
let hp = call(Object.assign({ aktion: 'hinweise' }, M)).hinweise.find(h => h.typ === 'aenderung'); ok(hp && /Preis/.test(hp.titel), 'Verantwortliche sieht Preisvorschlag: ' + (hp && hp.titel + ' ' + hp.text));
ok(call(Object.assign({ aktion: 'hinweis_aktion', typ: 'aenderung', id: hp.id, aktion2: 'ja' }, M), true).ok, 'Preisvorschlag angenommen');
ok(call(Object.assign({ aktion: 'stammdaten' }, SV)).nachrichten.some(n => /angenommen/.test(n.titel)), 'Vorschlagende bekommt Nachricht');
st = call(Object.assign({ aktion: 'stammdaten' }, HA)); ok(st.preise.some(p => p.markt_id === MK && p.produkt_id === 'P004' && p.preis === 300) && st.kategorien.find(k => k.kategorie === 'Pfand').preis_je_markt, 'Preise in Stammdaten');
// product proposal by Standleitung
ok(!call(Object.assign({ aktion: 'produkt_speichern', produkt: { name: 'Nutella-Waffel', kategorie: 'Gebäck', preis: 350 } }, SV), true).ok, 'Standleitung legt keine Produkte an');
call(Object.assign({ aktion: 'produkt_speichern', produkt: { name: 'Nutella-Waffel', kategorie: 'Gebäck', preis: 350 } }, M), true);
ok(call(Object.assign({ aktion: 'stammdaten' }, HA)).produkte.some(p => p.name === 'Nutella-Waffel'), 'nach Freigabe sichtbar');
// bons: inside time (Hans via schedule) ok; outside standzeit flagged
const bon = (id, zeit, who) => ({ id, typ: 'Bon', benutzer_id: who.benutzer_id, data: { bon_id: id, zeit, stand_id: S1, benutzer_id: who.benutzer_id, geraet_id: who.geraet_id, anzahl_artikel: 1, summe: 250, gegeben: 250, rueckgeld: 0, status: 'ok', art: 'kasse', positionen: [{ produkt_id: 'P002', produktname: 'Plätzchen', kategorie: 'Gebäck', einzelpreis: 250, menge: 1, zeilensumme: 250 }] } });
call({ aktion: 'sync', geraet_id: HA.geraet_id, eintraege: [bon('B1', new Date().toISOString(), HA), bon('B2', new Date(jetzt - 5 * 3600e3).toISOString(), HA)] }, true);
const V = store['Verkäufe']; const hin = id => V.find(r => r[0] === id)[col('Verkäufe', 'hinweis')];
ok(hin('B1') === '', 'Bon in Schicht/Standzeit ohne Hinweis');
ok(/außerhalb Standzeit/.test(hin('B2')), 'Bon außerhalb Standzeit markiert: ' + hin('B2'));
hw = call(Object.assign({ aktion: 'hinweise' }, SV)).hinweise; const hb = hw.find(h => h.typ === 'bon');
ok(hb && hb.id === 'B2', 'Hinweis zu bestätigen');
call(Object.assign({ aktion: 'hinweis_aktion', typ: 'bon', id: 'B2', aktion2: 'ja' }, SV), true);
ok(V.find(r => r[0] === 'B2')[col('Verkäufe', 'bestaetigt_von')] === SV.benutzer_id && !call(Object.assign({ aktion: 'hinweise' }, SV)).hinweise.some(h => h.typ === 'bon'), 'Bon bestätigt');
// ausverkauft by helper
r = call({ aktion: 'sync', geraet_id: HA.geraet_id, eintraege: [{ id: 'v1', typ: 'Verfuegbarkeit', benutzer_id: HA.benutzer_id, data: { stand_id: S1, produkt_id: 'P002', status: 'ausverkauft' } }, { id: 'v2', typ: 'Verfuegbarkeit', benutzer_id: HA.benutzer_id, data: { stand_id: S1, produkt_id: 'P002', status: 'nicht_da' } }] }, true);
ok(r.erledigt.includes('v1') && r.fehler.length === 1, 'Helfer darf nur ausverkauft melden');
hw = call(Object.assign({ aktion: 'hinweise' }, SV)).hinweise; const ha = hw.find(h => h.typ === 'ausverkauft');
ok(ha, 'Leitung bekommt Ausverkauft-Hinweis');
call(Object.assign({ aktion: 'hinweis_aktion', typ: 'ausverkauft', id: ha.id, aktion2: 'nein' }, SV), true);
ok(!call(Object.assign({ aktion: 'stammdaten' }, HA)).verfuegbarkeit.some(v => v.produkt_id === 'P002'), 'Leitung setzt zurück');
// storno by leitung of other's bon
r = call({ aktion: 'sync', geraet_id: SV.geraet_id, eintraege: [{ id: 's1', typ: 'Storno', benutzer_id: SV.benutzer_id, data: { bon_id: 'B1' } }] }, true); ok(r.erledigt.length === 1, 'Standleitung storniert Bon am Stand');
// codes still work
r = call(Object.assign({ aktion: 'code_erzeugen', stand_id: S1 }, SV), true); const code = r.code;
let tP = einladen('Paul', SV); r = reg(tP, '6666', 'gP'); const PA = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gP' };
call(Object.assign({ aktion: 'hinweis_aktion', typ: 'registrierung', id: PA.benutzer_id, aktion2: 'ja' }, SV), true);
ok(call(Object.assign({ aktion: 'code_einloesen', code, stand_id: S1 }, PA), true).ok && call(Object.assign({ aktion: 'stammdaten' }, PA)).zugang[S1], 'Code-Zugang');
ok(call(Object.assign({ aktion: 'personal', stand_id: S1 }, SV)).codes[0].eingeloest_name === 'Paul', 'Personal zeigt Paul');
// struktur
st = call(Object.assign({ aktion: 'struktur' }, SV)); ok(st.staende.length === 1 && st.maerkte.length === 1, 'Struktur: Standleitung sieht nur eigenes');
st = call(Object.assign({ aktion: 'struktur' }, F)); ok(st.maerkte.length === 2 && st.personen.length >= 3, 'Struktur: Admin sieht alles');
// archive stand by Standleitung
r = call(Object.assign({ aktion: 'stand_speichern', stand: { stand_id: S1, name: 'Waffelstand', kategorien: 'ALLE', standzeiten: [], archiviert: true } }, SV), true); ok(!r.ok && /Marktverantwortliche/.test(r.fehler), 'Standleitung kann nicht archivieren');
ok(call(Object.assign({ aktion: 'stand_speichern', stand: { stand_id: S1, name: 'Waffelstand', kategorien: 'ALLE', standzeiten: [], archiviert: true } }, M), true).ok, 'Verantwortliche archiviert');
ok(!call(Object.assign({ aktion: 'stammdaten' }, HA)).staende.some(s => s.stand_id === S1), 'archivierter Stand verschwindet');
// login existing, wrong pin
ok(call({ aktion: 'anmelden', name: 'hans', pin: '4444', geraet_id: 'gH2' }, true).ok, 'Wiederanmeldung');
ok(call({ aktion: 'stammdaten', benutzer_id: HA.benutzer_id, geraet_id: 'gH' }).abgemeldet, 'altes Gerät abgemeldet');
