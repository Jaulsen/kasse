const { chromium } = require('/opt/node-tools/node_modules/playwright');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const ctx = await br.newContext({ viewport: { width: 390, height: 820 } });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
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
  // anderer Stand: ebenfalls eingeteilt -> wechseln
  await pg.click('[data-pz="staende"]'); await W(); await shot('04_staende');
  ok(await pg.locator('.pill.ok').count() >= 2, 'Zwei Stände heute eingeteilt');
  // nicht eingeteilt: nur ansehen
  await pg.evaluate(async () => { const sh = window.DEMO_SERVER; sh.call({ aktion: 'schicht_loeschen', schicht_id: 'ue5', benutzer_id: 'u-zen', geraet_id: 'x' }, true); });
  await pg.evaluate(async () => { const st = STAENDE().find(s => s.name === 'Zweiter Stand'); D.schichten = D.schichten.filter(s => s.schicht_id !== 'ue5'); S.zugang = {}; standWaehlen(st.stand_id); });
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
  // Personalplan: mehrere Stände
  await pg.evaluate(() => go('plan')); await W(800);
  await pg.click('[data-neu]'); await W(); await shot('12_plan_neu');
  ok(await pg.locator('#sf-w [data-w]').count() === 1, 'Auch an weiteren Ständen eintragen');
  // Standleitung
  await start('Standleitung');
  await pg.click('[data-burger]'); await W(); await shot('13_menu_sl');
  const l2 = await pg.locator('.drawer .ditem span:nth-child(2)').allTextContents();
  ok(l2.includes('Personalplan') && l2.includes('Personen & Rechte') && !l2.includes('Auswertung') && !l2.includes('Einstellungen'), 'Standleitung-Menü: ' + l2.join(', '));
  ok(errs.length === 0, 'Keine Fehler: ' + errs.slice(0, 3).join(' | '));
  await br.close();
})();
