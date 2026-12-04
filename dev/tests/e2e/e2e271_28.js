const { chromium } = require('/opt/node-tools/node_modules/playwright');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const ctx = await br.newContext({ viewport: { width: 390, height: 820 }, hasTouch: true, isMobile: true });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.clock.install({ time: new Date(new Date().setHours(12, 0, 0, 0)) });
  await pg.goto('http://localhost:8134/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const W = ms => pg.waitForTimeout(ms || 300);
  const shot = n => pg.screenshot({ path: '/tmp/e2e/f_' + n + '.png' });
  await pg.fill('#r-name', 'Fritz'); await pg.fill('#r-pin', '1234'); await pg.click('#reg button[type=submit]'); await pg.waitForSelector('.top', { timeout: 15000 });
  await pg.evaluate(() => { S.rundgang = true; ui.tour = null; save(); const x = document.querySelector('[data-tour]'); if (x) x.remove(); S.stand_id = STAENDE().find(s => s.name === 'Café').stand_id; save(); render(); });
  await W(800);
  // drei Finger nach links, über den Kacheln
  const wisch = (dx, n = 3) => pg.evaluate(([dx, n]) => {
    const el = document.querySelector('.grid .tile');
    const mk = x => [...Array(n)].map((_, i) => new Touch({ identifier: i, target: el, clientX: x, clientY: 300 + i * 40 }));
    const fire = (type, t) => el.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : t, changedTouches: t, bubbles: true }));
    fire('touchstart', mk(300)); fire('touchmove', mk(300 - dx / 2)); fire('touchmove', mk(300 - dx)); fire('touchend', mk(300 - dx));
    el.click();   // ein Klick, wie ihn der Browser nach der Geste auslösen könnte
  }, [dx, n]);
  await wisch(40); await W();
  ok(await pg.evaluate(() => ui.page) === null, 'Kurzes Wischen: nichts');
  await wisch(120, 2); await W();
  ok(await pg.evaluate(() => ui.page) === null, 'Zwei Finger: nichts');
  await wisch(120); await W();
  ok(await pg.evaluate(() => ui.page) === 'fritteuse', 'Drei Finger nach links: Fritteuse');
  ok(await pg.evaluate(() => Object.keys(S.cart).length) === 0, 'Keine Kachel ausgelöst');
  ok(await pg.evaluate(() => !JSON.stringify(drawerHtml ? '' : '').includes('ritteuse')) && await pg.locator('[data-dgo="fritteuse"]').count() === 0, 'Nicht im Menü');
  await shot('01_seite');
  ok((await pg.locator('[data-frzeit="0"]').textContent()) === '3:30' && (await pg.locator('.frkorb >> nth=1 >> .frname').textContent()) === 'Kartoffelpuffer', 'Zwei Körbe mit Vorgaben');
  // starten
  await pg.click('[data-frt="0"]'); await pg.clock.runFor(61000); await W(100);
  ok((await pg.locator('[data-frzeit="0"]').textContent()) === '2:29' && await pg.locator('.frkorb.lauf').count() === 1, 'Läuft: 2:29');
  await pg.click('[data-frt="0"]'); await pg.clock.runFor(2000); await W(100);
  ok(await pg.evaluate(() => !!fr().timer[0].lauf), 'Antippen während er läuft: nichts');
  // Leiste in der Kasse
  await pg.click('[data-home]'); await W();
  ok(await pg.locator('.frleiste .frl').count() === 1 && /Pommes/.test(await pg.locator('.frleiste').textContent()), 'Leiste in der Kasse bei laufendem Timer');
  await pg.clock.runFor(170000); await W(200);
  ok(await pg.locator('.frl.fertig').count() === 1 && /^−0:2\d$/.test(await pg.locator('.frl [data-frzeit]').textContent()), 'Fertig: blinkt, läuft ins Minus: ' + await pg.locator('.frl [data-frzeit]').textContent());
  await shot('02_leiste');
  await pg.click('.frl.fertig'); await W();
  ok(await pg.locator('.frleiste').count() === 0, 'Antippen in der Leiste: zurückgesetzt, Leiste weg');
  await pg.evaluate(() => go('fritteuse')); await W();
  ok(/^zuletzt 3:5\d Minuten$/.test(await pg.locator('[data-frzul="0"]').textContent()), 'Letzte Laufzeit: ' + await pg.locator('[data-frzul="0"]').textContent());
  // abbrechen mit langem Drücken
  await pg.click('[data-frt="1"]'); await W();
  const b = await pg.locator('[data-frt="1"]').boundingBox();
  await pg.mouse.move(b.x + 40, b.y + 40); await pg.mouse.down(); await pg.clock.runFor(800); await pg.mouse.up(); await W();
  ok(await pg.evaluate(() => !fr().timer[1].lauf), 'Langes Drücken bricht ab');
  // Einstellungen
  await pg.click('[data-go="fritteuse_einst"]'); await W(); await shot('03_einst');
  const rad = async (i, min, sekIdx) => { await pg.click(`[data-zeit="${i}"]`); await W(); await pg.evaluate(([m, s]) => { document.querySelector('[data-zr="min"]').scrollTop = m * 44; document.querySelector('[data-zr="sek"]').scrollTop = s * 44; }, [min, sekIdx]); await W(150); await pg.click('.sheet [data-x="ok"]'); await W(); };
  await pg.fill('#fr-n1', 'Churros');
  await rad(1, 2, 2);
  ok((await pg.locator('[data-zeit="1"]').textContent()) === '2:30' && await pg.inputValue('#fr-n1') === 'Churros', 'Zeitrad: 2:30, Name bleibt');
  await pg.click('[data-fa="blink"]'); await W();
  ok(await pg.locator('[data-fa="ton"][aria-pressed="false"]').count() === 1 && await pg.locator('[data-fa="vib"][aria-pressed="false"]').count() === 1, 'Nur Blinken: Ton und Vibration aus');
  await rad(0, 3, 3);
  await pg.click('[data-anz="1"]'); await W();
  ok(await pg.locator('.frrow').count() === 3, 'Anzahl Timer: 3'); await shot('03b_einst3');
  await pg.click('[data-spe]'); await W();
  ok(await pg.evaluate(() => ui.page) === 'fritteuse' && await pg.locator('.frkorb').count() === 3 && (await pg.locator('.frkorb >> nth=1 >> .frname').textContent()) === 'Churros' && (await pg.locator('[data-frzeit="0"]').textContent()) === '3:45', 'Gespeichert, drei Timer');
  // ±30 s und Zähler
  ok(await pg.locator('[data-frpm="0"][disabled]').count() === 2, '±30 s nur bei laufendem Timer');
  await pg.click('[data-frt="0"]'); await W(); await pg.click('[data-frpm="0"][data-d="30"]'); await W();
  ok((await pg.locator('[data-frzeit="0"]').textContent()) === '4:15', '+30 s: 4:15');
  await pg.click('[data-frzp="2"]'); await pg.click('[data-frzp="2"]'); await pg.click('[data-frzm="2"]'); await W();
  ok((await pg.locator('[data-frz="2"]').textContent()) === '1', 'Zähler bestellt: 1'); await shot('03c_drei');
  await pg.evaluate(() => { fr().timer[0].lauf = null; frSpeichern(); frZeichnen(); });
  await pg.reload(); await W(1000);
  ok(await pg.evaluate(() => fr().timer[1].sek === 150 && !fr().ton && !fr().vib), 'Bleibt nach Neustart (pro Person)');
  // Timer überlebt Neuladen
  await pg.evaluate(() => { go('fritteuse'); }); await W(); await pg.click('[data-frt="1"]'); await pg.reload(); await W(1200); await pg.clock.runFor(10000); await W(200);
  ok(await pg.locator('.frleiste .frl').count() === 1, 'Laufender Timer bleibt nach Neuladen');
  console.log('Fehler:', errs.length ? errs : 'keine');
  await br.close();
})();
