const { call, store } = require('./mock');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const A = (who, p, post = true) => call(Object.assign({}, p, who), post);
let r = call({ aktion: 'anmelden', name: 'Fritz', pin: '1234', geraet_id: 'gF' }, true); const F = { benutzer_id: r.benutzer.benutzer_id, geraet_id: 'gF' };
call({ aktion: 'ping' });
ok(store['Zuständigkeiten'].slice(1).filter(z => z[3] === 'JA').length >= 3, 'Migration: Verantwortliche für alte Stände/Markt gesetzt');
const neu = (name, rolle) => { const t = A(F, { aktion: 'einladung_erstellen', name }).token; const x = call({ aktion: 'registrieren', token: t, pin: '1111', geraet_id: 'g' + name }, true); A(F, { aktion: 'hinweis_aktion', typ: 'registrierung', id: x.benutzer.benutzer_id, aktion2: 'ja' }); if (rolle) A(F, { aktion: 'benutzer_aendern', ziel_id: x.benutzer.benutzer_id, rolle }); return { benutzer_id: x.benutzer.benutzer_id, geraet_id: 'g' + name }; };
const M = neu('Maria', 'Marktleitung'), M2 = neu('Max', 'Marktleitung'), S = neu('Sven', 'Standleitung'), S2 = neu('Sara', 'Standleitung'), H = neu('Hans');
ok(A(S, { aktion: 'stammdaten' }, false).nachrichten.some(n => n.titel === 'Neue Rolle: Standleitung'), 'Nachricht bei Rollenänderung');
// markt + stand: creator verantwortlich
const MK = A(M, { aktion: 'markt_speichern', markt: { name: 'WM Eberbach', datum_von: heute, datum_bis: heute } }).markt_id;
ok(!A(M2, { aktion: 'stand_speichern', stand: { markt_id: MK, name: 'X' } }).ok, 'Andere Marktleitung legt keinen Stand im fremden Markt an');
r = A(M2, { aktion: 'markt_speichern', markt: { markt_id: MK, name: 'WM Eberbach 2026', datum_von: heute } }); ok(r.vorschlag, 'Andere Marktleitung: Marktänderung als Vorschlag');
const SID = A(M, { aktion: 'stand_speichern', stand: { markt_id: MK, name: 'Café', standzeiten: [{ datum: heute, von: '08:00', bis: '22:00' }] } }).stand_id;
A(M, { aktion: 'zustaendigkeit', art: 'stand', ref_id: SID, ziel_id: S.benutzer_id, an: true });
A(M, { aktion: 'zustaendigkeit', art: 'stand', ref_id: SID, ziel_id: S2.benutzer_id, an: true });
// verantwortung an Sven
r = A(M, { aktion: 'verantwortung', art: 'stand', ref_id: SID, ziel_id: S.benutzer_id, modus: 'teilen' }); ok(r.vorschlag, 'Verantwortung teilen angefragt');
let h = A(S, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'verantwortung'); ok(h, 'Sven bekommt Anfrage');
A(S, { aktion: 'hinweis_aktion', typ: 'verantwortung', id: h.id, aktion2: 'ja' });
let st = A(S, { aktion: 'stammdaten' }, false); ok(st.verantwortung['stand:' + SID].length === 2 && st.rechte.stand_aendern.includes(SID), 'Sven verantwortlich, darf ändern');
ok(!A(M, { aktion: 'verantwortung', art: 'stand', ref_id: SID, ziel_id: S2.benutzer_id, modus: 'teilen' }).ok, 'Höchstens zwei');
r = A(S, { aktion: 'verantwortung', art: 'stand', ref_id: SID, ziel_id: S2.benutzer_id, modus: 'abgeben' }); ok(r.vorschlag, 'Abgeben angefragt');
h = A(S2, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'verantwortung'); A(S2, { aktion: 'hinweis_aktion', typ: 'verantwortung', id: h.id, aktion2: 'ja' });
st = A(F, { aktion: 'stammdaten' }, false); const v = st.verantwortung['stand:' + SID]; ok(v.length === 2 && v.includes(S2.benutzer_id) && !v.includes(S.benutzer_id), 'Abgabe: Sara statt Sven');
r = A(S2, { aktion: 'verantwortung', art: 'stand', ref_id: SID, modus: 'zuruecktreten' }); ok(r.ok, 'Zurücktreten mit zweitem');
ok(!A(M, { aktion: 'verantwortung', art: 'stand', ref_id: SID, modus: 'zuruecktreten' }).ok, 'Letzte kann nicht ausscheiden');
// Vorschlag Stand durch Sven (nur noch zuständig)
r = A(S, { aktion: 'stand_speichern', stand: { stand_id: SID, name: 'Café', kategorien: ['Gebäck'], standzeiten: [{ datum: heute, von: '08:00', bis: '22:00' }] } }); ok(r.vorschlag, 'Nicht-Verantwortliche: Standänderung als Vorschlag');
h = A(M, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'aenderung' && /Stand/.test(x.titel)); ok(h && /Sortiment/.test(h.text), 'Vorschlag mit Inhalt: ' + (h && h.text));
A(M, { aktion: 'hinweis_aktion', typ: 'aenderung', id: h.id, aktion2: 'ja' });
ok(store['Stände'].find(z => z[0] === SID)[store['Stände'][0].indexOf('kategorien')] === 'Gebäck', 'Vorschlag übernommen');
// checklisten + vorlagen
ok(!A(S, { aktion: 'checkpunkt_speichern', punkt: { art: 'stand', ref_id: SID, text: 'Kasse prüfen' } }).ok, 'Checkliste: nur Verantwortliche');
r = A(M, { aktion: 'checkpunkt_speichern', punkt: { punkt_id: 'c1', art: 'stand', ref_id: SID, text: 'Waffeleisen holen', platzhalter: 'Hans' } }); ok(r.ok, 'Checkpunkt angelegt');
ok(store['Checklisten'].find(z => z[0] === 'c1')[4] === H.benutzer_id, 'Platzhalter mit bestehendem Namen direkt verknüpft');
ok(A(H, { aktion: 'stammdaten' }, false).nachrichten.some(n => /Neue Aufgabe/.test(n.titel)) && A(H, { aktion: 'stammdaten' }, false).checklisten.length === 1, 'Zuständiger sieht Aufgabe');
A(M, { aktion: 'checkpunkt_haken', punkt_id: 'c1', erledigt: true });
ok(A(M, { aktion: 'stammdaten' }, false).checklisten.find(c => c.punkt_id === 'c1').erledigt, 'abgehakt');
ok(!A(M2, { aktion: 'vorlage_speichern', vorlage: { name: 'X', typ: 'individuell', punkte: [] } }).ok === false, 'individuelle Vorlage erlaubt');
const G = A(M, { aktion: 'vorlage_speichern', vorlage: { vorlage_id: 'vg', name: 'Standard Stand', typ: 'global', punkte: [{ text: 'Strom klären', tage: 14 }, { text: 'Kasse prüfen', tage: 1 }] } }).vorlage_id;
ok(!A(S, { aktion: 'vorlage_speichern', vorlage: { name: 'Global?', typ: 'global', punkte: [] } }).ok, 'Global nur Marktleitung');
A(S2, { aktion: 'vorlage_speichern', vorlage: { vorlage_id: 'vi', name: 'Mein Café', typ: 'individuell', basis_id: 'vg', punkte: [{ text: 'Kaffee kaufen', tage: 2 }] } });
r = A(M, { aktion: 'vorlage_anwenden', art: 'stand', ref_id: SID, vorlage_id: 'vg' }); ok(r.anzahl === 2, 'Vorlage angewendet');
r = A(F, { aktion: 'checkpunkt_speichern', punkt: { punkt_id: 'c9', art: 'markt', ref_id: MK, text: 'Genehmigung' } }); ok(r.ok, 'Admin darf Markt-Checkliste');
// kopieren
const morgen = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
r = A(M, { aktion: 'markt_kopieren', markt_id: MK, name: 'WM Eberbach 2027', datum_von: morgen }); ok(r.ok && r.staende === 1, 'Markt kopiert');
const neuS = store['Stände'].find(z => z[store['Stände'][0].indexOf('markt_id')] === r.markt_id);
ok(neuS[store['Stände'][0].indexOf('standzeiten')].startsWith(morgen), 'Standzeiten verschoben: ' + neuS[store['Stände'][0].indexOf('standzeiten')]);
ok(store['Checklisten'].filter(z => z[2] === neuS[0]).length === 3 && store['Checklisten'].filter(z => z[2] === r.markt_id).length === 1, 'Checklisten kopiert');
ok(!store['Schichten'].some(z => z[1] === neuS[0]), 'Personalplan nicht kopiert');
// Nachricht an alle, gezielt
r = A(F, { aktion: 'nachricht_senden', titel: 'Hallo', text: 'Test', ziel: { art: 'stand', wert: SID } }); ok(r.anzahl >= 3, 'Rundschreiben an Stand: ' + r.anzahl);
const hn = A(H, { aktion: 'stammdaten' }, false).nachrichten.find(n => n.titel === 'Hallo'); ok(hn, 'Hans bekommt Rundschreiben (über Checkliste?)');
A(H, { aktion: 'nachricht_gelesen', id: 'alle' }); ok(A(H, { aktion: 'stammdaten' }, false).nachrichten.every(n => n.gelesen), 'gelesen');
// Produktverantwortung
r = A(M, { aktion: 'produkt_speichern', produkt: { produkt_id: 'P001', name: 'Holzstern groß', kategorie: 'Holzwerk', preis: 800, verantwortlich_platzhalter: 'Lea' } }); ok(r.ok, 'Produkt mit Platzhalter-Verantwortlicher');
const tL = A(F, { aktion: 'einladung_erstellen', name: 'Lea' }).token; const L = call({ aktion: 'registrieren', token: tL, pin: '1111', geraet_id: 'gL' }, true).benutzer;
A(F, { aktion: 'hinweis_aktion', typ: 'registrierung', id: L.benutzer_id, aktion2: 'ja' }); const LE = { benutzer_id: L.benutzer_id, geraet_id: 'gL' };
ok(A(LE, { aktion: 'stammdaten' }, false).produkte.find(p => p.produkt_id === 'P001').verantwortlich === 'Lea', 'Platzhalter bei Registrierung verknüpft');
r = A(S, { aktion: 'produkt_speichern', produkt: { produkt_id: 'P001', beschreibung: 'Neu!' } }); ok(r.vorschlag, 'Standleitung ändert Beschreibung als Vorschlag');
ok(A(H, { aktion: 'stammdaten' }, false).produkte.find(p => p.produkt_id === 'P001').beschreibung !== 'Neu!', 'Alte Fassung bleibt sichtbar');
h = A(LE, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'produktaenderung'); ok(h, 'Produktverantwortliche bekommt Bestätigung');
ok(!A(F, { aktion: 'hinweise' }, false).hinweise.find(x => x.typ === 'produktaenderung').fremd, 'Admin kann sie auch bestätigen');
A(LE, { aktion: 'hinweis_aktion', typ: 'produktaenderung', id: 'P001', aktion2: 'ja' });
ok(A(H, { aktion: 'stammdaten' }, false).produkte.find(p => p.produkt_id === 'P001').beschreibung === 'Neu!', 'nach Bestätigung übernommen');
r = A(LE, { aktion: 'produkt_speichern', produkt: { produkt_id: 'P001', beschreibung: 'Direkt' } }); ok(r.ok && !r.vorschlag, 'Produktverantwortliche ändert direkt');
ok(!A(LE, { aktion: 'produkt_speichern', produkt: { produkt_id: 'P001', beschreibung: 'Direkt', name: 'Anders', preis: 1 } }).vorschlag && store['Produkte'].find(z => z[0] === 'P001')[1] === 'Holzstern groß', 'Name/Preis nur Marktleitung');
// Zugangsanfrage
r = A(H, { aktion: 'schicht_speichern', schicht: { schicht_id: 'za1', stand_id: SID, datum: heute, von: '11:00', bis: '14:00', aufgabe: 'Kasse', anfrage: true } }); ok(r.ok, 'Zugangsanfrage');
h = A(M, { aktion: 'hinweise' }, false).hinweise.find(x => x.id === 'za1'); ok(h && /Zugangsanfrage/.test(h.text), 'Hinweis Zugangsanfrage');
A(M, { aktion: 'hinweis_aktion', typ: 'schicht', id: 'za1', aktion2: 'ja' });
ok(A(H, { aktion: 'stammdaten' }, false).zugang[SID] === heute, 'Zugang über bestätigte Anfrage');
ok(A(H, { aktion: 'stammdaten' }, false).nachrichten.some(n => n.titel === 'Zugang bestätigt'), 'Nachricht Zugang bestätigt');
// Fremde Hinweise nur für Admin
ok(!A(M2, { aktion: 'hinweise' }, false).hinweise.some(x => x.fremd), 'Marktleitung bekommt keine fremden');
// löschen
const T = neu('Tom'); r = A(M, { aktion: 'benutzer_loeschen', ziel_id: T.benutzer_id }); ok(r.geloescht, 'Unbenutzte Person gelöscht');
r = A(M, { aktion: 'benutzer_loeschen', ziel_id: H.benutzer_id }); ok(r.entfernt, 'Benutzte Person entfernt');
ok(!A(F, { aktion: 'benutzer_liste' }, false).benutzer.some(b => b.name === 'Hans'), 'Entfernte ausgeblendet');
ok(!A(M, { aktion: 'benutzer_loeschen', ziel_id: M2.benutzer_id }).ok, 'Marktleitung löscht keine Marktleitung');
const bl = A(F, { aktion: 'benutzer_liste' }, false).benutzer.find(b => b.name === 'Sven'); ok(bl.zust.length && 'loeschbar' in bl, 'Liste mit Zuständigkeiten');
