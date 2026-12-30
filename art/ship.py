"""The feeder ship "Nongor Shapla": 172 m long, 27.6 m wide, about 1,800 TEU, the size that comes to Chattogram.
x = starboard, y = forward, z = up from the keel. The water stands at z = 8."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.path.join(HERE, 'fonts', 'mona-bold.ttf'); COND = os.path.join(HERE, 'fonts', 'mona-cond.ttf')
B, D, T, FD = 13.8, 14.2, 8.0, 17.4                     # half width, main deck, water, forecastle deck
STERN, STEM = -86., 86.
BAYS = [(-65.2, 11), (-27.6, 11), (-13.6, 11), (.4, 11), (14.4, 11), (28.4, 11), (42.4, 11), (56.2, 9)]; ROW = 2.47; HATCH = 16.55
LOOK.update(hull=((.012, .045, .12), 0, .35), boot=((.33, .028, .018), 0, .5), deck=((.24, .055, .03), 0, .7), white=((.8, .81, .79), 0, .4), glass=((.01, .02, .03), .2, .08), steel=((.28, .29, .3), .6, .5), hatch=((.2, .05, .03), 0, .6), dark=((.03, .032, .035), 0, .6), orange=((.85, .16, .02), 0, .4), rail=((.8, .81, .79), 0, .45), mark=((.85, .85, .83), 0, .5), rope=((.5, .42, .28), 0, .9), logo=((.93, .3, .06), 0, .4), wood=((.35, .2, .1), 0, .7), lash=((.4, .41, .42), .7, .45), green=((.02, .2, .09), 0, .5))
k = Kit()
# ------------------------------------------------------------------ hull
def top_edge(y): return D + (FD + 1.25 - D) * ss(57.5, 66, y)
def stem(z): return key([(3, 84.5), (5, 84.0), (6.6, 80.4), (8, 79.4), (10, 79.9), (12, 81.0), (14.2, 82.7), (17.4, 85.4), (19, 86.6)], z)
def stern(z): return key([(3, -70), (6, -77.5), (7.6, -82.5), (9, -85.2), (11, -86), (19, -86)], z)
def half(y, z):
    w = ss(T - 1, FD + 1, z); y0 = lerp(26, 47, w); ye = stem(z)
    if y > y0:
        t = min(1, (y - y0) / (ye - y0)); fine = 1 - t ** 1.72; full = (1 - t ** 2.35) ** .72; h = B * lerp(fine, full, w ** .8)
        if z < 7: # bulb
            q = max(0, 1 - ((z - 4.4) / 2.7) ** 2); b = 1.9 * math.sqrt(q) * ss(86, 82, y) ** .5 * ss(58, 72, y); h = max(h, b) if y < ye else 0
        return h
    if y < -40:
        wide = B * (1 - .13 * ss(-52, -86, y) ** 1.2); zb = 8.2 * ss(-44, -87, y) ** 1.1; zq = 9.6; f = max(0, 1 - max(0, (zq - z) / max(.05, zq - zb)) ** 2.3) ** .55 if z < zq else 1
        return wide * f
    return B
nu = 150; us = np.linspace(0, 1, nu); us = np.where(us < .3, .3 * (us / .3) ** 1.35, np.where(us > .62, 1 - .38 * ((1 - us) / .38) ** 1.45, us))
low = [4, 5, 6, 6.8, 7.4, 7.9, 8.4, 9.0, 9.05, 9.8, 10.8, 11.8, 12.8, 13.6, D]
def hull_row(z0, top=None):
    r = []
    for u in us:
        z = z0
        y = lerp(stern(z), stem(z), u)
        if top is not None:
            for _ in range(5): z = lerp(D, top_edge(y), top); y = lerp(stern(z), stem(z), u)
        r.append((half(y, z), y, z))
    r[-1] = (0, r[-1][1], r[-1][2]); return r
rows = [hull_row(z) for z in low] + [hull_row(0, t) for t in (.12, .3, .5, .7, .85, 1)]
def mir(r): return [(-x, y, z) for x, y, z in r]
i9 = low.index(9.0)
for m, a, b in (('boot', 0, i9 + 1), ('hull', i9 + 1, len(rows))):
    k.loft(m, rows[a:b], flip=True); k.loft(m, [mir(r) for r in rows[a:b]])
for side in (1, -1): k.loft('mark', [[(x * side * 1.0005, y, z) for x, y, z in r] for r in (hull_row(9.0), hull_row(9.05))], flip=side > 0)
# transom
k.loft('hull', [[(r[0][0] * s, r[0][1], r[0][2]) for s in np.linspace(-1, 1, 13)] for r in rows[i9 + 1:len(low)]], flip=False)
k.loft('boot', [[(r[0][0] * s, r[0][1], r[0][2]) for s in np.linspace(-1, 1, 13)] for r in rows[:i9 + 1]], flip=False)
# sheer strake: a round bar along the deck edge
for sd in (1, -1): k.pipe('hull', [(x * sd, y, z) for x, y, z in rows[len(low) - 1] if y < 58] , .11, 6)
# bulwark inside, its cap and its stays
fore = [y for y in np.linspace(57.6, 86.2, 46)]
def inner(y, z, o=.14): h = half(y, z); return max(0, h - o)
top_in = [(x, y, z) for x, y, z in rows[-1] if y > 57.4]
for sd in (1, -1):
    hi = [p for p in top_in if p[2] > FD + .05]; k.loft('white', [[(max(0, half(y, FD) - .16) * sd, y - .05, FD) for x, y, z in hi], [(max(0, x - .16) * sd, y - .05, z) for x, y, z in hi]], flip=sd < 0)
    k.pipe('hull', [(x * sd, y, z) for x, y, z in top_in], .12, 6)
    for x, y, z in top_in[8:-3:2]: xi = half(y, FD) - .16; k.prism('white', [(sd * xi, FD), (sd * (xi - .6), FD), (sd * (half(y, FD + 1) - .18), FD + 1.05)], y - .015, y + .015, 'y')
# decks
def deck(m, z, a, b, n, inset=0.05, seg=10):
    k.loft(m, [[(max(0, half(y, z) - inset) * s, y, z) for s in np.linspace(-1, 1, seg + 1)] for y in np.linspace(a, b, n)], flip=True)
deck('deck', D, STERN + .06, 63.2, 60); deck('deck', FD, 63, 84.9, 26, .16)
[k.loft('white', [[(half(63, zz) * s2 - .06 * s2, yy, zz) for s2 in np.linspace(-1, 1, 9)] for zz in np.linspace(D, FD, 5)], flip=fl) for yy, fl in ((62.95, False), (63.1, True))]
# breakwater
for sd in (1, -1): k.prism('white', [(0, 0), (0, 2.6), (.12, 2.6), (.5, .0)], 0, 1, 'x') if False else None
k.loft('white', [[(-9.6, 64.2, FD), (0, 67.4, FD), (9.6, 64.2, FD)], [(-9.6, 64.7, FD + 2.5), (0, 68, FD + 2.5), (9.6, 64.7, FD + 2.5)]], flip=False); k.loft('white', [[(-9.6, 64.1, FD), (0, 67.3, FD), (9.6, 64.1, FD)], [(-9.6, 64.6, FD + 2.5), (0, 67.9, FD + 2.5), (9.6, 64.6, FD + 2.5)]], flip=True)
for x in np.linspace(-9, 9, 13): y = 64.2 + 3.2 * (1 - abs(x) / 9.6); k.prism('white', [(y - 1.5, FD), (y, FD), (y + .5, FD + 2.4)], x - .04, x + .04, 'x')
# rubbing plates and scuppers along the side
for y in np.linspace(-78, 52, 27):
    for sd in (1, -1): k.box('dark', (sd * (half(y, 13.4) + .005), y, 13.35), (.06, .7, .16))
# ------------------------------------------------------------------ hatches, lashing bridges
for i, (y, n) in enumerate(BAYS):
    w = n * ROW
    if i == 0:
        for x in np.linspace(-w / 2 + .2, w / 2 - .2, 6):
            for yy in (y - 5.9, y + 5.9): k.box('white', (x, yy, (D + HATCH) / 2 - .15), (.5, .5, HATCH - D - .3), .04)
        for yy in (y - 5.9, y + 5.9): k.box('white', (0, yy, HATCH - .28), (w, .55, .5), .05)
        k.box('hatch', (0, y, HATCH - .2), (w - .2, 11.4, .16)); continue
    cw = min(w, 2 * (B - 1.55)) if n > 9 else w - 1.6
    k.box('hatch', (0, y, D + .95), (cw - .7, 12.3, 1.9), .06)
    for yy in np.linspace(y - 5.6, y + 5.6, 9):
        for sd in (1, -1): k.prism('hatch', [(sd * (cw / 2 - .36), D), (sd * (cw / 2 + .12), D), (sd * (cw / 2 - .36), D + 1.7)], yy - .03, yy + .03, 'y')
    for j in range(3): k.box('hatch', ((j - 1) * cw / 3, y, HATCH - .27), (cw / 3 - .06, 12.55, .5), .05); 
    for j in range(3):
        for q in np.linspace(-5, 5, 6): k.box('hatch', ((j - 1) * cw / 3, y + q, HATCH + .0), (cw / 3 - .5, .12, .05))
    for x in (np.arange(n) - (n - 1) / 2) * ROW:       # sockets under the boxes
        for dx in (-1.13, 1.13):
            for yy in (y - 5.95, y + 5.95): k.box('steel', (x + dx, yy, HATCH + .03), (.22, .2, .07))
def bridge(y, w, lv=2):
    """Lashing bridge between two bays."""
    n = max(5, round(w / 2 / ROW)); xs = np.linspace(-w / 2, w / 2, n + 1)
    for x in xs: k.box('white', (x, y, (D + HATCH + lv * 2.6) / 2), (.22, .5, HATCH + lv * 2.6 - D), .02)
    for l in range(lv):
        z = HATCH + .1 + l * 2.6; k.box('white', (0, y, z), (w + .3, .9, .1), .02); k.rail('rail', [(-w / 2, y - .42, z + .05), (w / 2, y - .42, z + .05)], every=ROW, bars=2, n=4); k.rail('rail', [(-w / 2, y + .42, z + .05), (w / 2, y + .42, z + .05)], every=ROW, bars=2, n=4)
    k.box('white', (0, y, HATCH + lv * 2.6 + .05), (w + .3, .55, .16), .02)
    for a, b in ((xs[0], xs[1]), (xs[-2], xs[-1])):
        for l in range(lv): z = HATCH + .15 + l * 2.6; k.cyl('white', (a, y, z), (b, y, z + 2.45), .06, n=6); k.cyl('white', (b, y, z), (a, y, z + 2.45), .06, n=6)
gaps = [(BAYS[i][0] + BAYS[i + 1][0]) / 2 for i in range(1, 7)]
for y in gaps: bridge(y, 26.6 if y < 45 else 22)
bridge(BAYS[1][0] - 7.0, 26.6); bridge(63.1 - .2, 20.5, 1)
# lashing rods on the lowest two tiers
for i, (y, n) in enumerate(BAYS):
    for x in (np.arange(n) - (n - 1) / 2) * ROW:
        for e in (-1, 1):
            if (i, e) in ((0, 1), (0, -1)): continue
            yy = y + e * 6.12
            for s2 in (-1, 1): k.cyl('lash', (x + s2 * 1.05, yy + e * .35, HATCH + .15), (x - s2 * 1.05, yy, HATCH + 2.65), .018, n=4, cap=False)
# deck pipes, side passage
for sd in (1, -1):
    for j, r in enumerate((.09, .07, .11)): k.pipe('green' if j == 1 else 'dark' if j == 2 else 'white', [(sd * (12.35 + j * .24), -34, D + .35), (sd * (12.35 + j * .24), 47, D + .35)], r, 7)
    k.rail('rail', [(sd * (half(y, D) - .16), y, D) for y in np.concatenate([[-85.6], np.linspace(-82, 57, 48)])], every=1.6, n=4)
    for y in np.linspace(-32, 46, 14): k.box('steel', (sd * 12.6, y, D + .18), (.75, .12, .34))
k.rail('rail', [(-half(-85.8, D) + .2, -85.75, D), (half(-85.8, D) - .2, -85.75, D)], n=4)
# ------------------------------------------------------------------ accommodation
H0, H1, HW = -49.5, -37.4, 12.4; DK = 2.85
def window(x, y, z, face, w=.62, h=.78):
    n = {'f': (0, 1), 'a': (0, -1), 's': (1, 0), 'p': (-1, 0)}[face]
    if n[0] == 0: k.box('white', (x, y, z), (w + .16, .09, h + .16), .02); k.box('glass', (x, y + n[1] * .03, z), (w, .06, h))
    else: k.box('white', (x, y, z), (.09, w + .16, h + .16), .02); k.box('glass', (x + n[0] * .03, y, z), (.06, w, h))
for d in range(6):
    z = D + d * DK; w = HW if d < 1 else 10.6; a, b = H0 + (.0 if d < 2 else .8), H1
    k.box('white', (0, (a + b) / 2, z + DK / 2), (2 * w, b - a, DK - .02), .05)
    k.box('white', (0, (a + b) / 2 - .5, z + DK), (2 * w + (3.4 if d else .6), b - a + 1.6 - .6, .14), .03)
    if d < 5:
        for sd in (1, -1):
            e = w + (1.7 if d else .3) - .08; k.rail('rail', [(sd * (w - 1), H0 - .9, z + DK + .07), (sd * e, H0 - .9, z + DK + .07), (sd * e, H1 - .15, z + DK + .07), (sd * w, H1 - .15, z + DK + .07)], every=1.4, n=4)
        k.rail('rail', [(-w + 1, H0 - .9, z + DK + .07), (w - 1, H0 - .9, z + DK + .07)], every=1.4, n=4)
    for x in np.linspace(-w + 1.3, w - 1.3, 11 if d else 9): window(x, H1, z + 1.65, 'f')
    for y in np.linspace(a + 1.6, b - 1.3, 6):
        for sd, f in ((1, 's'), (-1, 'p')): window(sd * w, y, z + 1.65, f, .55, .7)
    for x in (-7.5, -4.6, 4.6, 7.5): window(x, a, z + 1.65, 'a')
    k.box('steel', (1.6, a - .03, z + 1.12), (.95, .1, 2.0), .03); k.box('dark', (1.95, a - .1, z + 1.1), (.05, .06, .3))
    # outside stairs
    if d < 5:
        sd = 1 if d % 2 else -1; n = 11
        for i in range(n): t = (i + .5) / n; k.box('steel', (sd * lerp(-3.2, 1.2, t) - 6 * 0, a - 1.0, z + .1 + DK * t), (.3, .8, .04))
        for q in (-.42, .42): k.cyl('rail', (sd * -3.3, a - 1 + q, z + .1), (sd * 1.3, a - 1 + q, z + DK + .1), .05, n=5); k.cyl('rail', (sd * -3.3, a - 1 + q, z + 1.1), (sd * 1.3, a - 1 + q, z + DK + 1.1), .025, n=4)
# wheelhouse
z = D + 6 * DK; WZ = z + .07
k.box('white', (0, -42.4, z), (27.4, 9.4, .16), .04)
pl = [(-9.2, -47), (-9.2, -40.2), (-7.4, -38.3), (7.4, -38.3), (9.2, -40.2), (9.2, -47)]
def ring(o, zz): return [(x * (1 + o / 9.2), y + (o * .9 if y > -42 else 0), zz) for x, y in pl]
k.loft('white', [ring(0, WZ), ring(0, WZ + 1.05)], True, flip=False); k.loft('glass', [ring(-.03, WZ + 1.05), ring(.33, WZ + 2.25)], True); k.loft('white', [ring(.36, WZ + 2.25), ring(.4, WZ + 2.95)], True)
k.add('green', ring(.4, WZ + 2.95), [tuple(range(6))[::-1]])
P0, P1 = ring(-.0, WZ + 1.05), ring(.37, WZ + 2.25)
for i in range(6):
    a0, a1, b0, b1 = (V(*q) for q in (P0[i], P1[i], P0[(i + 1) % 6], P1[(i + 1) % 6])); m = max(1, round(np.linalg.norm(b0 - a0) / 1.25))
    for j in range(m + 1): t = j / m; k.cyl('white', a0 + (b0 - a0) * t, a1 + (b1 - a1) * t, .055, n=5, cap=False)
for sd in (1, -1):                       # bridge wings
    k.box('white', (sd * 11.9, -40.6, WZ + .55), (3.6, .1, 1.1), .02); k.box('white', (sd * 13.65, -42.2, WZ + .55), (.1, 3.3, 1.1), .02); k.box('white', (sd * 11.9, -43.8, WZ + .55), (3.6, .1, 1.1), .02); k.box('steel', (sd * 12.9, -41.2, WZ + .95), (.7, .5, 1.1), .04)
    k.cyl('white', (sd * 13.2, -42.2, z - .1), (sd * 10.6, -42.2, z - 2.8), .16, n=8); k.box('green' if sd > 0 else 'boot', (sd * 13.75, -41.6, WZ + .9), (.12, .5, .35), .03)
    k.rail('rail', [(sd * 9.2, -47.05, WZ), (sd * 13.6, -47.05, WZ), (sd * 13.6, -43.9, WZ)], every=1.3, n=4)
R = WZ + 2.95; k.rail('rail', [(-9, -46.8, R), (-9, -40, R), (-7.3, -38.3, R), (7.3, -38.3, R), (9, -40, R), (9, -46.8, R), (-9, -46.8, R)], every=1.5, n=4)
# mast, radars, domes
k.loft('white', [[(x * s, -43 + y * s, zz) for x, y in ((-.9, -.7), (.9, -.7), (.6, .7), (-.6, .7))] for s, zz in ((1, R), (.62, R + 6), (.4, R + 9.5))], True, cap1=True)
k.box('white', (0, -42.6, R + 5.2), (5.2, 1.1, .1), .02); k.rail('rail', [(-2.5, -42.1, R + 5.25), (2.5, -42.1, R + 5.25)], every=1, n=4); k.box('white', (0, -42.7, R + 7.6), (3.4, .16, .16)); k.cyl('white', (0, -43, R + 9), (0, -43, R + 12.6), .05, n=6)
for x, zz, w in ((0, R + 6.05, 3.7), (1.9, R + 5.9, 2.5)): k.cyl('white', (x, -42.0, zz - .8), (x, -42.0, zz), .22, n=10); k.box('white', (x, -42.0, zz + .14), (w, .24, .26), .05)
for x, y, r in ((-5.4, -44.5, .85), (5.6, -45, .62), (-3.4, -41, .4)): k.cyl('white', (x, y, R), (x, y, R + r * .9), r * .35, n=10); k.lathe('white', [(r * math.cos(t), R + r * 1.6 + r * math.sin(t)) for t in np.linspace(-1.2, pi / 2, 9)], (x, y, 0), n=18)
for x in (-7.6, 7.2, 3.6): k.cyl('steel', (x, -45.5, R), (x, -45.5, R + 4.6), .025, n=5)
for x in (-6, 6, 0): k.box('steel', (x, -38.5, R + .35), (.5, .35, .4), .05)
# casing and funnel
k.box('white', (0, -54, D + 5.2), (13.5, 7.2, 10.4), .06); k.box('white', (0, -54, D + 10.45), (14.6, 8.2, .12)); k.rail('rail', [(-7.2, -57.9, D + 10.5), (7.2, -57.9, D + 10.5), (7.2, -50.1, D + 10.5)], every=1.5, n=4); k.rail('rail', [(-7.2, -57.9, D + 10.5), (-7.2, -50.1, D + 10.5)], every=1.5, n=4)
def fun(zz, s): return [(3.1 * s * math.copysign(abs(math.cos(t)) ** .6, math.cos(t)), -54 - (zz - 24) * .06 + 2.9 * s * math.copysign(abs(math.sin(t)) ** .6, math.sin(t)), zz) for t in np.linspace(0, 2 * pi, 33)[:-1]]
fz = D + 10.5; k.loft('hull', [fun(fz, 1), fun(fz + 3.0, .985)], True); k.loft('logo', [fun(fz + 3.0, .985), fun(fz + 5.6, .97)], True); k.loft('hull', [fun(fz + 5.6, .97), fun(fz + 10.2, .95), fun(fz + 10.4, .9)], True); k.add('dark', fun(fz + 10.1, .9), [tuple(range(32))])
for x, y, r, h in ((0, -55, .75, 2.2), (-1.3, -53.8, .4, 1.8), (1.3, -53.8, .4, 1.8), (.1, -53, .28, 1.4), (-1, -56, .22, 1.2), (1.1, -56, .22, 1.2)): k.cyl('dark', (x, y - .5, fz + 9), (x, y - .5, fz + 10.2 + h), r, n=14, cap=False); k.cyl('steel', (x, y - .5, fz + 10.2 + h - .3), (x, y - .5, fz + 10.2 + h), r + .04, n=14, cap=False)
for sd in (1, -1):
    for i in range(4): 
        for j in range(3): k.box('dark', (sd * 6.77, -56.3 + j * 2.2, D + 2 + i * 2.2), (.06, 1.5, 1.2))
    # lifeboats in their davits
    bx, by, bz = sd * 13.1, -53.6, D + 5.4
    k.loft('orange', [[(bx + 1.25 * s * c, by + yy, bz + 1.35 * s * v) for c, v in ((math.cos(t) * (abs(math.cos(t)) ** -.25), math.sin(t) * (.82 if math.sin(t) > 0 else 1.0)) for t in np.linspace(0.001, 2 * pi + .001, 21)[:-1])] for yy, s in ((-3.7, .12), (-3.4, .5), (-2.6, .84), (-1, 1), (1.2, 1), (2.8, .82), (3.5, .46), (3.75, .1))], True, flip=True)
    k.box('orange', (bx, by - 1.4, bz + 1.35), (1.3, 1.5, .8), .15); k.box('glass', (bx, by - .62, bz + 1.45), (1.1, .1, .35)); k.pipe('dark', [(bx + sd * 1.27, by - 3, bz + .05), (bx + sd * 1.3, by + 3, bz + .05)], .05, 6)
    for yy in (-2.7, 2.7):
        k.pipe('white', [(bx - sd * 2.2, by + yy, D), (bx - sd * 2.2, by + yy, bz + 2.4), (bx - sd * 1.2, by + yy, bz + 3.3), (bx + sd * .2, by + yy, bz + 3.3)], .19, 8); k.cyl('steel', (bx, by + yy, bz + 3.2), (bx, by + yy, bz + 1.0), .03, n=5); k.box('white', (bx - sd * .9, by + yy, bz - 1.7), (2.8, .3, .25), .03)
    k.box('white', (sd * 12.1, by, bz - 1.95), (3.2, 8.4, .12), .02); k.rail('rail', [(sd * 13.6, by - 4.1, bz - 1.9), (sd * 13.6, by + 4.1, bz - 1.9)], every=1.4, n=4)
    for yy in (-4, 4): k.cyl('white', (sd * 13.2, by + yy, D), (sd * 13.2, by + yy, bz - 1.9), .1, n=7)
    # provision crane
    cx = sd * 9.4; k.cyl('white', (cx, -58.0, D), (cx, -58.0, D + 12.4), .42, .36, n=14); k.box('white', (cx, -58.2, D + 12.7), (.9, 1.4, 1.1), .08); k.cyl('white', (cx, -58.6, D + 12.9), (cx * 1.05, -50.6, D + 14.6), .22, .14, n=8); k.cyl('steel', (cx * 1.05, -50.8, D + 14.5), (cx * 1.05, -50.8, D + 11.5), .025, n=5)
# ------------------------------------------------------------------ mooring decks
def winch(x, y, z, r=0):
    with k.push((x, y, z), (0, 0, r)):
        k.box('steel', (0, 0, .12), (4.4, 1.7, .24), .04); k.box('green', (-1.7, 0, .75), (.75, 1.15, 1.1), .1); k.box('green', (.1, 0, .6), (.14, 1.1, 1.1), .03); k.box('green', (1.95, 0, .6), (.14, 1.1, 1.1), .03)
        k.cyl('rope', (-1.2, 0, .8), (0, 0, .8), .43, n=16); k.cyl('rope', (.25, 0, .8), (1.8, 0, .8), .46, n=16)
        for q in (-1.25, 0.02, .2, 1.85): k.cyl('steel', (q, 0, .8), (q + .06, 0, .8), .68, n=18)
        k.lathe('steel', [(.3, 2.05), (.22, 2.2), (.2, 2.5), (.3, 2.7), (.34, 2.74), (0, 2.75)], (0, 0, .8), 'x', 14)
def bitts(x, y, z, r=0):
    with k.push((x, y, z), (0, 0, r)):
        k.box('dark', (0, 0, .08), (1.7, .7, .16), .02)
        for q in (-.5, .5): k.lathe('dark', [(.2, .1), (.2, .85), (.27, .9), (.27, .98), (.22, 1.0), (0, 1.0)], (q, 0, 0), n=14)
def fairlead(x, y, z, r=0):
    with k.push((x, y, z), (0, 0, r)):
        k.box('dark', (0, 0, .06), (1.9, .55, .12), .02)
        for q in (-.7, 0, .7): k.lathe('steel', [(.2, .1), (.15, .3), (.15, .5), (.22, .66), (0, .68)], (q, 0, 0), n=12)
winch(-4.3, 72.6, FD, .12); winch(4.3, 72.6, FD, pi - .12); winch(0, 77.4, FD, 0)
for sd in (1, -1):
    bitts(sd * 6.6, 76, FD, sd * -.7); bitts(sd * 3.4, 80.6, FD, sd * -.9); bitts(sd * 9.2, 69.4, FD, sd * -1.2); fairlead(sd * (half(74.5, FD) - .9), 74.5, FD, sd * -1.05); fairlead(sd * (half(79.6, FD) - .8), 79.6, FD, sd * -.75)
    winch(sd * 5.6, -77.4, D, 0 if sd > 0 else pi); bitts(sd * 9.8, -81.6, D, 0); bitts(sd * 4.2, -83.6, D, 0); fairlead(sd * 7, -85.0, D, 0); bitts(sd * 11.2, -74.6, D, pi / 2); fairlead(sd * (half(-79, D) - .7), -79, D, pi / 2)
    # anchor chain and stopper, then the anchor in its pocket
    k.pipe('dark', [(sd * 1.5, 77.4, FD + .55), (sd * 3.2, 75.6, FD + .4), (sd * 5.2, 74.2, FD + .1)], .13, 6); k.box('dark', (sd * 3.2, 75.7, FD + .25), (.6, .6, .5), .05); k.cyl('dark', (sd * 5.3, 74.2, FD - .1), (sd * 5.5, 74.1, FD + .3), .5, n=14)
    ay, az = 74.6, 13.6; ax = half(ay, az); nx = V(1, .52, -.35); nx /= np.linalg.norm(nx)
    with k.push((sd * (ax + .02), ay, az), (0, 0, 0), (sd, 1, 1)):
        k.cyl('hull', -nx * .5, nx * .16, 1.15, 1.0, n=22); k.cyl('dark', nx * .1, nx * .19, .72, n=20)
        q = nx * .34; k.box('dark', q + V(0, 0, .1), (.34, .34, 1.9), .06); k.box('dark', q + V(.02, 0, -.95), (.6, 1.5, .5), .12)
        for e in (-1, 1): k.loft('dark', [[q + V(dx, e * (.62 + w1), zz + w2) for dx, w1, w2 in ((-.16, 0, 0), (.16, 0, 0), (.16, .24, 0), (-.16, .24, 0))] for zz in (-.95, -.2)] + [[q + V(.1, e * .78, .55)] * 4], True, flip=e > 0)
# fore mast, bell, hatch, vents
k.cyl('white', (0, 69.6, FD), (0, 69.6, FD + 9), .26, .15, n=12); k.box('white', (0, 69.6, FD + 7.6), (1.6, .8, .08)); k.box('steel', (0, 70, FD + 8.6), (.4, .4, .5), .05); k.rail('rail', [(-.8, 69.2, FD + 7.65), (.8, 69.2, FD + 7.65), (.8, 70, FD + 7.65), (-.8, 70, FD + 7.65)], every=.8, bars=2, n=4)
for i in range(16): k.box('steel', (0, 69.28, FD + .5 + i * .44), (.42, .04, .04))
for x, y, zz in ((-6.8, 70.8, FD), (6.8, 70.8, FD), (-2.6, 83 - 2, FD), (-9, -73, D), (9, -73, D), (0, -74.4, D), (10.8, -61 + 26, D), (-10.8, -35.2, D)): k.cyl('white', (x, y, zz), (x, y, zz + 1.1), .22, n=12); k.lathe('white', [(.24, 1.0), (.46, 1.05), (.46, 1.2), (.3, 1.42), (0, 1.5)], (x, y, zz), n=16)
k.box('deck', (2.4, 82, FD + .3), (1.1, 1.1, .6), .05); k.box('deck', (-1.4, -80.4, D + .4), (1.6, 1.2, .8), .05)
k.cyl('white', (0, -85.4, D), (0, -86.3, D + 5.2), .06, .035, n=8)   # flag staff
k.pipe('dark', [(5.5, 81.0 - 2.2, FD + .05), (2, 78.5, FD + .8)], .05, 5)
# gangway along the side
for sd in (1,): k.box('steel', (sd * 13.55, -43, D + .75), (.5, 9.5, .22), .03); k.rail('steel', [(sd * 13.75, -47.5, D + .8), (sd * 13.75, -38.5, D + .8)], h=.8, bars=2, every=1.2, n=4)
# ------------------------------------------------------------------ names and marks, laid on the plating
from mathutils.bvhtree import BVHTree
allv, allf, n0 = [], [], 0
for m in ('hull', 'boot'):
    a = k.m[m]; allv.append(np.concatenate(a[0])); allf += [tuple(i + n0 for i in q) for q in a[1]]; n0 += a[2]
tree = BVHTree.FromPolygons(np.concatenate(allv).tolist(), allf)
def side_text(m, s, size, font, y, z, side, spacing=1., cut=.6, off=.03):
    v, f = text(s, size, font, spacing=spacing); import bmesh
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in v]; [bm.faces.new([vs[i] for i in q]) for q in f if len(set(q)) == len(q)]
    lo, hi = v[:, 0].min(), v[:, 0].max()
    for c in np.arange(math.ceil(lo / cut) * cut, hi, cut): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(c, 0, 0), plane_no=(1, 0, 0))
    bm.verts.index_update(); out = []
    for p in bm.verts:
        yy = y + p.co.x * -side * -1 if side < 0 else y + p.co.x * 1; yy = y - p.co.x * side * -1 if False else (y + p.co.x if side > 0 else y - p.co.x); zz = z + p.co.y
        h = tree.ray_cast(Vector((side * 40, yy, zz)), Vector((-side, 0, 0)), 60)[0]; out.append(((h.x if h else side * half(yy, zz)) + side * off, yy, zz))
    k.add(m, out, [tuple(v.index for v in q.verts) for q in bm.faces]); bm.free()
for sd in (1, -1):
    side_text('mark', 'NONGOR', 6.4, FONT, 2, 11.75, sd, 1.12); side_text('mark', 'NONGOR SHAPLA', 1.25, FONT, 72.2, 16.2, sd, 1.06, .4)
    for i, d in enumerate(range(7, 13)): side_text('mark', f'{d}M', .3, FONT, 74.4 - (i * .1), d + .15, sd); side_text('mark', f'{d}M', .3, FONT, -80.5, d + .15, sd)
    side_text('mark', '⊙' if False else 'O', 1.3, FONT, -6, 9.9, sd); side_text('mark', '—', 1.6, FONT, -6, 10.0, sd)
v, f = text('NONGOR SHAPLA', 1.25, FONT, spacing=1.06); k.add('mark', np.stack([v[:, 0], np.full(len(v), -86.05), v[:, 1] + 12.4], 1), f); v, f = text('CHATTOGRAM', .85, FONT, spacing=1.1); k.add('mark', np.stack([v[:, 0], np.full(len(v), -86.05), v[:, 1] + 10.95], 1), f)
# the sign on the funnel: an anchor in a ring
for sd in (1, -1):
    x0 = sd * 3.12
    k.lathe('mark', [(1.02, 0), (1.16, 0), (1.16, .05), (1.02, .05)], (x0 - (.0 if sd > 0 else .05), -54.4, fz + 4.3), 'x', 32)
    for p, q in (((0, -.62), (0, .62)), ((-.34, .3), (.34, .3))): k.box('mark', (x0, -54.4 + (p[0] + q[0]) / 2, fz + 4.3 + (p[1] + q[1]) / 2), (.08, max(.13, abs(q[0] - p[0])), max(.13, abs(q[1] - p[1]))))
    k.pipe('mark', [(x0, -54.4 + .6 * math.cos(t), fz + 4.35 + .66 * math.sin(t)) for t in np.linspace(pi + .25, 2 * pi - .25, 13)], .07, 6)
if __name__ == '__main__' and '--' in sys.argv: pass

KITS = {'': k}
