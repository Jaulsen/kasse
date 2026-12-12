#!/usr/bin/env python3
"""Neues Teil für die Werkstatt aus einem Bild der Bild-KI ausschneiden.

Aufruf:
  python3 werkstatt_teil.py <grundbild.png> <bild_mit_teil.png> <id> [--name "Name"] [--art teil|zubehoer]
                            [--fuer helfer_maennlich] [--ebene vor|hinter] [--katalog ../werkstatt/katalog.json]

Beide Bilder müssen gleich groß und außerhalb des neuen Teils pixelgleich sein.
Grundbild ist bei Gegenständen im Raum werkstatt.png, bei Figurzubehör das passende figur_<rolle>_<g>.png.
Ergebnis: <id>.webp (bzw. <id>_<fuer>.webp) neben dem Katalog, Eintrag in katalog.json unter "teile".
"""
import argparse, json, os
import cv2
import numpy as np

p = argparse.ArgumentParser()
p.add_argument('grund'); p.add_argument('neu'); p.add_argument('id')
p.add_argument('--name'); p.add_argument('--art', default='teil', choices=['teil', 'zubehoer'])
p.add_argument('--fuer', help='nur Zubehör: Figur, z. B. helfer_maennlich')
p.add_argument('--ebene', default='vor', choices=['vor', 'hinter'])
p.add_argument('--schwelle', type=int, default=14)
p.add_argument('--katalog', default=os.path.join(os.path.dirname(__file__), '..', '..', 'szenen', 'werkstatt', 'katalog.json'))
a = p.parse_args()

g, n = cv2.imread(a.grund), cv2.imread(a.neu)
if g is None or n is None or g.shape != n.shape:
    raise SystemExit('Bilder fehlen oder sind verschieden groß.')
H, W = g.shape[:2]
d = np.abs(g.astype(np.int16) - n.astype(np.int16)).max(2)
m = (d > a.schwelle).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
m = cv2.dilate(m, np.ones((9, 9), np.uint8))
if not m.any():
    raise SystemExit('Kein Unterschied gefunden.')
alpha = cv2.GaussianBlur(m * 255, (9, 9), 0)
ys, xs = np.where(alpha > 3)
x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
datei = a.id + (('_' + a.fuer) if a.fuer else '') + '.webp'
ordner = os.path.dirname(os.path.abspath(a.katalog))
cv2.imwrite(os.path.join(ordner, datei), np.dstack([n, alpha])[y0:y1, x0:x1], [cv2.IMWRITE_WEBP_QUALITY, 82])
pos = [round(x0 / W * 100, 3), round(y0 / H * 100, 3), round((x1 - x0) / W * 100, 3), round((y1 - y0) / H * 100, 3)]

kat = json.load(open(a.katalog, encoding='utf-8'))
teile = kat.setdefault('teile', [])
t = next((t for t in teile if t['id'] == a.id), None)
if not t:
    t = {'id': a.id, 'name': a.name or a.id, 'art': a.art, 'ebene': a.ebene}
    teile.append(t)
if a.name:
    t['name'] = a.name
if a.art == 'zubehoer':
    if not a.fuer:
        raise SystemExit('Für Zubehör bitte --fuer <rolle>_<maennlich|weiblich> angeben.')
    t.setdefault('bilder', {})[a.fuer] = {'bild': datei, 'pos': pos}
else:
    t['bild'], t['pos'] = datei, pos
json.dump(kat, open(a.katalog, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(datei, pos)
