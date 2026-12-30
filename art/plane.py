"""A long-range twin-engine freighter: 63.7 m long, 64.8 m across the wings. Gear up, in flight.
x = right wing, y = forward, z = up, the origin between the wings. Fuselage uv: metres from the nose / 64, way around. Wing uv: way out, way back."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *; from mathutils.bvhtree import BVHTree; import bmesh
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.path.join(HERE, 'fonts', 'mona-bold.ttf'); NOSE = 30.2; LEN = 63.7
LOOK.update(body=((.82, .83, .84), 0, .28), wing=((.5, .52, .55), 0, .4), fin=((.62, .09, .03), 0, .28), pod=((.012, .045, .12), 0, .25), chrome=((.8, .81, .83), 1, .16), hot=((.32, .28, .25), 1, .35), fan=((.12, .125, .14), .8, .32), dark=((.02, .022, .026), .2, .6), glass=((.008, .012, .018), .2, .05), name=((.012, .045, .12), 0, .3), mark=((.85, .85, .84), 0, .35), red=((.8, .02, .01), 0, .3), green=((.0, .5, .15), 0, .3), belly=((.42, .44, .47), 0, .4))
k = Kit(); sq = math.sqrt
top = pchip([(sq(d), z) for d, z in ((0, -.78), (.08, -.42), (.3, -.02), (.7, .4), (1.3, .84), (2.1, 1.32), (2.9, 1.82), (3.7, 2.27), (4.8, 2.68), (6.2, 2.94), (8, 3.07), (10, 3.1), (42, 3.1), (50, 3.03), (56, 2.78), (60.5, 2.38), (63.2, 1.98), (63.7, 1.8))])
bot = pchip([(sq(d), z) for d, z in ((0, -.78), (.08, -1.12), (.3, -1.44), (.7, -1.76), (1.3, -2.06), (2.2, -2.38), (3.4, -2.68), (5, -2.92), (7, -3.06), (10, -3.1), (41, -3.1), (45, -2.86), (49, -2.12), (53, -1.08), (57, .02), (61, 1.05), (63.2, 1.5), (63.7, 1.66))])
wid = pchip([(sq(d), z) for d, z in ((0, 0), (.08, .4), (.3, .78), (.7, 1.2), (1.3, 1.62), (2.2, 2.08), (3.4, 2.5), (5, 2.84), (7, 3.03), (10, 3.1), (42, 3.1), (46, 3.02), (50, 2.7), (54, 2.12), (58, 1.36), (61.5, .62), (63.2, .28), (63.7, .04))])
def sec(d, a):
    """Point on the skin: d metres from the nose, a = angle, 0 at the bottom, going up the right side."""
    s = sq(d); t, b, w = top(s), bot(s), wid(s); c = (t + b) / 2; h = (t - b) / 2; return (w * math.sin(a), NOSE - d, c - h * math.cos(a))
ds = np.concatenate([[0], np.geomspace(.004, 9, 34), np.linspace(9.8, 41, 40), np.linspace(41.8, 63.4, 34), [63.7]]); M = 72; an = np.linspace(0, 2 * pi, M + 1)
rings = [[sec(d, a) for a in an] for d in ds]; k.loft('body', rings, flip=False, uv=[[(d / 64, a / (2 * pi)) for a in an] for d in ds])
bv = np.array(rings).reshape(-1, 3); bf = [(i * (M + 1) + j, i * (M + 1) + j + 1, (i + 1) * (M + 1) + j + 1, (i + 1) * (M + 1) + j) for i in range(len(ds) - 1) for j in range(M)]; tree = BVHTree.FromPolygons(bv.tolist(), bf)
def patch(mat, v, f, place, cut=.35, off=.012):
    """Lays a flat drawing on the skin. place: (u, v) -> a point outside and the direction to look."""
    bm = bmesh.new(); vs = [bm.verts.new((p[0], p[1], 0)) for p in v]
    for q in f:
        if len(set(q)) == len(q): bm.faces.new([vs[i] for i in q])
    for ax in (0, 1):
        lo, hi = v[:, ax].min(), v[:, ax].max(); no = (1, 0, 0) if ax == 0 else (0, 1, 0)
        for c in np.arange(lo + cut, hi - .02, cut): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(c if ax == 0 else 0, c if ax else 0, 0), plane_no=no)
    bm.verts.index_update(); out = []
    for p in bm.verts:
        o, d = place(p.co.x, p.co.y); loc, nor, _, _ = tree.ray_cast(Vector(o), Vector(d), 60); n = nor if nor.dot(Vector(d)) < 0 else -nor; out.append(loc + n * off)
    F = [tuple(v.index for v in q.verts) for q in bm.faces]; P = [np.array(p) for p in out]; g = np.cross(P[F[0][1]] - P[F[0][0]], P[F[0][2]] - P[F[0][0]]); d = np.array(place(*bm.verts[:][0].co[:2])[1])
    k.add(mat, out, F if g @ d < 0 else [q[::-1] for q in F]); bm.free()
def poly(p): p = np.array(p, float); return p, [tuple(range(len(p)))]
side = lambda s: (lambda u, w: ((s * 9, NOSE - u, w), (-s, 0, 0)))
def rounded(x0, x1, y0, y1, r, n=5): return [(cx + r * math.cos(t), cy + r * math.sin(t)) for cx, cy, a in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, pi / 2), (x0 + r, y0 + r, pi), (x1 - r, y0 + r, 1.5 * pi)) for t in np.linspace(a, a + pi / 2, n)]
for s in (1, -1):
    # flight deck glass: front pane looks forward, two more wrap round the side
    fr = lambda u, w: ((u * s, 40, w), (0, -1, 0))
    patch('glass', *poly([(.05, 1.02), (.98, .92), (1.22, 1.62), (.07, 1.82)]), fr, .2)
    patch('glass', *poly([(2.32, .86), (3.52, .98), (3.66, 1.74), (2.98, 1.72)]), side(s), .2); patch('glass', *poly([(3.62, 1.0), (4.42, 1.16), (4.34, 1.72), (3.76, 1.75)]), side(s), .2)
    v, f = text('NONGOR', 3.0, FONT, spacing=1.06); w0 = 17.4; patch('name', np.stack([w0 - s * v[:, 0], v[:, 1] + .42], 1), f, side(s), .3)
    v, f = text('AIR CARGO', .92, FONT, spacing=1.14); patch('name', np.stack([w0 - s * v[:, 0] , v[:, 1] - 1.42], 1), f, side(s), .3)
    v, f = text('S2-NGR', .62, FONT, spacing=1.08); patch('name', np.stack([50.2 - s * v[:, 0], v[:, 1] + 1.5], 1), f, side(s), .3)
# ---- wings
def naca(t, m=.018, n=24):
    x = (1 - np.cos(np.linspace(0, pi, n))) / 2; y = 5 * t * (.2969 * np.sqrt(x) - .126 * x - .3516 * x ** 2 + .2843 * x ** 3 - .1015 * x ** 4); c = m * 4 * x * (1 - x) * (1 + .5 * x)
    return np.concatenate([np.stack([x, c + y], 1)[::-1], np.stack([x, c - y], 1)[1:]])
def wing(mat, secs, s, upright=False, uvw=None, cap=True):
    """secs: (out, leading edge y, z, chord, thickness, twist in degrees)."""
    R, U = [], []; outs = [q[0] for q in secs]
    for o, y, z, c, t, tw in secs:
        p = naca(t, .0 if upright else .016); a = math.radians(tw); r = []
        for x, h in p:
            dx, dh = (x - .3) * c, h * c; yy = y - .3 * c - (dx * math.cos(a) + dh * math.sin(a)); zz = -dx * math.sin(a) + dh * math.cos(a)
            r.append((zz * s, yy, z + o) if upright else (s * o, yy, z + zz))
        R.append(r); n = len(p); U.append([((o - outs[0]) / (outs[-1] - outs[0]), .5 - .5 * x if i < n // 2 else .5 + .5 * x) for i, (x, h) in enumerate(p)])
    k.loft(mat, R, flip=(s < 0) if not upright else True, cap1=cap, uv=U)
def W(o):
    le = pchip([(0, 11.6), (3.1, 9.3), (10, 4.7), (20, -2.05), (28.8, -8.0), (30.8, -9.75), (32.4, -12.1)])(o); ch = pchip([(0, 15.2), (3.1, 13.1), (10, 9.0), (20, 5.75), (28.8, 3.1), (30.8, 2.05), (32.4, .55)])(o)
    return (o, le, -1.75 + o * .1 + .0026 * o * o, ch, pchip([(0, .15), (3.1, .142), (10, .118), (20, .104), (32.4, .09)])(o), lerp(2.6, -1.8, o / 32.4))
outs = np.concatenate([np.linspace(1.6, 10, 9), np.linspace(11.2, 28.8, 16), [29.5, 30.2, 30.9, 31.5, 32, 32.4]])
E = []
for s in (1, -1):
    wing('wing', [W(o) for o in outs], s)
    wing('body', [(o, lerp(-21.0, -28.6, (o - .6) / 10.2) , 1.55 + o * .11, lerp(7.4, 2.7, (o - .6) / 10.2), .1, 0) for o in np.linspace(.6, 10.8, 10)], s)
    # flap track fairings
    for o, sz in ((5.4, 1), (12.6, .92), (17.4, .82), (22.2, .7)):
        q = W(o); te = q[1] - q[3]; r = .42 * sz; k.loft('wing', [[(s * o + r * f * math.cos(t) * .8, te + yy * sz, q[2] - .34 * sz - .06 * q[3] * .3 + r * f * math.sin(t) * 1.15 - (.12 * (1 - yy / 3.4))) for t in np.linspace(0, 2 * pi, 17)[:-1]] for yy, f in ((3.6, .02), (3.3, .35), (2.6, .72), (1.4, .98), (.2, 1), (-.8, .74), (-1.5, .38), (-1.9, .04))], True, flip=s * 1 > 9)
    # ---- engine
    ex, q = 9.75, W(9.75); ey, ez = q[1] + 2.6, q[2] - 2.66
    with k.push((s * ex, ey, ez), (math.radians(-1.2), 0, math.radians(1.2) * s)):
        k.lathe('pod', [(1.905, 1.62), (1.99, 1.0), (2.02, .1), (1.98, -1.0), (1.86, -2.2), (1.68, -3.3), (1.6, -3.72)], axis='y', n=56, flip=True)
        k.lathe('chrome', [(1.62, 1.5), (1.6, 1.86), (1.64, 2.02), (1.7, 2.08), (1.77, 2.04), (1.84, 1.9), (1.905, 1.62)], axis='y', n=56, flip=True)
        k.lathe('dark', [(1.6, -3.72), (1.55, -3.7), (1.6, -2.6), (1.64, -1.2)], axis='y', n=56, flip=True); k.lathe('belly', [(1.64, .55), (1.6, 1.0), (1.62, 1.5)], axis='y', n=56, flip=True)
        k.lathe('fan', [(1.05, -1.6), (1.08, -2.8), (1.0, -3.9), (.84, -4.9), (.78, -5.15)], axis='y', n=40, flip=True); k.lathe('hot', [(.78, -5.15), (.74, -5.1), (.74, -4.4)], axis='y', n=40, flip=True); k.lathe('hot', [(.5, -4.3), (.46, -5.1), (.3, -5.9), (.08, -6.5), (0, -6.55)], axis='y', n=32, flip=True)
        k.lathe('dark', [(1.64, .52), (0, .5)], axis='y', n=40, flip=False)
    E.append((s * ex, ey, ez))
    pr = [(ey + 1.0, ez + 1.9, .02), (ey + .2, ez + 2.1, .16), (ey - 1.4, ez + 2.2, .24), (ey - 3.6, ez + 2.02, .27), (ey - 6.4, ez + 1.9, .22), (ey - 8.6, ez + 2.1, .03)]
    k.loft('body', [[(s * ex + w, y, zz) for w, zz in ((-t * .7, z0), (-t, (z0 + z1) / 2), (-t * .6, z1), (t * .6, z1), (t, (z0 + z1) / 2), (t * .7, z0))] for (y, z1, t), z0 in zip(pr, (ez + 1.7, ez + 1.6, ez + 1.3, ez + .9, ez + 1.0, ez + 1.9))], True, flip=True)
    k.lathe('green' if s > 0 else 'red', [(0, .3), (.07, .2), (.08, 0), (.05, -.3), (0, -.4)], (s * 31.05, W(31.05)[1] - .1, W(31.05)[2] + .02), 'y', 10, flip=True)
# fin with the anchor on it
fin = lambda o: (o, lerp(-19.6, -28.9, o / 9.9), 2.75, lerp(9.0, 3.3, o / 9.9), .1, 0)
wing('fin', [(o, *fin(o)[1:]) for o in np.linspace(-.3, 9.9, 14)], 1, True); k.prism('fin', [(-13.5, 2.95), (-20.0, 2.8), (-20.9, 4.2)], -.07, .07, 'x')
for s in (1, -1):
    cy, cz, r = -27.05, 7.7, 1.5; x = lambda y, z: s * (.035 + .05 * lerp(9, 3.3, (z - 2.75) / 9.9) * .98)
    def fl(p, q, w):
        a, b = V(*p), V(*q); d = (b - a) / np.linalg.norm(b - a); n = V(-d[1], d[0]) * w / 2; k.add('mark', [(x(*c), *c) for c in (a + n, b + n, b - n, a - n)], [(0, 1, 2, 3)[::1 if s < 0 else -1]])
    arc = lambda c, r0, t0, t1, n: [(c[0] + r0 * math.cos(t), c[1] + r0 * math.sin(t)) for t in np.linspace(t0, t1, n)]
    def band(c, r0, t0, t1, n, w):
        a, b = arc(c, r0 - w / 2, t0, t1, n), arc(c, r0 + w / 2, t0, t1, n); k.add('mark', [(x(*p), *p) for p in a + b], [((i, i + 1, n + i + 1, n + i) if s < 0 else (n + i, n + i + 1, i + 1, i)) for i in range(n - 1)])
    fl((cy, cz + .82), (cy, cz - 1.42), .3); fl((cy - .72, cz + .52), (cy + .72, cz + .52), .27); band((cy, cz + 1.16), .3, 0, 2 * pi, 25, .22); band((cy, cz - .2), 1.24, pi + .2, 2 * pi - .2, 22, .3)
    for q in (-1, 1): k.add('mark', [(x(*p), *p) for p in ((cy + q * 1.62, cz - .42), (cy + q * 1.0, cz - .62), (cy + q * 1.32, cz + .16))], [(0, 1, 2) if (q > 0) == (s > 0) else (2, 1, 0)])
# wing-body fairing
k.loft('belly', [[((3.42 * f) * math.sin(a), NOSE - d, -1.25 - (2.45 * f if d < 100 else 0) * math.cos(a)) for a in np.linspace(-1.75, 1.75, 33)] for d, f in ((17.5, .62), (19, .8), (21, .93), (23.5, 1), (30, 1.03), (36, 1.0), (39, .92), (41.5, .8), (44, .6))], flip=False)
# small things: beacon, aerials, static wicks
k.lathe('red', [(.12, 0), (.11, .08), (0, .13)], (0, 4, 3.1), n=12)
for y, h in ((17, .5), (9, .42), (-6, .5)): k.prism('body', [(y, 3.05), (y - .55, 3.05), (y - .62, 3.05 + h), (y - .4, 3.05 + h)], -.025, .025, 'x')
for y in (12, -9): k.prism('body', [(y, -3.0), (y - .5, -3.0), (y - .6, -3.5), (y - .35, -3.5)], -.02, .02, 'x')
k.lathe('hot', [(.24, 0), (.2, -.3), (.18, -.25)], (0, NOSE - 63.5, 1.73), 'y', 14, flip=True)
# ---- fan, turned by itself in the browser
fan = Kit()
for i in range(22):
    a = 2 * pi * i / 22; R = []
    for r, ch, tw, sw in ((.36, .42, 28, 0), (.7, .56, 40, .02), (1.05, .66, 50, -.02), (1.38, .66, 58, .02), (1.6, .56, 63, .1)):
        t = math.radians(tw); R.append([(r * math.cos(a) - (c * math.sin(t) + w * math.cos(t)) * math.sin(a), sw + c * math.cos(t) - w * math.sin(t), r * math.sin(a) + (c * math.sin(t) + w * math.cos(t)) * math.cos(a)) for c, w in ((-ch / 2, 0), (-ch * .1, .028), (ch / 2, 0), (-ch * .1, -.012))])
    fan.loft('fan', R, True)
fan.lathe('dark', [(.4, -.3), (.42, .1), (.34, .5), (.2, .82), (.06, 1.0), (0, 1.02)], axis='y', n=32, flip=True)
sp = []; 
for i in range(26): t = i / 25; r = lerp(.35, .05, t); y = .5 + (1 - ((r / .42) ** 2)) * .5 + .012; sp.append((r * math.cos(t * 5), y - .04 * t, r * math.sin(t * 5)))
fan.loft('mark', [[p, (p[0] * .72, p[1] + .075, p[2] * .72)] for p in sp], flip=False); fan.loft('mark', [[p, (p[0] * .72, p[1] + .075, p[2] * .72)] for p in sp], flip=True)
ENG = E; KITS = {'': k, 'fan_': fan}
if 'look.py' in ' '.join(sys.argv):
    for e in E: k.put(fan, (e[0], e[1] + .95, e[2]))
    KITS = {'': k}
