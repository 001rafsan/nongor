"""A 40 foot high-cube dry container (ISO 668 / 1496), full detail, with doors that open and cartons inside.
x = across, y = along (doors at -y), z = up from the ground. Kits: shell, doorL, doorR, cargo."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.path.join(HERE, 'fonts', 'mona-bold.ttf')
L, W, H = 12.192, 2.438, 2.896; hx, hy = W / 2, L / 2
LOOK.update(paint=((.62, .085, .03), 0, .42), inside=((.55, .56, .54), 0, .6), floor=((.27, .15, .07), 0, .6), cast=((.62, .085, .03), 0, .5), zinc=((.52, .53, .54), .85, .38), rubber=((.02, .02, .022), 0, .75), plate=((.7, .7, .68), .6, .4), hole=((.015, .012, .01), 0, .9), carton=((.46, .29, .16), 0, .85), tape=((.6, .45, .27), 0, .35), print=((.09, .06, .05), 0, .8), pallet=((.45, .31, .18), 0, .85), wrap=((.75, .8, .85), 0, .15), sign=((.88, .3, .04), 0, .5))
def casting(k, sx, sy, sz):
    """Corner casting 178 x 162 x 118 mm with the oval openings that twist-locks and hooks go into."""
    d = V(.162, .178, .118); c = V(sx * (hx - .081), sy * (hy - .089), (H - .059) if sz > 0 else .059)
    import bmesh
    # each outside face is a plate with a stadium cut in it, and a dark well behind
    def face(o, u, v, n, a, b, hw, hh, r):
        seg = 7; hole = []
        for cx, cy, t0 in ((hw - r, hh - r, 0), (-(hw - r), hh - r, pi / 2), (-(hw - r), -(hh - r), pi), (hw - r, -(hh - r), 1.5 * pi)): hole += [(cx + r * math.cos(t0 + i * pi / 2 / seg), cy + r * math.sin(t0 + i * pi / 2 / seg)) for i in range(seg + 1)]
        m = len(hole); q = m // 4; e = .008; rim = [(a - e, b - e), (-(a - e), b - e), (-(a - e), -(b - e)), (a - e, -(b - e))]; vs = [o + u * p[0] + v * p[1] for p in hole] + [o + u * p[0] + v * p[1] for p in rim]; f = []
        for i in range(4):
            for j in range(q - 1): f.append((i * q + j, m + i, i * q + j + 1))
            f.append((i * q + q - 1, m + i, m + (i + 1) % 4, ((i + 1) * q) % m))
        flip = np.dot(np.cross(u, v), n) > 0; k.add('cast', vs, [x[::-1] if flip else x for x in f])
        t = .03; k.loft('cast', [[o + u * p[0] + v * p[1] for p in hole], [o + u * p[0] + v * p[1] - n * t for p in hole]], True, flip=flip); k.add('hole', [o + u * p[0] + v * p[1] - n * t for p in hole], [tuple(range(m)) if flip else tuple(range(m))[::-1]])
    X, Y, Z = V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)
    face(c + X * sx * d[0] / 2, Y, Z, X * sx, d[1] / 2, d[2] / 2, .0395, .0255, .0255); face(c + Y * sy * d[1] / 2, X, Z, Y * sy, d[0] / 2, d[2] / 2, .0395, .0255, .0255); face(c + Z * sz * d[2] / 2, Y, X, Z * sz, d[1] / 2, d[0] / 2, .062, .03175, .03175)
    # soft edges around the three faces
    e = .008
    for i, j in ((0, 1), (0, 2), (1, 2)):
        sg = (sx, sy, sz); o = 3 - i - j; p = []
        for t in (-1, 1):
            q = c.copy(); q[o] += t * (d[o] / 2 - e); a = q.copy(); a[i] += sg[i] * d[i] / 2; a[j] += sg[j] * (d[j] / 2 - e); b = q.copy(); b[j] += sg[j] * d[j] / 2; b[i] += sg[i] * (d[i] / 2 - e); p += [a, b]
        n = np.zeros(3); n[i] = sg[i]; n[j] = sg[j]; f = (0, 1, 3, 2); k.add('cast', p, [f if np.dot(np.cross(p[1] - p[0], p[3] - p[0]), n) > 0 else f[::-1]])
    for ax in range(3):
        n = np.zeros(3); n[ax] = -(sx, sy, sz)[ax]; o = [a for a in range(3) if a != ax]; q = []
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = c + n * d / 2; p[o[0]] += a * d[o[0]] / 2; p[o[1]] += b * d[o[1]] / 2; q.append(p)
        k.add('cast', q, [(0, 1, 2, 3) if np.dot(np.cross(q[1] - q[0], q[2] - q[0]), n) > 0 else (3, 2, 1, 0)])
def wave(a, b, pitch, depth, flat_out, slope, flat_in):
    """Trapezoid sheet between a and b: (position, depth from the outside)."""
    n = round((b - a) / pitch); p = (b - a) / n; s = p / (flat_out + 2 * slope + flat_in); o = []; r = .006
    for i in range(n):
        x = a + i * p; pts = [(0, 0), (flat_out * s, 0), ((flat_out + slope) * s, depth), ((flat_out + slope + flat_in) * s, depth)]
        o += [(x + u, d) for u, d in pts]
    return o + [(b, 0)]
rowsZ = lambda a, b: [a, a + .02, a + .09, (a + b) / 2, b - .09, b - .02, b]
def shell(k, inside=True):
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1): casting(k, sx, sy, sz)
    for sx in (-1, 1):
        # corner posts, top and bottom side rails
        k.box('paint', (sx * (hx - .075), hy - .06, H / 2), (.14, .11, H - .236), .012); k.box('paint', (sx * (hx - .07), -hy + .07, H / 2), (.13, .13, H - .236), .012)
        k.box('paint', (sx * (hx - .036), 0, H - .036), (.06, L - .356, .06), .008); k.box('paint', (sx * (hx - .026), 0, .1), (.042, L - .356, .155), .006); k.box('paint', (sx * (hx - .06), 0, .03), (.1, L - .356, .012)); k.box('paint', (sx * (hx - .06), 0, .172), (.09, L - .356, .012))
        # corrugated side
        w = wave(-hy + .135, hy - .115, .278, .036, .072, .068, .070); z = rowsZ(.178, H - .066); x0 = hx - .012
        k.loft('paint', [[(sx * (x0 - d), y, zz) for y, d in w] for zz in z], flip=sx < 0)
        if inside: k.loft('inside', [[(sx * (x0 - d - .004), y, zz) for y, d in w] for zz in z], flip=sx > 0)
    # roof: shallow waves across, a little crowned
    w = wave(-hy + .045, hy - .045, .209, .02, .091, .0135, .091); xs = np.linspace(-hx + .06, hx - .06, 9)
    k.loft('paint', [[(x, y, H - .018 - d + .006 * (1 - (x / hx) ** 2)) for y, d in w] for x in xs], flip=False)
    if inside: k.loft('inside', [[(x, y, H - .024 - d) for y, d in w] for x in xs], flip=True)
    # front wall
    w = wave(-hx + .145, hx - .145, .25, .0456, .110, .018, .104); z = rowsZ(.18, H - .13)
    k.loft('paint', [[(x, hy - .02 - d, zz) for x, d in w] for zz in z], flip=True)
    if inside: k.loft('inside', [[(x, hy - .026 - d, zz) for x, d in w] for zz in z], flip=False)
    k.box('paint', (0, hy - .035, H - .1), (W - .324, .06, .1), .008); k.box('paint', (0, hy - .03, .1), (W - .324, .05, .16), .008)
    # door frame
    k.box('paint', (0, -hy + .07, H - .066), (W - .324, .13, .115), .01); k.box('paint', (0, -hy + .07, .07), (W - .324, .13, .12), .01)
    for i, x in enumerate((-.93, -.36, .36, .93)):          # keepers for the locking bars
        for z in (.12, H - .13): k.box('zinc', (x, -hy - .004, z), (.11, .03, .05), .006); k.box('zinc', (x - .045, -hy - .022, z), (.022, .03, .075), .005); k.box('zinc', (x + .045, -hy - .022, z), (.022, .03, .075), .005)
    # floor and underside
    if inside:
        for i in range(8): k.box('floor', (-1.03 + i * .294, 0, .158), (.29, L - .25, .028), .003)
    for y in np.arange(-hy + .35, hy - .2, .305): k.box('paint', (0, y, .09), (W - .1, .045, .122))
    k.box('hole', (0, 0, .146), (W - .12, L - .2, .004))
    for sx in (-1, 1):
        for y in (-4.6, 0, 4.6): k.box('plate', (sx * (hx - .055), y, H - .16), (.03, .09, .03), .006)     # lashing rings
def door(k, s):
    """One leaf, hinged at x = 0. s = 1: right-hand leaf seen from outside (at +x), it reaches towards -x."""
    w = hx - .145; z0, z1 = .135, H - .13; e = -s; t = .05
    X = lambda q: e * q     # distance from the hinge
    def bar(q0, q1, a, b, d0, d1, m='paint'): k.box(m, (X((q0 + q1) / 2), (d0 + d1) / 2, (a + b) / 2), (abs(q1 - q0), abs(d1 - d0), b - a), .006)
    bar(.0, .1, z0, z1, -.0, t); bar(w - .1, w, z0, z1, 0, t); bar(.1, w - .1, z0, z0 + .13, 0, t); bar(.1, w - .1, z1 - .13, z1, 0, t)
    # panel pressed with four horizontal swages
    zs = [(z0 + .13, .012)]; n = 4; h = (z1 - z0 - .26) / n
    for i in range(n): a = z0 + .13 + i * h; zs += [(a + .05, .012), (a + .085, .042), (a + h - .085, .042), (a + h - .05, .012)]
    zs.append((z1 - .13, .012)); xs = [.1, .16, w / 2, w - .16, w - .1]
    k.loft('paint', [[(X(x), d, z) for x in xs] for z, d in zs], flip=e > 0); k.loft('inside', [[(X(x), t + .004, z) for x in (0, w)] for z in (z0, z1)], flip=e < 0)
    # rubber seal around the leaf
    for a in ((0, -.03, z0 - .03, z1 + .03), (w, w + .022, z0 - .03, z1 + .03)): bar(*a, .004, .05, 'rubber')
    bar(-.03, w + .02, z0 - .035, z0, .004, .05, 'rubber'); bar(-.03, w + .02, z1, z1 + .035, .004, .05, 'rubber')
    for z in np.linspace(z0 + .16, z1 - .16, 5): k.box('paint', (X(.03), -.012, z), (.17, .014, .09), .005); k.cyl('zinc', (X(-.055), -.006, z - .055), (X(-.055), -.006, z + .055), .016, n=10); k.box('paint', (X(-.075), .0, z), (.05, .02, .1), .004)
    # two locking bars, their guides, cams, handles
    for q, side in ((.29, 1), (w - .2, -1)):
        k.cyl('zinc', (X(q), -.045, .075), (X(q), -.045, H - .075), .0175, n=14)
        for z in (z0 + .1, 1.02, 1.62, z1 - .1): k.box('zinc', (X(q), -.022, z), (.13, .008, .05), .003); k.pipe('zinc', [(X(q) + .032 * math.cos(a), -.045 - .026 * math.sin(a) + 0, z) for a in np.linspace(-.7, pi + .7, 9)], .007, 5); [k.cyl('zinc', (X(q) + b, -.03, z), (X(q) + b, -.018, z), .011, n=6) for b in (-.05, .05)]
        for z, d in ((.12, -1), (H - .13, 1)): k.box('zinc', (X(q), -.05, z), (.05, .035, .085), .008); k.box('zinc', (X(q) + .03 * side, -.05, z), (.055, .02, .03), .006)
        zz = 1.28; k.box('zinc', (X(q), -.052, zz), (.05, .03, .07), .008); k.pipe('zinc', [(X(q), -.06, zz), (X(q + side * .16), -.064, zz - .012), (X(q + side * .44), -.062, zz - .012)], .0105, 8); k.box('zinc', (X(q + side * .43), -.04, zz - .012), (.075, .05, .055), .008); k.box('zinc', (X(q + side * .43), -.012, zz - .01), (.13, .014, .13), .004); k.box('sign', (X(q + side * .47), -.075, zz - .045), (.02, .014, .05), .004)
def door_plate(k):
    k.box('plate', (.0, 0, 0), (.24, .004, .2), .001)
def cargo(k):
    """Export cartons on pallets, stretch-wrapped, with a gap in the first row so the depth can be seen."""
    rng = np.random.default_rng(7); bw, bd, bh = .366, .585, .372
    for p in range(9):
        y0 = -hy + .42 + p * 1.262
        for sx in (-1, 1):
            cx = sx * .572
            for q in (-.5, 0, .5): k.box('pallet', (cx, y0 + .6 + q * 1.08 * 1, .173 + .05), (1.12, .1, .078), .004)
            for q in range(7): k.box('pallet', (cx - .5 + q * .1667, y0 + .6, .173 + .108), (.1, 1.19, .022), .003)
            tiers = 6 if p else (5 if sx < 0 else 6)
            for t in range(tiers):
                for i in range(3):
                    for j in range(2):
                        if p == 0 and sx > 0 and t == 5 and i == 0 and j == 0: continue
                        if p > 1 and t < 5: continue      # never seen
                        x = cx - .369 + i * .369; y = y0 + .3 + j * .6; z = .173 + .119 + t * (bh + .003) + bh / 2; dx, dy = rng.normal(0, .004, 2)
                        with k.push((x + dx, y + dy, z), (0, 0, rng.normal(0, .009))):
                            k.box('carton', (0, 0, 0), (bw - .005, bd, bh), .008); k.box('tape', (0, 0, bh / 2 + .0006), (.05, bd + .001, .0012)); k.box('tape', (0, -bd / 2 - .0006, bh / 2 - .04), (.05, .0012, .085)); k.box('hole', (0, 0, bh / 2 + .0002), (.004, bd - .01, .0008))
KITS = {}
for n, f in (('shell_', shell), ('doorL_', lambda q: door(q, -1)), ('doorR_', lambda q: door(q, 1)), ('cargo_', cargo)): KITS[n] = Kit(); f(KITS[n])
PIV = {'doorL_': (-hx + .145, -hy + .02, 0), 'doorR_': (hx - .145, -hy + .02, 0)}
def owner(code):
    """ISO 6346 check digit."""
    val = {c: v for c, v in zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', [n for n in range(10, 39) if n % 11])}; return sum((val.get(c) if c.isalpha() else int(c)) * 2 ** i for i, c in enumerate(code)) % 11 % 10
class View(Kit): pass
GROUND = 0
if 'look.py' in ' '.join(sys.argv):      # preview: doors half open
    o = math.radians(float(os.environ.get('OPEN', 105))); full = Kit(); full.put(KITS['shell_']); full.put(KITS['cargo_']); full.put(KITS['doorL_'], PIV['doorL_'], (0, 0, -o)); full.put(KITS['doorR_'], PIV['doorR_'], (0, 0, o * .0)); KITS = {'': full}
