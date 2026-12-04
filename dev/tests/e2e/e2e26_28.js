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
  const shot = n => pg.screenshot({ path: '/tmp/e2e/n_' + n + '.png' });
  const idle = () => pg.waitForFunction(() => !net.syncing && !S.queue.length, null, { timeout: 20000 });
  const ohneTour = () => pg.evaluate(() => { S.rundgang = true; ui.tour = null; save(); const x = document.querySelector('[data-tour]'); if (x) x.remove(); });
  const login = async (n, tour) => { await pg.fill('#r-name', n); await pg.fill('#r-pin', '1234'); await pg.click('#reg button[type=submit]'); await pg.waitForSelector('.top', { timeout: 15000 }); if (!tour) await ohneTour(); await idle(); await W(); };
  const logout = async () => { await idle(); await pg.evaluate(() => logout()); await W(200); };
  const go = async (p, d) => { await pg.evaluate(([p, d]) => go(p, d), [p, d]); await W(); };
  const stand = async n => { if (await pg.locator(`.mbtn:has-text("${n}")`).count()) { await pg.click(`.mbtn:has-text("${n}")`); await W(); } else await pg.evaluate(n => { S.stand_id = STAENDE().find(s => s.name === n).stand_id; save(); render(); }, n); await W(); };

  // ---------- Ben (Helfer): Rundgang beim ersten Start ----------
  await login('Ben', true);
  await stand('Café');
  await pg.waitForSelector('[data-tour]', { timeout: 4000 }).catch(() => {});
  ok(await pg.locator('[data-tour] .tourbox').count() === 1, 'Rundgang startet beim ersten Start'); await shot('01_tour');
  let schritte = 0;
  while (await pg.locator('[data-tz="weiter"]').count() && schritte < 15) { await pg.click('[data-tz="weiter"]'); schritte++; await W(80); }
  ok(schritte >= 7 && await pg.locator('[data-tz="ueben"]').count() === 1, 'Rundgang ' + schritte + ' Schritte, am Ende „Jetzt üben“'); await shot('02_tour_ende');
  await pg.click('[data-tz="ende"]'); await W();
  await pg.reload(); await W(1200);
  ok(await pg.locator('[data-tour]').count() === 0, 'Rundgang nur einmal');
  ok(await pg.locator('[data-service]').count() === 0, 'Helfer: kein Service-Schalter');
  // Suche mit Suchbegriffen und unscharf
  await pg.fill('#q', 'Waffle'); await W(200);
  ok(await pg.locator('.grid .tile').count() >= 1 && await pg.locator('[data-unscharf]').count() === 0, 'Unscharfe Suche immer an: „Waffle“ findet Waffel');
  ok(await pg.locator('[data-qx="q"]').count() === 1, 'X zum Leeren sichtbar');
  await pg.click('[data-qx="q"]'); await W(100);
  ok(await pg.inputValue('#q') === '' && await pg.locator('[data-qx="q"]').count() === 0, 'X leert die Suche');
  // Kassieren → Rechnung
  await pg.click('.cell:has-text("Waffel") .tile'); await W(80);
  await pg.click('[data-pay]'); await W();
  ok(await pg.locator('.rechnung:not(.voll) .rz.mitte').count() === 1, 'Vor Eingabe nur „Zu zahlen“ in der Mitte');
  const h0 = await pg.locator('.rechnung').boundingBox();
  await pg.click('.cash [data-g="100"]'); await W(80);
  const h1 = await pg.locator('.rechnung').boundingBox();
  ok(await pg.locator('.rz.fehlt').count() === 1 && Math.abs(h0.height - h1.height) < 1, 'Es fehlt, feste Höhe'); await shot('03_rechnung');
  await pg.click('.cash [data-g="500"]'); await W(80);
  ok(await pg.locator('.rz.zurueck').count() === 1, 'Rückgeld in der Rechnung');
  await pg.click('[data-x="save"]'); await W();
  ok(await pg.locator('.rgkarte').count() === 1, 'Rückgeld-Fenster'); await shot('04_rueckgeld');
  await pg.mouse.click(200, 400); await W(150);
  ok(await pg.locator('.rgpop').count() === 0, 'Fenster zu nach Berührung');
  await idle();
  // Meine Bons: Korrigieren, Zeit bleibt
  await go('bons');
  ok(await pg.locator('[data-bkorr]').count() >= 1, 'Meine Bons: Korrigieren');
  const bon0 = await pg.evaluate(() => { const b = S.bons[S.bons.length - 1]; return { id: b.bon_id, zeit: b.zeit }; });
  await pg.click('[data-bkorr] >> nth=0'); await W(); await pg.click('.sheet [data-x="ja"]'); await W();
  await pg.click('.cell:has-text("Waffel") .tile'); await W(80);
  ok((await pg.locator('[data-pay]').textContent()) === 'Speichern', 'Korrektur: Speichern statt Kassieren');
  await pg.click('[data-pay]'); await W(); await pg.mouse.click(200, 400); await W(100);
  ok(await pg.evaluate(() => ui.page) === 'bons', 'Nach Korrektur zurück zu Meine Bons');
  await idle();
  const korr = await pg.evaluate(id => { const n = S.bons[S.bons.length - 1], a = S.bons.find(b => b.bon_id === id); return { zeit: n.zeit, alt: a.status, von: n.korrektur_von }; }, bon0.id);
  ok(korr.zeit === bon0.zeit && korr.alt === 'storniert', 'Korrigierter Bon behält Zeit, alter storniert');
  // Nachrichten: Helfer darf nicht schreiben
  await go('hinweise');
  ok(await pg.locator('[data-go="rundschreiben"]').count() === 0, 'Helfer: kein „Nachricht schreiben“');
  await logout();

  // ---------- Anna (Standleitung, verantwortlich Café) ----------
  await login('Anna'); await stand('Café');
  for (let i = 0; i < 2; i++) { await pg.click('.cell:has-text("Waffel") .tile'); await pg.click('[data-pay]'); await W(); await pg.click('[data-x="save"]'); await W(); await pg.mouse.click(200, 400); await W(100); }
  await idle();
  await go('heute');
  ok(await pg.locator('.page .stat:has-text("Umsatz")').count() === 0, 'Standleitung: kein Umsatz bei Heute');
  await go('standbons'); await pg.waitForSelector('.page .card', { timeout: 8000 });
  ok(await pg.locator('.page .stats').count() === 0, 'Standleitung: keine Umsatz/Bon-Zahl in Bons verwalten'); await shot('05_bonsverw');
  const vorher = await pg.locator('.page .pill.st').count();
  await pg.click('[data-ask] >> nth=0'); await W(80); await pg.click('[data-storno]'); await W(150);
  ok(await pg.locator('.page .pill.st').count() === vorher + 1, 'Storno sofort sichtbar');
  await idle(); await W(1200);
  ok(await pg.locator('.page .pill.st').count() === vorher + 1, 'Nach Neuladen weiter storniert');
  await pg.click('[data-nt]'); await W();
  ok(await pg.locator('.sheet #nt-t').count() === 1, 'Nachtrag als Popup'); await shot('06_nachtrag');
  await pg.click('.sheet [data-close]'); await W();
  await pg.click('[data-bkorr] >> nth=0'); await W();
  ok(await pg.locator('.sheet h2:has-text("korrigieren")').count() === 1, 'Leitung: Bons des Stands korrigieren');
  await pg.click('.sheet [data-close]'); await W();
  // Personal
  await go('plan');
  ok(await pg.locator('.page h1').textContent() === 'Personal' && await pg.locator('[data-pcode]').count() === 1 && await pg.locator('[data-peinl]').count() === 1, 'Personal mit Code/Einladen');
  await pg.click('[data-peinl]'); await W(); await pg.fill('#ei-n', 'Mia'); await pg.click('[data-x="erstellen"]'); await pg.waitForSelector('.linkbox', { timeout: 8000 });
  ok(await pg.locator('[data-x="kopieren"]').count() === 1, 'Einladen: Link kopieren'); await shot('07_einladen');
  await pg.click('[data-x="weitere"]'); await W(); await pg.click('.sheet [data-close]'); await W();
  // Nachricht an eigene Leute
  await go('hinweise');
  ok(await pg.locator('[data-go="rundschreiben"]').count() === 1, 'Verantwortliche: Nachricht schreiben');
  await pg.click('[data-go="rundschreiben"]'); await W(600);
  ok(await pg.locator('#rs-a').count() === 0 && (await pg.locator('#rs-w option').allTextContents()).every(x => /Café/.test(x)), 'Nur an eigene Leute (Café)'); await shot('08_schreiben_anna');
  await pg.fill('#rs-t', 'Schicht'); await pg.fill('#rs-x', 'Zeile 1\nZeile 2'); await pg.click('[data-send]'); await W(800);
  ok(await pg.evaluate(() => ui.page) === 'hinweise', 'Gesendet');
  await logout();

  // ---------- Ben sieht Nachricht mit Zeilenumbruch ----------
  await login('Ben'); await W(500);
  await go('hinweise');
  const msg = pg.locator('.card.msg:has-text("Schicht") .vorz');
  ok(await msg.count() === 1 && (await msg.evaluate(e => getComputedStyle(e).whiteSpace)) === 'pre-line' && (await msg.evaluate(e => e.getBoundingClientRect().height)) > 30, 'Zeilenumbruch sichtbar');
  await pg.click('.card.msg:has-text("Schicht") [data-ok]'); await W(300);
  ok(await pg.locator('[data-gel]').count() === 1, 'Gelesene ausgeblendet, Umschalter');
  await pg.click('[data-gel]'); await W();
  ok(await pg.locator('.card.msg.gelesen').count() >= 1, 'Gelesene einblendbar'); await shot('09_gelesen');
  // Rückmeldung senden
  await go('feedback'); await pg.fill('#fb-text', 'Test\nmit Umbruch'); await pg.click('[data-send]'); await W(400); await idle();
  await logout();

  // ---------- Fritz (Admin) ----------
  await login('Fritz'); await stand('Café');
  ok(await pg.locator('[data-service]').count() === 1, 'Admin: Service-Schalter');
  await pg.click('[data-service]'); await W(1500);
  ok(await pg.locator('.gridwrap.service').count() === 1 && await pg.locator('[data-neuprod]').count() === 1 && await pg.locator('[data-pay]').count() === 0, 'Servicemodus: gestreift, Neues Produkt, kein Kassieren');
  const alle = await pg.evaluate(() => PRODS().length);
  ok(await pg.locator('.grid .tile').count() >= alle, 'Servicemodus: alle globalen Produkte'); await shot('10_service');
  // Produkt deaktivieren, Verantwortlichen setzen
  await pg.click('.cell:has-text("Waffel") .tile'); await W();
  ok(await pg.locator('#pe-s').count() === 1 && await pg.locator('#pe-sb').count() === 1, 'Admin: Sortierung und Suchbegriffe');
  await pg.fill('#pe-sb', 'Gebäck süß'); await pg.selectOption('#pe-v', { label: 'Anna' }); await pg.uncheck('#pe-a'); await pg.click('[data-spe]'); await W(1500); await idle(); await W(600);
  ok(await pg.locator('.gridwrap.service').count() === 1 && await pg.locator('.cell:has-text("Waffel") .tag:has-text("deaktiviert")').count() === 1, 'Deaktiviert mit Aufschrift'); await shot('11_deaktiviert');
  const kat = await pg.evaluate(() => { const l = serviceProdukte().filter(p => p.kategorie === serviceProdukte().find(x => /Waffel/.test(x.name)).kategorie); return l[l.length - 1].name; });
  ok(/Waffel/.test(kat), 'Deaktiviert am Ende der Kategorie');
  await pg.click('.cell:has-text("Waffel") .tile'); await W();
  ok(await pg.locator('#pe-v option:checked').textContent() === 'Anna' && await pg.inputValue('#pe-sb') === 'Gebäck süß', 'Produktverantwortliche bleibt beim erneuten Öffnen');
  await pg.check('#pe-a'); await pg.click('[data-spe]'); await W(1500); await idle();
  await pg.click('[data-service]'); await W();
  // Einstellungen
  await go('einstellungen'); await pg.waitForSelector('[data-go="esaufgaben"]', { timeout: 8000 });
  ok(await pg.locator('[data-ax]').count() === 0 && await pg.locator('[data-go="produkte"]').count() === 0 && await pg.locator('[data-go="kategorien"]').count() === 1 && await pg.locator('[data-go="log"]').count() === 1, 'Einstellungen: Werkzeuge');
  await pg.click('[data-go="log"]'); await pg.waitForSelector('.logz', { timeout: 8000 });
  ok(await pg.locator('.logz').count() >= 2, 'Änderungslog mit Einträgen'); await shot('12_log');
  await pg.click('[data-lk="Storno"]'); await W();
  ok((await pg.locator('.logz').allTextContents()).every(x => /Storno/.test(x)), 'Filter Storno');
  // Personen & Rechte
  await go('personen'); await pg.waitForSelector('[data-rechte]');
  await pg.click('[data-rechte]'); await W();
  ok(await pg.locator('table.rechte tr').count() > 10, 'Rechteübersicht'); await shot('13_rechte');
  await pg.click('.sheet [data-close]'); await W();
  // Rückmeldungen Filter
  await go('rueckmeldungen'); await pg.waitForSelector('[data-rf]');
  ok(await pg.locator('[data-rf="neu"][aria-pressed="true"]').count() === 1 && await pg.locator('.page .card .vorz:has-text("Umbruch")').count() === 1, 'Rückmeldungen: Filter Neu, Zeilenumbruch');
  await pg.click('.page .card:has-text("Umbruch") [data-rs$="|in Arbeit"]'); await W();
  ok(await pg.locator('.page .card:has-text("Umbruch")').count() === 0, 'In Arbeit verschwindet aus Neu');
  await pg.click('[data-rf="in Arbeit"]'); await W();
  ok(await pg.locator('.page .card:has-text("Umbruch")').count() === 1, 'unter In Arbeit sichtbar'); await shot('14_rm');
  // Nachricht an ausgewählte Person mit Foto
  await go('rundschreiben'); await W();
  await pg.click('[data-art="personen"]'); await pg.waitForSelector('[data-pp]', { timeout: 8000 });
  const benId = await pg.evaluate(() => (D.personen.find(p => p.name === 'Ben') || {}).benutzer_id || 'u-ben');
  await pg.check(`[data-pp="${benId}"]`); await W();
  await pg.setInputFiles('#rs-b', '/tmp/e2e/foto.jpg'); await W(600);
  await pg.fill('#rs-t', 'Mit Foto'); await pg.click('[data-send]'); await W(800);
  ok(await pg.evaluate(() => ui.page) === 'hinweise', 'An Person mit Foto gesendet'); await shot('15_foto');
  // Anzeige: Rundgang/Üben
  await go('anzeige');
  ok(await pg.locator('.vorschau .vtitel').count() === 1 && await pg.locator('[data-rg]').count() === 1 && await pg.locator('[data-ueb]').count() === 1, 'Anzeige: Vorschau gerahmt, Rundgang, Üben'); await shot('16_anzeige');
  // Übung starten
  await pg.click('[data-ueb]'); await pg.waitForSelector('.banner.uebung', { timeout: 15000 }); await W(800);
  ok(await pg.evaluate(() => UEBUNG && S.user && S.user.name === 'Fritz'), 'Übung: automatisch angemeldet');
  ok(await pg.locator('.banner.uebung').count() === 1, 'Übungsband');
  if (await pg.locator('.mbtn').count()) { await pg.click('.mbtn >> nth=0'); await W(); }
  ok(await pg.evaluate(() => PRODS().length) === alle, 'Übung: echte Produkte'); await shot('17_uebung');
  await pg.click('.grid .tile >> nth=0'); await pg.click('[data-pay]'); await W(); await pg.click('[data-x="save"]'); await W(); await pg.mouse.click(200, 400); await idle();
  const ueSheet = await pg.evaluate(() => !!localStorage.getItem('wmk-ueb-sheet') && !!localStorage.getItem('wmk-v2'));
  ok(ueSheet, 'Übung: eigener Speicher, echter Zustand bleibt');
  await pg.click('[data-uende]'); await pg.waitForSelector('.top', { timeout: 15000 }); await W(800);
  ok(await pg.evaluate(() => !UEBUNG && S.user.name === 'Fritz' && !localStorage.getItem('wmk-ueb-sheet')), 'Übung beendet, zurück im echten Zustand');

  // Übung als Helfer: Rollen nur bis Helfer
  await logout(); await login('Ben');
  await pg.evaluate(() => uebungStarten()); await pg.waitForSelector('.banner.uebung', { timeout: 15000 }); await W(800);
  ok(await pg.locator('.demo [data-role]').count() === 0 && await pg.evaluate(() => rang()) === 1, 'Übung Helfer: kein Rollenwechsel nach oben');
  await pg.evaluate(() => uebungBeenden(false)); await pg.waitForSelector('.top', { timeout: 15000 });

  console.log('Fehler:', errs.length ? errs : 'keine');
  await br.close();
})();
