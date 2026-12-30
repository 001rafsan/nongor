"""A 6x4 cab-over tractor with a 40 foot skeletal trailer. x = right, y = forward, z = up, ground at 0, front axle at y = 0.
Kits: cab (tractor), trailer, wheel (one tyre with its rim, centred, axle along x)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *; from mathutils.bvhtree import BVHTree; import bmesh
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.path.join(HERE, 'fonts', 'mona-bold.ttf')
LOOK.update(cab=((.86, .87, .88), 0, .25), trim=((.03, .032, .036), 0, .55), glass=((.01, .014, .018), .1, .04), chrome=((.8, .81, .83), 1, .14), lens=((.75, .8, .85), 0, .05), lamp=((1, .95, .85), 0, .3), amber=((1, .38, .02), 0, .3), red=((.75, .015, .01), 0, .3), frame=((.05, .055, .065), .2, .5), tank=((.62, .63, .65), .9, .3), tyre=((.018, .018, .019), 0, .85), rim=((.66, .67, .69), .85, .32), trailer=((.012, .045, .12), 0, .45), plate=((.8, .8, .76), 0, .5), logo=((.012, .045, .12), 0, .35), accent=((.8, .16, .03), 0, .35), steel=((.4, .41, .42), .8, .4), hazard=((.85, .5, .02), 0, .5))
c = Kit(); t = Kit(); w = Kit()
# ------------------------------------------------------------------ cab shell: horizontal rings, front corners round, front leaning back
Z0, Z1 = 1.12, 3.62
hw = pchip([(1.12, 1.235), (1.5, 1.245), (2.0, 1.245), (2.5, 1.225), (2.9, 1.18), (3.3, 1.1), (3.5, 1.0), (3.62, .78)])
fy = pchip([(1.12, 1.44), (1.45, 1.45), (1.75, 1.43), (2.1, 1.36), (2.6, 1.22), (2.86, 1.1), (3.1, .86), (3.4, .38), (3.56, .0), (3.62, -.28)])
by = pchip([(1.12, -.86), (3.2, -.86), (3.5, -.8), (3.62, -.6)])
rc = pchip([(1.12, .3), (2.0, .34), (2.9, .38), (3.62, .3)])
def ring(z, o=0.):
    a, f, b, r = hw(z) + o, fy(z) + o, by(z) - o, rc(z); rb = .1; p = []
    p += [(x, f - .055 * (x / (a - r)) ** 2 * (a - r)) for x in np.linspace(0, a - r, 9)]; f2 = p[-1][1]
    p += [(a - r + r * math.sin(q), f2 - r + r * math.cos(q)) for q in np.linspace(0, pi / 2, 9)[1:]]
    p += [(a, y) for y in np.linspace(f2 - r, b + rb, 10)[1:]]; p += [(a - rb + rb * math.cos(q), b + rb - rb * math.sin(q)) for q in np.linspace(0, pi / 2, 4)[1:]]
    p += [(x, b) for x in np.linspace(a - rb, 0, 5)[1:]]; q = [(-x, y) for x, y in p[1:-1]][::-1]; return [(x, y, z) for x, y in p + q]
zs = np.concatenate([np.linspace(Z0, 3.2, 26), np.linspace(3.26, Z1, 9)]); R = [ring(z) for z in zs]
c.loft('cab', R, True, flip=True); c.add('cab', R[-1], [tuple(range(len(R[-1])))[::-1]]); c.add('trim', R[0], [tuple(range(len(R[0])))])
n = len(R[0]); bv = np.array(R).reshape(-1, 3); bf = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(R) - 1) for j in range(n)]
tree = BVHTree.FromPolygons(bv.tolist(), bf)
def patch(k, mat, v, f, place, cut=.12, off=.006):
    bm = bmesh.new(); vs = [bm.verts.new((p[0], p[1], 0)) for p in v]
    for q in f:
        if len(set(q)) == len(q): bm.faces.new([vs[i] for i in q])
    v = np.asarray(v, float)
    for ax in (0, 1):
        lo, hi = v[:, ax].min(), v[:, ax].max(); no = (1, 0, 0) if ax == 0 else (0, 1, 0)
        for q in np.arange(lo + cut, hi - .01, cut): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(q if ax == 0 else 0, q if ax else 0, 0), plane_no=no)
    bm.verts.index_update(); out = []; d = None
    for p in bm.verts:
        o, d = place(p.co.x, p.co.y); loc, nor, _, _ = tree.ray_cast(Vector(o), Vector(d), 30)
        if loc is None: loc = tree.find_nearest(Vector(o) + Vector(d) * 4)[0]; nor = -Vector(d)
        m = nor if nor.dot(Vector(d)) < 0 else -nor; out.append(loc + m * off)
    F = [tuple(q.index for q in x.verts) for x in bm.faces]; P = [np.array(p) for p in out]; g = sum(np.cross(P[x[1]] - P[x[0]], P[x[2]] - P[x[0]]) for x in F[:40])
    k.add(mat, out, F if g @ np.array(d) < 0 else [x[::-1] for x in F]); bm.free()
def rr(x0, x1, y0, y1, r, m=5): return [(cx + r * math.cos(q), cy + r * math.sin(q)) for cx, cy, a in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, pi / 2), (x0 + r, y0 + r, pi), (x1 - r, y0 + r, 1.5 * pi)) for q in np.linspace(a, a + pi / 2, m)]
def rpoly(P, r, m=5):
    """Rounds the corners of an outline."""
    o = []; N = len(P)
    for i in range(N):
        a, b, d = (V(*P[(i + j) % N]) for j in (-1, 0, 1)); u = (a - b) / np.linalg.norm(a - b); q = (d - b) / np.linalg.norm(d - b); rr_ = min(r, np.linalg.norm(a - b) * .45, np.linalg.norm(d - b) * .45)
        for s in np.linspace(0, 1, m): e = (b + u * rr_) * (1 - s) ** 2 + 2 * b * s * (1 - s) + (b + q * rr_) * s * s; o.append(tuple(e))
    return o
P1 = lambda p: (p, [tuple(range(len(p)))])
front = lambda x, z: ((x, 5, z), (0, -1, 0)); sidep = lambda s: (lambda y, z: ((s * 5, y, z), (-s, 0, 0)))
def grown(p, e): q = V(*np.mean(p, 0)); p = np.array(p); return [tuple(q + (i - q) * (1 + e / np.linalg.norm(i - q) * 1.2)) for i in p]
# windscreen, black surround, side glass, seams
ws = rpoly([(-1.06, 2.08), (1.06, 2.08), (1.0, 2.94), (-1.0, 2.94)], .1); patch(c, 'trim', *P1(grown(ws, .05)), front, .1, .004); patch(c, 'glass', *P1(ws), front, .1, .009)
patch(c, 'trim', *P1(rpoly([(-.98, 1.98), (.98, 1.98), (.98, 2.05), (-.98, 2.05)], .02)), front, .1, .01)
for x in (-.55, .05, .6): c.pipe('trim', [(x, fy(2.05) + .02, 2.04), (x + .16, fy(2.2) + .025, 2.2), (x + .42, fy(2.42) - .0, 2.42)], .011, 5); c.pipe('trim', [(x + .14, fy(2.16) + .02, 2.12), (x + .5, fy(2.62) + .012, 2.68)], .008, 4)
for s in (1, -1):
    g = rpoly([(-.12, 2.05), (.74, 2.05), (.86, 2.12), (.72, 2.78), (-.12, 2.82)], .07); patch(c, 'trim', *P1(grown(g, .04)), sidep(s), .1, .004); patch(c, 'glass', *P1(g), sidep(s), .1, .009)
    g = rpoly([(.42, 2.05), (.445, 2.05), (.445, 2.8), (.42, 2.8)], .004); patch(c, 'trim', *P1(g), sidep(s), .1, .012)
    line = [(-.2, 1.14), (-.2, 2.8), (-.12, 2.93), (.68, 2.9), (.8, 2.8), (.96, 2.06), (.96, 1.5), (.92, 1.14)]     # door gap
    for a, b in zip(line, line[1:]):
        d = V(*b) - V(*a); d /= np.linalg.norm(d); m = V(-d[1], d[0]) * .006; patch(c, 'trim', *P1([tuple(V(*a) - m), tuple(V(*b) - m), tuple(V(*b) + m), tuple(V(*a) + m)]), sidep(s), .14, .003)
    patch(c, 'trim', *P1(rr(-.14, .06, 1.72, 1.8, .03)), sidep(s), .1, .004); c.box('cab', (s * 1.262, -.04, 1.775), (.03, .17, .03), .01)      # handle
    # rear side panel with the brand
    v, f = text('NONGOR', .27, FONT, spacing=1.05); patch(c, 'logo', np.stack([.36 + s * v[:, 0], v[:, 1] + 1.52], 1), f, sidep(s), .1, .005)
    # air deflector behind the cab
    c.loft('cab', [[(s * w1, -.86, z), (s * (w1 + .004), -1.0, z), (s * (w1 - .02), -e, z), (s * (w1 - .045), -e, z), (s * (w1 - .045), -.88, z)] for z, e, w1 in ((1.2, 1.34, 1.235), (2.2, 1.34, 1.235), (2.75, 1.28, 1.2), (3.05, 1.16, 1.15), (3.2, 1.05, 1.11))], True, flip=s > 0, cap1=True, cap0=True)
    # mirrors on arms
    for z in (2.72, 2.12): c.pipe('trim', [(s * 1.18, .92, z), (s * 1.36, 1.08, z + .03), (s * 1.46, 1.1, z)], .017, 6)
    c.box('trim', (s * 1.49, 1.1, 2.5), (.24, .15, .42), .05); c.box('chrome', (s * 1.49, 1.022, 2.5), (.2, .012, .37), .005); c.box('trim', (s * 1.49, 1.1, 2.14), (.24, .15, .2), .045); c.box('chrome', (s * 1.49, 1.022, 2.14), (.2, .012, .16), .005); c.box('cab', (s * 1.49, 1.165, 2.42), (.2, .06, .5), .028)
v, f = text('NONGOR', .2, FONT, spacing=1.16); patch(c, 'chrome', np.stack([-v[:, 0], v[:, 1] + 1.86], 1), f, front, .1, .014)
# sun visor and roof lights
for a, b in ((-1.04, 1.04),):
    q = [(x, fy(2.92) + .1 - .07 * (x / 1.04) ** 2, 2.985 - .02 * (x / 1.04) ** 2) for x in np.linspace(a, b, 15)]; c.loft('trim', [[(x, y - .22, z + .13) for x, y, z in q], q, [(x, y, z - .035) for x, y, z in q], [(x, y - .22, z + .1) for x, y, z in q]], flip=True); c.loft('trim', [[(x, y - .22, z + .1) for x, y, z in q], [(x, y, z - .035) for x, y, z in q]], flip=False)
for x in (-.86, -.3, 0, .3, .86): z = 3.24; c.box('amber', (x, fy(z) - .055 * x * x * 1.1 - .01, z), (.12, .09, .045), .015)
# ---- lower front: grille, bumper, headlights
g = rpoly([(-.86, 1.16), (.86, 1.16), (.92, 1.78), (-.92, 1.78)], .05); patch(c, 'trim', *P1(g), front, .1, .006)
for i in range(6): z = 1.24 + i * .092; h = .84 + i * .011; c.pipe('chrome' if i in (0, 5) else 'trim', [(x, fy(z) + .026 - .055 * x * x * 1.1, z) for x in np.linspace(-h, h, 11)], .017 if i in (0, 5) else .022, 6)
def bump(z0, z1, o, mat, hwid=1.25, back=.62):
    def r(z, k=0): return [(x, 1.47 + o - k - .055 * x * x, z) for x in np.linspace(-hwid + .2, hwid - .2, 13)]
    def full(z, k=0): m = r(z, k); e = m[-1]; side = [(hwid - .2 + .2 * math.sin(q), e[1] - .2 + .2 * math.cos(q), z) for q in np.linspace(0, pi / 2, 6)[1:]] + [(hwid - k, back, z)]; return [(-x, y, zz) for x, y, zz in side[::-1]] + m + side
    c.loft(mat, [full(z0 + .0, .05), full(z0 + .04), full(z1 - .04), full(z1, .05)], flip=False); c.loft(mat, [full(z1, .05), [(x * .82, y - .35, z) for x, y, z in full(z1, .05)]], flip=False); c.loft('trim', [full(z0, .05), [(x * .82, y - .35, z) for x, y, z in full(z0, .05)]], flip=True)
bump(.34, .66, .03, 'cab'); bump(.68, 1.13, .02, 'cab'); bump(.24, .34, -.02, 'trim')
for s in (1, -1):
    hx0 = s * .9; hy0 = 1.47 - .055 * .81 + .02
    c.loft('trim', [[(s * (q[0]), hy0 + .008 - .09 * max(0, q[0] - .9) ** 1 * 1.6 + e, q[1]) for q in rr(.64, 1.13, .74, 1.07, .06)] for e in (0, -.1)], True, flip=s < 0); c.add('chrome', [(s * q[0], hy0 - .05 - .144 * max(0, q[0] - .9), q[1]) for q in rr(.65, 1.12, .75, 1.06, .055)], [tuple(range(20))[::1 if s < 0 else -1]])
    for x in (.76, .97): c.lathe('chrome', [(.095, .0), (.085, -.02), (.03, -.05), (0, -.052)], (s * x, hy0 - .0 - .144 * max(0, x - .9), .93), 'y', 20, flip=False); c.lathe('lamp', [(.05, -.012), (.045, .0), (0, .004)], (s * x, hy0 - .012 - .144 * max(0, x - .9), .93), 'y', 16, flip=True)
    c.box('amber', (s * .88, hy0 - .02, .785), (.36, .03, .035), .01); c.loft('lens', [[(s * q[0], hy0 + .012 - .144 * max(0, q[0] - .9), q[1]) for q in rr(.65, 1.12, .75, 1.06, .055)], [(s * lerp(.885, q[0], .9), hy0 + .024 - .144 * max(0, q[0] - .9), lerp(.905, q[1], .9)) for q in rr(.65, 1.12, .75, 1.06, .055)]], True, flip=s > 0); c.add('lens', [(s * lerp(.885, q[0], .9), hy0 + .024 - .144 * max(0, q[0] - .9), lerp(.905, q[1], .9)) for q in rr(.65, 1.12, .75, 1.06, .055)], [tuple(range(20))[::1 if s < 0 else -1]])
    c.lathe('chrome', [(.075, 0), (.065, -.02), (0, -.03)], (s * .82, 1.465, .5), 'y', 18, flip=False); c.lathe('lens', [(.072, .0), (.06, .012), (0, .016)], (s * .82, 1.468, .5), 'y', 18, flip=True); c.box('trim', (s * .82, 1.45, .5), (.3, .02, .2), .04)
c.box('trim', (0, 1.505, .88), (.98, .02, .26), .03); c.box('plate', (0, 1.51, .5), (.52, .02, .13), .006); v, f = text('CTG 41-2087', .085, FONT, spacing=1.04); c.add('logo', np.stack([-v[:, 0], np.full(len(v), 1.5215), v[:, 1] + .5], 1), f)
for i in range(5): c.box('trim', (0, 1.522, .79 + i * .045), (.92, .02, .016), .004)
# ---- side skirts with the wheel arch, steps, guards
arch = lambda r, y0=0, m=15, a0=0, a1=pi: [(y0 + r * math.cos(q), .5 + r * math.sin(q)) for q in np.linspace(a0, a1, m)]
for s in (1, -1):
    o = [(.62, .36), (.66, .36), (.66, 1.13)] ; body = [(.7, 1.13), (.7, .62)] + [p for p in arch(.61, 0, 17, .2, pi - .2)] + [(-.72, .5), (-.72, .4), (-1.0, .4), (-1.0, 1.13)]
    c.prism('cab', body, s * .98, s * 1.245, 'x'); c.pipe('trim', [(s * 1.25, y, z) for y, z in arch(.605, 0, 21, .1, pi - .1)], .022, 6)
    c.loft('trim', [[(s * .62, y, z) for y, z in arch(.6, 0, 17, .1, pi - .1)], [(s * 1.24, y, z) for y, z in arch(.6, 0, 17, .1, pi - .1)]], flip=s < 0)
    for z in (.46, .76, 1.04): c.box('trim', (s * 1.2, -.86, z), (.12, .26, .06), .012); c.box('steel', (s * 1.21, -.86, z + .034), (.1, .24, .012), .003)
# ---- chassis, tanks, fifth wheel, axles
for s in (1, -1):
    c.box('frame', (s * .42, -2.3, .9), (.085, 7.2, .28), .01); c.box('frame', (s * .385, -2.3, 1.03), (.12, 7.2, .012)); c.box('frame', (s * .385, -2.3, .77), (.12, 7.2, .012))
    c.box('frame', (s * .42, .0, .62), (.1, 1.5, .06), .01)
    for y in np.linspace(-5.6, .9, 27): c.cyl('steel', (s * .46, y, .97), (s * .475, y, .97), .018, n=6); c.cyl('steel', (s * .46, y, .83), (s * .475, y, .83), .018, n=6)
for y in (1.1, -.9, -2.2, -3.0, -4.17, -5.4): c.box('frame', (0, y, .9), (.8, .12, .22), .01)
def tank(s, y0, y1, r=.33):
    p = [(math.copysign(abs(math.cos(q)) ** .55, math.cos(q)) * .33, math.copysign(abs(math.sin(q)) ** .55, math.sin(q)) * .31) for q in np.linspace(0, 2 * pi, 29)[:-1]]
    k_ = [[(s * .87 + a * f, y, .74 + b * f) for a, b in p] for y, f in ((y0, .9), (y0 + .04, 1), (y1 - .04, 1), (y1, .9))]; c.loft('tank', k_, True, flip=True); c.add('tank', k_[0], [tuple(range(28))[::1]]); c.add('tank', k_[-1], [tuple(range(28))[::-1]])
    for y in np.linspace(y0 + .2, y1 - .2, 3): c.loft('frame', [[(s * .87 + a * 1.03, y + e, .74 + b * 1.03) for a, b in p] for e in (-.03, .03)], True, flip=True)
    c.cyl('chrome', (s * .95, y1 - .22, 1.03), (s * .97, y1 - .22, 1.1), .06, n=14)
tank(1, -2.72, -1.12); tank(-1, -2.3, -1.12)
c.box('frame', (-.88, -2.62, .74), (.62, .5, .56), .05); c.cyl('steel', (-.86, -2.62, 1.0), (-.86, -2.62, 1.03), .2, n=18)   # battery box and air dryer
for i in range(3): c.cyl('steel', (.3 - i * .3, -1.6 - .3, .72), (.3 - i * .3, -1.6 + .35, .72), .1, n=12)
c.cyl('steel', (-1.02, -1.2, 1.1), (-1.02, -1.2, 3.1), .075, n=16); c.cyl('chrome', (-1.02, -1.2, 1.5), (-1.02, -1.2, 2.6), .1, n=16); c.pipe('steel', [(-1.02, -1.2, 3.08), (-1.02, -1.22, 3.2), (-1.02, -1.34, 3.3)], .07, 12)
c.box('frame', (0, -4.17, 1.09), (.95, .9, .1), .02); c.lathe('steel', [(0, .11), (.47, .11), (.49, .09), (.49, .05), (.42, .03)], (0, -4.05, 1.09), n=36, flip=True); c.box('frame', (0, -4.52, 1.17), (.2, .5, .1), .02)
for i in range(4):                             # suzie coils
    a0 = (-.36 + i * .24); pts = [(a0 + .055 * math.cos(q), -.95 - .9 * (q / 88), 2.0 + .055 * math.sin(q) - .75 * math.sin(pi * q / 88)) for q in np.linspace(0, 88, 176)]; c.pipe({0: 'red', 1: 'accent', 2: 'frame', 3: 'frame'}[i], pts, .009, 4)
for y in (0, -3.5, -4.85): c.cyl('frame', (-.85, y, .5), (.85, y, .5), .075, n=12); (c.lathe('frame', [(.0, -.24), (.2, -.2), (.26, 0), (.2, .2), (0, .24)], (0, y, .52), 'y', 18, flip=True) if y else None)
for s in (1, -1):
    for y in (-3.5, -4.85): c.loft('trim', [[(s * x, y + .62 * math.cos(q), .5 + .62 * math.sin(q)) for q in np.linspace(.35, pi - .35, 13)] for x in (.62, 1.24)], flip=s < 0); c.loft('trim', [[(s * x, y + .625 * math.cos(q), .5 + .625 * math.sin(q)) for q in np.linspace(.35, pi - .35, 13)] for x in (.62, 1.24)], flip=s > 0)
    c.box('trim', (s * .9, -5.55, .72), (.56, .06, .34), .02)
    for i, m in enumerate(('red', 'amber', 'red')): c.box(m, (s * (.74 + i * .16), -5.585, .8), (.13, .02, .13), .02)
# ------------------------------------------------------------------ trailer (container bottom at z = 1.24, from y = -2.02 to -14.21)
C0, C1, F = -2.02, -14.212, 1.24
for s in (1, -1):
    t.prism('trailer', [(C0 - .1, F - .02), (C0 - .1, F - .16), (-4.9, F - .16), (-5.5, F - .5), (C1 + .05, F - .5), (C1 + .05, F - .02)], s * .4, s * .52, 'x')
    for y in np.linspace(-6, -13.6, 14): t.box('trailer', (s * .46, y, F - .27), (.2, .012, .4))
    # landing legs, side guard, lights
    t.box('trailer', (s * .78, -5.95, .72), (.14, .16, 1.0), .015); t.box('steel', (s * .78, -5.95, .3), (.1, .12, .34), .01); t.box('steel', (s * .78, -5.95, .12), (.3, .3, .03), .01); t.cyl('trailer', (s * .74, -5.95, 1.0), (s * .46, -5.95, 1.0), .05, n=8)
    for z in (.62, .86): t.box('tank', (s * 1.2, -7.7, z), (.03, 3.0, .1), .01)
    for y in (-6.35, -7.7, -9.05): t.box('trailer', (s * 1.17, y, .82), (.05, .06, .56), .01); t.cyl('trailer', (s * 1.17, y, 1.02), (s * .5, y, 1.02), .03, n=6)
    for y in (-3.2, -6.4, -9.4, -13.0): t.box('amber', (s * 1.2, y, F - .1), (.02, .11, .04), .006)
    for y in (-10.3, -11.62, -12.94):
        t.loft('trim', [[(s * x, y + .6 * math.cos(q), .5 + .6 * math.sin(q)) for q in np.linspace(.3, pi - .3, 13)] for x in (.86, 1.25)], flip=s < 0); t.loft('trim', [[(s * x, y + .605 * math.cos(q), .5 + .605 * math.sin(q)) for q in np.linspace(.3, pi - .3, 13)] for x in (.86, 1.25)], flip=s > 0)
        t.box('frame', (s * .46, y + .2, .6), (.1, .7, .1), .02); t.cyl('frame', (s * .55, y - .3, .62), (s * .55, y - .3, .84), .12, n=14)
    for i, m in enumerate(('red', 'amber', 'red', 'lens')): t.lathe(m, [(.062, 0), (.055, -.015), (0, -.022)], (s * (.62 + i * .15), C1 - .075, .74), 'y', 16, flip=False)
    t.box('trim', (s * .84, C1 - .06, .74), (.66, .04, .18), .02)
for y in (C0 - .14, -6.6, -8.4, C1 + .14): t.box('trailer', (0, y, F - .1), (2.42, .2, .16), .015)
for y in (C0 - .1, C1 + .1):
    for s in (1, -1): t.box('steel', (s * 1.13, y, F - .005), (.18, .18, .03), .005); t.lathe('steel', [(.055, 0), (.055, .05), (.03, .085), (0, .09)], (s * 1.13, y, F), n=14); t.cyl('steel', (s * 1.13, y, F - .2), (s * 1.13, y, F - .3), .03, n=8); t.cyl('steel', (s * 1.13, y, F - .27), (s * 1.0, y, F - .27), .014, n=6)
t.box('trailer', (0, C1 - .02, .52), (2.4, .1, .14), .01); t.box('hazard', (-.8, C1 - .075, .52), (.7, .012, .11), .003); t.box('hazard', (.8, C1 - .075, .52), (.7, .012, .11), .003); t.box('plate', (0, C1 - .075, .74), (.5, .015, .12), .005)
for y in np.linspace(-6.0, -13.8, 9): t.box('trailer', (0, y, F - .3), (.84, .1, .14), .01)
for y in (-10.3, -11.62, -12.94): t.cyl('frame', (-.9, y, .5), (.9, y, .5), .07, n=12)
t.cyl('steel', (0, -4.05, F - .16), (0, -4.05, F - .24), .045, n=14)
# ------------------------------------------------------------------ wheel, 1.02 m high, .3 wide; outside is +x
RO = .51
prof = [(.29, -.135), (.36, -.15), (.44, -.152), (.485, -.14), (.505, -.118), (.507, -.085), (.494, -.083), (.494, -.068), (.51, -.066), (.51, -.008), (.496, -.006), (.496, .006), (.51, .008), (.51, .066), (.494, .068), (.494, .083), (.507, .085), (.505, .118), (.485, .14), (.44, .152), (.36, .15), (.29, .135)]
w.lathe('tyre', prof, axis='x', n=44, flip=True)
for i in range(44):
    a = 2 * pi * i / 44
    for s in (-1, 1):
        with w.push((0, 0, 0), (a + (.03 if s > 0 else 0), 0, 0)): w.box('tyre', (s * .112, 0, .503), (.05, .036, .022))
w.lathe('rim', [(.292, .135), (.3, .148), (.292, .15), (.28, .135), (.272, .06), (.262, .02), (.235, .012), (.205, .02), (.18, .062), (.165, .1), (.12, .105), (.118, .12)], axis='x', n=40, flip=True)
w.lathe('rim', [(.292, -.135), (.285, -.13), (.27, .0), (.262, .02)], axis='x', n=40); w.lathe('frame', [(.118, .12), (.112, .15), (.09, .17), (0, .172)], axis='x', n=24, flip=True)
for i in range(10): a = 2 * pi * (i + .5) / 10; w.cyl('chrome', (.09, .142 * math.cos(a), .142 * math.sin(a)), (.128, .142 * math.cos(a), .142 * math.sin(a)), .0145, n=6)
for i in range(10): a = 2 * pi * i / 10; w.cyl('trim', (.0405 - .012, .206 * math.cos(a), .206 * math.sin(a)), (.0405, .206 * math.cos(a), .206 * math.sin(a)), .026, n=12)
WHEELS = [(s * 1.08, 0, .51, s) for s in (1, -1)] + [(s * x, y, .51, s * e) for s in (1, -1) for y in (-3.5, -4.85) for x, e in ((1.09, 1), (.76, -1))]
TWHEELS = [(s * 1.06, y, .51, s) for s in (1, -1) for y in (-10.3, -11.62, -12.94)]
KITS = {'cab_': c, 'trailer_': t, 'wheel_': w}; GROUND = 0
if 'look.py' in ' '.join(sys.argv):
    full = Kit(); full.put(c); full.put(t)
    for x, y, z, s in WHEELS + TWHEELS: full.put(w, (x, y, z), (0, 0, 0 if s > 0 else pi))
    KITS = {'': full}
