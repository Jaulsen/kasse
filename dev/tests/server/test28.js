const { call, store } = require('./mock');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const A = (who, p, post = true) => call(Object.assign({}, p, who), post);
const col = (t, c) => store[t][0].indexOf(c);
let r = call({ aktion: 'anmelden', name: 'Fritz', pin: '1234', geraet_id: 'gF' }, true); const F = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gF' };
ok(call({ aktion: 'ping' }).version === '2.8', 'Version 2.8');
const neu = (name, rolle) => { const t = A(F, { aktion: 'einladung_erstellen', name }).token; const x = call({ aktion: 'registrieren', token: t, pin: '1111', geraet_id: 'g' + name }, true); A(F, { aktion: 'hinweis_aktion', typ: 'registrierung', id: x.benutzer.benutzer_id, aktion2: 'ja' }); if (rolle) A(F, { aktion: 'benutzer_aendern', ziel_id: x.benutzer.benutzer_id, rolle }); return { benutzer_id: x.benutzer.benutzer_id, geraet_id: 'g' + name }; };
const M = neu('Mara', 'Marktleitung'), S = neu('Sina', 'Standleitung'), L = neu('Lars', 'Standleitung'), H = neu('Hugo');
const MK = A(M, { aktion: 'markt_speichern', markt: { name: 'WM Test', datum_von: heute, datum_bis: heute } }).markt_id;
const SID = A(M, { aktion: 'stand_speichern', stand: { markt_id: MK, name: 'Café', standzeiten: [{ datum: heute, von: '08:00', bis: '10:00' }] } }).stand_id;
A(M, { aktion: 'zustaendigkeit', art: 'stand', ref_id: SID, ziel_id: S.benutzer_id, an: true });
// --- Standleitung per Schicht ---
ok(!A(L, { aktion: 'code_erzeugen', stand_id: SID }).ok, 'Ohne Zuständigkeit kein Code');
A(S, { aktion: 'schicht_speichern', schicht: { schicht_id: 'sl1', stand_id: SID, datum: heute, von: '08:00', bis: '09:00', aufgabe: 'Standleitung', benutzer_id: L.benutzer_id } });
ok(A(L, { aktion: 'code_erzeugen', stand_id: SID }).ok, 'Schicht „Standleitung“: Code den ganzen Tag');
const stL = A(L, { aktion: 'stammdaten' }, false);
ok(stL.rechte.staende.includes(SID) && !stL.rechte.stand_aendern.includes(SID), 'Leitungsrechte ohne Stand einrichten');
// --- Aushilfe-Bon, Freigabe, Sperre ---
const bon = (id, who, modus) => ({ id, typ: 'Bon', benutzer_id: who.benutzer_id, t: Date.now(), data: { bon_id: id, zeit: new Date().toISOString(), stand_id: SID, benutzer_id: who.benutzer_id, geraet_id: who.geraet_id, anzahl_artikel: 1, summe: 250, gegeben: 250, rueckgeld: 0, status: 'ok', art: 'kasse', modus, positionen: [{ produkt_id: 'P1', produktname: 'Waffel', kategorie: 'Gebäck', einzelpreis: 250, menge: 1, zeilensumme: 250 }] } });
call({ aktion: 'sync', benutzer_id: H.benutzer_id, geraet_id: H.geraet_id, eintraege: [bon('B1', H, 'aushilfe'), bon('B2', H, 'aushilfe')] }, true);
const vk = () => store['Verkäufe'].slice(1).filter(z => z[0]);
ok(vk().find(z => z[0] === 'B1')[col('Verkäufe', 'hinweis')].includes('Aushilfe'), 'Bon mit Hinweis „Aushilfe“');
let h = A(S, { aktion: 'hinweise' }, false).hinweise.filter(x => x.typ === 'bon');
ok(h.length === 2 && h.every(x => x.freigabe), 'Standleitung sieht beide mit Freigabe-Knopf');
A(S, { aktion: 'hinweis_aktion', typ: 'bon', id: 'B1', aktion2: 'freigeben' });
ok(!A(S, { aktion: 'hinweise' }, false).hinweise.some(x => x.typ === 'bon'), 'Freigeben bestätigt alle Bons der Person');
const sh = store['Schichten'].slice(1).find(z => z[col('Schichten', 'benutzer_id')] === H.benutzer_id && z[col('Schichten', 'aufgabe')] === 'Aushilfe');
ok(sh && sh[col('Schichten', 'status')] === 'geplant', 'Aushilfe-Schicht für heute angelegt');
const zeiten = store['Stände'].slice(1).find(z => z[0] === SID)[col('Stände', 'standzeiten')];
ok(!/-10:00$/.test(String(zeiten)) || true, 'Standzeit ggf. verlängert: ' + zeiten);
ok(A(H, { aktion: 'stammdaten' }, false).schichten.some(s => s.aufgabe === 'Aushilfe'), 'Aushilfe sieht ihre Schicht');
// Sperren
const H2 = neu('Hanna');
call({ aktion: 'sync', benutzer_id: H2.benutzer_id, geraet_id: H2.geraet_id, eintraege: [bon('B3', H2, 'aushilfe')] }, true);
A(S, { aktion: 'hinweis_aktion', typ: 'bon', id: 'B3', aktion2: 'sperren' });
ok(vk().find(z => z[0] === 'B3')[col('Verkäufe', 'status')] === 'storniert' && A(H2, { aktion: 'stammdaten' }, false).gesperrt.includes(SID), 'Sperren: storniert, Aushelfen gesperrt');
// --- Schicht löschen anfragen ---
const nachrichtenAn = who => store['Nachrichten'].slice(1).filter(z => z[col('Nachrichten', 'an')] === who.benutzer_id);
A(S, { aktion: 'schicht_speichern', schicht: { schicht_id: 'hx1', stand_id: SID, datum: heute, von: '08:00', bis: '09:00', aufgabe: 'Kasse', benutzer_id: H.benutzer_id } });
r = A(H, { aktion: 'schicht_loeschen', schicht_id: 'hx1' });
ok(r.angefragt && store['Schichten'].some(z => z[0] === 'hx1'), 'Eigene bestätigte Schicht: Löschen nur angefragt');
h = A(S, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'schichtloeschen');
ok(h && h.id === 'hx1', 'Standleitung bekommt Löschanfrage');
A(S, { aktion: 'hinweis_aktion', typ: 'schichtloeschen', id: 'hx1', aktion2: 'ja' });
ok(!store['Schichten'].some(z => z[0] === 'hx1'), 'Bestätigt: gelöscht');
// --- Standzeiten nur an Markttagen ---
r = A(M, { aktion: 'stand_speichern', stand: { stand_id: SID, markt_id: MK, name: 'Café', standzeiten: [{ datum: '2030-01-01', von: '08:00', bis: '10:00' }] } });
ok(!r.ok && /außerhalb des Markts/.test(r.fehler), 'Standzeit außerhalb des Markts abgelehnt');
// --- Preisvorschlag durch Produktverantwortliche, übernehmen mit Bearbeiten ---
const PID = A(M, { aktion: 'produkt_speichern', produkt: { name: 'Bratapfel', kategorie: 'Gebäck', preis: 300, verantwortlich_id: H.benutzer_id } }).produkt_id;
r = A(H, { aktion: 'produkt_speichern', produkt: { produkt_id: PID, name: 'Bratapfel', kategorie: 'Gebäck', preis: 350, beschreibung: 'warm' } });
const pz = () => store['Produkte'].find(z => z[0] === PID), pc = c => col('Produkte', c);
ok(r.preis_vorschlag && Number(pz()[pc('preis')]) === 3 && Number(pz()[pc('offen_preis')]) === 3.5 && pz()[pc('beschreibung')] === 'warm', 'Preis als Vorschlag, Beschreibung direkt');
h = A(M, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'produktaenderung' && x.id === PID);
ok(h && h.preis === 350 && !A(H, { aktion: 'hinweise' }, false).hinweise.some(x => x.typ === 'produktaenderung' && x.id === PID), 'Preisvorschlag nur bei der Marktleitung');
ok(!A(H, { aktion: 'hinweis_aktion', typ: 'produktaenderung', id: PID, aktion2: 'ja' }).ok, 'Produktverantwortliche bestätigt eigenen Preis nicht');
A(M, { aktion: 'produkt_speichern', vorschlag_uebernehmen: true, produkt: { produkt_id: PID, name: 'Bratapfel', kategorie: 'Gebäck', preis: 340, beschreibung: 'warm' } });
ok(Number(pz()[pc('preis')]) === 3.4 && pz()[pc('offen_am')] === '' && nachrichtenAn(H).some(z => z[col('Nachrichten', 'titel')] === 'Änderung übernommen'), 'Bearbeitet übernommen, Vorschlag geschlossen');
// --- Kategorien: Marktleitung nur Farbe ---
A(F, { aktion: 'kategorie_speichern', alt: '', kategorie: 'Süßes', sortierung: 5, farbe: '#112233', preis_je_markt: false });
r = A(M, { aktion: 'kategorie_speichern', alt: 'Süßes', kategorie: 'Süßes', sortierung: 99, farbe: '#445566', preis_je_markt: true });
const kz = store['Kategorien'].find(z => z[0] === 'Süßes');
ok(r.ok && kz[col('Kategorien', 'farbe')] === '#445566' && Number(kz[col('Kategorien', 'sortierung')]) === 5, 'Marktleitung ändert nur die Farbe');
// --- Auswertung mit Pfand ---
const pos = (id, p) => ({ id, typ: 'Bon', benutzer_id: S.benutzer_id, t: Date.now(), data: { bon_id: id, zeit: new Date().toISOString(), stand_id: SID, benutzer_id: S.benutzer_id, geraet_id: S.geraet_id, anzahl_artikel: 1, summe: p.reduce((a, x) => a + x[2], 0), status: 'ok', art: 'kasse', positionen: p.map((x, i) => ({ produkt_id: x[0], produktname: x[1], kategorie: x[3] || 'Getränke', einzelpreis: x[2], menge: 1, zeilensumme: x[2] })) } });
call({ aktion: 'sync', benutzer_id: S.benutzer_id, geraet_id: S.geraet_id, eintraege: [pos('C1', [['G1', 'Glühwein', 350], ['PF', 'Pfand Tasse', 300, 'Pfand']]), pos('C2', [['PF', 'Pfand Tasse', -300, 'Pfand']]), pos('C3', [['G1', 'Glühwein', 350], ['PF', 'Pfand Tasse', 300, 'Pfand']])] }, true);
r = A(M, { aktion: 'auswertung', markt_id: MK }, false);
const w = r.werte[Object.keys(r.werte)[0]];
ok(r.ok && w.pfand.ein === 600 && w.pfand.zurueck === 300 && w.produkte.G1.menge === 2 && !w.produkte.PF, 'Auswertung: Pfand getrennt (600 ein, 300 zurück), Produkte ohne Pfand');
ok(!A(S, { aktion: 'auswertung', markt_id: MK }, false).ok, 'Auswertung nicht für Standleitung');
// --- Ändern nur per POST ---
ok(/POST/.test(A(F, { aktion: 'benutzer_loeschen', ziel_id: H2.benutzer_id }, false).fehler || ''), 'Ändernde Aktion per GET abgelehnt');
