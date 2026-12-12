const { chromium } = require('/opt/node-tools/node_modules/playwright');
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const ctx = await br.newContext({ viewport: { width: 390, height: 820 }, hasTouch: false });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const t = new Date(); t.setHours(12, 0, 0, 0); await pg.clock.install({ time: t });
  const W = ms => pg.waitForTimeout(ms || 300);
  const shot = n => pg.screenshot({ path: '/tmp/e2e/m_' + n + '.png' });
  const idle = () => pg.waitForFunction(() => !net.syncing && !S.queue.length, null, { timeout: 20000 });
  const wisch = async (sel, dx) => {
    const b = await pg.locator(sel).boundingBox();
    const y = b.y + b.height / 2, x = b.x + b.width / 2;
    await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + dx / 2, y, { steps: 4 }); await pg.mouse.move(x + dx, y, { steps: 4 }); await pg.mouse.up(); await W(400);
  };
  const start = async rolle => {
    await pg.goto('http://localhost:8135/'); await pg.evaluate(() => localStorage.clear()); await pg.reload();
    await pg.click(`[data-vr="${rolle}"]`); await pg.waitForSelector('.top', { timeout: 15000 });
    await pg.evaluate(() => { S.rundgang = true; ui.tour = null; save(); const x = document.querySelector('[data-tour]'); if (x) x.remove(); });
    await idle(); await W();
  };
  await start('Admin');
  // Umschalten in Anzeige
  await pg.evaluate(() => go('anzeige')); await W();
  ok(await pg.locator('[data-ui]').count() === 2, 'Umschalter Klassisch/Modern');
  await pg.click('[data-ui="modern"]'); await W();
  ok(await pg.evaluate(() => app.classList.contains('ui-modern') && S.ui === 'modern'), 'Modern aktiv');
  await shot('01_anzeige');
  await pg.evaluate(() => home()); await W();
  if (await pg.locator('[data-stand]').count()) { await pg.locator('[data-stand]').first().click(); await W(); }
  await shot('02_kasse');
  ok(await pg.locator('.lzkopf .lztitel').count() === 1 && await pg.locator('.top').count() === 0, 'Kasse mit Bild im Kopf');
  ok(await pg.locator('.lznetz').count() === 1 && await pg.locator('.lzglocke').count() === 1, 'Online und Glocke oben');
  await pg.click('.grid .tile'); await W(); ok(await pg.evaluate(() => cartCount()) === 1, 'Kassieren geht');
  await wisch('.grid', -160); ok(await pg.evaluate(() => !ui.page), 'Wischen auf der Arbeitsfläche wechselt nicht');
  await wisch('[data-lzkopf]', -160); await shot('03_stand');
  ok(await pg.evaluate(() => ui.page === 'lz_stand'), 'Wischen im Bild: Ebene Stand');
  ok(await pg.evaluate(() => document.querySelectorAll('.lzszene').length) > 1, 'Kamerafahrt: zwei Bilder während des Wechsels');
  await W(1200); ok(await pg.evaluate(() => document.querySelectorAll('[data-lzkopf] .lzszene').length) === 1, 'Nach der Fahrt nur noch das Zielbild');
  ok(await pg.evaluate(() => [...document.querySelectorAll('.lzdrift > img:first-child')].every(i => i.complete && i.naturalWidth >= 1170)), 'Foto geladen');
  ok(await pg.evaluate(() => document.querySelector('.lzkopf.voll') && document.querySelector('.lzkopf').offsetHeight > 500), 'Stand: Vollbild-Szene');
  ok(await pg.locator('.lzobj').count() === 4 && await pg.locator('.lzkontur').count() === 4, 'Stand: vier Gegenstände mit Kontur (Admin)');
  await wisch('[data-lzkopf]', -160); await W(1200); await shot('04_markt');
  ok(await pg.evaluate(() => ui.page === 'lz_markt'), 'Ebene Markt');
  ok(await pg.locator('.lzort[data-lzst]').count() >= 1, 'Stände als Leuchtpunkte im Markt-Bild');
  const st2 = await pg.locator('.lzort[data-lzst]').last().getAttribute('data-lzst');
  await pg.locator('.lzort[data-lzst]').last().click({ force: true }); await W(1300);
  ok(await pg.evaluate(z => ui.page === 'lz_stand' && S.stand_id === z, st2), 'Leuchtpunkt: Stand wählen und hineinzoomen');
  await pg.evaluate(() => lzZu(2)); await W(1300);
  const mk = await pg.locator('.lzobj').evaluateAll(l => l.map(x => x.dataset.lzk)); ok(['plan', 'staendeedit', 'auswertung'].every(k => mk.includes(k)), 'Markt: Gegenstände ' + mk.join(', '));
  await wisch('[data-lzkopf]', -160); await W(1200); await shot('05_verein');
  ok(await pg.locator('.lzort[data-lzmk]').count() >= 1, 'Märkte als Leuchtpunkte im Verein-Bild');
  const ve = await pg.locator('.lzkachel .t').allTextContents(); ok(ve.includes('Einstellungen') && ve.includes('Personen & Rechte') && ve.includes('Produkte bearbeiten') && ve.includes('Archiv'), 'Übersicht: ' + ve.join(', '));
  await wisch('[data-lzkopf]', -160); await W(900); await shot('06_ich');
  ok(await pg.evaluate(() => ui.page === 'lz_ich'), 'Mein Bereich ganz oben');
  ok(await pg.locator('.lzsch.ich').count() === 1 && await pg.locator('.lzsch:not(.ich)').count() >= 1 && await pg.locator('.lzhud .lzzier').count() >= 3, 'HUD mit Schildern, Rahmen und Werten');
  { const t = await pg.locator('.lzsch.ich').textContent(); ok(t.includes('Rolle') && t.includes('Aufgaben') && !t.includes('Umsatz') && !t.includes('Schicht'), 'HUD: Ich mit Name, Rolle, Aufgaben'); }
  ok(await pg.waitForFunction(() => /€/.test(document.querySelector('.lzsch:not(.ich)').textContent), null, { timeout: 5000 }).then(() => true, () => false), 'HUD: Umsatz am Markt für Admin');
  await wisch('[data-lzkopf]', 160); ok(await pg.evaluate(() => ui.page === 'lz_verein'), 'Zurückwischen');
  // Unterseite: schmale Bildleiste, Zurück zur Ebene
  await pg.click('[data-lzk="einstellungen"]'); await W(); await shot('07_einstellungen');
  ok(await pg.locator('.lzkopf.schmal').count() === 1 && await pg.locator('.page [data-back]').count() === 1, 'Unterseite mit schmaler Bildleiste und Zurück');
  await pg.click('.page [data-back]'); await W(); ok(await pg.evaluate(() => ui.page === 'lz_verein'), 'Zurück zur Ebene');
  // Kein großes Menü mehr: „+N“ öffnet eine Auswahlliste
  const vert = async (sel, dy) => {
    const b = await pg.locator(sel).boundingBox();
    const x = b.x + b.width / 2, y = b.y + Math.min(b.height / 2, 120);
    await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x, y + dy / 2, { steps: 4 }); await pg.mouse.move(x, y + dy, { steps: 4 }); await pg.mouse.up(); await W(500);
  };
  await pg.evaluate(() => go('lz_stand')); await W();
  ok(await pg.locator('.lzleiste').count() === 0, 'Kein Balken zum Aufklappen');
  await vert('[data-lzkopf]', 140); ok(await pg.evaluate(() => ui.page === 'lz_stand' && !document.querySelector('.lzwahl')), 'Herunterwischen öffnet nichts');
  await pg.evaluate(() => {
    const m0 = D.maerkte[0], s0 = D.staende[0];
    ['A', 'B'].forEach(k => { D.maerkte.push(Object.assign({}, m0, { markt_id: 'mT' + k, name: 'Testmarkt ' + k })); D.staende.push(Object.assign({}, s0, { stand_id: 'sT' + k, markt_id: 'mT' + k, name: 'Hütte ' + k })); });
    ['C', 'D'].forEach(k => D.staende.push(Object.assign({}, s0, { stand_id: 'sT' + k, name: 'Hütte ' + k })));
    go('lz_markt');
  }); await W(1200);
  ok(await pg.locator('[data-lzmehr]').count() === 1, '+N bei mehr als 3 Ständen');
  await pg.click('[data-lzmehr]'); await W(); await shot('08_wahl_stand');
  ok(await pg.evaluate(() => { const im = [...document.querySelectorAll('.lzort[data-lzst]')].map(b => b.dataset.lzst), l = [...document.querySelectorAll('.lzwahl [data-lzst]')].map(b => b.dataset.lzst); return l.length === lzStaende(lzMarkt()).length - im.length && !l.some(x => im.includes(x)); }), 'Auswahlliste ohne die Stände im Bild');
  ok(await pg.evaluate(() => { const n = lzStaende(lzMarkt()).map(s => s.name); return n.join() === [...n].sort((a, b) => a.localeCompare(b)).join(); }), 'Stände alphabetisch');
  const zielSt = await pg.locator('.lzwahl [data-lzst]').first().getAttribute('data-lzst');
  await pg.locator('.lzwahl [data-lzst]').first().click(); await W(1200);
  ok(await pg.evaluate(z => ui.page === 'lz_stand' && S.stand_id === z, zielSt), 'Stand aus der Liste gewählt');
  await pg.evaluate(() => go('lz_verein')); await W(1200);
  const nM = await pg.evaluate(() => lzMaerkte().length);
  ok(nM > 2 && await pg.locator('[data-lzmehr]').count() === 1, '+N bei mehr als 2 Märkten');
  await pg.click('[data-lzmehr]'); await W(); await shot('08_wahl_markt');
  ok(await pg.locator('.lzwahl .lzwzeile').count() === nM - 2, 'Auswahlliste ohne die Märkte im Bild');
  await pg.click('.lzwahl', { position: { x: 20, y: 20 } }); await W(); ok(await pg.locator('.lzwahl').count() === 0, 'Daneben tippen schließt');
  await pg.click('[data-lzmehr]'); await W();
  const ziel = await pg.locator('.lzwahl [data-lzmk]').last().getAttribute('data-lzmk');
  await pg.locator('.lzwahl [data-lzmk]').last().click(); await W(1200); await shot('10_markt_gewaehlt');
  ok(await pg.evaluate(z => ui.page === 'lz_markt' && ui.mz === z && ui.pm === z && !document.querySelector('.lzwahl'), ziel), 'Auswahl übernimmt Markt');
  // Kasse: erst geht das Bild weg, dann scrollen die Produkte; oben weiter ziehen holt das Bild zurück
  await pg.evaluate(() => home()); await W();
  const gw = async dy => { const b = await pg.locator('#gw').boundingBox(); await pg.mouse.move(b.x + b.width / 2, b.y + 100); await pg.mouse.wheel(0, dy); await W(500); return pg.evaluate(() => [app.classList.contains('lzklein'), document.getElementById('gw').scrollTop]); };
  let r = await gw(120); ok(r[0] && r[1] === 0, 'Erst geht das Bild weg, Produkte bleiben stehen');
  await shot('09c_klein');
  r = await gw(120); ok(r[0] && r[1] > 0, 'Dann scrollen die Produkte');
  r = await gw(-2000); ok(r[0] && r[1] === 0, 'Hoch scrollen: Bild bleibt erst weg');
  r = await gw(-120); ok(!r[0], 'Oben weiter ziehen: Bild wieder da');
  // Kamerafahrt Kasse ↔ Stand ohne Layout-Animation
  ok(await pg.evaluate(async () => { lzSchritt(1); await new Promise(r => setTimeout(r, 100)); const k = document.querySelector('.lzkopf'); return k.classList.contains('lzueber') && k.getAnimations().length === 0; }), 'Fahrt Kasse → Stand ohne Höhenanimation');
  ok(await pg.evaluate(() => !!document.querySelector('.lzflug')), 'Fahrt Kasse → Stand: Kasse fliegt an ihren Platz');
  await W(1200); ok(await pg.evaluate(() => !document.querySelector('.lzueber') && [...document.querySelectorAll('.lzszene')].every(s => !s.style.height && s.style.getPropertyValue('--ar'))), 'Nach der Fahrt aufgeräumt');
  await pg.evaluate(() => home()); await W(1200);
  // Sprung über die Ebenen-Punkte: ohne Zwischenbilder
  ok(await pg.evaluate(async () => { lzZu(4); await new Promise(r => setTimeout(r, 80)); return [...document.querySelectorAll('.lzszene')].map(s => s.dataset.lzf).sort().join(); }) === 'kasse,verein', 'Sprung Kasse → Mein Bereich ohne Zwischenbilder');
  await W(1500);
  ok(await pg.evaluate(() => !document.querySelector('.lzfahrt') && document.querySelectorAll('.lzszene').length === 1 && !document.querySelector('.lzvollunten.warten')), 'Sprung: danach aufgeräumt');
  // Versteckt
  await pg.click('[data-lzei="kreuz"]', { force: true }); await W(200); ok(await pg.evaluate(() => document.querySelector('.lzhud').classList.contains('lzei-an')), 'Fadenkreuz: Ziel-Ping');
  await pg.evaluate(() => go('lz_markt')); await W(1200);
  for (let k = 0; k < 3; k++) await pg.click('[data-lzei="baum"]', { force: true });
  ok(await pg.evaluate(() => document.querySelector('[data-lzei="baum"]').parentElement.classList.contains('lzei-an')), 'Baum: dreimal tippen, Lilie');
  ok(await pg.evaluate(() => document.querySelectorAll('.lzwelle').length === 4 && /lilie\.webp/.test(document.querySelector('.lzlilie').src)), 'Baum: vier Lichterebenen, Lilie als Bild');
  // Lebensmittelstand: eigenes Stand-Bild, Hütten 1/2 austauschbar, Hütte 3 nur Handwerk
  const huetten = () => pg.evaluate(() => JSON.stringify(lzImBild(2, lzAuswahl(2)).map(x => [x.k, x.essen])));
  await pg.evaluate(() => { STAENDE().forEach(s => (s.kategorien = ['Holzwerk'])); const [a, b] = STAENDE(); b.kategorien = ['Lebensmittel']; lzStandSetzen(a.stand_id); go('lz_markt'); }); await W(1200);
  ok((await huetten()).startsWith('[[0,false],[1,true]') && await pg.locator('.lzszene img[src*="markt_huette"]').count() === 0, 'Ein Lebensmittelstand: Hütte 2, keine Überlagerung ' + (await huetten()));
  await pg.evaluate(() => { STAENDE().forEach(s => (s.kategorien = ['Lebensmittel'])); render(); }); await W(500);
  ok((await huetten()).startsWith('[[0,true],[1,true]') && await pg.locator('img[src*="markt_huette1_essen"]').count() === 1, 'Zwei Lebensmittelstände: Hütte 1 als Lebensmittel');
  await pg.evaluate(() => { STAENDE().forEach(s => (s.kategorien = ['Holzwerk'])); render(); }); await W(500);
  ok((await huetten()).startsWith('[[0,false],[1,false]') && await pg.locator('img[src*="markt_huette2_handwerk"]').count() === 1, 'Ohne Lebensmittel: Hütte 2 als Handwerk ' + (await huetten()));
  await pg.evaluate(() => { STAENDE()[0].kategorien = ['Lebensmittel']; lzStandSetzen(STAENDE()[0].stand_id); go('lz_stand'); }); await W(1500);
  ok(await pg.evaluate(() => /stand_essen\.webp/.test(document.querySelector('.lzszene img').src) && [...document.querySelectorAll('.lzkontur')].some(i => /stand_essen_produkte/.test(i.src))), 'Lebensmittelstand: eigenes Bild und Kontur');
  await pg.evaluate(() => { STAENDE()[0].kategorien = 'ALLE'; render(); }); await W(500);
  ok(await pg.evaluate(() => /\/stand\.webp/.test(document.querySelector('.lzszene img').src) || KATS().some(k => /lebensmittel/i.test(k.kategorie))), '„Alle“ nur mit Kategorie Lebensmittel');
  await pg.evaluate(() => go('lz_verein')); await W(1200);
  await pg.click('[data-lzei="turm"]', { force: true }); await W(200);
  ok(await pg.evaluate(() => document.querySelector('.lzklang').parentElement.classList.contains('lzei-an') && !document.querySelector('.lzuhr')), 'Turm: Glocken ohne Uhr');
  await pg.evaluate(() => toast('Test')); await W(100);
  ok(await pg.evaluate(() => getComputedStyle(document.querySelector('.toast')).backgroundColor !== getComputedStyle(document.querySelector('.toast')).color), 'Meldung lesbar im dunklen Design');
  await pg.evaluate(() => home()); await W(1200);
  // Unterseite: nach rechts wischen = zurück
  await pg.evaluate(() => go('lz_verein')); await W(); await pg.click('[data-lzk="einstellungen"]'); await W();
  ok(await pg.evaluate(() => app.classList.contains('lzunter') && !!document.querySelector('.lzhinter img') && getComputedStyle(document.querySelector('.page')).backgroundColor === 'rgba(0, 0, 0, 0)' && !document.querySelector('.lzkopf.schmal .lzszene')), 'Unterseite: Glaskarten über unscharfem Bild');
  await shot('11b_glas');
  await wisch('.page .pbody', 180); ok(await pg.evaluate(() => ui.page === 'lz_verein'), 'Unterseite: nach rechts wischen führt zurück');
  // Touch: Seite folgt dem Finger, kurz = zurückfedern, weit = zurück
  const zieh = dx => pg.evaluate(async dx => {
    const el = document.querySelector('.page .pbody'), r = el.getBoundingClientRect(), y = r.top + 100;
    const T = x => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    const ev = (typ, x) => el.dispatchEvent(new TouchEvent(typ, { touches: typ === 'touchend' ? [] : [T(x)], changedTouches: [T(x)], bubbles: true, cancelable: true }));
    ev('touchstart', 40);
    for (let k = 1; k <= 8; k++) { ev('touchmove', 40 + (dx * k) / 8); await new Promise(r => setTimeout(r, 40)); }
    const tr = document.querySelector('.page').style.transform;
    ev('touchend', 40 + dx);
    await new Promise(r => setTimeout(r, 600));
    return [tr, ui.page];
  }, dx);
  await pg.click('[data-lzk="einstellungen"]'); await W();
  let z = await zieh(60); ok(/translateX\(60px\)/.test(z[0]) && z[1] === 'einstellungen', 'Touch: Seite folgt dem Finger, kurz = bleibt');
  z = await zieh(240); ok(z[1] === 'lz_verein', 'Touch: weit gezogen = zurück');
  // Glocke
  await pg.click('.lzglocke'); await W(); await shot('11_hinweise');
  ok(await pg.evaluate(() => ui.page === 'hinweise'), 'Glocke öffnet Nachrichten');
  // Zurück auf klassisch
  await pg.evaluate(() => go('anzeige')); await W(); await pg.click('[data-ui=""]'); await W();
  ok(await pg.locator('.top').count() === 1 && await pg.evaluate(() => !app.classList.contains('ui-modern')), 'Zurück zu Klassisch');
  // Herkunft bestimmt die Ebene: Meine Schichten aus Stand bleibt in Stand, aus Mein Bereich in Mein Bereich
  await pg.evaluate(() => { S.ui = 'modern'; const s = STAENDE().find(x => leitet(x.stand_id)); if (s) lzStandSetzen(s.stand_id); go('lz_stand'); }); await W();
  await pg.click('[data-lzk="schichten"]', { force: true }); await W();
  ok(await pg.evaluate(() => lzEbene() === 1), 'Schichten aus Stand: Ebene Stand');
  await pg.click('.page [data-back]'); await W(); ok(await pg.evaluate(() => ui.page === 'lz_stand'), 'Zurück aus Schichten -> Stand');
  await pg.evaluate(() => go('lz_ich')); await W(); await pg.click('[data-lzk="schichten"]'); await W();
  ok(await pg.evaluate(() => lzEbene() === 4), 'Schichten aus Mein Bereich: Ebene Mein Bereich');
  await pg.click('.page [data-back]'); await W(); ok(await pg.evaluate(() => ui.page === 'lz_ich'), 'Zurück aus Schichten -> Mein Bereich');
  // Nachricht schreiben: aus den Nachrichten zurück in die Nachrichten
  ok(await pg.evaluate(() => go('lz_verein')) || (await pg.locator('[data-lzk="rundschreiben"]').count()) === 0, 'Verein ohne Nachricht an alle');
  await pg.evaluate(() => go('hinweise')); await W(); await pg.click('[data-go="rundschreiben"]'); await W();
  await pg.click('.page [data-back]'); await W(); ok(await pg.evaluate(() => ui.page === 'hinweise'), 'Nachricht schreiben (Nachrichten): zurück in die Nachrichten');
  // Stände bearbeiten -> Einrichten: zweimal zurückwischen führt in die Markt-Ebene
  await pg.evaluate(() => go('lz_markt')); await W(1200); await pg.click('[data-lzk="staendeedit"]', { force: true }); await pg.waitForSelector('[data-sted]'); await W();
  await pg.locator('[data-sted]').first().click(); await W();
  await wisch('.page .pbody', 180); ok(await pg.evaluate(() => ui.page === 'staendeedit'), 'Einrichten: zurückwischen -> Stände bearbeiten');
  await wisch('.page .pbody', 180); ok(await pg.evaluate(() => ui.page === 'lz_markt'), 'Nochmal: -> Markt-Ebene');
  // Ziehen: das Ziel liegt schon darunter (Elternseite bzw. scharfes Bild der Ebene)
  const ziehT = async (dx, los) => pg.evaluate(([dx, los]) => {
    const pg = document.querySelector('.page'), r = pg.getBoundingClientRect(), y = r.top + 200, x = r.left + 40;
    const t = cx => new Touch({ identifier: 1, target: pg, clientX: cx, clientY: y });
    pg.dispatchEvent(new TouchEvent('touchstart', { touches: [t(x)], bubbles: true }));
    pg.dispatchEvent(new TouchEvent('touchmove', { touches: [t(x + 20)], bubbles: true, cancelable: true }));
    pg.dispatchEvent(new TouchEvent('touchmove', { touches: [t(x + dx)], bubbles: true, cancelable: true }));
    if (los) pg.dispatchEvent(new TouchEvent('touchend', { touches: [], bubbles: true }));
  }, [dx, los]);
  await pg.click('[data-lzk="staendeedit"]', { force: true }); await pg.waitForSelector('[data-sted]'); await W();
  await pg.locator('[data-sted]').first().click(); await W();
  await ziehT(35, false); await W(100); await shot('zieh_seite');
  ok(await pg.evaluate(() => !!document.querySelector('.lzunterlage .page') && /Stände bearbeiten/.test(document.querySelector('.lzunterlage h1').textContent)), 'Ziehen: Elternseite liegt darunter');
  await pg.evaluate(() => document.querySelector('.page').dispatchEvent(new TouchEvent('touchend', { touches: [], bubbles: true }))); await W(500);
  ok(await pg.evaluate(() => ui.page === 'standedit' && !document.querySelector('.lzunterlage')), 'Kurz gezogen: bleibt, Unterlage weg');
  await ziehT(300, true); await W(600);
  ok(await pg.evaluate(() => ui.page === 'staendeedit' && !document.querySelector('.lzunterlage') && !app.classList.contains('lzrueck')), 'Weit gezogen: Elternseite ohne zweite Einblendung');
  await ziehT(35, false); await W(100); await shot('zieh_ebene');
  ok(await pg.evaluate(() => app.classList.contains('lzzugbild') && !document.querySelector('.lzunterlage')), 'Ziehen zur Ebene: Bild der Ebene scharf');
  await pg.evaluate(() => document.querySelector('.page').dispatchEvent(new TouchEvent('touchend', { touches: [], bubbles: true }))); await W(500);
  // Kasse nach einer Ebene: Bild wieder da
  await pg.evaluate(() => { ui.lzKlein = true; home(); }); await W(1200);
  await pg.evaluate(() => { ui.lzKlein = true; render(); go('lz_stand'); }); await W(1200); await pg.evaluate(() => home()); await W(1200);
  ok(await pg.evaluate(() => !ui.lzKlein && !app.classList.contains('lzklein')), 'Kasse nach anderem Menü: Bild wieder sichtbar');
  // Produkte schließen führt in die Ebene zurück
  await pg.evaluate(() => go('lz_verein')); await W(); await pg.click('[data-lzk="~produkte"]'); await W(500);
  await pg.click('[data-endsvc]'); await W(); ok(await pg.evaluate(() => ui.page === 'lz_verein' && !ui.service), 'Produkte schließen: zurück in den Verein');
  // Rollenwechsel (Übung/Vorschau) und Version sind in Mein Bereich erreichbar
  await pg.evaluate(() => go('lz_ich')); await W();
  ok(await pg.locator('.lzfuss [data-role]').count() >= 3, 'Rollenwechsel in Mein Bereich');
  await pg.click('[data-role="Helfer"]'); await W(800);
  ok(await pg.evaluate(() => !lzEbenen().includes(3) || lzMaerkte().length > 1), 'Rollenwechsel wirkt auf die Ebenen');
  await pg.click('[data-role="Admin"]'); await W(800);
  // Helfer: Stand-Ebene mit Schichten, kein Markt/Verein
  await start('Helfer');
  await pg.evaluate(() => { S.ui = 'modern'; render(); }); await W();
  if (await pg.locator('[data-stand]').count()) { await pg.locator('[data-stand]').first().click(); await W(); }
  ok(await pg.evaluate(() => lzEbenen().join() === (lzStaende(lzMarkt()).length > 1 ? '0,1,2' : '0,1') + (lzMaerkte().length > 1 ? ',3' : '') + ',4'), 'Helfer: Markt/Verein nur zur Auswahl');
  await wisch('[data-lzkopf]', -160); await W(1200); await shot('12_helfer_stand');
  ok(await pg.locator('[data-lzk="schichten"]').count() === 1 && await pg.locator('[data-lzk="~kassieren"]').count() === 1 && await pg.locator('.lzobj').count() === 2, 'Helfer: Kasse und Schichten auf der Ebene Stand');
  if (await pg.evaluate(() => lzEbenen().includes(2))) {
    await wisch('[data-lzkopf]', -160); await W(1200); await shot('12b_helfer_markt');
    ok(await pg.locator('.lzort[data-lzst]').count() > 1 && await pg.locator('[data-lzk="plan"]').count() === 0, 'Helfer: Markt zeigt nur die Stände zur Wahl');
    ok(await pg.locator('.lzhud').count() === 0, 'Helfer: Markt ohne HUD');
  }
  await pg.evaluate(() => lzZu(4)); await W(150);
  ok(await pg.locator('.lzkopf.ws.wsfahrt').count() === 1, 'Werkstatt: Hinfahrt läuft');
  await W(1500); await shot('12c_werkstatt');
  ok(await pg.locator('[data-ws]').count() >= 4 && await pg.locator('[data-ws="produkte"]').count() === 0 && await pg.locator('.wsschild').textContent() === 'Version 3.1 Vorschau', 'Werkstatt: Gegenstände ohne Regal, Versionsschild');
  await pg.click('[data-wsfig]', { force: true }); await W(500);
  ok(await pg.locator('.wsblase:not(.weg)').count() === 1, 'Werkstatt: Sprechblase');
  await pg.click('[data-ws="schichten"]', { force: true }); await W(600);
  ok(await pg.evaluate(() => ui.page === 'schichten'), 'Werkstatt: Kalender öffnet Schichten');
  await pg.click('.pback'); await W(1500);
  await pg.click('[data-ws="zurueck"]', { force: true }); await W(2400);
  ok(await pg.evaluate(() => lzEbene() !== 4 && !document.querySelector('.wswolke.ab')), 'Werkstatt: Rückfahrt durchs Fenster');
  // Effekte einzeln abschalten
  await pg.evaluate(() => go('anzeige')); await W();
  ok(await pg.locator('[data-lzfx]').count() === 4, 'Effekte einzeln schaltbar');
  await pg.click('[data-lzfx="schnee"]'); await W();
  ok(await pg.evaluate(() => !app.classList.contains('lzfx-schnee') && app.classList.contains('lzfx-funkeln')), 'Schnee aus, Funkeln bleibt');
  await pg.click('[data-lzfx="schnee"]'); await W();
  await pg.evaluate(() => { S.ui = 'modern'; S.ruhig = true; go('lz_markt'); }); await W();
  ok(await pg.evaluate(() => !/lzfx-/.test(app.className) && getComputedStyle(document.querySelector('.lzfunken i')).display === 'none'), 'Bewegung aus: keine Effekte');
  await pg.evaluate(() => lzZu(1)); await W(100);
  ok(await pg.evaluate(() => document.querySelectorAll('[data-lzkopf] .lzszene').length) === 1, 'Bewegung aus: Wechsel ohne Fahrt');
  await pg.setViewportSize({ width: 1200, height: 800 }); await W(); await shot('13_breit');
  ok(await pg.evaluate(() => !app.classList.contains('dock') && app.getBoundingClientRect().width <= 560), 'Breit: zentriert, ohne Seitenleiste');
  ok(!errs.length, 'Keine Fehler: ' + errs.join(' | '));
  await br.close();
})();
