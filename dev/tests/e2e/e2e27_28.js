const { chromium } = require('/opt/node-tools/node_modules/playwright');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const pg = await (await br.newContext({ viewport: { width: 390, height: 820 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const t = new Date(); t.setHours(12, 0, 0, 0); await pg.clock.setFixedTime(t);
  await pg.goto('http://localhost:8134/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const W = ms => pg.waitForTimeout(ms || 300);
  const shot = n => pg.screenshot({ path: '/tmp/e2e/s_' + n + '.png' });
  const idle = () => pg.waitForFunction(() => !net.syncing && !S.queue.length, null, { timeout: 20000 });
  const login = async n => { await pg.fill('#r-name', n); await pg.fill('#r-pin', '1234'); await pg.click('#reg button[type=submit]'); await pg.waitForSelector('.top', { timeout: 15000 }); await pg.evaluate(() => { S.rundgang = true; ui.tour = null; save(); const x = document.querySelector('[data-tour]'); if (x) x.remove(); }); await idle(); await W(); };
  const logout = async () => { await idle(); await pg.evaluate(() => logout()); await W(200); };
  const go = async (p, d) => { await pg.evaluate(([p, d]) => go(p, d), [p, d]); await W(); };
  const stand = async n => { await pg.evaluate(n => { S.stand_id = STAENDE().find(s => s.name === n).stand_id; save(); render(); }, n); await W(); };
  await pg.evaluate(() => { window.AUFRUFE = []; const c = window.DEMO_SERVER.call; window.DEMO_SERVER.call = (p, post) => { AUFRUFE.push(p.aktion + (p.mit_stamm ? '+stamm' : '')); return c(p, post); }; });

  // ---------- Fritz ----------
  await login('Fritz'); await stand('Café');
  await pg.evaluate(() => { AUFRUFE.length = 0; });
  await pg.click('.cell:has-text("Waffel") .tile'); await pg.click('[data-pay]'); await W(); await pg.click('[data-x="save"]'); await W(); await pg.mouse.click(200, 400);
  await idle(); await W(300);
  const auf = await pg.evaluate(() => AUFRUFE.slice());
  ok(auf.includes('sync+stamm') && !auf.includes('stammdaten'), 'Bon: eine Anfrage mit Daten statt zwei (' + auf.join(', ') + ')');
  // Umbenennen
  await go('personen'); await pg.waitForSelector('.page .card');
  await pg.click('.page .card:has-text("Ben") [data-uo]'); await W();
  ok(await pg.locator('[data-umb]').count() === 1, 'Knopf Umbenennen neben PIN');
  await pg.click('[data-umb]'); await W(); await shot('01_umbenennen');
  await pg.fill('#umb-n', 'Anna'); await pg.click('.sheet [data-x="spe"]'); await W(600);
  ok(await pg.locator('.sheet').count() === 1, 'Doppelter Name: Fenster bleibt offen');
  await pg.fill('#umb-n', 'Benjamin'); await pg.click('.sheet [data-x="spe"]'); await W(800);
  ok(await pg.locator('.sheet').count() === 0 && await pg.locator('.page .card:has-text("Benjamin")').count() === 1, 'Umbenannt');
  // Stand im Hintergrund
  await go('standedit'); await pg.fill('#se-n', 'Café Nord');
  await pg.evaluate(() => { window.DEMO_LATENZ = 2500; });
  const t0 = Date.now(); await pg.click('[data-x="spe"]'); await W(150);
  ok(Date.now() - t0 < 1200 && await pg.evaluate(() => !ui.page && stand().name === 'Café Nord'), 'Stand speichern ohne Warten, sofort sichtbar');
  await pg.evaluate(() => { window.DEMO_LATENZ = 150; }); await idle(); await W(500);
  ok(await pg.evaluate(() => stand().name === 'Café Nord'), 'Stand auf dem Server');
  // Produkt neu im Hintergrund
  await pg.click('[data-service]'); await W(1500);
  await pg.click('[data-neuprod]'); await W();
  await pg.fill('#pe-n', 'Bratapfel'); await pg.fill('#pe-p', '3,50');
  await pg.setInputFiles('#pe-i', '/tmp/e2e/foto.jpg'); await W(600);
  ok(await pg.locator('.sheet .crop img').count() === 1, 'Zuschneiden-Fenster'); await shot('01b_zuschnitt');
  await pg.click('.sheet [data-x="ok"]'); await W(300);
  await pg.evaluate(() => { window.DEMO_LATENZ = 2500; });
  await pg.click('[data-spe]'); await W(200);
  ok(await pg.evaluate(() => !ui.page) && await pg.locator('.cell:has-text("Bratapfel") img').count() === 1, 'Neues Produkt sofort im Servicemodus, mit Bild');
  ok(await pg.evaluate(() => !PRODS().some(p => p.name === 'Bratapfel')), 'In der Kasse erst nach Übertragung');
  await pg.evaluate(() => { window.DEMO_LATENZ = 150; }); await idle(); await W(800);
  ok(await pg.evaluate(() => PRODS().filter(p => p.name === 'Bratapfel').length === 1), 'Nach Übertragung genau einmal da'); await shot('02_service');
  await pg.click('[data-service]'); await W();
  // Fehlerliste
  await pg.evaluate(() => { S.fehlerlog = [{ zeit: new Date(Date.now() - 5 * 864e5).toISOString(), fehler: 'alt' }, { zeit: new Date().toISOString(), fehler: 'Nicht gefunden.' }]; save(); });
  await go('abgleich');
  ok(await pg.locator('.errlist:has-text("Nicht übernommen")').count() === 1 && await pg.locator('.errlist:has-text("alt")').count() === 0, 'Alte Einträge (über 3 Tage) weg');
  await pg.click('[data-flweg]'); await W();
  ok(await pg.locator('.errlist:has-text("Nicht übernommen")').count() === 0, 'Liste leeren');
  // Nachricht über Warteschlange
  await go('rundschreiben'); await W();
  await pg.click('[data-art="personen"]'); await pg.waitForSelector('[data-pp]');
  await pg.check('[data-pp="u-anna"]'); await pg.fill('#rs-t', 'Test 2.7'); await pg.click('[data-send]'); await W(150);
  ok(await pg.evaluate(() => ui.page === 'hinweise' && S.queue.some(q => q.data.aktion === 'nachricht_senden')), 'Nachricht in der Warteschlange');
  await idle();
  await logout();

  // ---------- Ben → Benjamin ----------
  await pg.fill('#r-name', 'Ben'); await pg.fill('#r-pin', '1234'); await pg.click('#reg button[type=submit]'); await W(800);
  ok(await pg.locator('.top').count() === 0, 'Alter Name geht nicht mehr');
  await login('Benjamin'); await stand('Café Nord');
  ok(await pg.evaluate(() => (D.nachrichten || []).some(n => /Neuer Name/.test(n.titel))), 'Glocke: Nachricht zum neuen Namen');
  // Abgelehnte Änderung → Glocke
  await pg.evaluate(() => aktion('produkt_speichern', { produkt: { name: 'X', kategorie: 'Gebäck', preis: 1 } })); await idle(); await W(500);
  ok(await pg.evaluate(() => (D.nachrichten || []).some(n => /Nicht gespeichert: Produkt X/.test(n.titel)) && S.fehlerlog.length === 1), 'Abgelehnt: Glocke und Abgleich-Liste');
  await logout();

  // ---------- Anna: Bons verwalten offline ----------
  await login('Anna'); await stand('Café Nord');
  ok(await pg.evaluate(() => (D.nachrichten || []).some(n => n.titel === 'Test 2.7')), 'Nachricht angekommen');
  await go('standbons'); await pg.waitForSelector('.page .card, .page .empty', { timeout: 8000 }); await go(null).catch(() => {}); await pg.evaluate(() => home()); await W();
  await pg.evaluate(() => { window.DEMO_NETZ = false; });
  await pg.click('.cell:has-text("Waffel") .tile'); await pg.click('[data-pay]'); await W(); await pg.click('[data-x="save"]'); await W(); await pg.mouse.click(200, 400);
  const t1 = Date.now(); await go('standbons'); await W(200);
  ok(Date.now() - t1 < 1500 && await pg.locator('.page .card:has-text("wird übertragen")').count() === 1, 'Bons verwalten sofort, offener Bon eingemischt'); await shot('03_bons');
  await pg.evaluate(() => { window.DEMO_NETZ = true; sync(); }); await idle(); await W(1200);
  ok(await pg.locator('.page .card:has-text("wird übertragen")').count() === 0 && await pg.locator('.page .card:has-text("Anna")').count() >= 1, 'Nach Abgleich vom Server');

  console.log('Fehler:', errs.length ? errs : 'keine');
  await br.close();
})();
