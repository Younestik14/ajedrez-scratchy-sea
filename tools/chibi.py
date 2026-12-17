# Generador de los personajes CHIBI de Scratchy SEA en pixel art HD (64x64) con relieve 3D.
# Cada personaje = capas de formas (material por píxel) -> sombreado por mapa de alturas con luz arriba-izquierda
# -> detalles planos (ojos, nariz, gafas) -> contorno, sombra y marco biselado verde nuclear.
# Salida: assets/characters/chibi/<id>.svg (+ vista previa PNG si se pasa una ruta). Se sube a Figma tal cual.
import colorsys, os, sys

N = 64
OUT = '#060705'; GL = '#b9dc5c'; G = '#8fb339'; GD = '#5f7a2a'; GDD = '#3b4d1a'


def hx(c): return tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))
def tohex(r, g, b): return '#%02x%02x%02x' % tuple(max(0, min(255, round(v * 255))) for v in (r, g, b))
def mix(a, b, t): A, B = hx(a), hx(b); return tohex(*(A[i] * (1 - t) + B[i] * t for i in range(3)))


def tones(base):
    """5 tonos (sombra profunda -> brillo) con ligero giro de tono, estilo pixel art."""
    h, s, v = colorsys.rgb_to_hsv(*hx(base))
    out = []
    for k, (dv, ds, dh) in enumerate([(-.38, .12, -.03), (-.2, .06, -.015), (0, 0, 0), (.12, -.08, .012), (.22, -.16, .025)]):
        out.append(tohex(*colorsys.hsv_to_rgb((h + dh) % 1, max(0, min(1, s + ds)), max(0, min(1, v + dv if dv < 0 else v + (1 - v) * dv * 2)))))
    return out


class Sprite:
    def __init__(s, mats):
        s.mats = mats; s.M = [[None] * N for _ in range(N)]; s.D = {}

    def put(s, x, y, m):
        if 2 <= x < N - 2 and 2 <= y < N - 2: s.M[y][x] = m

    def ell(s, cx, cy, rx, ry, m, cond=None):
        for y in range(N):
            for x in range(N):
                if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1 and (cond is None or cond(x, y)): s.put(x, y, m)

    def rect(s, x0, y0, x1, y1, m):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.put(x, y, m)

    def tri(s, a, b, c, m):
        def side(p, q, x, y): return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])
        for y in range(N):
            for x in range(N):
                d = [side(a, b, x + .5, y + .5), side(b, c, x + .5, y + .5), side(c, a, x + .5, y + .5)]
                if all(v >= 0 for v in d) or all(v <= 0 for v in d): s.put(x, y, m)

    def dot(s, x, y, c): s.D[(x, y)] = c

    def dots(s, pts, c):
        for p in pts: s.dot(*p, c)


# ---------- partes comunes ----------
def body(sp, shirt='shirt', hand='fur'):
    sp.ell(32, 65, 17, 16, shirt)                       # torso pequeño y redondo (chibi)
    sp.ell(17, 59, 5, 5.5, shirt); sp.ell(47, 59, 5, 5.5, shirt)   # hombros
    sp.ell(15, 63, 3.5, 2.5, hand); sp.ell(49, 63, 3.5, 2.5, hand)  # manitas


def head(sp, m='fur', cy=29, rx=19, ry=17): sp.ell(32, cy, rx, ry, m)


def eyes(sp, y=30, dx=7, lid=False):
    for ex in (32 - dx, 32 + dx):
        for yy in range(y - 3, y + 3):
            for xx in range(ex - 2, ex + 3):
                if ((xx + .5 - ex - .5) / 2.6) ** 2 + ((yy + .5 - y) / 3.3) ** 2 <= 1 and not (lid and yy < y - 1): sp.dot(xx, yy, '#0b0c0a')
        if not lid: sp.dot(ex - 1, y - 2, '#ffffff'); sp.dot(ex, y - 2, '#ffffff'); sp.dot(ex - 1, y - 1, '#ffffff')
        sp.dot(ex + 1, y + 1, GL)                         # brillo verde nuclear


def blush(sp, base, y=35, dx=12):
    c = mix(base, '#ff6f7a', .45)
    for ex in (32 - dx, 32 + dx): sp.dots([(ex - 1, y), (ex, y), (ex + 1, y)], c)


def smile(sp, y=39, w=2, c='#2a1410'):
    sp.dots([(32 - w - 1, y - 1), (32 + w + 1, y - 1)] + [(x, y) for x in range(32 - w, 32 + w + 1)], c)


def glasses(sp, y=30, dx=7, c='#14161a'):
    for ex in (32 - dx, 32 + dx):
        for x in range(ex - 4, ex + 5): sp.dot(x, y - 4, c); sp.dot(x, y + 4, c)
        for yy in range(y - 4, y + 5): sp.dot(ex - 4, yy, c); sp.dot(ex + 4, yy, c)
    sp.dots([(29, y - 2), (30, y - 2), (31, y - 2), (32, y - 2), (33, y - 2), (34, y - 2), (35, y - 2)], c)
    for ex in (32 - dx, 32 + dx): sp.dot(ex - 3, y - 3, '#e3ebd3')   # reflejo del cristal


def hardhat(sp):
    sp.ell(32, 17, 18, 12, 'hat', lambda x, y: y <= 17)
    sp.rect(11, 16, 52, 18, 'hat')
    sp.rect(30, 6, 33, 16, 'hatrib')
    sp.dots([(x, y) for x in range(38, 43) for y in range(10, 13)], '#e07a22')  # pegatina de la obra


def vest(sp, stripe='#d9dcd2'):
    sp.ell(32, 65, 17, 16, 'vest', lambda x, y: abs(x - 31.5) > 5)
    sp.ell(17, 59, 5, 5.5, 'vest')
    sp.ell(47, 59, 5, 5.5, 'vest')
    for x in range(13, 52):
        if abs(x - 31.5) > 5: sp.dot(x, 56, stripe); sp.dot(x, 57, stripe)


# ---------- personajes ----------
def dani():
    sp = Sprite({'fur': '#e99b9a', 'ear': '#d4787c', 'snout': '#f2a7ae', 'beard': '#5c3a24', 'hat': '#eef0ea', 'hatrib': '#d9dcd3', 'shirt': '#d9c467', 'vest': '#f2741f'})
    body(sp); vest(sp)
    sp.ell(13, 27, 6, 4.5, 'ear'); sp.ell(51, 27, 6, 4.5, 'ear')
    head(sp)
    sp.ell(32, 41, 15, 8, 'beard', lambda x, y: y >= 37)
    sp.ell(32, 35, 6.5, 4.5, 'snout')
    hardhat(sp); eyes(sp, 29); blush(sp, '#e99b9a', 34, 13)
    sp.dots([(30, 35), (30, 36), (34, 35), (34, 36)], '#8a3b44')
    smile(sp, 41, 2, '#2a140c')
    return sp


def antonio():
    sp = Sprite({'hair': '#3b2618', 'fur': '#8b725c', 'face': '#dbc8a6', 'patch': '#5a3e2a', 'shirt': '#c8352e', 'shirtd': '#a82a24'})
    sp.ell(32, 33, 24, 25, 'hair', lambda x, y: y < 54)       # melena larga por detrás
    body(sp)
    sp.ell(32, 60, 6, 3, 'shirtd', lambda x, y: y >= 59)      # estampado de la camiseta
    head(sp, 'fur', 30, 18, 17)
    sp.ell(32, 32, 14, 11, 'face')
    sp.ell(24, 30, 6, 3.6, 'patch'); sp.ell(40, 30, 6, 3.6, 'patch')
    sp.ell(32, 15, 19, 8, 'hair', lambda x, y: y < 19 or (x < 20 or x > 44) and y < 24)  # flequillo
    eyes(sp, 30, 8, lid=True)
    sp.ell(32, 35, 3, 2, 'patch')
    sp.dots([(31, 34), (32, 34)], '#2a1a10')
    smile(sp, 39, 3, '#3b2618')
    return sp


def pedro():
    sp = Sprite({'fur': '#e7e7df', 'stripe': '#1f2024', 'hair': '#141418', 'ear': '#5a5a60', 'shirt': '#1c1e24', 'print': '#5d8ec7'})
    body(sp, 'shirt', 'stripe')
    sp.ell(35, 60, 5, 2.5, 'print')
    sp.ell(15, 20, 4.5, 4.5, 'ear'); sp.ell(49, 20, 4.5, 4.5, 'ear')
    head(sp)
    sp.ell(24, 25, 4.5, 13, 'stripe', lambda x, y: y < 36); sp.ell(40, 25, 4.5, 13, 'stripe', lambda x, y: y < 36)
    sp.ell(32, 13, 13, 6, 'hair'); sp.ell(25, 12, 6, 4, 'hair'); sp.ell(39, 11, 7, 4, 'hair')
    eyes(sp, 30, 8); glasses(sp, 30, 8)
    sp.ell(32, 38, 3, 2, 'stripe')
    smile(sp, 42, 2, '#2a2a2e')
    return sp


def roberto():
    sp = Sprite({'fur': '#c47b3e', 'white': '#f3eee6', 'hat': '#eef0ea', 'hatrib': '#d9dcd3', 'shirt': '#1d1d1f', 'vest': '#d9f23a'})
    body(sp, 'shirt', 'white'); vest(sp, '#b9bdb5')
    sp.ell(15, 25, 4.5, 3.5, 'fur'); sp.ell(49, 25, 4.5, 3.5, 'fur')
    head(sp)
    sp.ell(32, 31, 7, 13, 'white'); sp.ell(32, 39, 13, 7, 'white')
    hardhat(sp); eyes(sp, 30, 8); glasses(sp, 30, 8, '#6b4a2a')
    sp.dots([(31, 36), (32, 36), (33, 36), (32, 37)], '#e48a95')
    smile(sp, 41, 2, '#5a3a24'); blush(sp, '#f3eee6', 36, 13)
    return sp


def quintans():
    sp = Sprite({'fur': '#6f7c74', 'earin': '#4a5550', 'muzzle': '#a3aca4', 'hair': '#5b3d2a', 'shirt': '#b49ad6'})
    body(sp)
    sp.ell(15, 13, 6, 6, 'fur'); sp.ell(49, 13, 6, 6, 'fur')
    sp.ell(15, 13, 3, 3, 'earin'); sp.ell(49, 13, 3, 3, 'earin')
    head(sp)
    sp.ell(32, 13, 12, 6, 'hair', lambda x, y: y < 17); sp.ell(26, 15, 6, 4, 'hair')
    sp.ell(32, 37, 8.5, 6.5, 'muzzle')
    eyes(sp, 29, 8)
    sp.ell(32, 35, 3, 2, 'earin'); sp.dots([(31, 34), (32, 34)], '#1a1c1a')
    smile(sp, 40, 2, '#1a1c1a')
    for i, x in enumerate(range(22, 43, 3)):                 # collar de abalorios
        y = 50 + round(((x - 32) / 10) ** 2 * -3) + 3
        sp.dot(x, y, ['#e0a83a', GL, '#c4552e', '#5d8ec7'][i % 4]); sp.dot(x + 1, y, '#3a2a1a')
    return sp


def younes():
    sp = Sprite({'fur': '#b98a5c', 'muzzle': '#dcb88c', 'hair': '#2a221c', 'shirt': '#2c3046', 'cord': '#c9ccd6'})
    body(sp)
    sp.ell(32, 51, 9, 4, 'shirt', lambda x, y: y <= 51)        # capucha
    sp.dots([(29, 53), (29, 54), (29, 55), (35, 53), (35, 54), (35, 55)], '#c9ccd6')
    sp.ell(13, 24, 4.5, 2.5, 'fur'); sp.ell(51, 24, 4.5, 2.5, 'fur')
    head(sp, 'fur', 29, 18, 17)
    sp.ell(32, 15, 15, 6, 'hair')
    for cx, cy in [(19, 15), (25, 11), (32, 10), (39, 11), (45, 15), (22, 18), (42, 18), (29, 14), (36, 14)]:  # rizos
        sp.ell(cx, cy, 4.5, 4, 'hair')
    sp.ell(32, 38, 10, 7, 'muzzle')
    eyes(sp, 28, 8, lid=True)
    sp.dots([(28, 37), (29, 37), (35, 37), (36, 37)], '#4a3020')
    smile(sp, 42, 3, '#4a3020')
    sp.dots([(49, 59), (49, 60)], '#dcb88c')  # pulgar arriba
    return sp


def carlos():
    sp = Sprite({'fur': '#8e8d86', 'earin': '#5a5852', 'muzzle': '#d0cdc3', 'hat': '#eef0ea', 'hatrib': '#d9dcd3', 'shirt': '#eceae4', 'vest': '#f2741f'})
    body(sp); vest(sp)
    sp.tri((12, 6), (10, 24), (22, 18), 'fur'); sp.tri((52, 6), (54, 24), (42, 18), 'fur')
    sp.tri((13, 10), (12, 21), (19, 18), 'earin'); sp.tri((51, 10), (52, 21), (45, 18), 'earin')
    head(sp)
    sp.ell(32, 38, 9, 7, 'muzzle')
    hardhat(sp); eyes(sp, 29, 8)
    sp.ell(32, 35, 3.2, 2.2, 'earin'); sp.dots([(31, 34), (32, 34)], '#141412')
    sp.dots([(x, 40) for x in range(30, 35)] + [(29, 39), (35, 39)], '#2a2824')
    return sp


def danilargo():
    sp = Sprite({'fur': '#e2b84a', 'spot': '#8f5a2a', 'muzzle': '#f2d99c', 'hair': '#2a1e16', 'horn': '#7a4e26', 'shirt': '#f1f1ec', 'red': '#c8262e'})
    body(sp)
    sp.ell(32, 51, 6, 2, 'red', lambda x, y: y <= 51)          # cuello de la camiseta de España
    sp.rect(30, 56, 33, 60, 'red')
    sp.rect(22, 3, 24, 12, 'horn'); sp.rect(40, 3, 42, 12, 'horn')
    sp.ell(23.5, 4, 3, 3, 'spot'); sp.ell(41.5, 4, 3, 3, 'spot')
    sp.ell(13, 24, 5, 2.5, 'fur'); sp.ell(51, 24, 5, 2.5, 'fur')
    head(sp)
    for cx, cy, r in [(17, 34, 2.5), (47, 33, 2.5), (19, 25, 2), (45, 24, 2), (15, 29, 1.6)]: sp.ell(cx, cy, r, r, 'spot')
    for cx, cy in [(26, 13), (32, 12), (38, 13), (29, 16), (35, 16)]: sp.ell(cx, cy, 4, 3.5, 'hair')
    sp.ell(32, 38, 9, 6.5, 'muzzle')
    eyes(sp, 28, 8)
    sp.dots([(29, 37), (35, 37)], '#5a3a1a')
    smile(sp, 41, 2, '#5a3a1a')
    return sp


def paredes():
    sp = Sprite({'fur': '#7c7671', 'earin': '#d8d1c4', 'mask': '#211e1c', 'face': '#d8d1c4', 'hair': '#2c241e', 'beard': '#3b2b20', 'shirt': '#1b1b1b'})
    body(sp, 'shirt', 'mask')
    sp.tri((11, 8), (10, 24), (22, 17), 'fur'); sp.tri((53, 8), (54, 24), (42, 17), 'fur')
    sp.tri((13, 12), (12, 21), (18, 18), 'earin'); sp.tri((51, 12), (52, 21), (46, 18), 'earin')
    head(sp)
    sp.ell(32, 14, 14, 6, 'hair', lambda x, y: y < 18); sp.ell(32, 7, 5, 4, 'hair')   # moño
    sp.ell(32, 31, 17, 5.5, 'mask')
    sp.ell(32, 42, 15, 8, 'beard', lambda x, y: y >= 37)
    sp.ell(32, 37, 6, 3.5, 'face')
    eyes(sp, 31, 8); glasses(sp, 31, 8, '#0b0c0a')
    sp.ell(32, 36, 2.5, 1.6, 'mask')
    smile(sp, 40, 2, '#e3d8c8')
    return sp


def laureano():
    sp = Sprite({'blade': '#9fae7f', 'wood': '#4b3a2a', 'hood': '#1a2016', 'void': '#050605', 'bone': '#e3ebd3'})
    sp.ell(42, 12, 16, 6, 'blade', lambda x, y: y < 12 and x < 54)   # guadaña por detrás
    sp.rect(52, 8, 54, 61, 'wood')
    sp.ell(32, 66, 21, 17, 'hood')                                    # túnica
    sp.ell(32, 30, 22, 24, 'hood', lambda x, y: y < 54)               # capucha
    sp.ell(52, 50, 4, 4, 'bone')                                      # mano huesuda en el mango
    sp.ell(32, 33, 14, 14, 'void')
    sp.ell(32, 31, 11, 10, 'bone'); sp.rect(27, 37, 37, 43, 'bone')
    for ex in (27, 37):
        for yy in range(28, 34):
            for xx in range(ex - 3, ex + 3):
                if ((xx + .5 - ex) / 3) ** 2 + ((yy + .5 - 31) / 3.2) ** 2 <= 1: sp.dot(xx, yy, '#0a0c09')
        sp.dots([(ex - 1, 30), (ex, 30), (ex - 1, 31), (ex, 31)], GL); sp.dot(ex - 1, 30, '#ecffb0')
    sp.dots([(31, 36), (33, 36), (32, 35)], '#0a0c09')
    for x in range(28, 37, 2): sp.dot(x, 40, '#0a0c09'); sp.dot(x, 41, '#0a0c09')
    return sp


CHARS = {'dani': dani, 'antonio': antonio, 'pedro': pedro, 'roberto': roberto, 'quintans': quintans,
         'younes': younes, 'carlos': carlos, 'danilargo': danilargo, 'paredes': paredes, 'laureano': laureano}


# ---------- render 3D ----------
def dist(mask, cap):
    d = [[0 if not mask[y][x] else 99 for x in range(N)] for y in range(N)]
    for _ in range(2):
        for rng, nb in ((range(N), ((-1, 0), (0, -1), (-1, -1), (1, -1))), (range(N - 1, -1, -1), ((1, 0), (0, 1), (1, 1), (-1, 1)))):
            for y in rng:
                for x in (range(N) if rng.start == 0 else range(N - 1, -1, -1)):
                    if d[y][x]:
                        for dx, dy in nb:
                            X, Y = x + dx, y + dy
                            d[y][x] = min(d[y][x], (d[Y][X] if 0 <= X < N and 0 <= Y < N else 0) + 1)
    return [[min(v, cap) for v in r] for r in d]


def render(sp):
    g = [[None] * N for _ in range(N)]
    for m, base in sp.mats.items():
        mask = [[sp.M[y][x] == m for x in range(N)] for y in range(N)]
        if not any(any(r) for r in mask): continue
        H = dist(mask, 4); T = tones(base)
        hv = lambda x, y: H[y][x] if 0 <= x < N and 0 <= y < N else 0
        for y in range(N):
            for x in range(N):
                if not mask[y][x]: continue
                slope = hv(x + 1, y + 1) - hv(x - 1, y - 1)
                lvl = 2 + (1 if slope > 0 else -1 if slope < 0 else 0) + (1 if H[y][x] >= 4 and slope >= 0 else 0)
                if slope > 0 and H[y][x] <= 1: lvl = 4
                g[y][x] = T[max(0, min(4, lvl))]
    for (x, y), c in sp.D.items():
        if 0 <= x < N and 0 <= y < N: g[y][x] = c
    sil = [[sp.M[y][x] is not None for x in range(N)] for y in range(N)]
    # fondo: panel oscuro con halo verde nuclear en bandas (pixel)
    bgc = ['#20291a', '#161d12', '#10150d', '#0b0e09']
    for y in range(N):
        for x in range(N):
            if g[y][x] is None:
                r = ((x - 30) ** 2 + (y - 26) ** 2) ** .5
                g[y][x] = bgc[min(3, int(r // 11))]
    # sombra proyectada abajo-derecha y suelo
    for y in range(N - 1, -1, -1):
        for x in range(N - 1, -1, -1):
            if not sil[y][x] and any(0 <= x - k < N and 0 <= y - k < N and sil[y - k][x - k] for k in (2, 3)):
                g[y][x] = mix(g[y][x], '#000000', .6)
    # contorno exterior (en el borde iluminado, verde nuclear)
    for y in range(N):
        for x in range(N):
            if not sil[y][x] and any(0 <= x + a < N and 0 <= y + b < N and sil[y + b][x + a] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[y][x] = OUT
    for y in range(1, N):
        for x in range(1, N):
            if sil[y][x] and g[y - 1][x] == OUT and g[y][x - 1] == OUT: g[y][x] = mix(g[y][x], GL, .35)  # brillo de canto
    # marco biselado
    for i in range(2):
        for k in range(i, N - i):
            g[i][k] = GL if i == 0 else G; g[k][i] = GL if i == 0 else G
            g[N - 1 - i][k] = GDD if i == 0 else GD; g[k][N - 1 - i] = GDD if i == 0 else GD
    return g


def svg(g):
    by = {}
    for y, row in enumerate(g):
        x = 0
        while x < N:
            c = row[x]; x0 = x
            while x < N and row[x] == c: x += 1
            by.setdefault(c, []).append(f'M{x0} {y}h{x - x0}v1h-{x - x0}z')
    paths = ''.join(f'<path fill="{c}" d="{"".join(p)}"/>' for c, p in by.items())
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}" width="{N * 4}" height="{N * 4}" shape-rendering="crispEdges">{paths}</svg>'


if __name__ == '__main__':
    root = os.path.join(os.path.dirname(__file__), '..', 'assets', 'characters', 'chibi')
    os.makedirs(root, exist_ok=True)
    grids = {k: render(f()) for k, f in CHARS.items()}
    for k, gr in grids.items():
        assert len(gr) == N and all(len(r) == N for r in gr)
        open(os.path.join(root, f'{k}.svg'), 'w').write(svg(gr))
    if len(sys.argv) > 1:  # vista previa
        from PIL import Image
        S = 4; im = Image.new('RGB', (len(grids) * N * S, N * S))
        for i, gr in enumerate(grids.values()):
            for y, r in enumerate(gr):
                for x, c in enumerate(r):
                    im.paste(tuple(int(c[j:j + 2], 16) for j in (1, 3, 5)), (i * N * S + x * S, y * S, i * N * S + x * S + S, y * S + S))
        im.save(sys.argv[1])
    print('ok', len(grids))
