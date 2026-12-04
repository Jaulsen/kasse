const { call, store, cacheStore, kopien } = require('./mock');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const tag = n => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(Date.now() + n * 864e5));
const A = (who, p, post = true) => call(Object.assign({}, p, who), post);
const col = (t, c) => store[t][0].indexOf(c);
let r = call({ aktion: 'anmelden', name: 'Fritz', pin: '1234', geraet_id: 'gF' }, true); const F = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gF' };
ok(call({ aktion: 'ping' }).version === '2.8', 'Version 2.8');

// Gruppen anlegen
const G1 = A(F, { aktion: 'gruppe_speichern', name: 'Stamm Adler' }).gruppe_id, G2 = A(F, { aktion: 'gruppe_speichern', name: 'Stamm Biber' }).gruppe_id;
ok(G1 && G2 && G1 !== G2, 'Zwei Gruppen angelegt');
ok(!A(F, { aktion: 'gruppe_speichern', name: 'stamm adler' }).ok, 'Name doppelt abgelehnt');
let st = A(F, { aktion: 'stammdaten' }, false);
ok(st.gruppen.length === 2 && !st.benutzer.gruppe_id, 'Stammdaten mit Gruppen, Fritz noch ohne');
ok(A(F, { aktion: 'gruppe_waehlen', gruppe_id: G1 }).ok, 'Fritz wählt Adler');
const neu = (name, rolle, gruppe, von = F) => { const t = A(von, { aktion: 'einladung_erstellen', name, gruppe_id: gruppe }).token; const x = call({ aktion: 'registrieren', token: t, pin: '1111', geraet_id: 'g' + name }, true); A(F, { aktion: 'hinweis_aktion', typ: 'registrierung', id: x.benutzer.benutzer_id, aktion2: 'ja' }); if (rolle) A(F, { aktion: 'benutzer_aendern', ziel_id: x.benutzer.benutzer_id, rolle }); return { benutzer_id: x.benutzer.benutzer_id, geraet_id: 'g' + name }; };
const MA = neu('Mara', 'Marktleitung', G1), MB = neu('Mike', 'Marktleitung', G2);
ok(A(MB, { aktion: 'stammdaten' }, false).benutzer.gruppe_id === G2, 'Einladung legt Gruppe fest (Admin wählt)');
const SA = neu('Sina', 'Standleitung', G1, MA);
ok(A(SA, { aktion: 'stammdaten' }, false).benutzer.gruppe_id === G1, 'Marktleitung lädt in eigene Gruppe ein');
const tX = A(MA, { aktion: 'einladung_erstellen', name: 'Xaver', gruppe_id: G2 }).token; const X = call({ aktion: 'registrieren', token: tX, pin: '1111', geraet_id: 'gX' }, true).benutzer;
ok(X.gruppe_id === G1, 'Nicht-Admin kann keine fremde Gruppe wählen');
ok(!A(MA, { aktion: 'gruppe_waehlen', gruppe_id: G2 }).ok, 'Zuordnung ändern nur Admins');
ok(!A(MA, { aktion: 'benutzer_aendern', ziel_id: SA.benutzer_id, gruppe_id: G2 }).ok, 'Marktleitung ändert keine Gruppe');

// Märkte je Gruppe
const MKA = A(MA, { aktion: 'markt_speichern', markt: { name: 'WM Adler', datum_von: heute, datum_bis: tag(1) } }).markt_id;
const MKB = A(MB, { aktion: 'markt_speichern', markt: { name: 'WM Biber', datum_von: heute, datum_bis: heute } }).markt_id;
ok(store['Märkte'].find(z => z[0] === MKA)[col('Märkte', 'gruppe_id')] === G1, 'Markt bekommt Gruppe der Marktleitung');
const SIDA = A(MA, { aktion: 'stand_speichern', stand: { markt_id: MKA, name: 'Adler-Café', standzeiten: [{ datum: heute, von: '08:00', bis: '22:00' }, { datum: tag(1), von: '10:00', bis: '18:00' }] } }).stand_id;
const SIDB = A(MB, { aktion: 'stand_speichern', stand: { markt_id: MKB, name: 'Biber-Hütte', standzeiten: [{ datum: heute, von: '08:00', bis: '22:00' }] } }).stand_id;
st = A(MA, { aktion: 'stammdaten' }, false);
ok(st.maerkte.some(m => m.markt_id === MKA) && !st.maerkte.some(m => m.markt_id === MKB), 'Marktleitung sieht nur Märkte der eigenen Gruppe');
ok(!st.rechte.staende.includes(SIDB) && st.rechte.staende.includes(SIDA), 'Rechte nur in eigener Gruppe');
ok(!A(MA, { aktion: 'code_erzeugen', stand_id: SIDB }).ok, 'Kein Code für fremden Stand');
ok(st.personen.every(p => !p.gruppe_id || p.gruppe_id === G1) && !st.personen.some(p => p.name === 'Mike'), 'Personenliste nur eigene Gruppe');
st = A(F, { aktion: 'stammdaten' }, false);
ok(st.maerkte.some(m => m.markt_id === MKB) && st.rechte.staende.includes(SIDB), 'Admin sieht alle Gruppen');
ok(st.produkte.length > 0 && A(MB, { aktion: 'stammdaten' }, false).produkte.length === st.produkte.length, 'Produkte gemeinsam');
const bl = A(MA, { aktion: 'benutzer_liste' }, false).benutzer;
ok(!bl.some(b => b.name === 'Mike'), 'Personen & Rollen: nur eigene Gruppe');
ok(A(F, { aktion: 'benutzer_aendern', ziel_id: X.benutzer_id, gruppe_id: G2 }).ok && store['Benutzer'].find(z => z[0] === X.benutzer_id)[col('Benutzer', 'gruppe_id')] === G2, 'Admin ändert Gruppe');
ok(A(F, { aktion: 'markt_speichern', markt: { markt_id: MKB, name: 'WM Biber', datum_von: heute, gruppe_id: G1 } }).ok && store['Märkte'].find(z => z[0] === MKB)[col('Märkte', 'gruppe_id')] === G1, 'Admin ordnet Markt um');
A(F, { aktion: 'markt_speichern', markt: { markt_id: MKB, name: 'WM Biber', datum_von: heute, gruppe_id: G2 } });
ok(!A(F, { aktion: 'gruppe_loeschen', gruppe_id: G2 }).ok, 'Gruppe mit Mitgliedern nicht löschbar');
const G3 = A(F, { aktion: 'gruppe_speichern', name: 'Stamm Dachs' }).gruppe_id; ok(A(F, { aktion: 'gruppe_loeschen', gruppe_id: G3 }).ok, 'Leere Gruppe gelöscht');
r = A(F, { aktion: 'einstellungen_admin' }, false); ok(r.gruppen.length === 2 && r.gruppen[0].personen >= 1, 'Einstellungen: Gruppen mit Anzahl');
r = A(F, { aktion: 'nachricht_senden', titel: 'Biber!', text: '', ziel: { art: 'gruppe', wert: G2 } }); ok(r.anzahl === 1, 'Nachricht an Gruppe (nur aktive): ' + r.anzahl);

// Gerät Pflicht
ok(!call({ aktion: 'stammdaten', benutzer_id: SA.benutzer_id }).ok, 'Ohne Geräte-ID abgewiesen');
r = call({ aktion: 'sync', eintraege: [{ id: 'q1', typ: 'Storno', benutzer_id: SA.benutzer_id, t: Date.now(), data: { bon_id: 'nix' } }] }, true);
ok(r.fehler.length === 1 && /anderen Gerät/.test(r.fehler[0].fehler), 'Storno aus fremdem Gerät abgewiesen');
// Gerätewechsel: alte Einträge gelten weiter
const vorher = Date.now() - 1000;
call({ aktion: 'anmelden', name: 'Sina', pin: '1111', geraet_id: 'gSinaNeu' }, true);
r = call({ aktion: 'sync', geraet_id: 'gSina', eintraege: [{ id: 'q2', typ: 'Aktion', benutzer_id: SA.benutzer_id, t: vorher, data: { aktion: 'nachricht_gelesen', id: 'alle' } }, { id: 'q3', typ: 'Aktion', benutzer_id: SA.benutzer_id, t: Date.now() + 5000, data: { aktion: 'nachricht_gelesen', id: 'alle' } }] }, true);
ok(r.erledigt.includes('q2') && r.fehler.some(f => f.id === 'q3'), 'Vor dem Wechsel erfasst: angenommen, danach: abgelehnt');
const SAneu = { benutzer_id: SA.benutzer_id, geraet_id: 'gSinaNeu' };
A(MA, { aktion: 'zustaendigkeit', art: 'stand', ref_id: SIDA, ziel_id: SA.benutzer_id, an: true });

// Datenstand: kurze Antwort
st = A(SAneu, { aktion: 'stammdaten' }, false);
ok(st.v && st.produkte, 'Volle Antwort mit Datenstand');
let st2 = A(SAneu, { aktion: 'stammdaten', v: st.v }, false);
ok(st2.gleich && !st2.produkte && st2.benutzer, 'Gleicher Datenstand: kurze Antwort');
A(MA, { aktion: 'checkpunkt_speichern', punkt: { punkt_id: 'k1', art: 'stand', ref_id: SIDA, text: 'Strom' } });
st2 = A(SAneu, { aktion: 'stammdaten', v: st.v }, false);
ok(!st2.gleich && st2.checklisten.length === 1, 'Nach Änderung: volle Antwort');
const v2 = st2.v;
const bon = (id, who, extra) => ({ id, typ: 'Bon', benutzer_id: who.benutzer_id, t: Date.now(), data: Object.assign({ bon_id: id, zeit: new Date().toISOString(), stand_id: SIDA, benutzer_id: who.benutzer_id, geraet_id: who.geraet_id, anzahl_artikel: 1, summe: 250, gegeben: 300, rueckgeld: 50, status: 'ok', art: 'kasse', positionen: [{ produkt_id: 'P002', produktname: '=Plätzchen', kategorie: 'Gebäck', einzelpreis: 250, menge: 1, zeilensumme: 250 }] }, extra) });
r = call({ aktion: 'sync', benutzer_id: SAneu.benutzer_id, geraet_id: SAneu.geraet_id, eintraege: [bon('X1', SAneu), bon('X2', SAneu), bon('X1', SAneu)] }, true);
ok(r.erledigt.length === 3 && store['Verkäufe'].filter(z => z[0] === 'X1').length === 1 && store['Positionen'].filter(z => z[0] === 'X2').length === 1, 'Bons in einem Zug, Doppelte erkannt');
ok(r.v === v2, 'Bons ohne Hinweis: Datenstand bleibt');
const vm = require('vm'), { ctx } = require('./mock');
ok(vm.runInContext("zelle_('=SUMME(A1)') + '|' + zelle_('+49 171') + '|' + zelle_('-1,50') + '|' + zelle_('@x') + '|' + zelle_('Waffel')", ctx) === "'=SUMME(A1)|'+49 171|-1,50|'@x|Waffel", 'Formel-Texte werden als Text gespeichert');
r = call({ aktion: 'sync', geraet_id: 'gX', eintraege: [bon('X3', { benutzer_id: X.benutzer_id, geraet_id: 'gX' })] }, true);
ok(r.v !== v2 && /ohne Freischaltung/.test(store['Verkäufe'].find(z => z[0] === 'X3')[col('Verkäufe', 'hinweis')]), 'Bon mit Hinweis: neuer Datenstand');
ok(A(SAneu, { aktion: 'hinweise' }, false).hinweise.some(h => h.typ === 'bon' && h.id === 'X3'), 'Hinweis aus Spaltenlesen');
r = call({ aktion: 'sync', geraet_id: SAneu.geraet_id, eintraege: [{ id: 's1', typ: 'Storno', benutzer_id: SA.benutzer_id, t: Date.now(), data: { bon_id: 'X2' } }] }, true);
ok(r.erledigt.length === 1 && store['Verkäufe'].find(z => z[0] === 'X2')[col('Verkäufe', 'status')] === 'storniert' && store['Positionen'].find(z => z[0] === 'X2')[col('Positionen', 'status')] === 'storniert', 'Storno über Spalte bon_id');
ok(A(SAneu, { aktion: 'hinweis_aktion', typ: 'bon', id: 'X3', aktion2: 'ja' }).ok && !A(SAneu, { aktion: 'hinweise' }, false).hinweise.some(h => h.id === 'X3'), 'Bon-Hinweis bestätigt');
ok(!A(SAneu, { aktion: 'auswertung', markt_id: MKA }, false).ok, 'Auswertung nicht für Standleitung');
r = A(MA, { aktion: 'auswertung', markt_id: MKA }, false); ok(r.ok && Object.values(r.werte).reduce((a, w) => a + ((w.staende[SIDA] || {}).umsatz || 0), 0) === 500, 'Auswertung für Marktleitung');
r = A(SAneu, { aktion: 'bons_liste', stand_id: SIDA }, false); ok(r.bons.length === 3 && r.bons.find(b => b.bon_id === 'X1').positionen === '1× =Plätzchen', 'Bons des Stands');

// Schnelltasten mit Cent
ok(A(F, { aktion: 'einstellungen_speichern', einstellungen: { schnellbetraege: '0,5;1;2;5;10;20;50' } }).ok, 'Cent-Schnelltasten gespeichert');
ok(A(SAneu, { aktion: 'stammdaten' }, false).einstellungen.schnellbetraege.join() === '0.5,1,2,5,10,20,50', 'Cent-Schnelltasten geliefert');
ok(!A(F, { aktion: 'einstellungen_speichern', einstellungen: { schnellbetraege: '1;zwei' } }).ok, 'Ungültige Beträge abgelehnt');

// Schichten: Egal, eigene bestätigte als Wechsel, Tag kopieren
const H = neu('Heidi', null, G1, MA);
r = A(H, { aktion: 'schicht_speichern', schicht: { schicht_id: 'h1', stand_id: SIDA, datum: heute, von: '10:00', bis: '14:00', aufgabe: 'Egal' } }); ok(r.ok, 'Aufgabe Egal');
A(SAneu, { aktion: 'hinweis_aktion', typ: 'schicht', id: 'h1', aktion2: 'ja' });
r = A(H, { aktion: 'schicht_speichern', schicht: { schicht_id: 'h1', stand_id: SIDA, datum: heute, von: '12:00', bis: '16:00', aufgabe: 'Kasse' } });
const S = store['Schichten'], cs = c => col('Schichten', c);
ok(r.ok && r.schicht_id !== 'h1' && S.find(z => z[0] === 'h1')[cs('status')] === 'geplant' && S.find(z => z[0] === r.schicht_id)[cs('ersetzt')] === 'h1', 'Bestätigte Schicht ändern = Wechsel');
A(SAneu, { aktion: 'schicht_speichern', schicht: { schicht_id: 'p1', stand_id: SIDA, datum: heute, von: '08:00', bis: '22:00', aufgabe: 'Kasse', platzhalter: 'Lotte' } });
A(SAneu, { aktion: 'schicht_speichern', schicht: { schicht_id: 'p2', stand_id: SIDA, datum: heute, von: '15:00', bis: '18:00', aufgabe: 'Waffeln', benutzer_id: SA.benutzer_id } });
r = A(SAneu, { aktion: 'plan_kopieren', stand_id: SIDA, von_datum: heute, nach_datum: tag(1) });
const morgen = S.filter(z => z[cs('stand_id')] === SIDA && z[cs('datum')] === tag(1));
ok(r.ok && r.anzahl === 3 && morgen.some(z => z[cs('platzhalter')] === 'Lotte' && z[cs('von')] === '10:00' && z[cs('bis')] === '18:00'), 'Tag kopiert, ganztägig an Standzeit angepasst: ' + r.anzahl);
r = A(SAneu, { aktion: 'plan_kopieren', stand_id: SIDA, von_datum: heute, nach_datum: tag(1) }); ok(r.anzahl === 0 && r.uebersprungen === 3, 'Zweimal kopieren: nichts doppelt');
ok(!A(H, { aktion: 'plan_kopieren', stand_id: SIDA, von_datum: heute, nach_datum: tag(1) }).ok, 'Helfer kopiert nicht');

// Ampel in Märkte & Stände
r = A(MA, { aktion: 'struktur' }, false);
const sa = r.staende.find(s => s.stand_id === SIDA);
ok(sa.check.join() === '0,1' && sa.plan && sa.plan.datum === heute && sa.plan.luecke === 0, 'Ampel: Checkliste 0/1, keine Lücke');
ok(!r.maerkte.some(m => m.markt_id === MKB), 'Struktur nur eigene Gruppe');

// Archivieren
r = A(SAneu, { aktion: 'stand_speichern', stand: { stand_id: SIDA, name: 'Adler-Café', standzeiten: [{ datum: heute, von: '08:00', bis: '22:00' }], archiviert: true } });
ok(!r.ok, 'Standleitung archiviert nicht');
r = A(MA, { aktion: 'stand_speichern', stand: { markt_id: MKA, name: 'Weg damit', standzeiten: [] } }); const SW = r.stand_id;
ok(A(MA, { aktion: 'stand_speichern', stand: { stand_id: SW, name: 'Weg damit', standzeiten: [], archiviert: true } }).ok, 'Marktverantwortliche archiviert');

// Pfand
ok(A(MA, { aktion: 'produkt_speichern', produkt: { produkt_id: 'P002', name: 'Plätzchen', kategorie: 'Gebäck', preis: 250, pfand_id: 'P004' } }).ok, 'Pfand gekoppelt');
ok(A(H, { aktion: 'stammdaten' }, false).produkte.find(p => p.produkt_id === 'P002').pfand_id === 'P004', 'Pfand in Stammdaten');

// Rückmeldung mit Foto
r = call({ aktion: 'sync', geraet_id: H.geraet_id, eintraege: [{ id: 'r1', typ: 'Rueckmeldung', benutzer_id: H.benutzer_id, t: Date.now(), data: { rm_id: 'rm1', benutzer_id: H.benutzer_id, stand_id: SIDA, typ: 'Problem', text: '+Drucker', bild: Buffer.from('jpegdaten').toString('base64') } }] }, true);
ok(r.erledigt.length === 1, 'Rückmeldung mit Foto');
const rl = A(F, { aktion: 'rueckmeldungen_liste' }, false).rueckmeldungen.find(x => x.rm_id === 'rm1');
ok(rl && rl.bild && rl.text === '+Drucker', 'Liste zeigt Foto');
r = A(F, { aktion: 'rm_bild', rm_id: 'rm1' }, false); ok(r.ok && r.data, 'Foto abrufbar');

// Lasttest
ok(A(F, { aktion: 'lasttest', nr: 1 }).ok && store['Lasttest'].length === 2, 'Lasttest schreibt');
r = A(F, { aktion: 'lasttest', modus: 'lesen' }, false); ok(r.ok && r.groesse > 1000, 'Lasttest liest');
ok(!A(MA, { aktion: 'lasttest' }).ok, 'Lasttest nur Admin');
A(F, { aktion: 'lasttest', modus: 'leeren' }); ok(!store['Lasttest'], 'Lasttest geleert');

// Saison abschließen
const V = store['Verkäufe'], alt = V.length;
V.push(['ALT1', new Date('2025-12-01T12:00:00'), SIDA, H.benutzer_id, 'gH', 1, 2.5, 2.5, 0, 'ok', 'kasse', new Date(), '', '', '']);
ok(!A(F, { aktion: 'saison_abschliessen', bis: heute }).ok, 'Saison: Datum muss vor heute liegen');
r = A(F, { aktion: 'saison_abschliessen', bis: '2026-01-31' });
ok(r.ok && kopien() === 1 && r.entfernt['Verkäufe'] === 1 && !store['Verkäufe'].some(z => z[0] === 'ALT1') && store['Verkäufe'].some(z => z[0] === 'X1'), 'Saison: Kopie, alter Bon entfernt, neue bleiben');
// Viele Bons mit Hinweis: in einem Block gelesen
const viele = Array.from({ length: 20 }, (_, i) => bon('V' + i, { benutzer_id: X.benutzer_id, geraet_id: 'gX' }));
call({ aktion: 'sync', geraet_id: 'gX', eintraege: viele }, true);
const hb = A(F, { aktion: 'hinweise' }, false).hinweise.filter(h => h.typ === 'bon');
ok(hb.length >= 20 && hb.some(h => h.id === 'V19') && hb.every(h => /ohne Freischaltung|anderes Gerät/.test(h.text)), 'Viele Bon-Hinweise: ' + hb.length);
