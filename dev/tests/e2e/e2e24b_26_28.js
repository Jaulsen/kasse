const { chromium } = require('/opt/node-tools/node_modules/playwright');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const pg = await (await br.newContext({ viewport: { width: 390, height: 820 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const t = new Date(); t.setHours(12, 0, 0, 0); await pg.clock.setFixedTime(t);
  await pg.goto('http://localhost:8134/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const W = ms => pg.waitForTimeout(ms || 300);
  const shot = n => pg.screenshot({ path: '/tmp/e2e/x_' + n + '.png' });
  const idle = () => pg.waitForFunction(() => !net.syncing && !S.queue.length, null, { timeout: 20000 });
  const login = async (n) => { await pg.fill('#r-name', n); await pg.fill('#r-pin', '1234'); await pg.click('#reg button[type=submit]'); await pg.waitForSelector('.top', { timeout: 15000 }); await pg.evaluate(() => { S.rundgang = true; ui.tour = null; save(); const t = document.querySelector('[data-tour]'); if (t) t.remove(); }); await idle(); await W(); };
  const logout = async () => { await idle(); await pg.evaluate(() => logout()); await W(200); };
  const go = async (p, d) => { await pg.evaluate(([p, d]) => go(p, d), [p, d]); await W(); };
  // Fritz admin: role change for Ben -> message, Einstellungen
  await login('Fritz');
  await pg.click('.mbtn:has-text("Holzstand")'); await W();
  ok(await pg.locator('.bellbtn').count() === 1, 'Glocke immer da');
  await go('esaufgaben'); await pg.waitForSelector('[data-ax]', { timeout: 8000 }); await shot('01_einst');
  const n0 = await pg.locator('[data-ax]').count();
  await pg.click('[data-aadd]'); await pg.fill('[data-ax] >> nth=-1', 'Abbau'); await pg.click('[data-spe]'); await W(1200);
  ok(n0 >= 3 && await pg.evaluate(() => D.aufgaben.includes('Abbau')), 'Aufgabe über Liste ergänzt');
  await go('personen'); await pg.waitForSelector('.page .card', { timeout: 8000 });
  await pg.selectOption('#pf-r', 'Helfer'); await W();
  ok((await pg.locator('.page .card').allTextContents()).every(x => /Helfer/.test(x)), 'Filter Rolle');
  await pg.selectOption('#pf-r', ''); await pg.selectOption('#pf-o', { label: '  Café' }); await W();
  const cafe = await pg.locator('.page .card .hd b').allTextContents(); ok(cafe.includes('Anna') && cafe.includes('Ben') && !cafe.includes('Fritz'), 'Filter Stand: ' + cafe.join(','));
  await shot('02_personen');
  await pg.selectOption('#pf-o', ''); await pg.click('.card:has-text("Tom") [data-uo]'); await W();
  await pg.click('[data-delfrage]'); await W(); await pg.click('[data-del]'); await W(1200);
  ok(!(await pg.locator('.page .card .hd b').allTextContents()).includes('Tom'), 'Unbenutzte Person gelöscht');
  await pg.click('.card:has-text("Ben") [data-uo]'); await pg.click('[data-ur="Standleitung"]'); await W(); await idle();
  // Rundschreiben
  await go('hinweise'); await shot('03_admin_glocke');
  const grau = await pg.locator('.bellbtn .badge.grau').count();
  ok(grau === 1 || (await pg.evaluate(() => fremdeHinweise().length)) === 0, 'Graue Zahl für fremde');
  if (await pg.locator('[data-fr="1"]').count()) { await pg.click('[data-fr="1"]'); await W(); ok(await pg.locator('.page .card').count() >= 1, 'Umschalter auf Andere'); await shot('04_andere'); await pg.click('[data-fr="0"]'); }
  await pg.click('[data-go="rundschreiben"]'); await W(); await pg.click('[data-art="stand"]'); await W();
  await pg.selectOption('#rs-w', { index: 1 }); await pg.fill('#rs-t', 'Aufbau'); await pg.fill('#rs-x', 'Treffpunkt 9 Uhr'); await pg.click('[data-send]'); await W(1500);
  // product responsible
  await pg.evaluate(() => openProdukt(PRODS().find(p => p.name === 'Waffel').produkt_id, null)); await W();
  await pg.selectOption('#pe-v', { label: 'Anna' }); await pg.click('[data-spe]'); await W(1500); await idle();
  ok(await pg.evaluate(() => PRODS().find(p => p.name === 'Waffel').verantwortlich === 'Anna'), 'Produktverantwortliche gesetzt');
  // Markt kopieren
  await go('struktur'); await pg.waitForSelector('[data-mcp]', { timeout: 8000 }); await pg.click('[data-mcp] >> nth=0'); await W();
  const d = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10); await pg.fill('#kp-d', d); await pg.click('[data-kp]'); await W(1500);
  ok(await pg.locator('.page .card').count() === 3, 'Markt kopiert');
  await shot('05_struktur');
  await logout();
  // Ben: message about role
  await login('Ben');
  ok(await pg.locator('.bellbtn.neu').count() === 1, 'Ben: rote Glocke');
  await go('hinweise'); await shot('06_ben_nachrichten');
  const msgs = await pg.locator('.card.msg').allTextContents(); ok(msgs.some(x => /Neue Rolle/.test(x)) && msgs.some(x => /Aufbau/.test(x)), 'Mitteilungen: Rolle + Rundschreiben');
  await pg.click('[data-alle]').catch(() => pg.click('[data-ok] >> nth=0')); await W(); await idle();
  ok(await pg.locator('.bellbtn.neu').count() === 0, 'gelesen → Glocke normal');
  // Ben (now Standleitung but not zuständig Holzstand) -> code screen & Zugangsanfrage
  await pg.click('[data-home]'); await W();
  await pg.evaluate(() => standWaehlen('S001')); await W();
  ok(await pg.locator('#c-in').count() === 1, 'Holzstand braucht Code');
  await pg.click('[data-go="anfrage"]'); await W(); await shot('07_anfrage');
  ok((await pg.locator('.page h1').textContent()) === 'Zugang anfragen', 'Zugangsanfrage-Formular');
  await pg.click('#sf-z [data-z="0"]'); await W(); await pg.fill('#sf-von', '17:00'); await pg.fill('#sf-bis', '18:00'); await pg.click('.sform [data-x="spe"]'); await W(); await idle();
  await logout();
  // Anna: Café verantwortlich -> checklist, verantwortung, product change approval, anfrage? (Holzstand not hers)
  await login('Anna');
  if (await pg.locator('.mbtn:has-text("Café")').count()) await pg.click('.mbtn:has-text("Café")'); await W();
  await go('checkliste'); await shot('08_checkliste');
  await pg.click('[data-neu]'); await W(); await pg.fill('#pk-t', 'Waffeleisen abholen'); await pg.selectOption('#pk-b', { label: 'Ben' }); await pg.click('.pform [data-x="spe"]'); await W(100);
  ok(await pg.locator('.ckrow').count() === 1, 'Checkpunkt sofort da');
  await pg.click('[data-haken]'); await W(100); ok(await pg.locator('.ckrow.done').count() === 1, 'abgehakt');
  await pg.click('[data-go="vorlagen"]'); await W(); await pg.click('[data-neu="individuell"]'); await W(); await pg.fill('#vl-n', 'Café-Liste'); await pg.click('.vform [data-x="spe"]'); await W(1200);
  ok(await pg.locator('.prow:has-text("Café-Liste")').count() === 1, 'Vorlage aus Checkliste gespeichert');
  await shot('09_vorlagen'); await idle();
  await go('standedit'); await shot('10_standedit');
  ok(await pg.locator('.vlist .pill').count() >= 1 && (await pg.locator('[data-x="spe"]').textContent()) === 'Speichern', 'Verantwortlich-Block, darf speichern');
  await pg.click('[data-vw="teilen"]'); await W(); await pg.selectOption('#vw-z', { label: 'Ben' }); await pg.click('[data-vw="ok"]'); await W(); await idle();
  // Anna edits Waffel description (she's product responsible -> direct)
  await pg.click('[data-home]'); await W();
  await pg.click('.cell:has-text("Waffel") .info'); await W();
  ok((await pg.locator('.sheet').textContent()).includes('Verantwortlich: Anna'), 'Info zeigt Verantwortliche');
  await logout();
  // Ben accepts responsibility
  await login('Ben');
  await go('hinweise');
  ok(await pg.locator('.card:has-text("Verantwortung")').count() === 1, 'Ben: Verantwortungsanfrage');
  await pg.click('.card:has-text("Verantwortung") >> text=Annehmen'); await W(); await idle(); await pg.evaluate(() => sync()); await idle(); await W();
  ok(await pg.evaluate(() => darfStand('S002')), 'Ben jetzt verantwortlich für Café');
  ok(await pg.evaluate(() => meineAufgaben().length) === 0 && await pg.evaluate(() => (D.checklisten || []).some(c => c.zustaendig_id === S.user.benutzer_id)), 'Ben sieht zugewiesenen (erledigten) Punkt');
  console.log('Fehler:', errs.length ? errs : 'keine');
  await br.close();
})();
