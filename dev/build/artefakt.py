"""Bündelt neu/ für ein Artefakt: Skripte inline, Fotos und Icons als eigene Dateien (Ziel: /home/claude/artefakt)."""
import os, re, shutil
A = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../..')
Z = '/home/claude/artefakt'
h = open(A + '/neu/index.html').read()
h = re.sub(r'<link rel="manifest"[^>]*>\n?', '', h)
def inline(m):
    return '<script>\n' + open(A + '/neu/' + m.group(1)).read().replace('</script', '<\\/script') + '\n</script>'
h = re.sub(r"<script>if \(!\(window\.KASSE_CONFIG.*?</script>", lambda m: ''.join('<script src="%s"></script>' % f for f in ('demo-daten.js', 'demo-server.js', 'demo-gs.js')), h, flags=re.S)
h = re.sub(r'<script src="([^"]+)"></script>', inline, h)
shutil.rmtree(Z, ignore_errors=True)
os.makedirs(Z)
open(Z + '/index.html', 'w').write(h)
shutil.copytree(A + '/neu/szenen', Z + '/szenen')
for f in ('icon-192.png', 'icon-512.png', 'logo.png'):
    shutil.copy(A + '/neu/' + f, Z + '/' + f)
print('artefakt:', len(h) // 1024, 'KB index.html')
