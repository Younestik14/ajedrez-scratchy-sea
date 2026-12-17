# Icono del juego: caballo pixel 3D (assets/pieces/pixel3d/wN.svg) sobre casillas Nuclear con marco biselado.
# Salida: build/icon.png (512px, lo usa electron-builder para el .exe) y build/icon.svg (subido a Figma).
import re, os
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..')
N = 32
g = [[('#b5c296' if (x // 16 + y // 16) % 2 == 0 else '#2a3324') for x in range(N)] for y in range(N)]
for y in range(N):                          # viñeta suave para dar profundidad
    for x in range(N):
        if (x - 15.5) ** 2 + (y - 15.5) ** 2 > 15.5 ** 2:
            c = g[y][x]; g[y][x] = '#8e9a73' if c == '#b5c296' else '#1d2419'
svg = open(os.path.join(R, 'assets/pieces/pixel3d/wN.svg')).read()
for fill, op, d in re.findall(r'<path fill="(#[0-9a-f]{6})"(?: fill-opacity="([\d.]+)")? d="([^"]+)"', svg):
    for x, y, l in re.findall(r'M(\d+) (\d+)h(\d+)', d):
        for k in range(int(l)):
            X, Y = int(x) + k, int(y)
            if op:  # sombra semitransparente mezclada con el fondo
                a = float(op); b = g[Y][X]
                g[Y][X] = '#%02x%02x%02x' % tuple(round(int(b[i:i + 2], 16) * (1 - a)) for i in (1, 3, 5))
            else: g[Y][X] = fill
for i, (lt, dk) in enumerate((('#b9dc5c', '#3b4d1a'), ('#8fb339', '#5f7a2a'))):
    for k in range(i, N - i):
        g[i][k] = lt; g[k][i] = lt; g[N - 1 - i][k] = dk; g[k][N - 1 - i] = dk
S = 16
im = Image.new('RGBA', (N * S, N * S))
for y in range(N):
    for x in range(N):
        im.paste(tuple(int(g[y][x][i:i + 2], 16) for i in (1, 3, 5)) + (255,), (x * S, y * S, x * S + S, y * S + S))
im.save(os.path.join(R, 'build/icon.png'))
paths = {}
for y in range(N):
    for x in range(N): paths.setdefault(g[y][x], []).append(f'M{x} {y}h1v1h-1z')
open(os.path.join(R, 'build/icon.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}" width="512" height="512" shape-rendering="crispEdges">' + ''.join(f'<path fill="{c}" d="{"".join(p)}"/>' for c, p in paths.items()) + '</svg>')
print('ok')
