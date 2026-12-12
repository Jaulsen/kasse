const { chromium } = require('/opt/node-tools/node_modules/playwright');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const ctx = await br.newContext({ viewport: { width: 390, height: 820 } });
  const pg = await ctx.newPage();
  const dialoge = []; pg.on('dialog', d => { dialoge.push(d.message()); d.accept(); });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const t = new Date(); t.setHours(12, 0, 0, 0); await pg.clock.install({ time: t });
  const W = ms => pg.waitForTimeout(ms || 300);
  const shot = n => pg.screenshot({ path: '/tmp/e2e/v_' + n + '.png' });
  const idle = () => pg.waitForFunction(() => !net.syncing && !S.queue.length, null, { timeout: 20000 });
  const start = async rolle => {
    await pg.goto('http://localhost:8135/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
    await pg.click(`[data-vr="${rolle}"]`); await pg.waitForSelector('.top', { timeout: 15000 });
    await pg.evaluate(() => { S.rundgang = true; ui.tour = null; save(); const x = document.querySelector('[data-tour]'); if (x) x.remove(); });
    await idle(); await W();
  };
  // Helfer
  await start('Helfer');
  ok(await pg.locator('.mbtn .pill.ok').count() === 2, 'Ohne Stand eingeteilt: Stand wählen, alle markiert');
  await pg.locator('[data-stand]').first().click(); await W();
  await shot('01_helfer');
  ok(await pg.locator('.banner.uebung').count() === 1, 'Vorschau-Band');
  ok(await pg.evaluate(() => kann('kassieren') && !kann('plan')), 'Helfer: Rechte aus Vorlage');
  ok(await pg.evaluate(() => !!S.stand_id && darfKassieren()), 'Eingeteilt: Kasse offen');
  ok(await pg.locator('#q').count() === 0 || await pg.evaluate(() => sortimentFor(stand()).length >= 20), 'Suche nur bei vielen Produkten');
  await pg.click('.grid .tile'); await W(); ok(await pg.evaluate(() => cartCount()) === 1, 'In den Warenkorb');
  await pg.click('[data-burger]'); await W(); await shot('02_menu_helfer');
  ok(await pg.locator('.drawer [data-dgo="personen"]').count() === 0 && await pg.locator('.drawer [data-produkte]').count() === 0, 'Helfer: kein Personal/Produkte im Menü');
  await pg.click('.drawer .dhead'); await W(); await shot('03_profil');
  ok(await pg.locator('[data-pz="bons"]').count() === 0 && await pg.locator('[data-pz="feedback"]').count() === 0 && await pg.locator('.mini-btn.abmelden').count() === 1, 'Profil ohne Meine Bons/Rückmeldung, Abmelden klein');
  // Meine Schichten: Märkte, dann Tage
  await pg.click('[data-pz="schichten"]'); await W(); await shot('04_maerkte');
  ok(await pg.locator('[data-sm]').count() === 1, 'Erst die Märkte');
  await pg.click('[data-sm]'); await W(); await shot('04a_tage');
  ok(await pg.locator('.tagkarte').count() === 2 && await pg.locator('.tagkarte.an').count() === 2, 'Dann die Tage, beide eingetragen');
  ok(/\d\d:\d\d–\d\d:\d\d/.test(await pg.locator('.tagkarte').first().innerText()), 'Marktzeiten bei den Tagen');
  await pg.locator('.tagkarte').nth(1).locator('[data-tz$="|0"]').click(); await W(); await idle(); await W();
  ok(await pg.locator('.tagkarte').nth(1).locator('input[type=time]').count() === 2, 'Zeitfenster je Tag');
  await pg.locator('.tagkarte').nth(1).locator('[data-tg]').click(); await W(); await idle(); await W();
  ok(await pg.locator('.tagkarte.an').count() === 1, 'Tag austragen');
  await pg.evaluate(() => go('staende')); await W();
  ok(await pg.locator('.pill.ok').count() >= 2, 'Ohne Stand: an allen Ständen des Markts eingeteilt');
  // nicht eingeteilt: nur ansehen
  await pg.evaluate(() => { D.schichten = D.schichten.filter(s => s.benutzer_id !== S.user.benutzer_id || s.datum !== today()); S.zugang = {}; standWaehlen(STAENDE().find(s => s.name === 'Zweiter Stand').stand_id); });
  await W(); await shot('04b_ansehen');
  ok(await pg.locator('.banner', { hasText: 'Nur ansehen' }).count() === 1 && await pg.locator('[data-pay]').count() === 0, 'Nicht eingeteilt: nur ansehen');
  await pg.click('.grid .tile'); await W();
  ok(await pg.evaluate(() => ui.overlay === 'info' && cartCount() === 0), 'Antippen zeigt Infos');
  await pg.evaluate(() => closeOverlay()); await W();
  await pg.evaluate(() => go('hinweise')); await W();
  ok(await pg.locator('.pbar [data-go="feedback"]').count() === 1 && await pg.locator('.pbar [data-go="rundschreiben"]').count() === 0, 'Helfer: Rückmeldung in den Nachrichten');
  await pg.evaluate(() => go('profil')); await W(); await pg.click('[data-pz="~logout"]'); await pg.waitForSelector('[data-vr]');
  ok(dialoge.length === 1 && /Abmelden/.test(dialoge[0]), 'Abmelden mit Rückfrage, dann Rollenwahl');
  // Admin
  await start('Admin');
  await pg.click('[data-burger]'); await W(); await shot('05_menu_admin');
  const labels = await pg.locator('.drawer .ditem span:nth-child(2)').allTextContents();
  ok(['Kasse', 'Personalplan', 'Stände bearbeiten', 'Auswertung', 'Märkte verwalten', 'Rückmeldungen verwalten', 'Einstellungen', 'Personen & Rechte', 'Produkte bearbeiten'].every(x => labels.includes(x)), 'Admin-Menü: ' + labels.join(', '));
  ok(!['Heute am Stand', 'Meine Bons', 'Nachricht an alle', 'Märkte & Stände'].some(x => labels.includes(x)), 'Entfallene Menüpunkte weg');
  await pg.click('.drawer [data-produkte]'); await W(800); await shot('06_produkte');
  ok(await pg.locator('.svcseite .phead h1').innerText() === 'Produkte bearbeiten' && await pg.locator('.svcseite [data-back]').count() === 1 && await pg.locator('.svcseite #q').count() === 1 && await pg.locator('[data-neuprod]').count() === 1 && await pg.locator('.banner.svc').count() === 0, 'Produkte bearbeiten: Kopfzeile wie andere Seiten, mit Suche');
  const kat = await pg.locator('.filters .chip').nth(1).innerText();
  await pg.locator('.filters .chip').nth(1).click(); await W();
  await pg.evaluate(() => { const g = document.getElementById('gw'); g.scrollTop = 40; }); await W();
  const top = await pg.evaluate(() => document.getElementById('gw').scrollTop);
  await pg.locator('.grid .tile').first().click(); await W(600);
  ok(await pg.evaluate(() => ui.page === 'produkt'), 'Produkt bearbeiten offen');
  await pg.click('[data-back]'); await W(600);
  ok(await pg.evaluate(k => !ui.page && ui.service === 'alle' && ui.kat === k, kat) && (await pg.evaluate(() => document.getElementById('gw').scrollTop)) === top, 'Zurück an dieselbe Stelle');
  await pg.click('[data-endsvc]'); await W();
  ok(await pg.evaluate(() => !ui.service) && await pg.locator('[data-neuprod]').count() === 0, 'Kasse ohne Produktfunktionen');
  // Personen & Rechte
  await pg.evaluate(() => go('personen')); await pg.waitForSelector('[data-uo]', { timeout: 10000 }); await W(); await shot('07_personen');
  ok(await pg.locator('.pill.q', { hasText: 'eingeladen' }).count() === 1, 'Eingeladene Person sichtbar');
  await pg.click('[data-peinl]'); await W();
  await pg.fill('#ei-n', 'Nora'); await pg.click('#ei-re [data-rr="Standleitung"]'); await W(); await pg.click('#ei-re [data-ranp]'); await W();
  await pg.click('#ei-re button[data-rk="produkte"][data-rv=""]'); await W(); await shot('08_einladen');
  await pg.click('[data-x="erstellen"]'); await W(1200); await shot('09_link');
  ok(await pg.locator('.linkbox').count() === 1, 'Einladungslink erstellt');
  await pg.click('[data-x="weitere"]'); await W(); await pg.click('.sheet [data-close]'); await W(800);
  await pg.evaluate(() => go('personen')); await pg.waitForSelector('[data-uo]'); await W(800);
  const nora = pg.locator('.card', { hasText: 'Nora' });
  ok(await nora.count() === 1 && /angepasst|eingeladen/.test(await nora.innerText()), 'Nora eingeladen');
  await nora.locator('[data-uo]').click(); await W(); await shot('10_nora');
  ok(await pg.locator('#pr-re .rliste').count() === 1, 'Angepasste Rechte vor der Registrierung bearbeitbar');
  // Lena: Rolle ändern
  await pg.locator('.card', { hasText: 'Lena' }).locator('[data-uo]').click(); await W();
  await pg.click('#pr-re [data-rr="Standleitung"]'); await W(); await pg.click('[data-prspe]'); await W(); await idle();
  const lena = await pg.evaluate(() => window.DEMO_SERVER.call({ aktion: 'benutzer_liste', benutzer_id: S.user.benutzer_id, geraet_id: S.geraet_id }).benutzer.find(b => b.name === 'Lena'));
  ok(lena.rolle === 'Standleitung' && lena.rechte.plan, 'Rolle gespeichert');
  // Einstellungen: Personen verwalten
  await pg.evaluate(() => go('einstellungen')); await W(800);
  ok(await pg.locator('[data-go="personenadmin"]').count() === 1, 'Personen verwalten in den Einstellungen');
  await pg.click('[data-go="personenadmin"]'); await pg.waitForSelector('[data-uo]'); await W(); await shot('11_personenadmin');
  // Personalplan: Tabelle über die Markttage
  await pg.evaluate(() => go('plan')); await W(800); await shot('12_plan');
  ok(await pg.locator('.ptab th').count() === 2, 'Spalten = Markttage');
  const erste = await pg.locator('.ptab tbody tr:not(.padd)').first().locator('.pz.ganz, .pz.teil').count();
  const letzte = await pg.locator('.ptab tbody tr:not(.padd)').last().locator('.pz.ganz, .pz.teil').count();
  ok(erste >= letzte, 'Wer öfter da ist, steht oben');
  ok(await pg.locator('.pz.ganz', { hasText: 'Ich' }).count() === 2 && await pg.locator('.pz.teil', { hasText: '10:00–16:00' }).count() === 1, 'Ganzer Tag blau, zeitweise mit Zeit');
  await pg.locator('.ptab tbody tr:not(.padd)').first().locator('.pz').first().click(); await W(); await shot('13_zelle');
  await pg.click('#pzs [data-s]:nth-child(2)'); await W(); await pg.click('[data-x="ok"]'); await W(); await idle(); await W(400);
  ok(await pg.locator('.ptab tbody tr:not(.padd)').first().locator('.pz').first().locator('small').count() === 1, 'Stand zugeordnet');
  const vorher = await pg.locator('.pz.ganz, .pz.teil').count();
  await pg.locator('[data-padd]').nth(1).click(); await W();
  ok(await pg.locator('[data-pb]').count() >= 1 && await pg.locator('#pp-p').count() === 1, 'Hinzufügen: Personenliste mit Platzhalter-Feld');
  const drin = await pg.locator('.item.drin').count();
  await pg.locator('[data-pb]').first().click(); await W(); await pg.locator('[data-pb]').first().click(); await W();
  await pg.fill('#pp-p', 'Ole'); await pg.press('#pp-p', 'Enter'); await W(); await shot('14_hinzufuegen');
  ok(await pg.evaluate(() => ui.overlay === 'planperson') && await pg.locator('.item.drin').count() === drin + 2, 'Sofort eingetragen, Liste bleibt offen, Eingetragene markiert');
  await pg.click('.sheet [data-close]'); await W(); await idle(); await W(400);
  ok(await pg.locator('.pz.ganz, .pz.teil').count() === vorher + 3 && await pg.locator('.pz.ganz', { hasText: 'Ole' }).count() === 1, 'Ganzer Tag im Plan');
  await pg.locator('.pz.ganz', { hasText: 'Ole' }).click(); await W(); await pg.click('#pzz [data-g="0"]'); await W(); await pg.click('[data-x="ok"]'); await W(); await idle(); await W(400);
  ok(await pg.locator('.pz.teil', { hasText: 'Ole' }).count() === 1, 'Bearbeiten über die Zelle');
  // Märkte: Zeiten je Markttag, Bis folgt auf Von
  await pg.evaluate(() => go('maerkte')); await pg.waitForSelector('[data-med]'); await W(); await shot('15a_maerkte');
  ok(await pg.locator('[data-mpl]').count() >= 1 && await pg.locator('[data-sted]').count() === 0, 'Märkte verwalten: Personalplanung am Markt, keine Stände');
  await pg.locator('[data-med]').first().click(); await W();
  ok(await pg.locator('#me-o').count() === 0, 'Ohne Ort');
  ok(await pg.locator('.zrow').count() === 2, 'Zeiten je Markttag');
  const von = await pg.inputValue('#me-v');
  await pg.fill('#me-v', new Date(new Date(von + 'T12:00:00').getTime() + 864e5).toLocaleDateString('sv-SE')); await pg.dispatchEvent('#me-v', 'change'); await W(); await shot('15_markt');
  ok(await pg.inputValue('#me-b') === new Date(new Date(von + 'T12:00:00').getTime() + 2 * 864e5).toLocaleDateString('sv-SE'), 'Bis = Von + 1 Tag');
  await pg.evaluate(() => go('staendeedit')); await pg.waitForSelector('[data-sted]'); await W(); await shot('15b_staende');
  ok(await pg.locator('[data-sted]').count() === 2 && await pg.locator('[data-mned]').count() === 1, 'Stände bearbeiten im Markt');
  // Aufgabenliste: Kalender mit Markttagen und Abstand zum Beginn
  await pg.evaluate(() => go('checkliste', { art: 'markt', ref: MAERKTE()[0].markt_id })); await W();
  ok((await pg.locator('.phead h1').innerText()).startsWith('Aufgabenliste'), 'Aufgabenliste heißt so');
  await pg.click('[data-neu]'); await W(); await pg.fill('#pk-t', 'Kasse holen'); await pg.click('[data-kal]'); await W();
  await shot('16a_kal'); ok(await pg.locator('.kalgrid button.markt').count() >= 1, 'Kalender: Markttage markiert');
  await pg.locator('[data-km="-1"]').click(); await W(); await pg.locator('.kalgrid button').nth(9).click(); await W(); await shot('16_aufgabe');
  ok(/vor Beginn/.test(await pg.locator('.kalfeld').innerText()) && (await pg.inputValue('#pk-t')) === 'Kasse holen', 'Datum gewählt, Abstand zum Beginn');
  await pg.click('[data-x="spe"]'); await W(); await idle();
  ok(await pg.locator('.pbar [data-neu]').count() === 1 && await pg.locator('.pbar [data-go="vorlagewahl"]').count() === 1 && await pg.locator('#ck-v').count() === 0, 'Vorlagen neben „Aufgabe hinzufügen“');
  await pg.click('.pbar [data-go="vorlagewahl"]'); await W(); await shot('16b_vorlagen');
  ok(await pg.evaluate(() => ui.overlay === 'vorlagewahl') && await pg.locator('.sheet [data-vverw]').count() === 1, 'Fenster mit „Vorlagen verwalten“');
  await pg.click('[data-vverw]'); await W(); await pg.click('[data-neu="individuell"]'); await W();
  ok(/^\d+$/.test(await pg.locator('[data-vd]').last().inputValue()), 'Vorlage aus der Liste: Tage vor Beginn ausgerechnet');
  await pg.fill('#vl-n', 'Testvorlage'); await pg.click('.vform [data-x="spe"]'); await W(); await idle(); await W();
  await pg.evaluate(() => { standWaehlen(STAENDE()[0].stand_id); go('checkliste'); }); await W();
  const n0 = await pg.evaluate(() => D.checklisten.filter(c => c.ref_id === ui.ck.ref).length);
  await pg.click('.pbar [data-go="vorlagewahl"]'); await W(); await pg.locator('.sheet [data-vw]', { hasText: 'Testvorlage' }).click(); await W(800); await idle(); await W();
  ok(await pg.evaluate(n => !ui.overlay && ui.page === 'checkliste' && D.checklisten.filter(c => c.ref_id === ui.ck.ref).length > n, n0), 'Vorlage im Fenster angewendet');
  // Stand einrichten: ohne Leitung, Sortiment unten direkt über den Produkten
  await pg.evaluate(() => go('standedit')); await W(); await shot('17_standedit');
  const subs = await pg.locator('.pbody h3.sub').allTextContents();
  ok(!subs.includes('Leitung') && subs.indexOf('Verantwortlich') >= 0 && subs.indexOf('Verantwortlich') < subs.indexOf('Sortiment'), 'Stand einrichten: Reihenfolge ' + subs.join(', '));
  ok(await pg.evaluate(() => { const c = document.querySelector('.pbody .chips.wrap'), s = document.querySelector('.pbody .sortiment'); return !!c && !!s && c.nextElementSibling === s && (document.querySelector('.pbody .menu').compareDocumentPosition(c) & 4) > 0; }), 'Kategorien direkt über den Produkten, nach der Aufgabenliste');
  // Stände bearbeiten → Einrichten → zurück zu „Stände bearbeiten“
  await pg.evaluate(() => go('staendeedit')); await pg.waitForSelector('[data-sted]'); await W();
  ok(!/Standleitung|★/.test(await pg.locator('.pbody').innerText()), 'Stände bearbeiten ohne Leitung');
  await pg.locator('[data-sted]').first().click(); await W(); await pg.click('[data-back]'); await W();
  ok(await pg.evaluate(() => ui.page === 'staendeedit'), 'Einrichten: zurück zu Stände bearbeiten');
  // Organisation: nur „Stand“, ohne Standname und andere Stände
  await pg.evaluate(() => { ui.page = null; home(); }); await W();
  await pg.click('[data-burger]'); await W();
  const subs2 = await pg.locator('.drawer .dsub').allTextContents(), stName = await pg.evaluate(() => stand().name);
  ok(subs2.includes('Stand · ' + stName) && subs2.some(t => t.startsWith('Markt · ')) && await pg.locator('.drawer [data-stand]').count() === 0, 'Organisation: Überschrift mit gewähltem Stand und Markt, ohne Standliste: ' + subs2.join(' | '));
  ok(await pg.locator('.drawer .dbox.gr').count() === 1 && await pg.locator('.drawer .dbox.bl').count() === 1 && await pg.locator('.drawer .dbox.ge').count() === 1, 'Menü: farbige Kästen Stand, Markt, Märkte');
  ok(!/angepasst|·/.test(await pg.locator('.drawer .dhead small').innerText()), 'Menükopf nur Name und Rolle');
  await pg.click('[data-burger]'); await W();
  // Stand oben wechseln: im Menüpunkt bleiben
  await pg.evaluate(() => go('checkliste')); await W();
  const sid0 = await pg.evaluate(() => S.stand_id);
  await pg.click('[data-ort]'); await W(); await pg.locator('[data-stand][aria-current="false"]').first().click(); await W();
  ok(await pg.evaluate(s => S.stand_id !== s && ui.page === 'checkliste' && ui.ck.ref === S.stand_id, sid0), 'Stand oben gewechselt: zurück in die Aufgabenliste');
  await pg.evaluate(() => go('auswertung')); await W(); await pg.click('[data-ort]'); await W(); await pg.locator('[data-stand]').first().click(); await W();
  ok(await pg.evaluate(() => ui.page === 'auswertung'), 'Auch aus der Auswertung');
  // Kasse: nach anderem Menü von oben, nach Nachrichten wie vorher; Warenkorb bleibt
  await pg.evaluate(() => { S.stand_id = STAENDE().find(s => s.name === 'Zweiter Stand').stand_id; home(); }); await W();
  const kz = await pg.locator('.filters .chip').count();
  if (kz > 1) await pg.locator('.filters .chip').nth(1).click(); await W();
  await pg.click('.grid .tile'); await W();
  await pg.evaluate(() => { document.getElementById('gw').scrollTop = 60; }); await W();
  const pos = await pg.evaluate(() => document.getElementById('gw').scrollTop);
  await pg.evaluate(() => go('hinweise')); await W(); await pg.evaluate(() => home()); await W();
  ok(await pg.evaluate(([p, k]) => document.getElementById('gw').scrollTop === p && (k < 2 || ui.kat !== 'Alle'), [pos, kz]) && pos > 0, 'Nach Nachrichten: Kasse wie vorher (' + pos + ' px)');
  await pg.evaluate(() => go('profil')); await W(); await pg.evaluate(() => home()); await W();
  ok(await pg.evaluate(() => document.getElementById('gw').scrollTop === 0 && ui.kat === 'Alle' && cartCount() === 1), 'Nach anderem Menü: Kasse von oben, Warenkorb bleibt');
  // Nachrichten: neue Bezeichnungen
  await pg.evaluate(() => go('hinweise')); await W();
  ok((await pg.locator('.pbar').innerText()).includes('Neue Nachricht') && (await pg.locator('.pbar').innerText()).includes('Neue Rückmeldung'), 'Neue Nachricht / Neue Rückmeldung');
  // Storno: von wem
  await pg.evaluate(() => { S.cart = {}; home(); }); await W();
  await pg.click('.grid .tile'); await W(); await pg.click('[data-pay]'); await W(); await pg.click('.sheet [data-x="save"]'); await W(600); await idle(); await W();
  await pg.evaluate(() => go('standbons')); await pg.waitForSelector('[data-ask]', { timeout: 10000 }); await W();
  await pg.locator('[data-ask]').first().click(); await W(); await pg.locator('[data-storno]').first().click(); await W(); await idle(); await W(800);
  ok(/storniert von Ich/.test(await pg.locator('.pbody').innerText()), 'Storno: von wem');
  await shot('18_storno');
  // Standleitung
  await start('Standleitung');
  await pg.click('[data-burger]'); await W(); await shot('13_menu_sl');
  const l2 = await pg.locator('.drawer .ditem span:nth-child(2)').allTextContents();
  ok(l2.includes('Personalplan') && l2.includes('Personen & Rechte') && !l2.includes('Auswertung') && !l2.includes('Einstellungen'), 'Standleitung-Menü: ' + l2.join(', '));
  ok(errs.length === 0, 'Keine Fehler: ' + errs.slice(0, 3).join(' | '));
  await br.close();
})();
