const { chromium } = require('/opt/node-tools/node_modules/playwright');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const ctx = await br.newContext({ viewport: { width: 390, height: 820 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const t = new Date(); t.setHours(12, 0, 0, 0); await pg.clock.install({ time: t });
  await pg.goto('http://localhost:8134/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const W = ms => pg.waitForTimeout(ms || 300);
  const shot = n => pg.screenshot({ path: '/tmp/e2e/a_' + n + '.png' });
  const idle = () => pg.waitForFunction(() => !net.syncing && !S.queue.length, null, { timeout: 20000 });
  const login = async n => { await pg.fill('#r-name', n); await pg.fill('#r-pin', '1234'); await pg.click('#reg button[type=submit]'); await pg.waitForSelector('.top', { timeout: 15000 }); await pg.evaluate(() => { S.rundgang = true; ui.tour = null; save(); const x = document.querySelector('[data-tour]'); if (x) x.remove(); }); await idle(); await W(); };
  const logout = async () => { await idle(); await pg.evaluate(() => logout()); await W(200); };
  const go = async (p, d) => { await pg.evaluate(([p, d]) => go(p, d), [p, d]); await W(); };
  const stand = async n => { await pg.evaluate(n => { S.stand_id = STAENDE().find(s => s.name === n).stand_id; save(); render(); }, n); await W(); };
  const verkaufe = async name => { await pg.click(`.cell:has-text("${name}") .tile`); await pg.click('[data-pay]'); await W(); await pg.click('[data-x="save"]'); await W(); await pg.mouse.click(200, 400); await W(100); };

  // ---------- Ben: Aushelfen am Holzstand ----------
  await login('Ben'); await stand('Holzstand');
  ok(await pg.locator('#codeform').count() === 1 && await pg.locator('[data-aushelfen]').count() === 1, 'Code-Seite mit „Aushelfen“');
  await pg.click('[data-aushelfen]'); await W();
  ok(/Aushilfe · Bons zur Bestätigung/.test(await pg.locator('.banner.warn').textContent()), 'Kasse offen mit Band „Aushilfe“'); await shot('01_aushilfe');
  await verkaufe('Holzstern'); await idle();
  ok(await pg.evaluate(() => S.bons[S.bons.length - 1].modus === 'aushilfe'), 'Bon trägt Modus Aushilfe');
  // Suche: Akzente, Klang, X
  await pg.fill('#q', 'Krepe'); await W(150);
  await stand('Café');
  await pg.fill('#q', 'Krepe'); await W(150);
  ok(await pg.locator('.cell:has-text("Crêpe")').count() === 1, 'Suche „Krepe“ findet „Crêpe“');
  await pg.click('[data-qx="q"]'); await W();
  // Schicht löschen anfragen
  await go('schichten');
  await pg.click('[data-sedit] >> nth=0'); await W();
  ok(await pg.locator('#sf-s').count() === 1, 'Stand beim Ändern wählbar');
  await pg.click('[data-x="sdel"]'); await W();
  ok(/Löschen angefragt/.test(await pg.locator('.page').textContent()), 'Löschen angefragt'); await shot('02_loeschen');
  await idle();
  // Nach Schichtende: 17 Uhr, Schicht bis 16 Uhr
  await pg.evaluate(() => { const s = D.schichten.find(x => x.benutzer_id === S.user.benutzer_id && x.stand_id === S.stand_id && x.status === 'geplant'); s.loeschen = false; }).catch(() => {});
  await logout();

  // ---------- Fritz: Aushilfe freigeben, Produktverantwortung ----------
  await login('Fritz'); await stand('Holzstand');
  await go('hinweise');
  const karte = pg.locator('.card:has-text("Aushilfe")');
  ok(await karte.count() >= 1 && await karte.locator('[data-a="freigeben"]').count() === 1, 'Glocke: Bon mit „Für heute freigeben“'); await shot('03_freigabe');
  await karte.locator('[data-a="freigeben"]').first().click(); await idle(); await W(500);
  ok(await pg.evaluate(() => !D.hinweise.some(h => h.typ === 'bon' && /Aushilfe/.test(h.text))), 'Freigegeben');
  ok(/Löschen angefragt/.test(await pg.locator('.page').textContent()) || await pg.evaluate(() => D.hinweise.some(h => h.typ === 'schichtloeschen')), 'Löschanfrage an der Glocke');
  await pg.evaluate(() => openProdukt(PRODS().find(p => p.name === 'Waffel').produkt_id, null)); await W();
  await pg.selectOption('#pe-v', { label: 'Ben' }); await pg.click('[data-spe]'); await W(300); await idle();
  // Auswertung
  await pg.evaluate(() => { ui.drawer = true; render(); }); await W();
  ok(await pg.locator('[data-dgo="auswertung"]').count() === 1 && await pg.locator('[data-dgo="kategorien"]').count() === 1, 'Menü: Auswertung und Kategorien');
  await pg.evaluate(() => { ui.drawer = false; render(); });
  await go('auswertung'); await pg.waitForSelector('#aw-m', { timeout: 8000 }); await W(500);
  ok(await pg.locator('#aw-m option:checked').textContent() === 'WM Musterstadt' && await pg.locator('.stat:has-text("Gesamt")').count() === 1, 'Auswertung: Markt vorausgewählt, Gesamt'); await shot('04_auswertung');
  ok(await pg.locator('[data-awt]').count() >= 2, 'Tage antippbar');
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 5000 }).catch(() => null), pg.click('[data-csv]')]);
  ok(dl && /Auswertung WM Musterstadt\.csv/.test(dl.suggestedFilename()), 'CSV-Download');
  // Änderungslog: Filter in der Seite
  await go('log'); await W(800);
  ok(await pg.locator('.pbody [data-lk]').count() >= 7 && await pg.locator('.phead [data-lk]').count() === 0, 'Änderungslog: Filter unter der Überschrift');
  // Anzeige: Bewegung aus
  await go('anzeige'); await pg.click('[data-ruhig="1"]'); await W();
  ok(await pg.evaluate(() => app.classList.contains('ruhig')), 'Bewegung aus');
  await pg.click('[data-ruhig="0"]'); await W();
  await logout();

  // ---------- Ben: Meine Produkte, Preisvorschlag ----------
  await login('Ben'); await stand('Café');
  await go('meineprodukte');
  ok(await pg.locator('[data-mp]').count() === 1, 'Meine Produkte: Waffel');
  await pg.click('[data-mp]'); await W();
  ok(await pg.locator('#pe-p').count() === 1 && await pg.locator('#pe-n').count() === 0, 'Preisfeld für Produktverantwortliche');
  await pg.fill('#pe-p', '2,80'); await pg.click('[data-spe]'); await W(200);
  const tt = await pg.locator('.toast').textContent().catch(() => '-'); ok(/Preis zur Bestätigung/.test(tt), 'Preis zur Bestätigung: ' + tt);
  await idle(); await logout();

  // ---------- Fritz: Vorschlag bearbeiten und übernehmen ----------
  await login('Fritz'); await stand('Café');
  await go('hinweise');
  const pk = pg.locator('.card:has-text("Preis 2,80")');
  ok(await pk.count() === 1 && await pk.locator('.vergleich').count() === 1 && await pk.locator('[data-hb]').count() === 1, 'Glocke: Preisvergleich und Bearbeiten'); await shot('05_vorschlag');
  await pk.locator('[data-hb]').click(); await W(600);
  ok(await pg.inputValue('#pe-p') === '2,80' && (await pg.locator('[data-spe]').textContent()) === 'Übernehmen', 'Bearbeiten: Vorschlag vorbelegt');
  await pg.fill('#pe-p', '2,70'); await pg.click('[data-spe]'); await W(300); await idle(); await W(500);
  ok(await pg.evaluate(() => PRODS().find(p => p.name === 'Waffel').preis === 270 && !D.hinweise.some(h => h.typ === 'produktaenderung')), 'Übernommen mit 2,70');
  // Ausblenden über Stand einrichten
  await go('standedit'); await W();
  await pg.click('[data-sorti]:has-text("Crêpe")'); await W(); await idle();
  await pg.evaluate(() => home()); await W();
  ok(await pg.locator('.cell:has-text("Crêpe")').count() === 0, 'Ausgeblendet: auch Leitung sieht es in der Kasse nicht');
  await pg.click('[data-service]'); await W(1200);
  ok(await pg.locator('.cell:has-text("Crêpe")').count() === 1, 'Im Servicemodus sichtbar'); await pg.click('[data-service]'); await W();
  // Standzeit außerhalb des Markts
  await go('standedit'); await W();
  await pg.fill('[data-zd] >> nth=0', '2030-01-01'); await pg.click('[data-x="spe"]'); await W(200);
  ok(/außerhalb des Markts/.test(await pg.locator('.toast').textContent().catch(() => '')), 'Standzeit außerhalb des Markts abgelehnt');
  await pg.evaluate(() => { ui.dirty = false; home(); }); await W();
  // Code-Fenster leer
  await go('plan'); await pg.click('[data-pcode]'); await W(800);
  ok(/Heute noch kein Code/.test(await pg.locator('.sheet').textContent()), 'Code-Fenster: „Heute noch kein Code“');
  await pg.click('.sheet [data-close]'); await W();

  console.log('Fehler:', errs.length ? errs : 'keine');
  await br.close();
})();
