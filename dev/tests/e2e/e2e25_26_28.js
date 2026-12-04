const { chromium } = require('/opt/node-tools/node_modules/playwright');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const ctx = await br.newContext({ viewport: { width: 390, height: 820 } });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 4).join(' | '))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const t = new Date(); t.setHours(12, 0, 0, 0); await pg.clock.setFixedTime(t);
  await pg.goto('http://localhost:8134/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const W = ms => pg.waitForTimeout(ms || 300);
  const shot = n => pg.screenshot({ path: '/tmp/e2e/z_' + n + '.png' });
  const idle = () => pg.waitForFunction(() => !net.syncing && !S.queue.length, null, { timeout: 20000 });
  const login = async n => { await pg.fill('#r-name', n); await pg.fill('#r-pin', '1234'); await pg.click('#reg button[type=submit]'); await pg.waitForSelector('.top', { timeout: 15000 }); await pg.evaluate(() => { S.rundgang = true; ui.tour = null; save(); const t = document.querySelector('[data-tour]'); if (t) t.remove(); }); await idle(); await W(); };
  const logout = async () => { await idle(); await pg.evaluate(() => logout()); await W(200); };
  const go = async (p, d) => { await pg.evaluate(([p, d]) => go(p, d), [p, d]); await W(); };

  // Fritz: Pfand an Glühwein koppeln, Stämme, Ampel
  await login('Fritz');
  await pg.evaluate(() => call({ aktion: 'produkt_speichern', produkt: { produkt_id: 'P060', name: 'Glühwein', kategorie: 'Getränke', preis: 350, sortierung: 1, aktiv: true, beschreibung: '', info_dateien: [], pfand_id: 'P090' } }, true));
  await pg.evaluate(() => sync()); await idle();
  ok(await pg.evaluate(() => prod('P060').pfand_id) === 'P090', 'Pfand gekoppelt');
  await go('einstellungen'); await pg.waitForSelector('[data-ged]', { timeout: 8000 }); await shot('01_einst');
  ok(await pg.locator('.kv:has-text("Stamm Adler")').count() === 1 && await pg.locator('.chip.on:has-text("50 ct")').count() === 1, 'Einstellungen: Stämme und 50 ct');
  await go('struktur'); await pg.waitForSelector('.srow-btn', { timeout: 8000 }); await shot('02_struktur');
  ok(await pg.locator('.srow-btn .adot').count() >= 3 && await pg.locator('.apill').count() >= 3 && await pg.locator('.gtag').count() >= 1, 'Ampel und Stamm in Märkte & Stände');
  // ungespeicherte Änderungen
  await pg.click('[data-sted] >> nth=0'); await W();
  await pg.fill('#se-n', 'Holzstand Neu'); await pg.click('[data-home]'); await W();
  ok(await pg.locator('[data-ungesp]').count() === 1, 'Rückfrage beim Verlassen mit Änderungen'); await shot('03_rueckfrage');
  await pg.click('[data-u="weg"]'); await W();
  ok(await pg.evaluate(() => ui.page) === null && await pg.evaluate(() => STAENDE().find(s => s.stand_id === 'S001').name) === 'Holzstand', 'Verwerfen: nichts gespeichert');
  await go('struktur'); await pg.waitForSelector('[data-sted]'); await pg.click('[data-sted] >> nth=0'); await W();
  await pg.fill('#se-n', 'Holzstand Neu'); await pg.click('[data-back]'); await W(); await pg.click('[data-u="ja"]'); await W(1500); await idle();
  ok(await pg.evaluate(() => ui.page) === 'struktur' && await pg.evaluate(() => STAENDE().find(s => s.stand_id === 'S001').name) === 'Holzstand Neu', 'Speichern: gespeichert und weiter zum Ziel');
  await go('struktur'); await pg.waitForSelector('[data-sted]'); await pg.click('[data-sted] >> nth=0'); await W(); await pg.click('[data-back]'); await W();
  ok(await pg.locator('[data-ungesp]').count() === 0, 'Ohne Änderung keine Rückfrage');
  // Tablet
  await pg.setViewportSize({ width: 1100, height: 800 }); await W(500);
  ok(await pg.locator('#app.dock .drawer.docked').count() === 1 && await pg.locator('[data-burger]').count() === 0, 'Tablet: Menü links fest'); await shot('04_tablet');
  await pg.setViewportSize({ width: 390, height: 820 }); await W(500);
  ok(await pg.locator('.drawer.docked').count() === 0, 'Handy: Menü wieder zum Aufklappen');
  await logout();

  // Ben: Kasse
  await login('Ben');
  ok(await pg.evaluate(() => S.stand_id) === 'S002', 'Ben direkt am Café (laufende Schicht)');
  await pg.evaluate(() => { document.getElementById('gw').dataset.marke = '1'; });
  await pg.click('.cell:has-text("Glühwein") .tile'); await W(100);
  ok(await pg.evaluate(() => document.getElementById('gw').dataset.marke) === '1', 'Tippen baut nur die Kachel neu');
  ok(await pg.evaluate(() => S.cart.P060 === 1 && S.cart.P090 === 1), 'Pfand automatisch dazu');
  ok((await pg.locator('.bar .sum b').textContent()).includes('5,50'), 'Summe 5,50 € (Glühwein + Pfand)');
  await pg.click('.cell:has-text("Waffel") .tile'); await W(100);
  await pg.click('[data-pay]'); await W(); await shot('05_bezahlen');
  ok((await pg.locator('[data-x="save"]').textContent()) === 'Passend bezahlt', 'Ohne Betrag: Passend bezahlt');
  ok(await pg.locator('.cash [data-g="50"]').count() === 1 && (await pg.locator('.cash [data-g="50"]').textContent()).includes('50 ct'), '50-ct-Taste');
  await pg.click('.cash [data-g="1000"]'); await pg.click('.cash [data-g="50"]'); await W(100);
  ok((await pg.locator('.rechnung.voll .rz >> nth=0').textContent()).includes('10,50') && (await pg.locator('.rz.zurueck').textContent()).includes('2,50'), 'Rechnung: 10,50 − 8,00 = 2,50');
  await pg.click('[data-x="undo"]'); await W(100);
  ok((await pg.locator('.rechnung.voll .rz >> nth=0').textContent()).includes('10,00') && (await pg.locator('[data-x="save"]').textContent()) === 'Bezahlt', 'Letzten Betrag zurückgenommen');
  await pg.click('[data-x="save"]'); await W(); await shot('06_rueckgeld');
  ok((await pg.locator('.rgkarte b').textContent()).includes('2,00') && (await pg.locator('.rgkarte').textContent()).includes('10,00') && await pg.locator('.rgkarte button').count() === 0, 'Rückgeld-Fenster ohne Knopf: 2,00 € von 10,00 €');
  await pg.mouse.click(200, 300); await W(150);
  ok(await pg.locator('.rgpop').count() === 0 && await pg.evaluate(() => Object.keys(S.cart).length) === 0, 'Berührung schließt nur das Fenster');
  ok(await pg.locator('.lastbon:has-text("8,00")').count() === 1, 'Letzter Bon unten');
  await pg.click('[data-korr]'); await W(); await shot('07_korrigieren');
  await pg.click('.sheet [data-x="ja"]'); await W();
  ok(await pg.evaluate(() => S.cart.P060 === 1 && S.cart.P090 === 1 && S.cart.P043 === 1 && !!S.korrektur && S.bons[S.bons.length - 1].status === 'ok'), 'Korrigieren: Inhalt im Warenkorb, Storno erst beim Speichern');
  ok(await pg.locator('.banner.korr').count() === 1, 'Korrektur-Band'); await pg.click('[data-endkorr]'); await W();
  ok(await pg.evaluate(() => !S.korrektur && !Object.keys(S.cart).length), 'Korrektur abgebrochen');
  // Uhrzeit
  await pg.evaluate(() => { S.uhr = 9 * 60000; render(); }); await W();
  ok((await pg.locator('.banner.warn').textContent()).includes('9 Min'), 'Uhrzeit-Warnung');
  await pg.evaluate(() => { S.uhr = 0; render(); });
  // Anzeige
  await go('anzeige'); await pg.click('[data-sch="3"]'); await pg.click('[data-ka="1"]'); await W(); await shot('08_anzeige');
  ok(await pg.evaluate(() => app.className.includes('schrift-3') && app.className.includes('kachel-1')) && await pg.locator('.vorschau .tile').count() >= 1, 'Schrift und Kacheln getrennt, Vorschau');
  await pg.click('[data-sch="1"]'); await pg.click('[data-ka="2"]');
  // Rückmeldung: Text bleibt
  await go('feedback'); await pg.fill('#fb-text', 'Drucker klemmt'); await pg.evaluate(() => render()); await W();
  ok(await pg.inputValue('#fb-text') === 'Drucker klemmt', 'Rückmeldung: Text bleibt beim Neuzeichnen');
  await pg.setInputFiles('#fb-bild', { name: 'f.png', mimeType: 'image/png', buffer: require('fs').readFileSync(require('path').join(__dirname, '../../../icon-192.png')) }); await W(800);
  ok(await pg.locator('.imgedit img').count() === 1, 'Foto angehängt');
  await pg.click('[data-send]'); await W(); await idle();
  // Meine Schichten: bestätigte ändern = Wechsel
  await go('schichten'); await shot('09_schichten');
  await pg.click('.schicht[data-sedit] >> nth=0'); await W();
  ok((await pg.locator('.sform [data-x="spe"]').textContent()) === 'Wechsel anfragen' && await pg.locator('#sf-a .chip.egal').count() === 1 && await pg.locator('.beleg .brow').count() >= 1, 'Bestätigte Schicht: Wechsel, Egal, Belegung');
  await pg.click('#sf-a .chip.egal'); await pg.click('.sform [data-x="spe"]'); await W(); await idle();
  ok(await pg.locator('.schicht:has-text("Wechsel läuft")').count() === 1 && await pg.locator('.schicht:has-text("Egal")').count() === 1, 'Wechsel angefragt, alte gilt weiter');
  ok(!(await pg.evaluate(() => gruppen().some(g => g.items.some(i => i[0] === 'uebersicht')))), 'Helfer ohne Umsatz');
  await logout();

  // Anna: Heute, Plan, nicht eingeteilt
  await login('Anna');
  await pg.click('[data-ort]'); await W(); await shot('10_heute');
  ok(await pg.evaluate(() => ui.page) === 'heute' && await pg.locator('h3.sub:has-text("Jetzt da")').count() === 1 && await pg.locator('.hzeile').count() >= 1, 'Stand oben → Heute am Stand');
  ok(await pg.locator('.stat:has-text("Umsatz")').count() === 0, 'Standleitung: kein Umsatz');
  ok(await pg.locator('.hkarte').count() === 1, 'Zu bestätigen sichtbar');
  await pg.click('[data-hz="plan"]'); await W(); await shot('11_plan');
  ok(await pg.locator('.abdeckung .brow').count() >= 2, 'Abdeckung je Aufgabe');
  await pg.click('[data-kopie]'); await W(); await pg.click('[data-kt] >> nth=0'); await W(); await pg.click('[data-x="kok"]'); await W(1200); await idle();
  ok(await pg.evaluate(() => ui.planTag !== today() && D.schichten.some(s => s.datum === ui.planTag && s.stand_id === 'S002')), 'Tag kopiert');
  ok(!(await pg.evaluate(() => gruppen()[0].items.some(i => i[0] === 'uebersicht'))), 'Standleitung-Menü ohne Umsatz');
  await pg.evaluate(() => standWaehlen('S001')); await W();
  await pg.click('[data-burger]'); await W(); await shot('12_nicht');
  ok(await pg.locator('.dnicht').count() === 1 && await pg.locator('.dsec [data-stand="S002"]').count() === 1, 'Nicht eingeteilt + eigener Stand zum Wechseln');
  await pg.click('[data-burger]'); await W();
  await logout();

  // Stamm wählen
  await pg.evaluate(() => { const t = JSON.parse(localStorage.getItem('wmk-demo-sheet-v25')); const h = t['Benutzer'][0], i = h.indexOf('gruppe_id'); t['Benutzer'].find(r => r[0] === 'u-ben')[i] = ''; localStorage.setItem('wmk-demo-sheet-v25', JSON.stringify(t)); });
  await pg.reload(); await W();
  await pg.fill('#r-name', 'Ben'); await pg.fill('#r-pin', '1234'); await pg.click('#reg button[type=submit]'); await W(1500);
  ok(await pg.locator('[data-gw]').count() === 2, 'Ohne Stamm: Auswahl'); await shot('13_stamm');
  await pg.click('[data-gw="G001"]'); await W(1500); await idle();
  ok(await pg.locator('.top').count() === 1 && await pg.evaluate(() => S.user.gruppe_id) === 'G001', 'Stamm gewählt, weiter zur App');
  console.log('Fehler:', errs.length ? errs : 'keine');
  await br.close();
})();
