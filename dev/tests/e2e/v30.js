const { chromium } = require('/opt/node-tools/node_modules/playwright');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const ctx = await br.newContext({ viewport: { width: 390, height: 820 } });
  const pg = await ctx.newPage();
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
  ok(await pg.locator('[data-pz="bons"]').count() === 1 && await pg.locator('[data-pz="~logout"]').count() === 1, 'Profil mit persönlichen Punkten');
  // Meine Schichten: Märkte, dann Tage
  await pg.click('[data-pz="schichten"]'); await W(); await shot('04_maerkte');
  ok(await pg.locator('[data-sm]').count() === 1, 'Erst die Märkte');
  await pg.click('[data-sm]'); await W(); await shot('04a_tage');
  ok(await pg.locator('.tagkarte').count() === 2 && await pg.locator('.tagkarte.an').count() === 2, 'Dann die Tage, beide eingetragen');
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
  await pg.evaluate(() => go('profil')); await W(); await pg.click('[data-pz="~logout"]'); await pg.waitForSelector('[data-vr]');
  ok(true, 'Abmelden führt zur Rollenwahl');
  // Admin
  await start('Admin');
  await pg.click('[data-burger]'); await W(); await shot('05_menu_admin');
  const labels = await pg.locator('.drawer .ditem span:nth-child(2)').allTextContents();
  ok(['Kasse', 'Personalplan', 'Märkte & Stände', 'Auswertung', 'Einstellungen', 'Personen & Rechte', 'Produkte'].every(x => labels.includes(x)), 'Admin-Menü: ' + labels.join(', '));
  ok(!labels.includes('Heute am Stand') && !labels.includes('Meine Bons'), 'Heute am Stand weg, Persönliches nicht im Menü');
  await pg.click('.drawer [data-produkte]'); await W(800); await shot('06_produkte');
  ok(await pg.locator('.banner.svc').count() === 1 && await pg.locator('[data-neuprod]').count() === 1, 'Produkte als eigener Bereich');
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
  await pg.locator('[data-padd]').nth(1).click(); await W(); await shot('14_hinzufuegen');
  ok(await pg.locator('[data-pb]').count() >= 1 && await pg.locator('#pp-p').count() === 1, 'Hinzufügen: Personenliste mit Platzhalter-Feld');
  await pg.fill('#pp-p', 'Ole'); await pg.press('#pp-p', 'Enter'); await W();
  ok(await pg.locator('#pzz').count() === 1, 'Nach dem Eintragen gleich bearbeiten');
  await pg.click('#pzz [data-g="0"]'); await W(); await pg.click('[data-x="ok"]'); await W(); await idle(); await W(400);
  ok(await pg.locator('.pz.teil', { hasText: 'Ole' }).count() === 1, 'Platzhalter mit Zeitfenster');
  const vorher = await pg.locator('.pz.ganz').count();
  await pg.locator('[data-padd]').first().click(); await W(); await pg.locator('[data-pb]').first().click(); await W(); await pg.click('[data-x="ok"]'); await W(); await idle(); await W(400);
  ok(await pg.locator('.pz.ganz').count() === vorher + 1, 'Person antippen: ganzer Tag eingetragen');
  // Märkte: Zeiten je Markttag, Bis folgt auf Von
  await pg.evaluate(() => go('struktur')); await pg.waitForSelector('[data-med]'); await pg.locator('[data-med]').first().click(); await W();
  ok(await pg.locator('.zrow').count() === 2, 'Zeiten je Markttag');
  const von = await pg.inputValue('#me-v');
  await pg.fill('#me-v', new Date(new Date(von + 'T12:00:00').getTime() + 864e5).toLocaleDateString('sv-SE')); await pg.dispatchEvent('#me-v', 'change'); await W(); await shot('15_markt');
  ok(await pg.inputValue('#me-b') === new Date(new Date(von + 'T12:00:00').getTime() + 2 * 864e5).toLocaleDateString('sv-SE'), 'Bis = Von + 1 Tag');
  await pg.evaluate(() => go('struktur')); await W();
  // Standleitung
  await start('Standleitung');
  await pg.click('[data-burger]'); await W(); await shot('13_menu_sl');
  const l2 = await pg.locator('.drawer .ditem span:nth-child(2)').allTextContents();
  ok(l2.includes('Personalplan') && l2.includes('Personen & Rechte') && !l2.includes('Auswertung') && !l2.includes('Einstellungen'), 'Standleitung-Menü: ' + l2.join(', '));
  ok(errs.length === 0, 'Keine Fehler: ' + errs.slice(0, 3).join(' | '));
  await br.close();
})();
