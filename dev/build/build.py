import re, os
D=os.path.dirname(os.path.abspath(__file__))
A=os.path.abspath(D+'/../..')
css=open(D+'/base.css').read()
css26 = r'''
  /* 2.6 */
  .vorz { white-space: pre-line; overflow-wrap: anywhere; }
  .card .vorz { display: block; }
  .vorschau { border: 2px solid var(--green); border-radius: 16px; padding: 22px 10px 10px; position: relative; background: var(--bg); box-shadow: 0 2px 10px rgba(0,0,0,.08); margin-top: 8px; }
  .vorschau .vtitel { position: absolute; top: -10px; left: 12px; background: var(--green); color: #fff; font-weight: 800; font-size: 12px; padding: 2px 10px; border-radius: 999px; text-transform: uppercase; letter-spacing: .05em; }
  .pknoepfe { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .pknoepfe .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 12px 8px; }
  .pknoepfe .btn svg { width: 18px; height: 18px; flex: none; }
  .codebox { display: flex; flex-direction: column; align-items: center; gap: 2px; border: 2px solid var(--green); background: var(--green-soft); border-radius: 14px; padding: 10px; }
  .codebox small { color: var(--green-dark); font-weight: 800; }
  .codebox b { font-family: var(--font-display); font-size: 40px; letter-spacing: .08em; color: var(--green-dark); }
  .formrow > .btn { align-self: end; display: inline-flex; align-items: center; gap: 6px; }
  .formrow > .btn svg { width: 18px; height: 18px; }
  .leute { display: flex; flex-direction: column; gap: 6px; max-height: 220px; overflow: auto; border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; background: var(--surface); }
  .loglist { display: flex; flex-direction: column; }
  .logz { display: flex; flex-direction: column; gap: 1px; padding: 7px 0; border-bottom: 1px solid var(--line); font-size: 14.5px; }
  .logz small { font-size: 12px; }
  .rbtn { flex: none; width: 40px; height: 40px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); display: grid; place-items: center; color: var(--blue); padding: 0; }
  .rbtn svg { width: 22px; height: 22px; }
  table.rechte { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  table.rechte th { font-size: 11px; font-weight: 800; color: var(--muted); padding: 4px 2px; text-align: center; }
  table.rechte td { padding: 6px 2px; border-bottom: 1px solid var(--line); text-align: center; color: var(--green); font-weight: 800; }
  table.rechte td:first-child { text-align: left; color: var(--ink); font-weight: 600; }
  table.rechte tr:nth-child(4n+1) td:first-child, table.rechte tr:nth-child(4n+1) td { border-top: 0; }
  /* Kasse: Suche, Service */
  .suchzeile { display: flex; gap: 8px; align-items: center; }
  .suchzeile .search { flex: 1; min-width: 0; }
  .servicebtn { flex: none; display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--line); background: var(--surface); color: var(--muted); border-radius: 999px; padding: 7px 10px; font-size: 13px; font-weight: 800; }
  .servicebtn svg { width: 16px; height: 16px; }
  .servicebtn[aria-pressed="true"] { background: #C8463D; color: #fff; border-color: transparent; }
  .gridwrap.service { background: repeating-linear-gradient(45deg, #FBE9E7 0 14px, #F6D5D1 14px 28px); }
  .gridwrap.service .tile.out { opacity: .55; filter: grayscale(.7); }
  .gridwrap.service .tile .tag { background: #C8463D; }
  .neuprod { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; margin: 0 0 10px; border: 2px dashed #C8463D; background: rgba(255,255,255,.85); color: #A0342C; border-radius: 14px; padding: 14px; font-size: 16px; font-weight: 800; }
  .neuprod svg { width: 20px; height: 20px; }
  .banner.korr { background: var(--blue-soft); color: var(--blue); display: flex; align-items: center; gap: 8px; }
  .banner.korr span, .banner.uebung span { flex: 1; }
  .banner.korr button, .banner.uebung button { border: 0; background: rgba(255,255,255,.75); color: inherit; font-weight: 800; border-radius: 8px; padding: 5px 10px; font-size: 13px; }
  .banner.uebung { background: #F28C28; color: #fff; display: flex; align-items: center; gap: 6px; font-weight: 800; }
  .banner.uebung button { background: rgba(255,255,255,.25); }
  /* Rückgeld-Fenster */
  .rgpop { position: absolute; inset: 0; z-index: 70; display: grid; place-items: center; background: rgba(23,35,26,.38); animation: fade .12s ease-out; }
  .rgkarte { min-width: 240px; background: var(--green-soft); border: 3px solid var(--green); color: var(--green-dark); border-radius: 24px; padding: 18px 28px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,.25); display: flex; flex-direction: column; gap: 2px; }
  .rgkarte small { font-weight: 800; font-size: 17px; }
  .rgkarte b { font-family: var(--font-display); font-size: 60px; font-weight: 600; line-height: 1.05; }
  .rgkarte span { font-size: 15px; font-weight: 700; opacity: .8; }
  .rgkarte.aus, .rgkarte.diff { background: var(--blue-soft); border-color: var(--blue); color: var(--blue); }
  /* Rechnung beim Bezahlen */
  .rechnung { display: grid; grid-template-columns: minmax(0, 1fr) 18px minmax(0, 1fr) 18px minmax(0, 1fr); align-items: end; gap: 4px; height: 76px; border-radius: 14px; background: var(--bg); padding: 8px 10px; }
  .rechnung:not(.voll) { grid-template-columns: 1fr; align-items: center; justify-items: center; }
  .rz { display: flex; flex-direction: column; align-items: center; min-width: 0; }
  .rz small { font-size: 12px; font-weight: 800; color: var(--muted); white-space: nowrap; }
  .rz b { font-family: var(--font-display); font-size: 24px; font-weight: 600; white-space: nowrap; }
  .rz.mitte b { font-size: 34px; }
  .rechnung .op { font-size: 22px; font-weight: 800; color: var(--muted); text-align: center; padding-bottom: 3px; }
  .rz.zurueck { color: var(--green-dark); } .rz.zurueck small { color: var(--green-dark); }
  .rz.fehlt { color: var(--danger); } .rz.fehlt small { color: var(--danger); }
  .givenrow input { flex: 1; min-width: 0; border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; font-size: 17px; background: var(--surface); color: var(--ink); }
  .givenrow .mini-btn { margin: 0; }
  /* Rundgang */
  .tour { position: absolute; inset: 0; z-index: 80; }
  .tourloch { position: absolute; border-radius: 14px; box-shadow: 0 0 0 4000px rgba(10,20,12,.62); border: 3px solid #FFD54A; pointer-events: none; transition: all .2s ease; }
  .tourloch.voll { left: 50%; top: 50%; width: 0; height: 0; border: 0; }
  .tourbox { position: absolute; left: 14px; right: 14px; background: var(--surface); border-radius: 16px; padding: 14px 16px; box-shadow: 0 8px 30px rgba(0,0,0,.3); display: flex; flex-direction: column; gap: 6px; max-width: 460px; margin: 0 auto; }
  .tourbox p { margin: 0; font-size: 16.5px; line-height: 1.35; }
  .tourbox small { color: var(--muted); font-weight: 800; }
  .tourbox b { font-family: var(--font-display); font-size: 22px; }
'''
extra = r"""
  /* 2.0 */
  .top .bellbtn { position: relative; }
  .badge { position: absolute; top: 2px; right: 0; min-width: 18px; height: 18px; border-radius: 999px; background: #E0A526; color: #17231A; font-size: 11px; font-weight: 800; display: grid; place-items: center; padding: 0 4px; }
  .rowhead { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .bell { position: relative; border: 1px solid var(--line); background: var(--surface); border-radius: 999px; width: 44px; height: 44px; display: grid; place-items: center; color: var(--ink); padding: 0; }
  .bell svg { width: 22px; height: 22px; }
  .bell span { position: absolute; top: -4px; right: -4px; min-width: 20px; height: 20px; border-radius: 999px; background: #E0A526; font-size: 12px; font-weight: 800; display: grid; place-items: center; padding: 0 5px; }
  .mgroup { display: flex; flex-direction: column; gap: 8px; }
  .mgroup h3, h3.sub { margin: 8px 0 0; font-size: 13px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); font-family: inherit; font-weight: 800; }
  .tiledel { position: absolute; right: 6px; bottom: 44px; width: 32px; height: 32px; border-radius: 999px; border: 0; background: rgba(255,255,255,.94); color: var(--danger); display: grid; place-items: center; padding: 0; box-shadow: 0 1px 3px rgba(0,0,0,.25); }
  .tiledel svg { width: 17px; height: 17px; }
  .zoomview { position: absolute; inset: 0; background: #000; display: grid; place-items: center; z-index: 60; }
  .zoomview img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .zoomview .close { position: absolute; top: 12px; right: 12px; background: rgba(255,255,255,.9); }
  .zoom { border: 0; padding: 0; background: none; width: 100%; display: block; }
  .seg.big button { padding: 14px 4px; font-size: 15px; }
  .acts { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .acts .mini-btn { margin: 0; }
  .btn.sm { padding: 8px 14px; font-size: 14px; border-radius: 10px; }
  .kv { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--line); }
  .kv span { min-width: 0; }
  .pin-in { width: 96px; border: 1px solid var(--line); border-radius: 8px; padding: 7px 9px; font-size: 15px; text-align: right; background: var(--surface); }
  .check { display: flex; gap: 8px; align-items: center; font-weight: 700; }
  .check input { width: 20px; height: 20px; accent-color: var(--green); }
  .chips.wrap { flex-wrap: wrap; overflow: visible; padding: 0; }
  .chips.plan { padding: 0; }
  .zrow { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) minmax(0, 1fr) 32px; gap: 6px; align-items: center; margin-bottom: 6px; }
  .zrow input { min-width: 0; width: 100%; border: 1px solid var(--line); border-radius: 8px; padding: 8px 3px; font-size: 13px; background: var(--surface); }
  .linkbox { background: var(--bg); border: 1px dashed var(--line); border-radius: 10px; padding: 12px; font-size: 13px; word-break: break-all; user-select: all; -webkit-user-select: all; }
  .danger-t { color: var(--danger) !important; }
  .hd.plain { border: 0; background: none; padding: 0; width: 100%; text-align: left; }
  .srow-btn { display: flex; flex-direction: column; gap: 6px; text-align: left; border: 1px solid var(--line); background: var(--bg); border-radius: 10px; padding: 8px 10px; }
  .srow-btn b, .srow-btn small { display: block; }
  .srow-btn .mini-btn { display: inline-flex; align-items: center; gap: 5px; }
  .srow-btn .mini-btn svg { width: 15px; height: 15px; }
  .srow-btn small { color: var(--muted); }
  .plist .prow .dot, .prow .dot { width: 12px; height: 12px; border-radius: 999px; flex: none; }
  .tb.neu { border: 2px solid var(--green); }
  .tb { width: auto; min-width: 84px; height: auto; min-height: 40px; padding: 6px 28px 6px 8px; word-break: break-all; }
  .scale { position: relative; height: 16px; margin-left: 38%; font-size: 11px; color: var(--muted); }
  .scale span { position: absolute; transform: translateX(-50%); }
  .srow { display: grid; grid-template-columns: 38% 1fr; gap: 4px 8px; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--line); }
  .srow .sl { min-width: 0; }
  .srow .sl b { display: block; font-size: 14px; overflow: hidden; text-overflow: ellipsis; }
  .srow .sl small { color: var(--muted); font-size: 12px; }
  .srow .acts { grid-column: 1 / -1; }
  .srow.offen .blk { opacity: .45; background-image: repeating-linear-gradient(45deg, transparent 0 6px, rgba(255,255,255,.5) 6px 12px) !important; }
  .track { position: relative; height: 22px; background: var(--bg); border-radius: 6px; }
  .track .blk { position: absolute; top: 3px; bottom: 3px; border-radius: 5px; }
  .track .now { position: absolute; top: -2px; bottom: -2px; width: 2px; background: var(--danger); }
  .sform { margin-top: 6px; }
  .pill.q { background: var(--amber-soft); color: var(--amber); }
  /* 2.1: Seiten */
  .page { flex: 1; min-height: 0; display: flex; flex-direction: column; background: var(--bg); }
  .phead { display: flex; align-items: center; gap: 6px; padding: 14px 16px 6px; }
  .phead h1 { margin: 0; font-family: var(--font-display); font-weight: 600; font-size: 24px; line-height: 1.15; flex: 1; min-width: 0; }
  .pback { width: 40px; height: 40px; margin-left: -10px; border: 0; background: none; color: var(--ink); display: grid; place-items: center; border-radius: 10px; }
  .pback svg { width: 24px; height: 24px; }
  .pbody { flex: 1; min-height: 0; overflow-y: auto; padding: 8px 16px 24px; display: flex; flex-direction: column; gap: 10px; -webkit-overflow-scrolling: touch; }
  .pbody .start { padding: 10px 4px; }
  .pbar { display: flex; gap: 10px; padding: 10px 16px calc(10px + env(safe-area-inset-bottom)); background: var(--surface); border-top: 1px solid var(--line); }
  .pbar .btn { flex: 1; }
  /* 2.1: Seitenleiste */
  .dscrim { position: absolute; inset: 60px 0 0 0; z-index: 30; background: rgba(23,35,26,.38); display: flex; justify-content: flex-end; }
  .dscrim.anim { animation: fade .15s ease-out; }
  .dscrim.anim .drawer { animation: slidein .2s ease-out; }
  .drawer { width: min(74%, 290px); height: 100%; background: var(--surface); display: flex; flex-direction: column; box-shadow: -8px 0 24px rgba(0,0,0,.18); border-top-left-radius: 16px; overflow: hidden; }
  @keyframes slidein { from { transform: translateX(40px); opacity: .6; } to { transform: none; opacity: 1; } }
  .dhead { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; padding: 12px 14px 8px; border-bottom: 1px solid var(--line); }
  .top .iconbtn.auf { background: #fff; color: var(--green); }
  .dhead b { font-family: var(--font-display); font-weight: 600; font-size: 18px; }
  .dhead small { color: var(--muted); font-weight: 700; font-size: 13px; }
  .dbody { flex: 1; overflow-y: auto; padding: 6px 6px 10px; }
  .dbody h4 { margin: 12px 6px 2px; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); font-weight: 800; }
  .ditem, .dacchead { display: flex; align-items: center; gap: 10px; width: 100%; border: 0; background: none; text-align: left; padding: 7px 6px; border-radius: 10px; font-weight: 700; font-size: 14.5px; line-height: 1.2; color: var(--ink); min-height: 42px; }
  .ditem .ic, .dacchead .ic { width: 28px; height: 28px; border-radius: 8px; background: var(--green-soft); color: var(--green); display: grid; place-items: center; flex: none; }
  .ditem .ic svg, .dacchead .ic svg { width: 16px; height: 16px; }
  .ditem.aktiv { background: var(--green-soft); }
  .ditem:active, .dacchead:active { background: var(--bg); }
  .dbadge { margin-left: auto; min-width: 22px; height: 22px; border-radius: 999px; background: #E0A526; color: var(--ink); font-size: 12px; font-weight: 800; display: grid; place-items: center; padding: 0 6px; }
  .dacc { margin-top: 6px; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
  .dacc + .dacc { margin-top: 8px; }
  .dacchead { border-radius: 0; font-family: var(--font-display); font-weight: 600; font-size: 15.5px; }
  .dacchead > svg { width: 20px; height: 20px; margin-left: auto; color: var(--muted); transition: transform .15s; flex: none; }
  .dacchead .dbadge + svg { margin-left: 8px; }
  .dacc.offen .dacchead > svg { transform: rotate(180deg); }
  .dacc.offen .dacchead { background: var(--bg); }
  .dacchead .ic { background: var(--blue-soft); color: var(--blue); }
  .dacchead.stand span small { display: block; font-family: var(--font-body, inherit); font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); font-weight: 800; }
  .dacchead.stand .ic { background: var(--green-soft); color: var(--green); }
  .daccbody { padding: 4px 6px 8px; border-top: 1px solid var(--line); }
  .daccbody .ditem { font-size: 14px; padding: 6px; min-height: 40px; }
  .daccbody { padding: 2px 4px 6px; }
  .dmarkt { margin: 8px 6px 2px; font-size: 12px; font-weight: 800; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; }
  .dzeit { display: none; }
  .dfoot { border-top: 1px solid var(--line); margin-top: 14px; padding: 6px 0 calc(8px + env(safe-area-inset-bottom)); }
  .dfoot .ditem { min-height: 38px; padding: 5px 6px; font-size: 14px; }
  .dfoot .ditem .ic { background: var(--bg); color: var(--muted); }
  .dfoot .hint { margin: 4px 8px 0; }
  .dfoot .demo { margin: 6px 0; }
  /* 2.1: Rückmeldung bei Aktionen */
  .btn.busy, .mini-btn.busy { position: relative; color: transparent !important; }
  .btn.busy::after, .mini-btn.busy::after { content: ""; position: absolute; left: 50%; top: 50%; width: 18px; height: 18px; margin: -9px 0 0 -9px; border: 3px solid rgba(255,255,255,.5); border-top-color: #fff; border-radius: 50%; animation: spin .8s linear infinite; }
  .btn.ghost.busy::after, .mini-btn.busy::after { border-color: var(--line); border-top-color: var(--green); }
  @keyframes spin { to { transform: rotate(360deg); } }
  .spin.sm { width: 12px; height: 12px; border-width: 2px; vertical-align: -1px; animation: spin .8s linear infinite; }
  .netz { position: relative; height: 40px; min-width: 40px; border: 0; border-radius: 10px; background: rgba(255,255,255,.14); color: #fff; display: grid; place-items: center; padding: 0 8px; }
  .netz svg { width: 22px; height: 22px; }
  .netz.wait { color: #FFE08A; }
  .netz.off { background: #FFE08A; color: #7A4B00; }
  .netz.busy svg { animation: puls 1s ease-in-out infinite; }
  @keyframes puls { 50% { opacity: .45; } }
  .netz .nz { position: absolute; top: 1px; right: -2px; min-width: 18px; height: 18px; border-radius: 999px; background: #FFE08A; color: #5B3B00; font-size: 11px; font-weight: 800; display: grid; place-items: center; padding: 0 4px; }
  .bellbtn.neu { background: #D7332B; }
  .bellbtn .badge { background: #fff; color: #D7332B; top: -3px; right: -3px; }
  .einlad { display: flex; gap: 8px; }
  .einlad input { flex: 1; min-width: 0; border: 1px solid var(--line); border-radius: 10px; padding: 9px 12px; font-size: 16px; background: var(--surface); }
  .leer-ok { display: grid; place-items: center; gap: 4px; padding: 50px 0; color: var(--green); font-weight: 800; }
  .leer-ok svg { width: 44px; height: 44px; }
  .leer-ok p { margin: 0; }
  .barrow { display: grid; grid-template-columns: minmax(0, 1.2fr) 1fr 36px; gap: 10px; align-items: center; font-size: 14px; }
  .barrow .bv { height: 10px; background: var(--line); border-radius: 6px; overflow: hidden; }
  .barrow .bv span { display: block; height: 100%; background: var(--green); border-radius: 6px; }
  .barrow b { text-align: right; }
  .srow { cursor: default; }
  .srow[data-sed] { cursor: pointer; }
  .srow.mein .sl b { color: var(--green); }
  .srow.sel { background: var(--green-soft); border-radius: 10px; }
  .card.sel { border-color: var(--green); }
  .card.jetzt { border-color: var(--green); background: var(--green-soft); }
  .daytabs { padding: 0; flex-wrap: nowrap; overflow-x: auto; }
  .sform { border-color: var(--green); }
  .sform .chips.wrap .chip { font-size: 14px; }
  .top { padding-left: 8px; }
  .top .logo { width: 44px; height: 44px; border: 0; padding: 3px; border-radius: 12px; background: #fff; flex: none; display: grid; place-items: center; }
  .top .logo img { width: 100%; height: 100%; object-fit: contain; }
  .schicht { display: grid; grid-template-columns: 92px 1fr auto; gap: 10px; align-items: center; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; }
  .schicht .sd b, .schicht .si b { display: block; font-size: 15px; }
  .schicht .sd span, .schicht .si span { color: var(--muted); font-size: 13.5px; }
  .schicht.jetzt { border-color: var(--green); background: var(--green-soft); }
  .schicht.offen { border-style: dashed; }
  .belegt { display: flex; flex-direction: column; gap: 2px; background: var(--bg); border-radius: 10px; padding: 8px 10px; font-size: 13.5px; }
  .belegt small { color: var(--muted); font-weight: 800; font-size: 12px; margin-bottom: 2px; }
  .dsec { margin-bottom: 4px; }
  /* 2.4 */
  .bellbtn .badge.grau { background: #C9CFC7; color: #3B463E; top: auto; bottom: -4px; right: -4px; }
  .bellbtn:not(.neu) .badge.grau { bottom: auto; top: -3px; }
  .seg.mini button { padding: 6px 10px; font-size: 12.5px; }
  .phead .seg.mini { flex: none; }
  .grauzahl { display: inline-block; min-width: 18px; border-radius: 9px; background: #C9CFC7; color: #3B463E; font-size: 11px; padding: 0 5px; margin-left: 3px; }
  .card.gelesen { opacity: .62; }
  .card.msg:not(.gelesen) { border-color: var(--blue); }
  h3.sub .mini-btn { float: right; margin-top: -4px; text-transform: none; letter-spacing: 0; }
  .vlist { display: flex; gap: 6px; flex-wrap: wrap; }
  .vlist .pill { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; padding: 4px 10px; }
  .xbtn { border: 0; background: none; padding: 0 2px; font-size: 16px; line-height: 1; color: inherit; cursor: pointer; }
  .ckrow { display: flex; gap: 10px; align-items: flex-start; padding: 9px 0; border-bottom: 1px solid var(--line); }
  .ckbox { width: 28px; height: 28px; flex: none; border-radius: 8px; border: 2px solid var(--green); background: var(--surface); color: #fff; display: grid; place-items: center; padding: 0; }
  .ckbox[aria-pressed="true"] { background: var(--green); }
  .ckbox svg { width: 16px; height: 16px; }
  .ckbox:disabled { opacity: .5; }
  .ckt { flex: 1; min-width: 0; cursor: default; }
  .ckt[data-ced] { cursor: pointer; }
  .ckt b { display: block; font-size: 15px; }
  .ckt small { color: var(--muted); font-size: 13px; }
  .ckrow.done .ckt b { text-decoration: line-through; color: var(--muted); }
  .acts select, .filterrow select { min-width: 0; flex: 1; border: 1px solid var(--line); border-radius: 10px; padding: 8px; font-size: 15px; background: var(--surface); color: var(--ink); }
  .filterrow { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .filterrow select { flex: 1 1 140px; }
  .vrow { display: grid; grid-template-columns: minmax(0, 1fr) 56px 36px; gap: 6px; align-items: center; margin-bottom: 6px; }
  .vrow input { min-width: 0; width: 100%; border: 1px solid var(--line); border-radius: 8px; padding: 8px; font-size: 15px; background: var(--surface); color: var(--ink); }
  .vrow.aufg { grid-template-columns: minmax(0, 1fr) 40px 36px; }
  .vrow.aufg .mini-btn { margin: 0; height: 36px; }
  .vrow.fest input { color: var(--muted); }
  .chip.on { background: var(--blue-soft); border-color: transparent; display: inline-flex; align-items: center; gap: 2px; }
  .addchip { display: inline-flex; gap: 4px; align-items: center; }
  .addchip input { width: 64px; border: 1px solid var(--line); border-radius: 999px; padding: 6px 10px; font-size: 15px; background: var(--surface); color: var(--ink); }
  .addchip .mini-btn { margin: 0; }
"""
css = css + extra + '\n  /* 2.5: Schrift und Kacheln getrennt */\n  #app.kachel-1 .grid { grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 8px; }\n  #app.kachel-3 .grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }\n  #app.schrift-2 .tile .nm, #app.schrift-2 .tile .pr { font-size: 16px; }\n  #app.schrift-3 .tile .nm, #app.schrift-3 .tile .pr { font-size: 19px; }\n  #app.schrift-2 :is(.phead, .pbody, .pbar, .sheet, .dbody, .dhead, .filters, .kfuss, .banner, .rgeld, .screen .start) { zoom: 1.14; }\n  #app.schrift-3 :is(.phead, .pbody, .pbar, .sheet, .dbody, .dhead, .filters, .kfuss, .banner, .rgeld, .screen .start) { zoom: 1.3; }\n  #app:is(.schrift-2, .schrift-3) .formrow { grid-template-columns: minmax(0, 1fr); }\n  #app:is(.schrift-2, .schrift-3) .zrow { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 32px; }\n  #app:is(.schrift-2, .schrift-3) .zrow [data-zd] { grid-column: 1 / -1; }\n  #app:is(.schrift-2, .schrift-3) .zrow [data-zx] { grid-row: 1; grid-column: 3; }\n  #app:is(.schrift-2, .schrift-3) .zrow [data-zd] { grid-column: 1 / 3; }\n  #app.schrift-2 .vorschau { zoom: .877; } #app.schrift-3 .vorschau { zoom: .77; }\n  textarea.fest { resize: none; }\n  .vorschau { border: 1px dashed var(--line); border-radius: 14px; padding: 10px; display: flex; flex-direction: column; gap: 10px; pointer-events: none; background: var(--bg); }\n  .vorschau .bar { padding: 8px 0 0; background: none; }\n  .vorschau .bar .btn { display: grid; place-items: center; }\n  /* Kasse: Rückgeld, letzter Bon */\n  .lastbon { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 14px; background: var(--surface); border-top: 1px solid var(--line); font-size: 14px; color: var(--muted); font-weight: 700; }\n  .lastbon .mini-btn { margin: 0; }\n  .lastbon + .bar { border-top: 0; padding-top: 4px; }\n  .banner.warn { background: #FFE08A; color: #5B3B00; }\n  .givenrow .mini-btn + .mini-btn { margin-left: 6px; }\n  /* Belegung und Abdeckung */\n  .beleg, .abdeckung { display: flex; flex-direction: column; gap: 4px; background: var(--bg); border-radius: 10px; padding: 8px 10px; }\n  .beleg > small { color: var(--muted); font-weight: 800; font-size: 12px; }\n  .beleg .scale, .abdeckung .scale { margin-left: 74px; }\n  .brow { display: grid; grid-template-columns: 70px minmax(0, 1fr); gap: 4px; align-items: center; font-size: 12.5px; }\n  .brow > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); font-weight: 700; }\n  .brow.mein > span { color: var(--green); }\n  .brow .track { height: 16px; background: transparent; }\n  .track .offenzeit { position: absolute; top: 0; bottom: 0; background: var(--surface); border: 1px solid var(--line); border-radius: 4px; }\n  .track .luecke { position: absolute; top: 2px; bottom: 2px; background: repeating-linear-gradient(45deg, #F3C5C1 0 5px, #FBE3E1 5px 10px); border-radius: 4px; }\n  .track .blk { opacity: .85; }\n  .track .blk.vor { opacity: .4; }\n  .brow .track .blk { top: 2px; bottom: 2px; }\n  .lueckentext { margin: 2px 0 0; color: var(--danger); font-weight: 700; font-size: 13px; }\n  .chip.egal { border-style: dashed; }\n  .schicht .chev { color: var(--muted); display: grid; place-items: center; }\n  .schicht .chev svg { width: 18px; height: 18px; }\n  .schicht[data-sedit] { cursor: pointer; }\n  /* Heute am Stand */\n  .hzeile { display: flex; align-items: center; gap: 8px; padding: 6px 0; border-bottom: 1px solid var(--line); }\n  .hzeile b { flex: 1; min-width: 0; font-size: 15px; }\n  .hzeile span { color: var(--muted); font-size: 13.5px; }\n  .hzeile .mini-btn { margin: 0; }\n  .hkarte { display: flex; align-items: center; gap: 10px; border: 2px solid var(--danger); background: var(--danger-soft); color: var(--danger); border-radius: 14px; padding: 10px 14px; font-weight: 800; text-align: left; }\n  .hkarte b { font-family: var(--font-display); font-size: 26px; }\n  .hkarte span { flex: 1; }\n  .hkarte svg { width: 20px; height: 20px; transform: rotate(180deg); }\n  /* Ampel */\n  .ampel { display: flex; gap: 5px; flex-wrap: wrap; }\n  .apill { font-size: 12px; font-weight: 800; border-radius: 999px; padding: 2px 8px; }\n  .apill.gr { background: var(--green-soft); color: var(--green-dark); }\n  .apill.ge { background: var(--amber-soft); color: var(--amber); }\n  .apill.ro { background: var(--danger-soft); color: var(--danger); }\n  .adot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; vertical-align: 1px; background: var(--line); }\n  .adot.gr { background: var(--green); } .adot.ge { background: #E0A526; } .adot.ro { background: var(--danger); }\n  /* Seitenleiste */\n  .dnicht { margin: 4px 6px 6px; padding: 8px 10px; border-radius: 10px; background: var(--amber-soft); color: var(--amber); font-weight: 800; font-size: 13.5px; }\n  .gwahl { display: flex; flex-direction: column; gap: 10px; }\n  .install { display: flex; gap: 14px; align-items: center; }\n  .install img { width: 56px; height: 56px; border-radius: 14px; }\n  .install ol { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; font-size: 17px; }\n  .install svg { width: 18px; height: 18px; vertical-align: -3px; }\n  .rmfoto { max-width: 100%; max-height: 240px; border-radius: 10px; display: block; }\n  .ok-t { color: var(--green); font-weight: 800; }\n  .vblock { display: flex; flex-direction: column; gap: 10px; }\n  .gtag.ohne { background: var(--amber-soft); color: var(--amber); }\n  .gtag { display: inline-block; font-size: 11.5px; font-weight: 800; border-radius: 6px; padding: 1px 6px; background: var(--blue-soft); color: var(--blue); vertical-align: 2px; }\n  /* Tablet: Menü links fest */\n  #app.dock { max-width: 1280px; padding-left: 288px; }\n  #app.dock .drawer.docked { position: absolute; left: 0; top: 0; bottom: 0; width: 288px; border-radius: 0; box-shadow: none; border-right: 1px solid var(--line); z-index: 5; }\n  #app.dock .grid { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); }\n  #app.dock.kachel-1 .grid { grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); }\n  #app.dock.kachel-3 .grid { grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); }\n  #app.dock .sheet { max-width: 640px; margin: 0 auto; border-radius: 20px 20px 0 0; }\n  #app.dock .scrim { justify-content: center; }\n'
css = css + css26 + r'''
  /* 2.8 Abschnitt 2–4 */
  .crop { position: relative; width: 100%; overflow: hidden; background: #111; border-radius: 12px; touch-action: none; cursor: grab; }
  .crop img { position: absolute; left: 0; top: 0; max-width: none; user-select: none; -webkit-user-drag: none; transform-origin: 0 0; }
  #crop-z { width: 100%; margin-top: 12px; accent-color: var(--green); }
  .vergleich { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .vergleich > div { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
  .vergleich small { font-size: 11px; font-weight: 800; color: var(--muted); }
  .vergleich img, .vergleich .ph { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 8px; background: var(--bg); display: grid; place-items: center; font-size: 12px; color: var(--muted); }
  .vergleich .pfeil { font-size: 20px; color: var(--muted); }
  .vergleich .vpreis { flex-basis: 100%; flex-direction: row; justify-content: space-between; align-items: center; }
  .acts .btn svg { width: 16px; height: 16px; vertical-align: -3px; margin-right: 4px; }
  .barrow { display: grid; grid-template-columns: minmax(0, 38%) 1fr auto; gap: 8px; align-items: center; padding: 5px 0; font-size: 14.5px; }
  .barrow > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bv { height: 12px; background: var(--bg); border-radius: 6px; overflow: hidden; }
  .bv span { display: block; height: 100%; background: var(--green); border-radius: 6px; }
  #aw-m { width: 100%; border: 1px solid var(--line); border-radius: 10px; padding: 10px; font-size: 16px; background: var(--surface); color: var(--ink); }
  .nurdruck { display: none; }
  .druck { display: flex; flex-direction: column; gap: 8px; }
  @media print {
    .top, .drawer, .pbar, .phead, #aw-m, .chips, .banner, .frleiste, .toast { display: none !important; }
    .nurdruck { display: block; margin: 0 0 8px; font-size: 20px; }
    #app, .page, .pbody { height: auto !important; overflow: visible !important; max-width: none; }
    .bv span { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
  /* kleine Bewegungen */
  .page.rein { animation: rein .18s ease-out; }
  @keyframes rein { from { opacity: 0; transform: translateX(14px); } }
  .tile { transition: transform .08s ease-out; }
  .tile:active { transform: scale(.96); }
  .bar .sum b.hupf { animation: hupf .25s ease-out; display: inline-block; }
  @keyframes hupf { 40% { transform: scale(1.12); } }
  .rgkarte { animation: pop .18s ease-out; }
  @keyframes pop { from { transform: scale(.85); opacity: 0; } }
  .skelett { display: flex; flex-direction: column; gap: 10px; }
  .skelett span { height: 54px; border-radius: 14px; background: linear-gradient(90deg, var(--line) 25%, #F4F6F2 50%, var(--line) 75%); background-size: 200% 100%; animation: schimmer 1.2s linear infinite; opacity: .7; }
  .skelett span:nth-child(2) { height: 40px; width: 85%; } .skelett span:nth-child(3) { height: 40px; width: 65%; }
  @keyframes schimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
  #app.ruhig *, #app.ruhig *::before, #app.ruhig *::after { animation: none !important; transition: none !important; }
  @media (prefers-reduced-motion: reduce) { #app * { animation-duration: .01ms !important; transition-duration: .01ms !important; } }

  /* 2.8 */
  .search { position: relative; }
  .search .qx { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); width: 36px; height: 36px; border: 0; border-radius: 999px; background: var(--bg); color: var(--ink); display: grid; place-items: center; padding: 0; }
  .search .qx svg { width: 20px; height: 20px; }
  .search input[type=search]::-webkit-search-cancel-button { -webkit-appearance: none; display: none; }
  .search input { padding-right: 44px; }
  .sortiment { display: flex; flex-direction: column; gap: 4px; }
  .sortiment small { margin-top: 6px; font-weight: 800; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; }
  .sorti { display: flex; justify-content: space-between; align-items: center; gap: 10px; border: 1px solid var(--line); background: var(--surface); border-radius: 10px; padding: 8px 12px; font-size: 15px; text-align: left; color: var(--ink); }
  .sorti.aus span:first-child { color: var(--muted); text-decoration: line-through; }
  .schalter { width: 40px; height: 24px; border-radius: 999px; background: var(--line); position: relative; flex: none; transition: background .15s; }
  .schalter::after { content: ''; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: transform .15s; box-shadow: 0 1px 2px rgba(0,0,0,.3); }
  .sorti[aria-pressed="true"] .schalter { background: var(--green); }
  .sorti[aria-pressed="true"] .schalter::after { transform: translateX(16px); }
  .fritteuse.n1 { grid-template-columns: 1fr; } .fritteuse.n2 { grid-template-columns: 1fr 1fr; } .fritteuse.n3 { grid-template-columns: 1fr 1fr 1fr; gap: 8px; padding: 10px 8px 14px; }
  .fritteuse.n3 .frkorb b { font-size: 30px; } .fritteuse.n3 .frkorb .frname { font-size: 14px; }
  .fritteuse.n1 .frkorb { aspect-ratio: 16 / 9; }
  .frkorb .frzul { font-size: 11.5px; color: #DDE3DC; min-height: 15px; }
  .frpm { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; width: 100%; }
  .frpm button { border: 0; border-radius: 8px; background: #5C6A60; color: #fff; font-weight: 800; font-size: 13px; padding: 7px 0; }
  .frpm button:disabled { opacity: .35; }
  .frzaehler { display: grid; grid-template-columns: 36px 1fr 36px; align-items: center; width: 100%; background: #fff; border-radius: 10px; overflow: hidden; }
  .frzaehler button { border: 0; background: none; font-size: 22px; font-weight: 800; height: 42px; color: #17231A; }
  .frzaehler span { display: flex; flex-direction: column; align-items: center; line-height: 1.05; }
  .frzaehler b { font-size: 20px; } .frzaehler small { font-size: 10.5px; color: #5F6B62; }
  .stepper { display: flex; align-items: center; gap: 14px; }
  .stepper button { width: 44px; height: 44px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface); font-size: 22px; font-weight: 800; color: var(--ink); }
  .stepper button:disabled { opacity: .35; }
  .stepper b { font-size: 22px; min-width: 24px; text-align: center; }
  .frrow { display: grid; grid-template-columns: minmax(0, 1fr) 90px; gap: 8px; }
  .frrow input { min-width: 0; border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; font-size: 16px; background: var(--surface); color: var(--ink); }
  .frzeitbtn { border: 2px solid var(--blue); color: var(--blue); background: var(--surface); border-radius: 10px; font-size: 18px; font-weight: 800; }
  .zeitrad { position: relative; display: grid; grid-template-columns: 1fr 1fr; column-gap: 12px; }
  .zeitrad > small { text-align: center; font-weight: 800; color: var(--muted); font-size: 12px; }
  .zrcol { height: 220px; overflow-y: scroll; scroll-snap-type: y mandatory; scrollbar-width: none; -webkit-mask-image: linear-gradient(transparent, #000 35%, #000 65%, transparent); mask-image: linear-gradient(transparent, #000 35%, #000 65%, transparent); }
  .zrcol::-webkit-scrollbar { display: none; }
  .zrz { height: 44px; display: grid; place-items: center; font-size: 26px; font-weight: 700; scroll-snap-align: center; font-variant-numeric: tabular-nums; }
  .zrmarke { position: absolute; left: 0; right: 0; top: calc(18px + 88px); height: 44px; border-top: 2px solid var(--blue); border-bottom: 2px solid var(--blue); pointer-events: none; }

  /* 2.7.1 Fritteuse */
  .fritteuse { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #3B463E; border-radius: 18px; padding: 14px 12px 18px; box-shadow: inset 0 -6px 0 #2A332D; }
  .frkorb-wrap { display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .frkorb { width: 100%; aspect-ratio: 3 / 4; border: 4px solid #6E7C72; border-radius: 14px; background: repeating-linear-gradient(0deg, #5C6A60 0 10px, #56645A 10px 12px); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 8px; }
  .frkorb .frname { font-weight: 800; font-size: 16px; text-align: center; }
  .frkorb b { font-family: var(--font-display); font-size: 40px; font-weight: 600; }
  .frkorb.lauf { border-color: #E0A526; }
  .frkorb.fertig, .frl.fertig { animation: frblink 1s steps(2, start) infinite; }
  .frkorb.fertig { border-color: #E24B4A; }
  @keyframes frblink { 0% { background: #C8463D; } 50% { background: #7A2A28; } }
  .frzul { color: #DDE3DC; font-size: 13px; min-height: 18px; }
  .frleiste { display: flex; gap: 6px; padding: 6px 10px; background: #3B463E; }
  .frl { flex: 1; min-width: 0; display: flex; justify-content: space-between; align-items: center; gap: 6px; border: 0; border-radius: 8px; padding: 6px 10px; background: #5C6A60; color: #fff; font-weight: 700; font-size: 14px; }
  .frl span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .frl b { font-variant-numeric: tabular-nums; }
'''
html = f"""<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#1F6E24">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Kasse">
<title>Weihnachtsmarkt-Kasse</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito+Sans:wght@400;600;700;800&display=swap">
<style>{css}</style>
</head>
<body>
<div id="app" aria-live="polite"><p class="empty">Kasse wird geladen …</p></div>
<script src="config.js"></script>
<script>if (!(window.KASSE_CONFIG && window.KASSE_CONFIG.API_URL) || /[?&]uebung=1/.test(location.search)) document.write('<script src="demo-daten.js"><\\/script><script src="demo-server.js"><\\/script><script src="demo-gs.js"><\\/script>');</script>
<script src="app.js"></script>
<script src="seiten.js"></script>
<script src="verwaltung.js"></script>
<script src="fritteuse.js"></script>
</body>
</html>
"""
open(A+'/index.html','w').write(html)
gs=open(A+'/dev/schnittstelle/Code.gs').read()
open(A+'/demo-gs.js','w').write('/* Code.gs der Schnittstelle, für den Demo-Modus im Browser */\nwindow.__GS = (function () {\n' + gs + '\nreturn { doGet: doGet, doPost: doPost, cache_: cache_ };\n})();\n')
sw=open(D+'/sw-vorlage.js').read()
sw=sw.replace("kasse-v1.2","kasse-v2.8").replace("Promise.race([fetch(req),","Promise.race([fetch(eigen ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : req),").replace("['./', 'index.html', 'app.js', 'config.js', 'demo-daten.js',","['./', 'index.html', 'app.js', 'seiten.js', 'verwaltung.js', 'fritteuse.js', 'config.js', 'demo-daten.js', 'demo-server.js', 'demo-gs.js',")
open(A+'/sw.js','w').write(sw)
print('ok')
