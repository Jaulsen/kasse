/* Weihnachtsmarkt-Kasse · Fritteuse: 1 bis 6 Timer mit Bestell-Zähler, nur auf diesem Gerät.
   Aufruf: drei Finger nach links wischen. */

/* ---------- Daten je Person auf diesem Gerät ---------- */
const FR_KEY = () => PRE + 'fritte-' + (S.user ? S.user.benutzer_id : 'x');
const FR_TIMER = (name, sek) => ({ name, sek, bestellt: 0, lauf: null, zuletzt: null });
const FR_STANDARD = () => ({ timer: [FR_TIMER('Pommes', 210), FR_TIMER('Kartoffelpuffer', 240)], ton: true, vib: true });
let FR = null;
function fr() {
  if (!FR || FR._key !== FR_KEY()) {
    let x = null;
    try {
      x = JSON.parse(localStorage.getItem(FR_KEY()));
    } catch (e) {}
    // Stand 2.7.1: zwei Körbe mit getrennten Listen
    if (x && x.koerbe && !x.timer)
      x.timer = x.koerbe.map((k, i) =>
        Object.assign(FR_TIMER(k.name, k.sek), { lauf: (x.lauf || [])[i] || null, zuletzt: (x.zuletzt || [])[i] || null })
      );
    FR = x && x.timer ? { timer: x.timer, ton: x.ton !== false, vib: x.vib !== false } : FR_STANDARD();
    FR._key = FR_KEY();
  }
  return FR;
}
function frSpeichern() {
  try {
    const x = Object.assign({}, FR);
    delete x._key;
    localStorage.setItem(FR_KEY(), JSON.stringify(x));
  } catch (e) {}
}
const frZeit = s => {
  const a = Math.abs(Math.round(s));
  return (s < 0 ? '−' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0');
};
const frRest = i => {
  const l = fr().timer[i] && fr().timer[i].lauf;
  return l ? l.sek - (Date.now() - l.start) / 1000 : null;
};
const frLaeuft = () => fr().timer.some(t => t.lauf);

/* ---------- Starten, zurücksetzen, abbrechen, ±30 s, Zähler ---------- */
function frTippen(i) {
  const t = fr().timer[i],
    r = frRest(i);
  if (r === null) {
    tonBereit();
    t.lauf = { start: Date.now(), sek: t.sek };
  } else if (r <= 0) {
    t.zuletzt = Math.round((Date.now() - t.lauf.start) / 1000);
    t.lauf = null;
  } else return; // läuft noch: kurzes Antippen tut nichts
  frSpeichern();
  frZeichnen();
  frTakt();
}
function frAbbrechen(i) {
  const t = fr().timer[i];
  if (!t.lauf) return;
  t.lauf = null;
  frSpeichern();
  frZeichnen();
  if (navigator.vibrate)
    try {
      navigator.vibrate(40);
    } catch (e) {}
}
function frPlus(i, d) {
  const t = fr().timer[i];
  if (!t.lauf) return;
  t.lauf.sek = Math.max(1, t.lauf.sek + d);
  frSpeichern();
  frZeichnen();
}
function frZaehler(i, d) {
  const t = fr().timer[i];
  t.bestellt = Math.max(0, (t.bestellt || 0) + d);
  frSpeichern();
  frZeichnen();
}

/* ---------- Ton: Doppelpiep, jeder Timer eine eigene Tonhöhe ---------- */
const FR_HZ = [784, 1046, 659, 880, 988, 740];
let tonCtx = null;
function tonBereit() {
  try {
    tonCtx = tonCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (tonCtx.state === 'suspended') tonCtx.resume();
  } catch (e) {}
}
function piep(i) {
  const f = fr();
  if (f.vib && navigator.vibrate)
    try {
      navigator.vibrate([200, 100, 200]);
    } catch (e) {}
  if (!f.ton || !tonCtx) return;
  try {
    const hz = FR_HZ[i % FR_HZ.length],
      t0 = tonCtx.currentTime;
    [0, 0.3].forEach(d => {
      const o = tonCtx.createOscillator(),
        g = tonCtx.createGain();
      o.type = 'sine';
      o.frequency.value = hz;
      o.connect(g);
      g.connect(tonCtx.destination);
      g.gain.setValueAtTime(0, t0 + d);
      g.gain.linearRampToValueAtTime(0.35, t0 + d + 0.02);
      g.gain.linearRampToValueAtTime(0, t0 + d + 0.2);
      o.start(t0 + d);
      o.stop(t0 + d + 0.22);
    });
  } catch (e) {}
}

/* ---------- Takt: Anzeige jede Sekunde, Alarm alle 5 s, nach 1 Minute Überzeit alle 2 s ---------- */
let frTimer = null;
const frLetzterPiep = {};
function frTakt() {
  clearInterval(frTimer);
  if (!S.user || !frLaeuft()) {
    frTimer = null;
    return;
  }
  frTimer = setInterval(() => {
    if (!frLaeuft()) {
      clearInterval(frTimer);
      frTimer = null;
      frZeichnen();
      return;
    }
    fr().timer.forEach((t, i) => {
      const r = frRest(i);
      if (r === null || r > 0) return;
      if (Date.now() - (frLetzterPiep[i] || 0) >= (-r > 60 ? 2000 : 5000)) {
        frLetzterPiep[i] = Date.now();
        piep(i);
      }
    });
    frZeichnen();
  }, 1000);
}
/* nur die Zahlen und Zustände auffrischen, nicht die ganze App */
function frZeichnen() {
  const soll = frLaeuft() && ui.page !== 'fritteuse',
    leiste = app.querySelector('[data-frleiste]');
  if (
    (!!leiste !== soll || (leiste && leiste.children.length !== fr().timer.filter(t => t.lauf).length)) &&
    !app.querySelector('input:focus, textarea:focus') &&
    S.user &&
    D
  )
    return render();
  app.querySelectorAll('[data-frzeit]').forEach(el => {
    const i = +el.dataset.frzeit,
      r = frRest(i),
      t = fr().timer[i];
    if (t) el.textContent = r === null ? frZeit(t.sek) : frZeit(Math.ceil(r));
  });
  app.querySelectorAll('[data-frk]').forEach(el => {
    const r = frRest(+el.dataset.frk);
    el.classList.toggle('lauf', r !== null && r > 0);
    el.classList.toggle('fertig', r !== null && r <= 0);
  });
  app.querySelectorAll('[data-frzul]').forEach(el => {
    const t = fr().timer[+el.dataset.frzul];
    el.textContent = t && t.zuletzt ? 'zuletzt ' + frZeit(t.zuletzt) + ' Minuten' : '';
  });
  app.querySelectorAll('[data-frpm]').forEach(el => {
    el.disabled = frRest(+el.dataset.frpm) === null;
  });
  app.querySelectorAll('[data-frz]').forEach(el => {
    const t = fr().timer[+el.dataset.frz];
    if (t) el.textContent = t.bestellt || 0;
  });
}

/* ---------- Leiste über der Kasse, nur bei laufendem Timer ---------- */
function frLeiste() {
  if (!S.user || !frLaeuft() || ui.page === 'fritteuse') return '';
  return `<div class="frleiste" data-frleiste>${fr()
    .timer.map((t, i) => {
      if (!t.lauf) return '';
      const r = frRest(i);
      return `<button class="frl${r <= 0 ? ' fertig' : ''}" data-frk="${i}" data-frl="${i}"><span>${esc(t.name)}</span><b class="num" data-frzeit="${i}">${frZeit(Math.ceil(r))}</b></button>`;
    })
    .join('')}</div>`;
}
function bindFrLeiste(root) {
  root.querySelectorAll('[data-frl]').forEach(b =>
    b.addEventListener('click', () => {
      const i = +b.dataset.frl,
        r = frRest(i);
      if (r !== null && r <= 0) frTippen(i);
      else go('fritteuse');
    })
  );
}

/* ---------- Seite Fritteuse ---------- */
P.fritteuse = {
  titel: 'Fritteuse',
  kopf: () => `<button class="icon-btn rbtn" data-go="fritteuse_einst" aria-label="Einstellungen">${I.gear}</button>`,
  open: () => {
    fr();
    frTakt();
  },
  body: () => {
    const l = fr().timer;
    return `<div class="fritteuse n${Math.min(l.length, 3)}">${l
      .map(
        (t, i) => `<div class="frkorb-wrap">
      <button class="frkorb" data-frk="${i}" data-frt="${i}"><span class="frname">${esc(t.name)}</span><b class="num" data-frzeit="${i}"></b><small class="frzul" data-frzul="${i}"></small></button>
      <div class="frpm"><button data-frpm="${i}" data-d="-30">−30 s</button><button data-frpm="${i}" data-d="30">+30 s</button></div>
      <div class="frzaehler"><button data-frzm="${i}" aria-label="eine Bestellung weniger">−</button><span><b class="num" data-frz="${i}"></b><small>bestellt</small></span><button data-frzp="${i}" aria-label="eine Bestellung mehr">+</button></div>
    </div>`
      )
      .join('')}</div>`;
  },
  bind: root => {
    root.querySelectorAll('[data-frt]').forEach(b => {
      const i = +b.dataset.frt;
      let t = null,
        lang = false;
      b.addEventListener('pointerdown', () => {
        lang = false;
        t = setTimeout(() => {
          lang = true;
          frAbbrechen(i);
        }, 700);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => clearTimeout(t)));
      b.addEventListener('contextmenu', e => e.preventDefault());
      b.addEventListener('click', () => {
        if (lang) {
          lang = false;
          return;
        }
        frTippen(i);
      });
    });
    root.querySelectorAll('[data-frpm]').forEach(b => b.addEventListener('click', () => frPlus(+b.dataset.frpm, +b.dataset.d)));
    root.querySelectorAll('[data-frzp]').forEach(b => b.addEventListener('click', () => frZaehler(+b.dataset.frzp, 1)));
    root.querySelectorAll('[data-frzm]').forEach(b => b.addEventListener('click', () => frZaehler(+b.dataset.frzm, -1)));
    setTimeout(frZeichnen, 0);
  }
};
P.fritteuse_einst = {
  form: true,
  eltern: 'fritteuse',
  titel: 'Fritteuse · Einstellungen',
  open: () => {
    const f = fr();
    ui.fre = { timer: f.timer.map(t => ({ name: t.name, sek: t.sek })), ton: f.ton, vib: f.vib };
  },
  body: () => {
    const e = ui.fre;
    return `<div class="field"><label>Anzahl Timer</label><div class="stepper"><button data-anz="-1" aria-label="weniger" ${e.timer.length <= 1 ? 'disabled' : ''}>−</button><b class="num">${e.timer.length}</b><button data-anz="1" aria-label="mehr" ${e.timer.length >= 6 ? 'disabled' : ''}>+</button></div></div>
    ${e.timer.map((t, i) => `<div class="frrow"><input id="fr-n${i}" value="${esc(t.name)}" autocomplete="off" aria-label="Produkt Timer ${i + 1}"><button class="frzeitbtn num" data-zeit="${i}" aria-label="Zeit">${frZeit(t.sek)}</button></div>`).join('')}
    <div class="field"><label>Wenn fertig</label><div class="seg" id="fr-alarm"><button data-fa="ton" aria-pressed="${e.ton}">Ton</button><button data-fa="vib" aria-pressed="${e.vib}">Vibration</button><button data-fa="blink" aria-pressed="${!e.ton && !e.vib}">nur Blinken</button></div></div>`;
  },
  leiste: () => '<button class="btn wide" data-spe>Speichern</button>',
  bind: root => {
    const e = ui.fre;
    const erfassen = () =>
      e.timer.forEach((t, i) => {
        const n = root.querySelector('#fr-n' + i);
        if (n) t.name = n.value.trim();
      });
    root.querySelectorAll('[data-anz]').forEach(b =>
      b.addEventListener('click', () => {
        erfassen();
        if (+b.dataset.anz > 0 && e.timer.length < 6) {
          const v = e.timer[e.timer.length - 1];
          e.timer.push({ name: v.name, sek: v.sek });
        }
        if (+b.dataset.anz < 0 && e.timer.length > 1) e.timer.pop();
        ui.dirty = true;
        render();
      })
    );
    root.querySelectorAll('[data-zeit]').forEach(b =>
      b.addEventListener('click', () => {
        erfassen();
        const t = e.timer[+b.dataset.zeit];
        ui.zr = { i: +b.dataset.zeit, min: Math.floor(t.sek / 60), sek: (Math.round((t.sek % 60) / 15) * 15) % 60 };
        go('zeitrad');
      })
    );
    root.querySelectorAll('[data-fa]').forEach(b =>
      b.addEventListener('click', () => {
        erfassen();
        const a = b.dataset.fa;
        if (a === 'blink') {
          e.ton = false;
          e.vib = false;
        } else e[a] = !e[a];
        if (a === 'ton' && e.ton) {
          tonBereit();
          piep(0);
        }
        ui.dirty = true;
        render();
      })
    );
    root.querySelector('[data-spe]').addEventListener('click', () => {
      erfassen();
      if (e.timer.some(t => !t.name)) return toast('Produkt fehlt');
      const f = fr(),
        alt = f.timer;
      // laufende Timer und Zähler bleiben erhalten
      f.timer = e.timer.map((t, i) => Object.assign({}, alt[i] || FR_TIMER(t.name, t.sek), { name: t.name, sek: t.sek }));
      f.ton = e.ton;
      f.vib = e.vib;
      frSpeichern();
      gespeichert();
      go('fritteuse');
    });
  }
};

/* ---------- Zeitrad: Minuten und Sekunden (15er-Schritte) zum Drehen ---------- */
const ZR_H = 44;
OV.zeitrad = {
  titel: () => 'Zeit',
  body: () => {
    const col = (id, werte) =>
      `<div class="zrcol" data-zr="${id}">${['', '']
        .concat(
          werte.map(v => String(v)),
          ['', '']
        )
        .map(v => `<div class="zrz">${v}</div>`)
        .join('')}</div>`;
    return `<div class="zeitrad"><small>Minuten</small><small>Sekunden</small>${col('min', [...Array(21).keys()])}${col('sek', ['00', '15', '30', '45'])}<div class="zrmarke"></div></div>`;
  },
  footer: () => '<button class="btn ghost" data-close>Abbrechen</button><button class="btn" style="flex:1" data-x="ok">Übernehmen</button>',
  bind: root => {
    const z = ui.zr,
      mi = root.querySelector('[data-zr="min"]'),
      se = root.querySelector('[data-zr="sek"]');
    mi.scrollTop = z.min * ZR_H;
    se.scrollTop = (z.sek / 15) * ZR_H;
    root.querySelector('[data-x="ok"]').addEventListener('click', () => {
      const m = Math.round(mi.scrollTop / ZR_H),
        s = Math.round(se.scrollTop / ZR_H) * 15,
        sek = Math.max(15, m * 60 + s);
      ui.fre.timer[z.i].sek = sek;
      ui.dirty = true;
      ui.overlay = null;
      render();
    });
  }
};

/* ---------- Geste: drei Finger nach links ---------- */
let mehrfinger = 0; // Zeitpunkt der letzten Mehrfinger-Berührung: so lange keine Kachel-Tipps
(function geste() {
  let start = null;
  const mitte = e => ({
    x: [...e.touches].reduce((a, t) => a + t.clientX, 0) / e.touches.length,
    y: [...e.touches].reduce((a, t) => a + t.clientY, 0) / e.touches.length
  });
  document.addEventListener(
    'touchstart',
    e => {
      if (e.touches.length >= 2) mehrfinger = Date.now();
      start = e.touches.length === 3 ? mitte(e) : null;
    },
    { passive: true }
  );
  document.addEventListener(
    'touchmove',
    e => {
      if (e.touches.length >= 2) mehrfinger = Date.now();
      if (!start || e.touches.length !== 3) return;
      const m = mitte(e);
      if (start.x - m.x > 70 && Math.abs(m.y - start.y) < 60) {
        start = null;
        if (S.user && D && ui.page !== 'fritteuse' && !ui.overlay) verlassen(() => go('fritteuse'));
      }
    },
    { passive: true }
  );
  document.addEventListener(
    'touchend',
    e => {
      if (e.touches.length < 3) start = null;
      if (e.touches.length) mehrfinger = Date.now();
    },
    { passive: true }
  );
})();
const mehrfingerAktiv = () => Date.now() - mehrfinger < 400;
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && S.user) {
    frTakt();
    frZeichnen();
  }
});
setTimeout(() => {
  if (S.user) frTakt();
}, 500);
