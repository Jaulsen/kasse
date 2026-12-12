/* Weihnachtsmarkt-Kasse · App 2.8 · Seiten für Verkauf, Schichten und Standleitung */
'use strict';

/* Vom Server geladene Listen: zuletzt Geladenes sofort zeigen, im Hintergrund aktualisieren */
const L = {};
async function laden(key, params) {
  const erst = !(L[key] && L[key].ok);
  L[key] = Object.assign({}, L[key], { laden: true });
  let r;
  try {
    r = await api(params);
  } catch (e) {
    r = { ok: false, fehler: netzFehler(e) };
  }
  if (r.ok) L[key] = r;
  else {
    L[key].laden = false;
    if (!L[key].ok) L[key].fehler = r.fehler;
  }
  if (ui.page && P[ui.page] && P[ui.page].key === key) {
    if (erst && !ui.drawer && !ui.overlay) render();
    else softRender(true);
  }
  return r;
}
function geladen(key, fn) {
  const x = L[key];
  if (x && x.ok) return fn(x);
  if (x && x.fehler && !x.laden) return `<p class="err">${esc(x.fehler)}</p>`;
  return ladeHtml;
}
const optionen = (liste, wert) =>
  liste
    .map(o => {
      const [v, t] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(v)}"${String(v) === String(wert) ? ' selected' : ''}>${esc(t)}</option>`;
    })
    .join('');
const val = (root, sel) => {
  const el = root.querySelector(sel);
  return el ? el.value.trim() : '';
};
const tagText = d => (d === today() ? 'Heute' : fmtDate(d));

/* ---------- Bons & Storno ---------- */
function myBons() {
  return S.bons.filter(b => b.benutzer_id === S.user.benutzer_id && b.art === 'kasse').sort((a, b) => b.zeit.localeCompare(a.zeit));
}
function stornoable() {
  return myBons()
    .slice(0, E().storno_anzahl)
    .filter(b => b.status === 'ok')
    .map(b => b.bon_id);
}
function bonKarte(b, kannStorno, extra) {
  return `<div class="card">
    <div class="hd"><b class="num${b.summe < 0 ? ' neg' : ''}">${eur(b.summe)}</b><span class="pill ${b.status === 'ok' ? 'ok' : 'st'}">${b.status === 'ok' ? (b.art === 'nachtrag' ? 'Nachtrag' : 'gültig') : 'storniert'}</span></div>
    <span class="muted">${fmtClock(b.zeit)} · ${esc(extra || standName(b.stand_id))}</span>
    <span class="muted">${esc(typeof b.positionen === 'string' ? b.positionen : b.positionen.map(p => p.menge + '× ' + p.produktname).join(', '))}</span>
    ${b.status !== 'ok' && b.storniert_von ? `<span class="muted">storniert von ${esc(b.storniert_von)}${b.storniert_am ? ' · ' + fmtClock(b.storniert_am) : ''}</span>` : ''}
    ${
      kannStorno
        ? ui.confirm === b.bon_id
          ? `<div class="acts">Stornieren? <button class="btn danger sm" data-storno="${b.bon_id}">Ja</button><button class="btn ghost sm" data-nein>Nein</button></div>`
          : `<div class="acts"><button class="mini-btn" data-bkorr="${b.bon_id}">Korrigieren</button><button class="mini-btn" data-ask="${b.bon_id}">Stornieren</button></div>`
        : ''
    }</div>`;
}
function bindConfirm(root, onYes, attr = 'storno') {
  root.querySelectorAll('[data-ask]').forEach(b =>
    b.addEventListener('click', () => {
      ui.confirm = b.dataset.ask;
      render();
    })
  );
  root.querySelectorAll('[data-nein]').forEach(b =>
    b.addEventListener('click', () => {
      ui.confirm = null;
      render();
    })
  );
  root.querySelectorAll(`[data-${attr}]`).forEach(b =>
    b.addEventListener('click', () => {
      const id = b.dataset[attr];
      ui.confirm = null;
      onYes(id, b);
    })
  );
}
function stornoEnqueue(id, still) {
  const am = new Date().toISOString();
  const b = S.bons.find(x => x.bon_id === id);
  if (b) b.status = 'storniert';
  const pending = S.queue.find(q => q.typ === 'Bon' && q.data.bon_id === id);
  if (pending) Object.assign(pending.data, { status: 'storniert', storniert_von: S.user.benutzer_id, storniert_am: am });
  enqueue('Storno', { bon_id: id, storniert_am: am });
  if (!still) {
    render();
    toast('Storniert');
  }
}
/* ---------- Schichten: je Markt und Tag ganz oder mit Zeitfenster; den Stand legt die Leitung fest ---------- */
/* Tage eines Markts ab heute */
const marktTage = mid => marktZeiten(mid).filter(x => x.datum >= today());
/* Märkte mit kommenden Tagen, in der Reihenfolge der Veranstaltung */
const kommendeMaerkte = () =>
  MAERKTE()
    .map(m => ({ m, tage: marktTage(m.markt_id) }))
    .filter(x => x.tage.length)
    .sort((a, b) => a.tage[0].datum.localeCompare(b.tage[0].datum));
const schichtMarkt = s => s.markt_id || (stand(s.stand_id) || {}).markt_id;
const meinEintrag = (mid, datum) =>
  (D.schichten || []).find(s => s.benutzer_id === S.user.benutzer_id && schichtMarkt(s) === mid && s.datum === datum);
const zeitText = s => (s.ganz ? '' : s.von + '–' + s.bis);
/* Tag: „Heute“ oder Wochentag, darunter das Datum */
const tagKopf = d => [d === today() ? 'Heute' : fmtDate(d).split(',')[0], fmtDate(d).split(' ')[1]];
function schichtSenden(s) {
  aktion('schicht_speichern', { schicht: s });
  render();
}
P.schichten = {
  eltern: () => (ui.sm ? 'schichten' : null),
  titel: () => (ui.sm ? (MAERKTE().find(m => m.markt_id === ui.sm) || {}).name || 'Markt' : 'Meine Schichten'),
  open: data => {
    if (data && data.zurueck) ui.sm = null;
  },
  body: () => {
    if (!ui.sm) {
      const l = kommendeMaerkte();
      return l.length
        ? l
            .map(({ m, tage }) => {
              const n = tage.filter(z => meinEintrag(m.markt_id, z.datum)).length;
              return `<button class="mbtn" data-sm="${esc(m.markt_id)}"><b>${esc(m.name)}</b><span class="muted">${fmtDate(tage[0].datum)}${tage.length > 1 ? ' – ' + fmtDate(tage[tage.length - 1].datum) : ''}</span>${n ? `<span class="pill ok" style="align-self:flex-start">${n} ${n === 1 ? 'Tag' : 'Tage'}</span>` : ''}</button>`;
            })
            .join('')
        : listeLeer('Kein Markt geplant');
    }
    return marktTage(ui.sm)
      .map(z => {
        const e = meinEintrag(ui.sm, z.datum);
        return `<div class="tagkarte${e ? ' an' : ''}">
        <button class="sorti" data-tg="${z.datum}" aria-pressed="${!!e}"><span><b>${tagKopf(z.datum)[0]}</b> <small class="muted">${tagKopf(z.datum)[1]} · ${z.von}–${z.bis}</small>${e && e.stand_id ? ` <span class="pill s">${esc(standName(e.stand_id))}</span>` : ''}</span><span class="schalter"></span></button>
        ${
          e
            ? `<div class="seg mini"><button data-tz="${z.datum}|1" aria-pressed="${e.ganz}">Ganzer Tag</button><button data-tz="${z.datum}|0" aria-pressed="${!e.ganz}">Zeitfenster</button></div>
          ${e.ganz ? '' : `<div class="formrow"><input type="time" step="900" data-tv="${z.datum}" value="${esc(e.von || z.von)}" aria-label="von"><input type="time" step="900" data-tb="${z.datum}" value="${esc(e.bis || z.bis)}" aria-label="bis"></div>`}`
            : ''
        }</div>`;
      })
      .join('');
  },
  bind: root => {
    root.querySelectorAll('[data-sm]').forEach(b =>
      b.addEventListener('click', () => {
        ui.sm = b.dataset.sm;
        render();
      })
    );
    const tag = d => marktTage(ui.sm).find(z => z.datum === d);
    root.querySelectorAll('[data-tg]').forEach(b =>
      b.addEventListener('click', () => {
        const d = b.dataset.tg,
          e = meinEintrag(ui.sm, d);
        if (e) {
          aktion('schicht_loeschen', { schicht_id: e.schicht_id });
          return render();
        }
        const anderer = (D.schichten || []).find(s => s.benutzer_id === S.user.benutzer_id && s.datum === d && schichtMarkt(s) !== ui.sm);
        if (anderer) return toast('Schon eingeteilt: ' + esc((MAERKTE().find(m => m.markt_id === schichtMarkt(anderer)) || {}).name || ''));
        schichtSenden({ schicht_id: uid().replace(/-/g, '').slice(0, 10), markt_id: ui.sm, datum: d, ganz: true });
      })
    );
    root.querySelectorAll('[data-tz]').forEach(b =>
      b.addEventListener('click', () => {
        const [d, g] = b.dataset.tz.split('|'),
          e = meinEintrag(ui.sm, d),
          z = tag(d);
        schichtSenden({ schicht_id: e.schicht_id, markt_id: ui.sm, datum: d, ganz: g === '1', von: e.von || z.von, bis: e.bis || z.bis });
      })
    );
    root.querySelectorAll('[data-tv], [data-tb]').forEach(i =>
      i.addEventListener('change', () => {
        const d = i.dataset.tv || i.dataset.tb,
          e = meinEintrag(ui.sm, d),
          von = val(root, `[data-tv="${d}"]`),
          bis = val(root, `[data-tb="${d}"]`);
        if (!von || !bis || toMin(bis) <= toMin(von)) return toast('Zeiten prüfen');
        schichtSenden({ schicht_id: e.schicht_id, markt_id: ui.sm, datum: d, ganz: false, von, bis });
      })
    );
  }
};

/* ---------- Personalplan: Tabelle über alle Markttage, wer am meisten da ist, steht oben ---------- */
const planMaerkte = () =>
  kommendeMaerkte().filter(
    ({ m }) => kann('plan') && (R().stand === 'alle' || darfMarkt(m.markt_id) || STAENDE().some(x => x.markt_id === m.markt_id && leitet(x.stand_id)))
  );
const planKey = s => (s.benutzer_id ? 'b:' + s.benutzer_id : 'p:' + s.name);
P.plan = {
  eltern: () => (ui.planVon ? ui.planVon : null),
  titel: 'Personalplan',
  open: data => {
    const l = planMaerkte();
    ui.planVon = data && data.markt_id ? 'maerkte' : data && data.zurueck ? ui.planVon : null;
    if (data && data.markt_id) ui.pm = data.markt_id;
    if (!l.some(x => x.m.markt_id === ui.pm)) ui.pm = (l.find(x => x.m.markt_id === (stand() || {}).markt_id) || l[0] || { m: {} }).m.markt_id;
  },
  body: () => {
    const l = planMaerkte();
    if (!ui.pm) return listeLeer('Kein Markt geplant');
    const tage = marktTage(ui.pm);
    const eintraege = (D.schichten || []).filter(s => schichtMarkt(s) === ui.pm && tage.some(z => z.datum === s.datum));
    const zeilen = {};
    eintraege.forEach(s => {
      const k = planKey(s);
      (zeilen[k] = zeilen[k] || { name: s.name, benutzer_id: s.benutzer_id, tage: {} }).tage[s.datum] = s;
    });
    const reihen = Object.entries(zeilen).sort(
      (a, b) => Object.keys(b[1].tage).length - Object.keys(a[1].tage).length || a[1].name.localeCompare(b[1].name)
    );
    const zelle = (k, r, z) => {
      const s = r.tage[z.datum];
      return `<td><button class="pz${s ? (s.ganz ? ' ganz' : ' teil') : ''}" data-pz="${esc(k)}|${z.datum}">${
        s
          ? `<b>${esc(r.name)}</b>${s.ganz ? '' : `<small>${zeitText(s)}</small>`}${s.stand_id ? `<small>${esc(standName(s.stand_id))}</small>` : ''}`
          : ''
      }</button></td>`;
    };
    return `${l.length > 1 ? `<div class="chips daytabs">${l.map(({ m }) => `<button class="chip" data-pm="${esc(m.markt_id)}" aria-pressed="${m.markt_id === ui.pm}">${esc(m.name)}</button>`).join('')}</div>` : ''}
      <div class="ptab"><table><thead><tr>${tage.map(z => `<th>${tagKopf(z.datum)[0]}<small>${tagKopf(z.datum)[1]}</small></th>`).join('')}</tr></thead>
        <tbody>${reihen.map(([k, r]) => `<tr>${tage.map(z => zelle(k, r, z)).join('')}</tr>`).join('')}
        <tr class="padd">${tage.map(z => `<td><button class="pz plus" data-padd="${z.datum}" aria-label="Person hinzufügen">${I.plus}</button></td>`).join('')}</tr></tbody></table></div>`;
  },
  bind: root => {
    root.querySelectorAll('[data-pm]').forEach(b =>
      b.addEventListener('click', () => {
        ui.pm = b.dataset.pm;
        render();
      })
    );
    root.querySelectorAll('[data-pz]').forEach(b =>
      b.addEventListener('click', () => {
        const [k, datum] = b.dataset.pz.split(/\|(?=[^|]*$)/);
        go('planzelle', { k, datum });
      })
    );
    root.querySelectorAll('[data-padd]').forEach(b => b.addEventListener('click', () => go('planperson', { datum: b.dataset.padd })));
  }
};
/* Eintrag im Personalplan: ganzer Tag oder Zeitfenster, Stand zuordnen, entfernen */
OV.planzelle = {
  open: ({ k, datum }) => {
    const s = (D.schichten || []).find(x => schichtMarkt(x) === ui.pm && x.datum === datum && planKey(x) === k);
    const z = marktTage(ui.pm).find(x => x.datum === datum) || { von: '10:00', bis: '20:00' };
    ui.pzf = s
      ? Object.assign({}, s, { von: s.von || z.von, bis: s.bis || z.bis })
      : { datum, ganz: true, von: z.von, bis: z.bis, stand_id: '', benutzer_id: k.startsWith('b:') ? k.slice(2) : '', name: k.slice(2), neu: true };
  },
  titel: () => (ui.pzf.benutzer_id ? personName(ui.pzf.benutzer_id) || ui.pzf.name : ui.pzf.name) + ' · ' + tagText(ui.pzf.datum),
  body: () => {
    const f = ui.pzf,
      staende = STAENDE().filter(x => x.markt_id === ui.pm);
    return `<div class="seg" id="pzz"><button data-g="1" aria-pressed="${f.ganz}">Ganzer Tag</button><button data-g="0" aria-pressed="${!f.ganz}">Zeitfenster</button></div>
      ${f.ganz ? '' : `<div class="formrow"><input type="time" step="900" id="pz-v" value="${esc(f.von)}" aria-label="von"><input type="time" step="900" id="pz-b" value="${esc(f.bis)}" aria-label="bis"></div>`}
      ${
        staende.length > 1
          ? `<div class="field"><label>Stand</label><div class="chips wrap" id="pzs">${[['', 'offen']]
              .concat(staende.map(x => [x.stand_id, x.name]))
              .map(([id, n]) => `<button class="chip" data-s="${esc(id)}" aria-pressed="${(f.stand_id || '') === id}">${esc(n)}</button>`)
              .join('')}</div></div>`
          : ''
      }`;
  },
  footer: () =>
    `${ui.pzf.neu ? '<button class="btn ghost" data-close>Abbrechen</button>' : '<button class="btn ghost danger-t" data-x="del">Entfernen</button>'}<button class="btn" style="flex:1" data-x="ok">Speichern</button>`,
  bind: root => {
    const f = ui.pzf;
    const lesen = () => {
      if (!f.ganz) {
        f.von = val(root, '#pz-v') || f.von;
        f.bis = val(root, '#pz-b') || f.bis;
      }
    };
    root.querySelectorAll('#pzz [data-g]').forEach(b =>
      b.addEventListener('click', () => {
        lesen();
        f.ganz = b.dataset.g === '1';
        render();
      })
    );
    root.querySelectorAll('#pzs [data-s]').forEach(b =>
      b.addEventListener('click', () => {
        lesen();
        f.stand_id = b.dataset.s;
        render();
      })
    );
    const del = root.querySelector('[data-x="del"]');
    if (del)
      del.addEventListener('click', () => {
        aktion('schicht_loeschen', { schicht_id: f.schicht_id });
        closeOverlay();
      });
    root.querySelector('[data-x="ok"]').addEventListener('click', () => {
      lesen();
      if (!f.ganz && (!f.von || !f.bis || toMin(f.bis) <= toMin(f.von))) return toast('Zeiten prüfen');
      aktion('schicht_speichern', {
        schicht: {
          schicht_id: f.schicht_id || uid().replace(/-/g, '').slice(0, 10),
          markt_id: ui.pm,
          stand_id: f.stand_id || '',
          datum: f.datum,
          ganz: f.ganz,
          von: f.von,
          bis: f.bis,
          benutzer_id: f.benutzer_id || '',
          platzhalter: f.benutzer_id ? '' : f.name
        }
      });
      closeOverlay();
    });
  }
};
/* Person hinzufügen: Antippen trägt sofort für den ganzen Tag ein, die Liste bleibt offen */
OV.planperson = {
  open: ({ datum }) => {
    ui.ppd = datum;
  },
  titel: () => 'Hinzufügen · ' + tagText(ui.ppd),
  body: () => {
    const m = MAERKTE().find(x => x.markt_id === ui.pm) || {};
    const da = new Set((D.schichten || []).filter(s => schichtMarkt(s) === ui.pm && s.datum === ui.ppd).map(s => s.benutzer_id));
    const personen = (D.personen || [])
      .filter(p => !m.gruppe_id || !p.gruppe_id || p.gruppe_id === m.gruppe_id)
      .sort((a, b) => a.name.localeCompare(b.name));
    return `<div class="menu">
      <div class="item pph"><span class="ic">${I.user}</span><input id="pp-p" placeholder="Platzhalter" aria-label="Platzhalter" autocapitalize="words" enterkeyhint="done"><button class="mini-btn" data-pp aria-label="Platzhalter eintragen">${I.plus}</button></div>
      ${personen
        .map(p =>
          da.has(p.benutzer_id)
            ? `<button class="item drin" disabled><span class="ic">${I.check}</span><span>${esc(p.name)}</span></button>`
            : `<button class="item" data-pb="${esc(p.benutzer_id)}"><span class="ic">${I.user}</span><span>${esc(p.name)}</span></button>`
        )
        .join('')}</div>`;
  },
  bind: root => {
    const eintragen = (id, name) =>
      aktion('schicht_speichern', {
        schicht: {
          schicht_id: uid().replace(/-/g, '').slice(0, 10),
          markt_id: ui.pm,
          datum: ui.ppd,
          ganz: true,
          benutzer_id: id,
          platzhalter: id ? '' : name
        }
      });
    root.querySelectorAll('[data-pb]').forEach(b =>
      b.addEventListener('click', () => {
        eintragen(b.dataset.pb, '');
        render();
      })
    );
    const platzhalter = () => {
      const name = val(root, '#pp-p').replace(/\s+/g, ' ');
      if (name.length < 2) return toast('Name fehlt');
      eintragen('', name);
      toast(name + ' eingetragen');
      render();
      const f = app.querySelector('#pp-p');
      if (f) f.focus();
    };
    root.querySelector('[data-pp]').addEventListener('click', platzhalter);
    root.querySelector('#pp-p').addEventListener('keydown', e => {
      if (e.key === 'Enter') platzhalter();
    });
  }
};

/* ---------- Zu bestätigen ---------- */
const HINWEIS_KNOEPFE = {
  bon: ['Bestätigen', 'Stornieren'],
  ausverkauft: ['Bleibt aus', 'Wieder da'],
  produkt: ['Freigeben', 'Ablehnen'],
  rueckmeldung: ['Erledigt', 'In Arbeit'],
  verantwortung: ['Annehmen', 'Ablehnen'],
  aenderung: ['Übernehmen', 'Ablehnen'],
  produktaenderung: ['Übernehmen', 'Ablehnen']
};
const HINWEIS_TITEL = {
  verantwortung: 'Verantwortung',
  aenderung: 'Änderungsvorschläge',
  produktaenderung: 'Produktänderungen',
  bon: 'Umsätze außerhalb der Regeln',
  ausverkauft: 'Ausverkauft gemeldet',
  produkt: 'Produktvorschläge',
  rueckmeldung: 'Rückmeldungen'
};
/* Produktänderung: altes und neues Bild nebeneinander, Preis alt → neu */
function vergleichHtml(h) {
  const bild = n => {
    const u = n && imgUrl('bilder', n);
    return u ? `<button class="zoom" data-zoom="${esc(u)}"><img src="${u}" alt=""></button>` : `<span class="ph">${n ? '…' : 'kein Bild'}</span>`;
  };
  const p = prod(h.id);
  return `<div class="vergleich">${h.bild_neu ? `<div><small>Bisher</small>${bild(h.bild_alt)}</div><span class="pfeil">→</span><div><small>Neu</small>${bild(h.bild_neu)}</div>` : ''}
    ${h.preis !== null && h.preis !== undefined ? `<div class="vpreis"><small>Preis</small><b class="num">${p ? eur(p.preis) + ' → ' : ''}${eur(h.preis)}</b></div>` : ''}</div>`;
}
/* Wer schreiben darf: Admins an alle, mit Recht „Nachrichten senden“ an die Leute der Märkte und Stände, die man einrichtet */
function schreibZiele() {
  if (kann('admin')) return null;
  if (!kann('nachrichten')) return [];
  const rr = (D && D.rechte) || {};
  return (rr.markt_aendern || [])
    .map(ref => ({ art: 'markt', ref, name: (MAERKTE().find(m => m.markt_id === ref) || {}).name || '' }))
    .concat((rr.stand_aendern || []).map(ref => ({ art: 'stand', ref, name: standName(ref) })))
    .filter(z => z.name);
}
const darfSchreiben = () => {
  const z = schreibZiele();
  return z === null || z.length > 0;
};
/* Absender (bei fremden Hinweisen mit Empfänger) und Ort, z. B. „Mara → Sina · Mandelhütte · WM Test“ */
function hinweisHerkunft(h) {
  const wer = h.von && h.fremd && h.an ? h.von + ' → ' + h.an : h.von || (h.fremd ? h.an : '');
  const z = [wer, h.ort || h.stand].filter(Boolean).join(' · ');
  return z ? `<span class="muted klein">${esc(z)}</span>` : '';
}
P.hinweise = {
  titel: 'Nachrichten',
  open: () => {
    ui.fremd = false;
    ui.gelesene = false;
    ui.nBild = ui.nBild || {};
  },
  kopf: () =>
    fremdeHinweise().length
      ? `<div class="seg mini"><button data-fr="0" aria-pressed="${!ui.fremd}">Meine</button><button data-fr="1" aria-pressed="${!!ui.fremd}">Andere <span class="grauzahl">${fremdeHinweise().length}</span></button></div>`
      : '',
  body: () => {
    const l = (D.hinweise || []).filter(h => !!h.fremd === !!ui.fremd);
    const msgs = ui.fremd ? [] : D.nachrichten || [];
    const neu = msgs.filter(n => !n.gelesen),
      alt = msgs.filter(n => n.gelesen);
    if (!l.length && !neu.length && !(ui.gelesene && alt.length))
      return `<div class="leer-ok">${I.check}<p>Alles erledigt</p></div>${alt.length ? `<button class="mini-btn" style="align-self:center" data-gel>Gelesene (${alt.length})</button>` : ''}`;
    const karte = h => `<div class="card">
      <div class="hd"><b>${esc(h.titel)}</b>${h.zeit ? `<span class="muted">${fmtTime(h.zeit)}</span>` : ''}</div>
      ${h.text ? `<span class="muted vorz">${esc(h.text)}</span>` : ''}${hinweisHerkunft(h)}
      <div class="acts"><button class="btn sm" data-h="${D.hinweise.indexOf(h)}" data-a="ja">${HINWEIS_KNOEPFE[h.typ][0]}</button><button class="btn ghost sm" data-h="${D.hinweise.indexOf(h)}" data-a="nein">${HINWEIS_KNOEPFE[h.typ][1]}</button></div>
      ${h.typ === 'produktaenderung' && (h.bild_neu || (h.preis !== null && h.preis !== undefined)) ? vergleichHtml(h) : ''}
      ${(h.typ === 'produkt' || h.typ === 'produktaenderung') && !h.fremd ? `<div class="acts"><button class="btn ghost sm" data-hb="${D.hinweise.indexOf(h)}">${I.edit}<span>Bearbeiten</span></button></div>` : ''}</div>`;
    const todo = Object.keys(HINWEIS_TITEL)
      .filter(t => l.some(h => h.typ === t))
      .map(
        t =>
          `<h3 class="sub">${HINWEIS_TITEL[t]}</h3>` +
          l
            .filter(h => h.typ === t)
            .map(karte)
            .join('')
      )
      .join('');
    const mk =
      n => `<div class="card msg${n.gelesen ? ' gelesen' : ''}"><div class="hd"><b>${esc(n.titel)}</b><span class="muted">${fmtTime(n.am)}</span></div>${n.text ? `<span class="vorz">${esc(n.text)}</span>` : ''}
      ${n.bild ? (ui.nBild[n.id] ? `<button class="zoom" data-zoom="${esc(ui.nBild[n.id])}"><img class="rmfoto" src="${ui.nBild[n.id]}" alt="Foto"></button>` : `<button class="mini-btn" style="align-self:flex-start;margin:0" data-nb="${esc(n.id)}">Foto zeigen</button>`) : ''}
      ${n.von ? `<span class="muted">${esc(n.von)}</span>` : ''}${n.gelesen ? '' : `<div class="acts"><button class="btn ghost sm" data-ok="${esc(n.id)}">OK</button></div>`}</div>`;
    return (
      todo +
      (msgs.length
        ? `<h3 class="sub">Mitteilungen${neu.length > 1 ? ` <button class="mini-btn" data-alle>Alle gelesen</button>` : ''}</h3>${neu.map(mk).join('')}
      ${alt.length ? `<button class="mini-btn" style="align-self:flex-start;margin:0" data-gel>${ui.gelesene ? 'Gelesene ausblenden' : 'Gelesene (' + alt.length + ')'}</button>` : ''}${ui.gelesene ? alt.map(mk).join('') : ''}`
        : '')
    );
  },
  leiste: () =>
    `${darfSchreiben() ? '<button class="btn ghost" style="flex:1" data-go="rundschreiben">Neue Nachricht</button>' : ''}<button class="btn ghost" style="flex:1" data-go="feedback">Neue Rückmeldung</button>`,
  bind: root => {
    root.querySelectorAll('[data-fr]').forEach(b =>
      b.addEventListener('click', () => {
        ui.fremd = b.dataset.fr === '1';
        render();
      })
    );
    root.querySelectorAll('[data-h]').forEach(b =>
      b.addEventListener('click', () => {
        const h = D.hinweise[+b.dataset.h];
        if (!h) return;
        aktion('hinweis_aktion', { typ: h.typ, id: h.id, aktion2: b.dataset.a });
        render();
      })
    );
    root.querySelectorAll('[data-hb]').forEach(b =>
      b.addEventListener('click', () => {
        const h = D.hinweise[+b.dataset.hb];
        if (h) vorschlagBearbeiten(h);
      })
    );
    const fehlen = (D.hinweise || [])
      .filter(h => h.typ === 'produktaenderung')
      .flatMap(h => [h.bild_alt, h.bild_neu])
      .filter(n => n && !IMG['bilder:' + n]);
    if (fehlen.length) bilderHolen(fehlen);
    root.querySelectorAll('[data-ok]').forEach(b =>
      b.addEventListener('click', () => {
        aktion('nachricht_gelesen', { id: b.dataset.ok });
        render();
      })
    );
    const a = root.querySelector('[data-alle]');
    if (a)
      a.addEventListener('click', () => {
        aktion('nachricht_gelesen', { id: 'alle' });
        render();
      });
    root.querySelectorAll('[data-gel]').forEach(b =>
      b.addEventListener('click', () => {
        ui.gelesene = !ui.gelesene;
        render();
      })
    );
    root.querySelectorAll('[data-nb]').forEach(b =>
      b.addEventListener('click', () =>
        tue(b, async () => {
          const r = await call({ aktion: 'nachricht_bild', id: b.dataset.nb });
          if (r.ok) {
            ui.nBild[b.dataset.nb] = 'data:' + r.mime + ';base64,' + r.data;
            render();
          }
        })
      )
    );
    root.querySelectorAll('[data-zoom]').forEach(b =>
      b.addEventListener('click', () => {
        ui.zoom = b.dataset.zoom;
        go('bild');
      })
    );
  }
};

/* ---------- Neue Nachricht: Admins an alle, Verantwortliche an ihre Leute ---------- */
P.rundschreiben = {
  form: true,
  eltern: () => (modern() && ui.lzQ && ui.lzQ.seite === 'rundschreiben' ? lzZurueck('rundschreiben') : 'hinweise'),
  verwerfen: () => {
    ui.rs = null;
  },
  titel: 'Neue Nachricht',
  open: () => {
    const z = schreibZiele();
    ui.rs = ui.rs || (z === null ? { art: 'alle', wert: '' } : { art: z[0] ? z[0].art : 'stand', wert: z[0] ? z[0].ref : '' });
    ui.rs.auswahl = ui.rs.auswahl || [];
    ui.rs.leute = null;
    rsLeuteLaden();
  },
  body: () => {
    const r = ui.rs,
      z = schreibZiele();
    const arten =
      z === null
        ? [['alle', 'Alle']].concat(GRUPPEN_L().length ? [['gruppe', GRUPPE]] : [], [
            ['rolle', 'Rolle'],
            ['markt', 'Markt'],
            ['stand', 'Stand'],
            ['personen', 'Personen']
          ])
        : [];
    const wahl =
      z !== null
        ? z.map(x => [x.art + ':' + x.ref, (x.art === 'markt' ? 'Markt ' : 'Stand ') + x.name])
        : r.art === 'rolle'
          ? ROLLEN.map(x => [x, x])
          : r.art === 'gruppe'
            ? GRUPPEN_L().map(g => [g.gruppe_id, g.name])
            : r.art === 'markt'
              ? MAERKTE().map(m => [m.markt_id, m.name])
              : r.art === 'stand'
                ? STAENDE().map(st => [st.stand_id, st.name + ' · ' + ((marktVon(st) || {}).name || '')])
                : [];
    const wert = z !== null ? r.art + ':' + r.wert : r.wert;
    if (z === null && wahl.length && !wahl.some(w => w[0] === r.wert)) r.wert = wahl[0][0];
    const leute = r.leute;
    return `${arten.length ? `<div class="field"><label>An</label><div class="seg" id="rs-a">${arten.map(([k, t]) => `<button data-art="${k}" aria-pressed="${r.art === k}">${t}</button>`).join('')}</div></div>` : ''}
      ${wahl.length ? `<div class="field">${z !== null ? '<label for="rs-w">An die Leute von</label>' : ''}<select id="rs-w" aria-label="Auswahl">${optionen(wahl, wert)}</select></div>` : ''}
      ${
        ['stand', 'markt', 'personen'].includes(r.art)
          ? `<div class="field"><label>${r.art === 'personen' ? 'Personen' : 'Nur an'} · ${r.auswahl.length ? r.auswahl.length + ' gewählt' : r.art === 'personen' ? 'niemand gewählt' : 'alle'}</label>
        <div class="leute">${leute ? leute.map(p => `<label class="check"><input type="checkbox" data-pp="${esc(p.benutzer_id)}" ${r.auswahl.includes(p.benutzer_id) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('') || '<span class="muted">Niemand</span>' : ladeHtml}</div></div>`
          : ''
      }
      <div class="field"><label for="rs-t">Betreff</label><input id="rs-t" value="${esc(r.titel || '')}"></div>
      <div class="field"><label for="rs-x">Text</label><textarea id="rs-x" class="fest" rows="6">${esc(r.text || '')}</textarea></div>
      <div class="field"><label>Foto</label><div class="imgedit">${r.bild ? `<img src="${r.bild}" alt=""><button class="mini-btn" data-rbx>Entfernen</button>` : '<span class="ph">kein Foto</span>'}<label class="mini-btn">${r.bild ? 'Anderes' : 'Foto'}<input type="file" accept="image/*" id="rs-b" hidden></label></div></div>`;
  },
  leiste: () => '<button class="btn wide" data-send>Senden</button>',
  bind: root => {
    const r = ui.rs,
      z = schreibZiele();
    const erfassen = () => {
      r.titel = val(root, '#rs-t');
      r.text = root.querySelector('#rs-x').value.trim();
      const w = root.querySelector('#rs-w');
      if (w) {
        if (z !== null) {
          const [a, ref] = w.value.split(':');
          r.art = a;
          r.wert = ref;
        } else r.wert = w.value;
      }
    };
    root.querySelectorAll('[data-art]').forEach(b =>
      b.addEventListener('click', () => {
        erfassen();
        r.art = b.dataset.art;
        r.auswahl = [];
        r.leute = null;
        render();
        rsLeuteLaden();
      })
    );
    const w = root.querySelector('#rs-w');
    if (w)
      w.addEventListener('change', () => {
        erfassen();
        r.auswahl = [];
        r.leute = null;
        render();
        rsLeuteLaden();
      });
    root.querySelectorAll('[data-pp]').forEach(c =>
      c.addEventListener('change', () => {
        const id = c.dataset.pp;
        r.auswahl = c.checked ? r.auswahl.concat(id) : r.auswahl.filter(x => x !== id);
        erfassen();
        render();
      })
    );
    root.querySelector('#rs-b').addEventListener('change', async e => {
      erfassen();
      const f = e.target.files[0];
      if (!f) return;
      try {
        r.bild = await bildVerkleinern(f, 1280, 1280, false);
      } catch (x) {
        toast('Foto nicht lesbar');
      }
      render();
    });
    const bx = root.querySelector('[data-rbx]');
    if (bx)
      bx.addEventListener('click', () => {
        erfassen();
        r.bild = null;
        render();
      });
    const b = root.querySelector('[data-send]');
    b.addEventListener('click', () =>
      tue(b, async () => {
        erfassen();
        if (!r.titel) return toast('Betreff fehlt');
        if (r.art === 'personen' && !r.auswahl.length) return toast('Personen auswählen');
        aktion('nachricht_senden', {
          titel: r.titel,
          text: r.text,
          ziel: { art: r.art, wert: r.wert },
          personen: r.auswahl,
          bild: r.bild ? r.bild.split(',')[1] : ''
        });
        ui.rs = null;
        ui.dirty = false;
        toast('Gesendet');
        go('hinweise', { zurueck: true });
      })
    );
  }
};
async function rsLeuteLaden() {
  const r = ui.rs;
  if (!r || !['stand', 'markt', 'personen'].includes(r.art)) return;
  try {
    const x = await api({ aktion: 'empfaenger', ziel: { art: r.art, wert: r.wert } });
    if (ui.rs === r) {
      r.leute = x.ok ? x.personen : [];
      if (ui.page === 'rundschreiben') render();
    }
  } catch (e) {
    r.leute = [];
  }
}

/* ---------- Meine Aufgaben (aus Checklisten) ---------- */
const ortName = c => (c.art === 'markt' ? (MAERKTE().find(m => m.markt_id === c.ref_id) || {}).name || '' : standName(c.ref_id));
P.aufgaben = {
  titel: 'Meine Aufgaben',
  body: () => {
    const l = ((D && D.checklisten) || [])
      .filter(c => c.zustaendig_id === S.user.benutzer_id)
      .sort((a, b) => a.erledigt - b.erledigt || (a.faellig || '9').localeCompare(b.faellig || '9'));
    return l.length
      ? l
          .map(
            c =>
              `<div class="card${c.erledigt ? ' gelesen' : ''}"><div class="hd"><b>${esc(c.text)}</b>${c.erledigt ? '<span class="pill ok">erledigt</span>' : c.faellig ? `<span class="pill ${c.faellig < today() ? 'st' : 'q'}">bis ${fmtDate(c.faellig)}</span>` : ''}</div><span class="muted">${esc(ortName(c))}</span></div>`
          )
          .join('')
      : listeLeer('Keine Aufgaben');
  }
};

/* ---------- Checkliste je Stand oder Markt ---------- */
function checkZiel() {
  return ui.ck || { art: 'stand', ref: S.stand_id };
}
const darfCheck = z => (z.art === 'markt' ? darfMarkt(z.ref) : darfStand(z.ref));
const zielName = z => (z.art === 'markt' ? (MAERKTE().find(m => m.markt_id === z.ref) || {}).name || '' : standName(z.ref));
P.checkliste = {
  get form() {
    return !!ui.ckForm;
  },
  eltern: () => ui.ck && ui.ck.eltern,
  titel: () => 'Aufgabenliste · ' + zielName(checkZiel()),
  open: data => {
    if (data && data.art) ui.ck = data;
    else if (!(data && data.zurueck)) ui.ck = { art: 'stand', ref: S.stand_id };
    ui.ckForm = null;
  },
  body: () => {
    const z = checkZiel(),
      darf = darfCheck(z);
    const l = ((D && D.checklisten) || [])
      .filter(c => c.art === z.art && c.ref_id === z.ref)
      .sort((a, b) => a.erledigt - b.erledigt || a.sortierung - b.sortierung);
    const offen = l.filter(c => !c.erledigt).length;
    const zeile = c =>
      ui.ckForm && ui.ckForm.punkt_id === c.punkt_id
        ? punktForm()
        : `<div class="ckrow${c.erledigt ? ' done' : ''}">
      <button class="ckbox" ${darf ? `data-haken="${esc(c.punkt_id)}"` : 'disabled'} aria-label="${c.erledigt ? 'Erledigt' : 'Offen'}: ${esc(c.text)}" aria-pressed="${c.erledigt}">${c.erledigt ? I.check : ''}</button>
      <div class="ckt"${darf ? ` data-ced="${esc(c.punkt_id)}" role="button" tabindex="0"` : ''}><b>${esc(c.text)}</b><small>${[c.zustaendig && c.zustaendig + (c.platzhalter ? ' (Platzhalter)' : ''), c.faellig && 'bis ' + fmtDate(c.faellig), c.erledigt && c.erledigt_von && '✓ ' + c.erledigt_von].filter(Boolean).map(esc).join(' · ')}</small></div></div>`;
    return `${l.length ? `<div class="prog"><span style="width:${(((l.length - offen) / l.length) * 100).toFixed(0)}%"></span></div><p class="muted" style="margin:0">${l.length - offen} von ${l.length} erledigt</p>` : ''}
      ${ui.ckForm && !ui.ckForm.punkt_id ? punktForm() : ''}
      ${l.map(zeile).join('') || listeLeer('Noch keine Aufgaben')}
      ${darf ? '' : '<p class="muted">Ändern dürfen nur die Verantwortlichen.</p>'}`;
  },
  leiste: () =>
    darfCheck(checkZiel()) && !ui.ckForm
      ? '<button class="btn" style="flex:1" data-neu>Aufgabe hinzufügen</button><button class="btn ghost sm" style="flex:none" data-go="vorlagewahl">Vorlagen</button>'
      : '',
  bind: root => {
    const z = checkZiel();
    const n = root.querySelector('[data-neu]');
    if (n)
      n.addEventListener('click', () => {
        ui.ckForm = {};
        render();
      });
    root.querySelectorAll('[data-haken]').forEach(b =>
      b.addEventListener('click', () => {
        const c = D.checklisten.find(x => x.punkt_id === b.dataset.haken);
        aktion('checkpunkt_haken', { punkt_id: c.punkt_id, erledigt: !c.erledigt });
        render();
      })
    );
    root.querySelectorAll('[data-ced]').forEach(b =>
      b.addEventListener('click', () => {
        const c = D.checklisten.find(x => x.punkt_id === b.dataset.ced);
        ui.ckForm = Object.assign({}, c, { platzhalter: c.platzhalter ? c.zustaendig : '' });
        render();
      })
    );
    const f = root.querySelector('.pform');
    if (f) bindPunktForm(f, z);
  }
};
/* Markt einer Aufgabenliste: Tage im Kalender markieren, Abstand zum Beginn */
const ckMarkt = z => (z.art === 'markt' ? z.ref : (stand(z.ref) || {}).markt_id);
const tageZwischen = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
function abstandText(datum, mid) {
  const t = marktZeiten(mid);
  if (!datum || !t.length) return '';
  const n = tageZwischen(datum, t[0].datum);
  return n > 0 ? n + (n === 1 ? ' Tag' : ' Tage') + ' vor Beginn' : t.some(x => x.datum === datum) ? 'Markttag' : n < 0 ? 'nach Beginn' : '';
}
/* Monatskalender: Markttage grün, gewählter Tag blau */
function kalHtml(monat, sel, mid) {
  const tage = new Set(marktZeiten(mid).map(z => z.datum));
  const erster = new Date(monat + '-01T12:00:00'),
    vor = (erster.getDay() + 6) % 7,
    n = new Date(erster.getFullYear(), erster.getMonth() + 1, 0).getDate();
  const zellen = [];
  for (let i = 0; i < vor; i++) zellen.push('<span></span>');
  for (let i = 1; i <= n; i++) {
    const d = monat + '-' + String(i).padStart(2, '0');
    const k = [tage.has(d) && 'markt', d === sel && 'sel', d === today() && 'heute', d < today() && 'vorbei'].filter(Boolean).join(' ');
    zellen.push(`<button type="button" class="${k}" data-kd="${d}">${i}</button>`);
  }
  return `<div class="kal"><div class="kalkopf"><button type="button" class="mini-btn" data-km="-1" aria-label="Voriger Monat">‹</button><b>${erster.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</b><button type="button" class="mini-btn" data-km="1" aria-label="Nächster Monat">›</button></div>
    <div class="kalgrid">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(t => `<small>${t}</small>`).join('')}${zellen.join('')}</div>
    <button type="button" class="mini-btn" data-kd="">Ohne Datum</button></div>`;
}
const plusMonat = (m, n) => {
  const d = new Date(m + '-15T12:00:00');
  d.setMonth(d.getMonth() + n);
  return d.toLocaleDateString('sv-SE').slice(0, 7);
};
function punktForm() {
  const d = ui.ckForm,
    pers = D.personen || [];
  const modus = d.modus || (d.platzhalter ? 'p' : 'b');
  return `<div class="card pform sform">
    <div class="field"><input id="pk-t" value="${esc(d.text || '')}" placeholder="Was ist zu tun?" aria-label="Text"></div>
    <div class="seg" id="pk-m"><button data-m="b" aria-pressed="${modus === 'b'}">Person</button><button data-m="p" aria-pressed="${modus === 'p'}">Platzhalter</button></div>
    ${
      modus === 'b'
        ? `<div class="field"><select id="pk-b" aria-label="Zuständig">${optionen([['', 'niemand']].concat(pers.map(p => [p.benutzer_id, p.name])), d.zustaendig_id || '')}</select></div>`
        : `<div class="field"><input id="pk-p" value="${esc(d.platzhalter || '')}" placeholder="Name" aria-label="Platzhalter"></div>`
    }
    <div class="field"><label>Erledigen bis</label><button type="button" class="kalfeld" data-kal aria-expanded="${!!d.kal}">${d.faellig ? `<b>${fmtDate(d.faellig)}</b> <small class="muted">${abstandText(d.faellig, ckMarkt(checkZiel()))}</small>` : '<span class="muted">ohne Datum</span>'}</button></div>
    ${d.kal ? kalHtml(d.kal, d.faellig, ckMarkt(checkZiel())) : ''}
    <div class="acts"><button class="btn ghost sm" data-x="abbr">Abbrechen</button>${d.punkt_id ? '<button class="btn ghost sm danger-t" data-x="del">Löschen</button>' : ''}<button class="btn sm" style="margin-left:auto" data-x="spe">Speichern</button></div></div>`;
}
function bindPunktForm(f, z) {
  const d = ui.ckForm;
  const erfassen = () => {
    d.text = val(f, '#pk-t');
    if (f.querySelector('#pk-b')) {
      d.zustaendig_id = val(f, '#pk-b');
      d.platzhalter = '';
    }
    if (f.querySelector('#pk-p')) {
      d.platzhalter = val(f, '#pk-p');
      d.zustaendig_id = '';
    }
  };
  f.querySelector('[data-kal]').addEventListener('click', () => {
    erfassen();
    const t = marktZeiten(ckMarkt(z));
    d.kal = d.kal ? null : (d.faellig || (t[0] && t[0].datum >= today() ? t[0].datum : today())).slice(0, 7);
    render();
  });
  f.querySelectorAll('[data-km]').forEach(b =>
    b.addEventListener('click', () => {
      erfassen();
      d.kal = plusMonat(d.kal, +b.dataset.km);
      render();
    })
  );
  f.querySelectorAll('[data-kd]').forEach(b =>
    b.addEventListener('click', () => {
      erfassen();
      d.faellig = b.dataset.kd;
      d.kal = null;
      render();
    })
  );
  f.querySelectorAll('#pk-m button').forEach(b =>
    b.addEventListener('click', () => {
      erfassen();
      d.modus = b.dataset.m;
      render();
    })
  );
  f.querySelector('[data-x="abbr"]').addEventListener('click', () => {
    ui.ckForm = null;
    render();
  });
  const del = f.querySelector('[data-x="del"]');
  if (del)
    del.addEventListener('click', () => {
      aktion('checkpunkt_loeschen', { punkt_id: d.punkt_id });
      ui.ckForm = null;
      render();
    });
  f.querySelector('[data-x="spe"]').addEventListener('click', () => {
    erfassen();
    if (!d.text) return toast('Text fehlt');
    aktion('checkpunkt_speichern', {
      punkt: {
        punkt_id: d.punkt_id || uid().replace(/-/g, '').slice(0, 10),
        art: z.art,
        ref_id: z.ref,
        text: d.text,
        zustaendig_id: d.zustaendig_id || '',
        platzhalter: d.platzhalter || '',
        faellig: d.faellig || '',
        sortierung: d.sortierung
      }
    });
    ui.ckForm = null;
    render();
  });
}

/* Vorlage in die Aufgabenliste übernehmen (Fenster über der Liste) */
OV.vorlagewahl = {
  titel: () => 'Vorlagen',
  body: () =>
    (D.vorlagen || [])
      .map(
        v =>
          `<button class="prow" data-vw="${esc(v.vorlage_id)}"><span class="pn"><b>${esc(v.name)}</b><small>${v.punkte.length} Aufgaben${v.typ === 'global' ? ' · global' : ''}</small></span></button>`
      )
      .join('') || listeLeer('Keine Vorlagen'),
  footer: () => '<button class="btn ghost wide" data-vverw>Vorlagen verwalten</button>',
  bind: root => {
    const z = checkZiel();
    root.querySelectorAll('[data-vw]').forEach(b =>
      b.addEventListener('click', () =>
        tue(b, async () => {
          const r = await call({ aktion: 'vorlage_anwenden', art: z.art, ref_id: z.ref, vorlage_id: b.dataset.vw }, true);
          if (!r.ok) return;
          toast(r.anzahl + (r.anzahl === 1 ? ' Aufgabe' : ' Aufgaben') + ' übernommen');
          ui.overlay = null;
          await sync();
          render();
        })
      )
    );
    root.querySelector('[data-vverw]').addEventListener('click', () => go('vorlagen'));
  }
};

/* ---------- Checklisten-Vorlagen ---------- */
P.vorlagen = {
  get form() {
    return !!ui.vl;
  },
  eltern: 'checkliste',
  titel: 'Vorlagen',
  open: () => {
    ui.vl = null;
  },
  body: () => {
    if (ui.vl) return vorlageForm();
    const l = D.vorlagen || [];
    const darf = v => v.eigen || (v.typ === 'global' && !!R().markt);
    const zeile = v =>
      `<button class="prow" ${darf(v) ? `data-ved="${esc(v.vorlage_id)}"` : 'disabled'}><span class="pn"><b>${esc(v.name)}</b><small>${v.punkte.length} Aufgaben${v.basis_id ? ' · erweitert ' + esc((l.find(x => x.vorlage_id === v.basis_id) || {}).name || '') : ''}</small></span></button>`;
    return `<h3 class="sub">Global</h3>${
      l
        .filter(v => v.typ === 'global')
        .map(zeile)
        .join('') || listeLeer('Keine')
    }
      <h3 class="sub">Meine</h3>${
        l
          .filter(v => v.typ !== 'global')
          .map(zeile)
          .join('') || listeLeer('Keine')
      }`;
  },
  leiste: () =>
    ui.vl
      ? ''
      : `${R().markt ? '<button class="btn ghost" data-neu="global">Neue globale</button>' : ''}<button class="btn" data-neu="individuell">Neue eigene</button>`,
  bind: root => {
    root.querySelectorAll('[data-neu]').forEach(b =>
      b.addEventListener('click', () => {
        const z = checkZiel();
        const aktuell = ((D && D.checklisten) || []).filter(c => c.art === z.art && c.ref_id === z.ref);
        const start = (marktZeiten(ckMarkt(z))[0] || {}).datum;
        ui.vl = {
          typ: b.dataset.neu,
          name: '',
          basis_id: '',
          punkte: aktuell.map(c => ({ text: c.text, tage: c.faellig && start ? String(tageZwischen(c.faellig, start)) : '' }))
        };
        render();
      })
    );
    root.querySelectorAll('[data-ved]').forEach(b =>
      b.addEventListener('click', () => {
        const v = D.vorlagen.find(x => x.vorlage_id === b.dataset.ved);
        ui.vl = JSON.parse(JSON.stringify(v));
        render();
      })
    );
    const f = root.querySelector('.vform');
    if (f) bindVorlageForm(f);
  }
};
function vorlageForm() {
  const v = ui.vl;
  return `<div class="vform"><div class="field"><label for="vl-n">Name</label><input id="vl-n" value="${esc(v.name)}"></div>
    ${v.typ !== 'global' ? `<div class="field"><label for="vl-b">Erweitert</label><select id="vl-b">${optionen([['', 'keine globale Vorlage']].concat((D.vorlagen || []).filter(x => x.typ === 'global').map(x => [x.vorlage_id, x.name])), v.basis_id)}</select></div>` : ''}
    <h3 class="sub">Aufgaben · Tage vor Beginn</h3>
    ${v.punkte.map((p, i) => `<div class="vrow"><input data-vt="${i}" value="${esc(p.text)}" aria-label="Aufgabe"><input data-vd="${i}" inputmode="numeric" value="${esc(p.tage)}" placeholder="–" aria-label="Tage vorher"><button class="del" data-vx="${i}" aria-label="entfernen">${I.trash}</button></div>`).join('')}
    <button class="mini-btn" style="margin:0;align-self:flex-start" data-vadd>+ Aufgabe</button>
    <div class="acts" style="margin-top:12px"><button class="btn ghost sm" data-x="abbr">Abbrechen</button>${v.vorlage_id ? '<button class="btn ghost sm danger-t" data-x="del">Löschen</button>' : ''}<button class="btn sm" style="margin-left:auto" data-x="spe">Speichern</button></div></div>`;
}
function bindVorlageForm(f) {
  const v = ui.vl;
  const erfassen = () => {
    v.name = val(f, '#vl-n');
    if (f.querySelector('#vl-b')) v.basis_id = val(f, '#vl-b');
    v.punkte = [...f.querySelectorAll('[data-vt]')].map((x, i) => ({ text: x.value.trim(), tage: f.querySelector(`[data-vd="${i}"]`).value.trim() }));
  };
  f.querySelector('[data-vadd]').addEventListener('click', () => {
    erfassen();
    v.punkte.push({ text: '', tage: '' });
    render();
    const l = app.querySelectorAll('[data-vt]');
    if (l.length) l[l.length - 1].focus();
  });
  f.querySelectorAll('[data-vx]').forEach(b =>
    b.addEventListener('click', () => {
      erfassen();
      v.punkte.splice(+b.dataset.vx, 1);
      render();
    })
  );
  f.querySelector('[data-x="abbr"]').addEventListener('click', () => {
    ui.vl = null;
    render();
  });
  const del = f.querySelector('[data-x="del"]');
  if (del)
    del.addEventListener('click', () =>
      tue(del, async () => {
        const r = await call({ aktion: 'vorlage_loeschen', vorlage_id: v.vorlage_id }, true);
        if (r.ok) {
          ui.vl = null;
          await sync();
          render();
        }
      })
    );
  const s = f.querySelector('[data-x="spe"]');
  s.addEventListener('click', () =>
    tue(s, async () => {
      erfassen();
      if (!v.name) return toast('Name fehlt');
      const r = await call({ aktion: 'vorlage_speichern', vorlage: Object.assign({}, v, { punkte: v.punkte.filter(p => p.text) }) }, true);
      if (r.ok) {
        ui.vl = null;
        toast('Gespeichert');
        await sync();
        render();
      }
    })
  );
}

/* ---------- Umsatz heute (Marktleitung) ---------- */
/* ---------- Auswertung eines Markts (Marktleitung, Admin): Summen, keine Bons ---------- */
const awLaden = () => laden('auswertung', { aktion: 'auswertung', markt_id: ui.aw.markt || '' });
/* Werte für „gesamt“ oder einen Tag zusammenzählen */
function awSummen(x, tag) {
  const st = {},
    pr = {},
    pf = { ein: 0, zurueck: 0 };
  (tag === 'gesamt' ? x.tage : [tag]).forEach(t => {
    const w = x.werte[t];
    if (!w) return;
    Object.entries(w.staende).forEach(([sid, v]) => {
      st[sid] = (st[sid] || 0) + v.umsatz + v.pfand;
    });
    Object.entries(w.produkte).forEach(([k, v]) => {
      // Spenden in einer Zeile, auch wenn ältere unter einer anderen Kennung stehen
      if (istSpende(v)) k = SPENDE;
      const a = (pr[k] = pr[k] || { name: v.name, menge: 0, summe: 0 });
      a.menge += v.menge;
      a.summe += v.summe;
    });
    pf.ein += w.pfand.ein;
    pf.zurueck += w.pfand.zurueck;
  });
  const produkte = Object.values(pr).sort((a, b) => b.summe - a.summe),
    umsatz = produkte.reduce((a, p) => a + p.summe, 0);
  return {
    staende: x.staende.map(s => ({ name: s.name, summe: st[s.stand_id] || 0 })).sort((a, b) => b.summe - a.summe),
    produkte,
    pfand: pf,
    umsatz,
    gesamt: umsatz + pf.ein - pf.zurueck
  };
}
P.auswertung = {
  key: 'auswertung',
  titel: 'Auswertung',
  open: () => {
    if (!kann('auswertung')) return 'profil';
    const st = stand();
    ui.aw = ui.aw || { markt: st ? st.markt_id : '', tag: 'gesamt' };
    if (L.auswertung && L.auswertung.markt && L.auswertung.markt.markt_id !== ui.aw.markt) L.auswertung = null;
    awLaden();
  },
  body: () =>
    geladen('auswertung', x => {
      const wahl = (l, t) =>
        l.length
          ? `<optgroup label="${t}">${l.map(m => `<option value="${esc(m.markt_id)}"${m.markt_id === ui.aw.markt ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</optgroup>`
          : '';
      const kopf = `<select id="aw-m" aria-label="Markt"><option value="">Markt wählen</option>${wahl(
        x.maerkte.filter(m => !m.archiviert),
        'Aktiv'
      )}${wahl(
        x.maerkte.filter(m => m.archiviert),
        'Archiviert'
      )}</select>`;
      if (!x.markt) return kopf;
      if (ui.aw.tag !== 'gesamt' && !x.tage.includes(ui.aw.tag)) ui.aw.tag = 'gesamt';
      const z = awSummen(x, ui.aw.tag),
        max = Math.max(1, ...z.staende.map(s => s.summe));
      return `${kopf}
      <div class="chips wrap">${[['gesamt', 'Gesamt']]
        .concat(x.tage.map(t => [t, fmtDate(t)]))
        .map(([k, t]) => `<button class="chip" data-awt="${k}" aria-pressed="${ui.aw.tag === k}">${t}</button>`)
        .join('')}</div>
      <div class="druck"><h2 class="nurdruck">${esc(x.markt.name)} · ${ui.aw.tag === 'gesamt' ? fmtDate(x.markt.von) + ' – ' + fmtDate(x.markt.bis) : fmtDate(ui.aw.tag)}</h2>
      <div class="stats"><div class="stat"><small>Gesamt</small><b class="num">${eur(z.gesamt)}</b></div><div class="stat"><small>Pfand</small><b class="num">${eur(z.pfand.ein - z.pfand.zurueck)}</b></div></div>
      <h3 class="sub">Stände</h3>${z.staende.map(s => `<div class="barrow"><span>${esc(s.name)}</span><span class="bv"><span style="width:${((Math.max(0, s.summe) / max) * 100).toFixed(1)}%"></span></span><b class="num">${eur(s.summe)}</b></div>`).join('')}
      <h3 class="sub">Produkte</h3>${z.produkte.length ? z.produkte.map(p => `<div class="kv"><span>${esc(p.name)} <small class="muted">${p.menge}×</small></span><b class="num">${eur(p.summe)}</b></div>`).join('') : listeLeer('Keine Verkäufe')}
      ${z.pfand.ein || z.pfand.zurueck ? `<div class="kv"><span>Pfand <small class="muted">${eur(z.pfand.ein)} ein · ${eur(z.pfand.zurueck)} zurück</small></span><b class="num">${eur(z.pfand.ein - z.pfand.zurueck)}</b></div>` : ''}</div>`;
    }),
  leiste: () =>
    L.auswertung && L.auswertung.markt
      ? '<button class="btn ghost" style="flex:1" data-csv>CSV</button><button class="btn ghost" style="flex:1" data-pdf>PDF</button>'
      : '',
  bind: root => {
    const m = root.querySelector('#aw-m');
    if (m)
      m.addEventListener('change', () => {
        ui.aw.markt = m.value;
        ui.aw.tag = 'gesamt';
        L.auswertung = Object.assign({}, L.auswertung, { markt: null });
        render();
        awLaden();
      });
    root.querySelectorAll('[data-awt]').forEach(b =>
      b.addEventListener('click', () => {
        ui.aw.tag = b.dataset.awt;
        render();
      })
    );
    const c = root.querySelector('[data-csv]');
    if (c) c.addEventListener('click', () => awCsv(L.auswertung));
    const p = root.querySelector('[data-pdf]');
    if (p)
      p.addEventListener('click', () => {
        const t = document.title;
        document.title = 'Auswertung ' + L.auswertung.markt.name;
        window.print();
        setTimeout(() => {
          document.title = t;
        }, 1000);
      });
  }
};
/* CSV: Stände je Tag, Produkte und Pfand gesamt; Semikolon und Komma für Excel */
function awCsv(x) {
  const e = c => (c / 100).toFixed(2).replace('.', ','),
    q = t => '"' + String(t).replace(/"/g, '""') + '"';
  const g = awSummen(x, 'gesamt'),
    tage = x.tage.map(t => awSummen(x, t));
  const zeilen = [[q(x.markt.name)].concat(x.tage.map(q), q('Gesamt'))];
  x.staende.forEach(s =>
    zeilen.push(
      [q(s.name)].concat(
        tage.map(z => e((z.staende.find(y => y.name === s.name) || { summe: 0 }).summe)),
        e((g.staende.find(y => y.name === s.name) || { summe: 0 }).summe)
      )
    )
  );
  zeilen.push(
    [q('Summe')].concat(
      tage.map(z => e(z.gesamt)),
      e(g.gesamt)
    ),
    []
  );
  zeilen.push([q('Produkt'), q('Menge'), q('Betrag')]);
  g.produkte.forEach(p => zeilen.push([q(p.name), p.menge, e(p.summe)]));
  zeilen.push(
    [q('Pfand eingenommen'), '', e(g.pfand.ein)],
    [q('Pfand zurückgegeben'), '', e(g.pfand.zurueck)],
    [q('Pfand Differenz'), '', e(g.pfand.ein - g.pfand.zurueck)]
  );
  const blob = new Blob(['﻿' + zeilen.map(z => z.join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'Auswertung ' + x.markt.name.replace(/[\\/:*?"<>|]/g, '') + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- Person einladen: Name, Rolle (nur eigene Rechte), Anpassen ---------- */
OV.einladen = {
  form: true,
  open: data => {
    ui.einladung = data && data.link ? data.link : null;
    ui.einRechte = { rolle: 'Helfer', rechte: null, name: '', gruppe: '' };
  },
  titel: () => 'Person einladen',
  body: () =>
    ui.einladung
      ? `<div class="card"><b>${esc(ui.einladung.name)}${ui.einladung.gruppe ? ' · ' + esc(ui.einladung.gruppe) : ''}</b><span class="muted">Link gilt 7 Tage</span><div class="linkbox">${esc(ui.einladung.url)}</div></div>`
      : `${
          kann('admin') && GRUPPEN_L().length
            ? `<div class="field"><label for="ei-g">${GRUPPE}</label><select id="ei-g">${optionen(
                GRUPPEN_L().map(g => [g.gruppe_id, g.name]),
                ui.einRechte.gruppe || S.user.gruppe_id
              )}</select></div>`
            : ''
        }
      <div class="field"><label for="ei-n">Name</label><input id="ei-n" autocapitalize="words" autocomplete="off" value="${esc(ui.einRechte.name)}"></div>
      ${kann('vergeben') ? rechteEditor('ei', ui.einRechte) : ''}`,
  footer: () =>
    ui.einladung
      ? `${ui.einladung.weitere === false ? '<button class="btn ghost" data-close>Schließen</button>' : '<button class="btn ghost" data-x="weitere">Weitere</button>'}<button class="btn" style="flex:1" data-x="kopieren">Link kopieren</button>${navigator.share ? '<button class="btn blue" data-x="teilen">Teilen</button>' : ''}`
      : `<button class="btn ghost" data-close>Abbrechen</button><button class="btn" style="flex:1" data-x="erstellen">Link erstellen</button>`,
  bind: root => {
    const x = (k, f) => {
      const b = root.querySelector(`[data-x="${k}"]`);
      if (b) b.addEventListener('click', () => f(b));
    };
    if (kann('vergeben'))
      bindRechteEditor(root, 'ei', ui.einRechte, () => {
        ui.einRechte.name = val(root, '#ei-n');
        ui.einRechte.gruppe = val(root, '#ei-g');
      });
    x('erstellen', b => {
      const name = val(root, '#ei-n').replace(/\s+/g, ' ');
      if (name.length < 2) return toast('Name fehlt');
      const gruppe_id = val(root, '#ei-g') || undefined;
      tue(b, async () => {
        const r = await call(
          { aktion: 'einladung_erstellen', name, gruppe_id, rolle: ui.einRechte.rolle, rechte: ui.einRechte.rechte || undefined },
          true
        );
        if (r.ok) {
          L.personen = null;
          ui.einladung = {
            name: r.name,
            url: location.origin + location.pathname + '?e=' + r.token,
            gruppe: gruppeName(gruppe_id || S.user.gruppe_id)
          };
          render();
        }
      });
    });
    x('weitere', () => {
      ui.einladung = null;
      ui.einRechte = { rolle: 'Helfer', rechte: null, name: '', gruppe: '' };
      render();
    });
    // Kopieren: nur der Link; Teilen: Text mit Link (iOS kopiert sonst nur den Text)
    x('kopieren', async () => {
      const u = ui.einladung.url;
      try {
        await navigator.clipboard.writeText(u);
        toast('Link kopiert');
      } catch (e) {
        const box = root.querySelector('.linkbox');
        const r = document.createRange();
        r.selectNodeContents(box);
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        toast('Link markiert · kopieren');
      }
    });
    x('teilen', async () => {
      try {
        await navigator.share({ text: 'Einladung für ' + ui.einladung.name + ' zur Kassen-App: ' + ui.einladung.url });
      } catch (e) {}
    });
  }
};

/* ---------- Bons verwalten (Stand): Storno, Korrektur, Nachtrag ---------- */
/* Liste sofort laden; sind noch Bons oder Stornos unterwegs, nach dem Abgleich noch einmal */
function standBonsLaden() {
  const tag = ui.bonsTag,
    sid = S.stand_id;
  const hol = () => {
    if (ui.page === 'standbons' && ui.bonsTag === tag && S.stand_id === sid)
      laden('standbons', { aktion: 'bons_liste', stand_id: sid, datum: tag }).then(() => {
        if (L.standbons) L.standbons._tag = tag + sid;
      });
  };
  hol();
  if (S.queue.some(q => q.typ === 'Bon' || q.typ === 'Storno')) nachAbgleich(hol);
}
/* noch nicht übertragene Bons und Stornos dieses Geräts einmischen */
function bonsMitWartend(liste) {
  const tag = ui.bonsTag,
    l = liste.slice(),
    ids = new Set(l.map(b => b.bon_id));
  S.queue
    .filter(q => q.typ === 'Bon' && q.data.stand_id === S.stand_id && !ids.has(q.data.bon_id))
    .forEach(q => {
      const d = q.data;
      if (new Date(d.zeit).toLocaleDateString('sv-SE') !== tag) return;
      l.push({
        bon_id: d.bon_id,
        zeit: d.zeit,
        summe: d.summe,
        status: d.status,
        art: d.art,
        positionen: d.positionen,
        name: S.user.name,
        wartet: true,
        pos: d.positionen.map(p => ({ produkt_id: p.produkt_id, menge: p.menge }))
      });
    });
  const st = new Map(S.queue.filter(q => q.typ === 'Storno').map(q => [q.data.bon_id, q.data.storniert_am]));
  return l
    .map(b => (st.has(b.bon_id) ? Object.assign({}, b, { status: 'storniert', storniert_von: S.user.name, storniert_am: st.get(b.bon_id) }) : b))
    .sort((a, b) => (b.zeit > a.zeit ? 1 : -1));
}
P.standbons = {
  stand: true,
  key: 'standbons',
  titel: 'Bons verwalten',
  open: () => {
    ui.bonsTag = ui.bonsTag || today();
    if (L.standbons && L.standbons._tag !== ui.bonsTag + S.stand_id) L.standbons = null;
    standBonsLaden();
  },
  body: () =>
    `<div class="formrow"><div class="field"><input type="date" id="bt" value="${esc(ui.bonsTag)}" aria-label="Tag"></div><button class="btn ghost" data-nav data-nt>${I.plus}<span>Nachtrag</span></button></div>` +
    geladen('standbons', x => {
      const bons = bonsMitWartend(x.bons),
        ok = bons.filter(b => b.status === 'ok');
      return (
        (kann('auswertung')
          ? `<div class="stats"><div class="stat"><small>Umsatz</small><b class="num">${eur(ok.reduce((a, b) => a + b.summe, 0))}</b></div><div class="stat"><small>Bons</small><b class="num">${ok.length}</b></div></div>`
          : '') +
        (bons.length
          ? bons
              .map(b =>
                bonKarte(
                  b,
                  b.status === 'ok',
                  b.name + (b.wartet ? ' · wird übertragen' : '') + (b.hinweis ? ' · ' + b.hinweis + (b.bestaetigt ? ' ✓' : '') : '')
                )
              )
              .join('')
          : listeLeer('Keine Bons'))
      );
    }),
  bind: root => {
    root.querySelector('#bt').addEventListener('change', e => {
      ui.bonsTag = e.target.value;
      L.standbons = null;
      render();
      standBonsLaden();
    });
    root.querySelector('[data-nt]').addEventListener('click', () => go('nachtrag'));
    bindConfirm(root, id => {
      const b = ((L.standbons || {}).bons || []).find(x => x.bon_id === id);
      if (b) Object.assign(b, { status: 'storniert', storniert_von: S.user.name, storniert_am: new Date().toISOString() });
      stornoEnqueue(id);
      standBonsLaden();
    });
    root.querySelectorAll('[data-bkorr]').forEach(x =>
      x.addEventListener('click', () => {
        const b = bonsMitWartend((L.standbons || {}).bons || []).find(y => y.bon_id === x.dataset.bkorr);
        if (!b) return;
        ui.korr = { bon: Object.assign({ stand_id: S.stand_id }, b), zurueck: 'standbons' };
        go('korrigieren');
      })
    );
  }
};

/* ---------- Nachtrag: Datum und Uhrzeit wählen, dann Kasse ---------- */
OV.nachtrag = {
  form: true,
  titel: () => 'Nachtrag · ' + standName(),
  body: () => {
    const n = jetzt();
    n.setMinutes(n.getMinutes() - n.getTimezoneOffset());
    return `<div class="formrow"><div class="field"><label for="nt-d">Datum</label><input type="date" id="nt-d" value="${n.toISOString().slice(0, 10)}"></div><div class="field"><label for="nt-t">Uhrzeit</label><input type="time" id="nt-t" value="${n.toISOString().slice(11, 16)}"></div></div>`;
  },
  footer: () => '<button class="btn ghost" data-close>Abbrechen</button><button class="btn" style="flex:1" data-x="weiter">Weiter zur Kasse</button>',
  bind: root =>
    root.querySelector('[data-x="weiter"]').addEventListener('click', () => {
      const d = val(root, '#nt-d'),
        t = val(root, '#nt-t');
      if (!d || !t) return;
      S.nachtrag = { zeit: new Date(d + 'T' + t).toISOString(), stand_id: S.stand_id };
      S.korrektur = null;
      S.cart = {};
      ui.overlay = null;
      home();
    })
};

/* ---------- Rückmeldung, Anzeige, Abgleich ---------- */
/* ---------- Persönlich: alles, was nur einen selbst betrifft ---------- */
P.profil = {
  titel: () => S.user.name,
  body: () => {
    const item = (k, ic, t, extra) =>
      `<button class="item" data-pz="${k}"><span class="ic">${ic}</span><span>${esc(t)}</span>${extra || ''}</button>`;
    const n = meineAufgaben().length;
    return `<p class="muted" style="margin:0">${esc(rolleText())}${S.user.gruppe_id && gruppeName(S.user.gruppe_id) ? ' · ' + esc(gruppeName(S.user.gruppe_id)) : ''}</p>
      <div class="menu">
        ${item('schichten', I.clock, 'Meine Schichten')}
        ${n ? item('aufgaben', I.list, 'Meine Aufgaben', `<span class="dbadge">${n}</span>`) : ''}
        ${meineProdukte().length ? item('~meine', I.tag, 'Meine Produkte') : ''}
        ${item('staende', I.pin, 'Stand wählen')}
      </div>
      <div class="menu">
        ${item('anzeige', I.eye, 'Anzeige')}
      </div>
      <button class="mini-btn abmelden" data-pz="~logout">Abmelden</button>`;
  },
  bind: root =>
    root.querySelectorAll('[data-pz]').forEach(b =>
      b.addEventListener('click', () => {
        const k = b.dataset.pz;
        if (k === '~meine') return produkteOeffnen('meine');
        if (k === '~logout') {
          if (!confirmLogout()) return;
          return VORSCHAU ? uebungBeenden(false) : logout();
        }
        go(k);
      })
    )
};

P.feedback = {
  form: true,
  eltern: 'hinweise',
  verwerfen: () => {
    ui.fb = null;
  },
  titel: 'Neue Rückmeldung',
  open: () => {
    ui.fb = ui.fb || { typ: 'Problem', text: '', bild: null };
  },
  body: () => {
    const f = ui.fb;
    return `<div class="field"><label>Art</label><div class="seg" id="fb-typ">${['Problem', 'Idee', 'Kommentar'].map(t => `<button data-t="${t}" aria-pressed="${f.typ === t}">${t}</button>`).join('')}</div></div>
    <div class="field"><label for="fb-text">Text</label><textarea id="fb-text" class="fest" rows="6" autocomplete="off">${esc(f.text)}</textarea></div>
    <div class="field"><label>Foto</label><div class="imgedit">${f.bild ? `<img src="${f.bild}" alt=""><button class="mini-btn" data-fbx>Entfernen</button>` : '<span class="ph">kein Foto</span>'}<label class="mini-btn">${f.bild ? 'Anderes' : 'Foto'}<input type="file" accept="image/*" id="fb-bild" hidden></label></div></div>`;
  },
  leiste: () => '<button class="btn wide" data-send>Senden</button>',
  bind: root => {
    const f = ui.fb,
      ta = root.querySelector('#fb-text');
    ta.addEventListener('input', () => {
      f.text = ta.value;
    });
    root.querySelectorAll('#fb-typ button').forEach(b =>
      b.addEventListener('click', () => {
        f.typ = b.dataset.t;
        root.querySelectorAll('#fb-typ button').forEach(x => x.setAttribute('aria-pressed', x === b));
      })
    );
    root.querySelector('#fb-bild').addEventListener('change', async e => {
      const d = e.target.files[0];
      if (!d) return;
      try {
        f.bild = await bildVerkleinern(d, 1280, 1280, false);
      } catch (x) {
        toast('Foto nicht lesbar');
      }
      render();
    });
    const x = root.querySelector('[data-fbx]');
    if (x)
      x.addEventListener('click', () => {
        f.bild = null;
        render();
      });
    root.querySelector('[data-send]').addEventListener('click', () => {
      f.text = ta.value.trim();
      if (!f.text) return toast('Text fehlt');
      enqueue('Rueckmeldung', {
        rm_id: uid(),
        zeit: jetzt().toISOString(),
        benutzer_id: S.user.benutzer_id,
        stand_id: S.stand_id || '',
        typ: f.typ,
        text: f.text,
        geraet_info: navigator.userAgent.slice(0, 120),
        bild: f.bild ? f.bild.split(',')[1] : ''
      });
      ui.fb = null;
      ui.dirty = false;
      go('hinweise');
      toast('Gesendet');
    });
  }
};
/* Anzeige: Schrift und Kacheln getrennt, mit Vorschau */
P.anzeige = {
  titel: 'Anzeige',
  body: () => {
    const p = sortimentFor(stand()).slice(0, 3);
    const muster = p.length ? p : PRODS().slice(0, 3);
    return `<div class="field"><label>Oberfläche</label><div class="seg big"><button data-ui="" aria-pressed="${!modern()}">Klassisch</button><button data-ui="modern" aria-pressed="${modern()}">Modern</button></div></div>
      <div class="field"><label>Schrift</label><div class="seg big">${[
        [1, 'Normal'],
        [2, 'Groß'],
        [3, 'Sehr groß']
      ]
        .map(([v, l]) => `<button data-sch="${v}" aria-pressed="${(S.schrift || 1) === v}">${l}</button>`)
        .join('')}</div></div>
      <div class="field"><label>Bewegung</label><div class="seg big"><button data-ruhig="0" aria-pressed="${!S.ruhig}">An</button><button data-ruhig="1" aria-pressed="${!!S.ruhig}">Aus</button></div></div>
      ${modern() && !S.ruhig ? `<div class="field"><label>Effekte</label><div class="seg big">${LZ_FX.map(([k, t]) => `<button data-lzfx="${k}" aria-pressed="${!lzAus(k)}">${t}</button>`).join('')}</div></div>` : ''}
      <div class="field"><label>Kacheln</label><div class="seg big">${[
        [1, 'Klein'],
        [2, 'Normal'],
        [3, 'Groß']
      ]
        .map(([v, l]) => `<button data-ka="${v}" aria-pressed="${(S.kachel || 2) === v}">${l}</button>`)
        .join('')}</div></div>
      <div class="vorschau"><small class="vtitel">Vorschau</small><div class="grid">${muster.map(x => `<div class="cell"><div class="tile"><span class="pic" style="background:${esc(kat(x.kategorie).farbe || '#5E6A61')}">${x.bild && imgUrl('bilder', x.bild) ? `<img src="${imgUrl('bilder', x.bild)}" alt="">` : esc(initials(x.name))}</span><span class="tx"><span class="nm">${esc(x.name)}</span><span class="pr num">${eur(preis(x))}</span></span></div></div>`).join('')}</div>
        <div class="bar"><div class="sum"><small>3 Artikel</small><b class="num">${eur(muster.reduce((a, x) => a + preis(x), 0))}</b></div><span class="btn">Kassieren</span></div></div>
      <div class="pknoepfe"><button class="btn ghost" data-rg>${I.info}<span>Rundgang</span></button>${UEBUNG ? '' : `<button class="btn ghost" data-ueb>${I.play}<span>Üben</span></button>`}</div>
      ${installMoeglich() ? '<button class="btn ghost wide" data-inst>Auf den Startbildschirm</button>' : ''}`;
  },
  bind: root => {
    root.querySelector('[data-rg]').addEventListener('click', tourStarten);
    const ue = root.querySelector('[data-ueb]');
    if (ue) ue.addEventListener('click', uebungStarten);
    root.querySelectorAll('[data-sch]').forEach(b =>
      b.addEventListener('click', () => {
        S.schrift = +b.dataset.sch;
        render();
      })
    );
    root.querySelectorAll('[data-ka]').forEach(b =>
      b.addEventListener('click', () => {
        S.kachel = +b.dataset.ka;
        render();
      })
    );
    root.querySelectorAll('[data-ui]').forEach(b =>
      b.addEventListener('click', () => {
        S.ui = b.dataset.ui || null;
        render();
      })
    );
    root.querySelectorAll('[data-lzfx]').forEach(b =>
      b.addEventListener('click', () => {
        const k = b.dataset.lzfx,
          l = S.lzAus || [];
        S.lzAus = l.includes(k) ? l.filter(x => x !== k) : l.concat(k);
        render();
      })
    );
    root.querySelectorAll('[data-ruhig]').forEach(b =>
      b.addEventListener('click', () => {
        S.ruhig = b.dataset.ruhig === '1';
        render();
      })
    );
    const i = root.querySelector('[data-inst]');
    if (i) i.addEventListener('click', () => go('install'));
  }
};
P.abgleich = {
  titel: 'Abgleich',
  body: () => `<div class="stats"><div class="stat"><small>Wartend</small><b class="num">${S.queue.length}</b></div><div class="stat"><small>Letzter Abgleich</small><b class="num" style="font-size:20px">${S.letzterAbgleich ? fmtClock(S.letzterAbgleich) : '–'}</b></div></div>
    ${S.letzterFehler ? `<p class="errlist">${esc(S.letzterFehler)}</p>` : ''}
    ${
      (S.fehlerlog || []).length
        ? `<div class="errlist"><b>Nicht übernommen</b><br>${S.fehlerlog
            .slice(-6)
            .reverse()
            .map(f => `${fmtTime(f.zeit)} · ${f.was ? esc(f.was) + ': ' : ''}${esc(f.fehler)}`)
            .join('<br>')}<br><button class="mini-btn" style="margin:6px 0 0" data-flweg>Liste leeren</button></div>`
        : ''
    }
    <p class="hint" style="margin:0">${DEMO ? 'Demo' : 'Gerät ' + esc(S.geraet_id.slice(0, 8))} · ${APP_VERSION}</p>`,
  leiste: () => '<button class="btn wide" data-sync>Jetzt abgleichen</button>',
  bind: root => {
    const b = root.querySelector('[data-sync]');
    b.addEventListener('click', () =>
      tue(b, async () => {
        await sync();
        render();
      })
    );
    const w = root.querySelector('[data-flweg]');
    if (w)
      w.addEventListener('click', () => {
        S.fehlerlog = [];
        save();
        render();
      });
  }
};
