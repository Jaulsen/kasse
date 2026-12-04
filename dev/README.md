# Entwicklung

Quellen, die nicht direkt von GitHub Pages ausgeliefert werden. Der Stand entspricht App und Schnittstelle 2.8.

| Pfad | Inhalt |
| --- | --- |
| `schnittstelle/Code.gs` | Google-Apps-Script-Schnittstelle. Wird von Hand ins Apps-Script-Projekt kopiert und neu bereitgestellt. |
| `build/base.css` | Grund-CSS. Weitere CSS-Blöcke stehen in `build.py`. |
| `build/build.py` | Erzeugt `index.html` (CSS inline), `demo-gs.js` (Code.gs für Demo/Üben) und `sw.js`. Aufruf aus dem Repo-Wurzelordner: `python3 dev/build/build.py` |
| `build/sw-vorlage.js` | Vorlage für `sw.js`. Der Cache-Name wird im Build gesetzt; bei jeder Version in `build.py` anpassen. |
| `tests/server/` | Schnittstellen-Tests in Node mit Sheets/Cache/Drive-Attrappe (`mock.js`). Aufruf: `node test28.js` |
| `tests/e2e/` | Playwright-Tests gegen `node static.js <Repo-Wurzel> 8134`. Der Demo-Modus braucht eine leere `API_URL` in `config.js`. |

Hinweise:
- Einige Servertests sind uhrzeitabhängig (zum Beispiel test24 „Zugang über bestätigte Anfrage“, Schicht 11–14 Uhr). Mit `node -r ./fixtime.js test24.js` laufen sie zur festen Uhrzeit 12:00.
- Die E2E-Tests speichern Screenshots unter `/tmp/e2e/`. Chromium- und Playwright-Pfade sind auf die Claude-Umgebung eingestellt.
