"""A ship-to-shore crane, its trolley, and the spreader that holds the box.
x = along the quay, y = towards the sea, z = up. Kits: frame, trolley (origin at the rails of the boom), spreader (origin at the top of the container)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.path.join(HERE, 'fonts', 'mona-bold.ttf')
LOOK.update(red=((.62, .06, .025), 0, .42), white=((.8, .81, .79), 0, .4), steel=((.36, .37, .38), .7, .45), dark=((.03, .032, .035), 0, .6), rail=((.75, .5, .05), 0, .5), glass=((.01, .02, .03), .1, .06), mark=((.88, .88, .86), 0, .45), yellow=((.85, .47, .02), 0, .42), black=((.02, .02, .022), 0, .5), rope=((.09, .09, .095), .6, .5), lamp=((1, .95, .85), 0, .3), green=((.03, .25, .12), 0, .5))
f = Kit(); t = Kit(); s_ = Kit()
LX, SEA, LAND, HB = 9., 0., -20., 34.           # leg spacing, sea and land legs, underside of the boom
def beam(k, a, b, w, h, mat='red'):
    d, s, u, L = frame(a, b); A, B = V(*a), V(*b); v = [p + s * i * w / 2 + u * j * h / 2 for p in (A, B) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    q = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]; k.add(mat, v, q if np.dot(np.cross(v[1] - v[0], v[2] - v[0]), d) < 0 else [x[::-1] for x in q])
for x in (-LX, LX):
    for y in (SEA, LAND):
        beam(f, (x, y, 2.6), (x, y, HB + 1), 1.35, 1.6)
        f.box('red', (x, y, 2.5), (6.4, 1.3, 1.3), .08)
        for e in (-1, 1):                      # bogies
            f.box('red', (x + e * 2.3, y, 1.55), (3.3, .95, .75), .08)
            for q in (-.8, .8):
                f.box('dark', (x + e * 2.3 + q, y, .85), (1.35, .7, .6), .06)
                for r in (-.36, .36): f.cyl('steel', (x + e * 2.3 + q + r, y - .22, .36), (x + e * 2.3 + q + r, y + .22, .36), .34, n=20)
        f.box('rail', (x + math.copysign(3.75, x), y, 1.2), (.5, .5, .5), .06)
    beam(f, (x, LAND, 13), (x, SEA, 13), 1.2, 1.9); beam(f, (x, LAND + .4, 13.6), (x, SEA - .4, HB), .7, .7); beam(f, (x, LAND, HB + .4), (x, SEA, HB + .4), 1.1, 1.6)
    # A-frame
    beam(f, (x, SEA, HB + 1), (x * .5, -2.5, 58), 1.0, 1.1); beam(f, (x * .5, -2.5, 58), (x * .72, LAND, HB + 1), .55, .55)
for y in (SEA, LAND): beam(f, (-LX, y, 13), (LX, y, 13), 1.2, 1.9) if y == LAND else None; beam(f, (-LX, y, HB + .4), (LX, y, HB + .4), 1.2, 1.9)
beam(f, (-LX, SEA, 15.4), (LX, SEA, 15.4), 1.2, 1.9); beam(f, (-4.6, -2.5, 58), (4.6, -2.5, 58), 1.0, 1.2)
# boom: twin box girders with a walkway, from the back reach to over the ship
Y0, Y1 = -36., 44.
for x in (-3.1, 3.1):
    f.box('red', (x, (Y0 + Y1) / 2, HB + 2.7), (.95, Y1 - Y0, 2.1), .05); f.box('steel', (x * .82, (Y0 + Y1) / 2, HB + 1.75), (.22, Y1 - Y0, .22), .02); sd = math.copysign(1, x)
    f.box('steel', (x + sd * 1.05, (Y0 + Y1) / 2, HB + 2.0), (1.0, Y1 - Y0, .07)); f.rail('rail', [(x + sd * 1.5, Y0, HB + 2.05), (x + sd * 1.5, Y1, HB + 2.05)], every=2.4, bars=2, n=4, r=.03)
    for y in np.linspace(Y0 + 2, Y1 - 2, 27): f.prism('red', [(x + sd * .47, HB + 1.9), (x + sd * 1.45, HB + 1.96), (x + sd * .47, HB + 1.3)], y - .04, y + .04, 'y'); f.box('red', (x + sd * .5, y + 1.4, HB + 2.7), (.06, .1, 1.9))
for y in (Y0 + .5, -28, LAND, -10, SEA, 12, 25, Y1 - .5): f.box('red', (0, y, HB + 3.2), (6.2, .8, .9), .04)
for sd in (-1, 1):                             # stays
    top = (sd * 4.0, -2.5, 58.3)
    for y in (19., 38.): f.box('red', (sd * 3.1, y, HB + 4.0), (.5, 1.2, 1.0), .05); beam(f, (sd * 3.7, -2.3, 58.2), (sd * 3.1, y, HB + 4.3), .2, .42)
    beam(f, top, (sd * 3.1, Y0 + 5, HB + 4), .22, .4)
f.box('white', (0, -27.5, HB + 6.1), (7.4, 11.5, 4.6), .12); f.box('red', (0, -27.5, HB + 8.55), (7.7, 11.8, .3), .06)       # machinery house
for y in (-31, -28.6, -26.2, -23.8):
    for sd in (-1, 1): f.box('dark', (sd * 3.71, y, HB + 6.6), (.05, 1.2, .9)); 
v, fa = text('NONGOR', 2.6, FONT, spacing=1.08)
for sd in (-1, 1): p = np.stack([np.full(len(v), sd * 3.6), 9.5 + sd * v[:, 0], v[:, 1] * .62 + HB + 2.7], 1); f.add('mark', p, [q if sd > 0 else q for q in fa])
v, fa = text('NONGOR', 1.55, FONT, spacing=1.05); f.add('red', np.stack([-v[:, 0], np.full(len(v), -33.27), v[:, 1] + HB + 6.2], 1), fa)
# stairs up the land leg, landings, ladder
z = 2.0; i = 0
while z < HB - .5:
    a, b = ((LX + 1.4, LAND - 2.4, z), (LX + 1.4, LAND + 2.4, z + 3.2)); a, b = (a, b) if i % 2 == 0 else ((a[0], b[1], z), (b[0], a[1], z + 3.2)); ox = 0 if i % 2 == 0 else 1.0
    for q in (-.42, .42): beam(f, (a[0] + ox + q, a[1], a[2]), (b[0] + ox + q, b[1], b[2]), .05, .22, 'rail'); f.pipe('rail', [(a[0] + ox + q, a[1], a[2] + 1.05), (b[0] + ox + q, b[1], b[2] + 1.05)], .03, 4)
    for j in range(13): f.box('steel', (a[0] + ox, lerp(a[1], b[1], (j + .5) / 13), lerp(a[2], b[2], (j + .5) / 13)), (.8, .26, .03))
    f.box('steel', (LX + 1.9, b[1] + math.copysign(.6, b[1] - a[1]), b[2]), (2.0, 1.2, .06)); y = b[1] + math.copysign(1.15, b[1] - a[1]); f.rail('rail', [(LX + .95, y, b[2]), (LX + 2.85, y, b[2])], every=1, bars=2, n=4, r=.028); z += 3.2; i += 1
f.cyl('rail', (-LX - 1.6, SEA - 6, 5.2), (-LX - 1.1, SEA - 6, 5.2), 2.6, n=36); f.cyl('dark', (-LX - 1.7, SEA - 6, 5.2), (-LX - 1.0, SEA - 6, 5.2), 1.3, n=28)     # cable reel
f.box('white', (LX - 1.6, LAND + 1.8, 4.4), (1.6, 2.0, 2.2), .06)
LAMPS = [(x, y, HB + 1.2) for x in (-2.2, 2.2) for y in (-16., -6., 8., 22., 36.)] + [(x, y, 12.0) for x in (-LX, LX) for y in (-1.2, LAND + 1.2)]
for x, y, zz in LAMPS: f.box('dark', (x, y, zz), (.6, .45, .3), .04); f.box('lamp', (x, y, zz - .155), (.5, .36, .02))
f.lathe('red', [(.2, 0), (.2, .3), (0, .42)], (0, -2.5, 58.6), n=12)
# ------------------------------------------------------------------ trolley: z = 0 at the rails, runs along y
t.box('red', (0, 0, -.1), (6.0, 6.6, .5), .06); t.box('steel', (0, 0, .2), (5.0, 5.6, .12))
for x in (-2.5, 2.5):
    for y in (-2.7, 2.7): t.cyl('steel', (x - .1, y, .1), (x + .1, y, .1), .36, n=18)
for x in (-1.0, 1.0):
    for y in (-1.2, 1.2): t.cyl('steel', (x - .14, y, .55), (x + .14, y, .55), .42, n=20); t.box('yellow', (x, y, .4), (.5, .16, .8), .03)
t.box('white', (0, -5.0, -1.9), (2.4, 2.6, 2.6), .1); t.box('glass', (0, -3.68, -2.1), (2.0, .06, 1.7), .02); t.box('glass', (0, -4.6, -3.22), (1.7, 1.6, .06), .02); [t.box('glass', (x * 1.21, -4.8, -1.9), (.06, 1.7, 1.4), .02) for x in (-1, 1)]; t.box('red', (0, -4.6, -.45), (1.8, 2.4, .4), .04)
t.rail('rail', [(-3, -3.2, .2), (3, -3.2, .2)], every=1.5, n=4); t.rail('rail', [(-3, 3.2, .2), (3, 3.2, .2)], every=1.5, n=4)
# ------------------------------------------------------------------ spreader: a 40 foot box hangs under z = 0. Long side along y here (the container's own axis).
HYC, HXC = 12.192 / 2 - .089, 1.219 - .08
s_.box('yellow', (0, 0, .62), (1.5, 5.2, .56), .04); s_.box('black', (0, 0, .62), (1.56, .5, .6), .03)
for x in (-.42, .42): s_.box('yellow', (x, 0, .6), (.3, 11.3, .36), .025); s_.box('steel', (x, 0, .6), (.22, 11.9, .27), .02)
for sg in (-1, 1):
    y = sg * HYC; s_.box('yellow', (0, y, .5), (2.42, .4, .56), .035)
    for x in (-HXC, HXC):
        s_.box('yellow', (x, y, .22), (.32, .34, .3), .03); s_.lathe('steel', [(.045, .1), (.045, .02), (.05, -.02), (.052, -.055), (.03, -.085), (0, -.09)], (x, y, .0), n=14, flip=True); s_.cyl('steel', (x, y, .5), (x, y, .86), .06, n=12); s_.box('black', (x, y, .86), (.2, .2, .12), .02)
        ex = math.copysign(1, x)                # corner guides, folded up
        with s_.push((x + ex * .16, y + sg * .22, .6), (sg * .3, ex * -.35, 0)): s_.box('yellow', (0, 0, .25), (.09, .3, .85), .02); s_.box('yellow', (0, 0, -.25), (.3, .09, .4), .02)
        s_.cyl('steel', (x * .62, y + sg * .02, .82), (x, y + sg * .12, .82), .05, n=10)
    for x in np.linspace(-1.05, 1.05, 8): s_.prism('black', [(x - .07, .24), (x + .03, .24), (x + .13, .76), (x + .03, .76)], y + sg * .2005, y + sg * .204, 'y')
for x in (-.76, .76):
    for y in np.linspace(-2.3, 2.3, 12): s_.prism('black', [(y - .1, .36), (y + .08, .36), (y + .28, .88), (y + .1, .88)], x - .004 if x < 0 else x, x if x < 0 else x + .004, 'x')
for q in (-1.7, 1.7):                         # hydraulics, hoses
    s_.cyl('steel', (0, q, .95), (0, q + math.copysign(1.6, q), .95), .07, n=12); s_.box('steel', (0, q, .97), (.3, .3, .2), .03)
s_.box('black', (.36, .1, 1.04), (.5, .8, .3), .04); s_.box('green', (-.38, .3, 1.02), (.4, .7, .28), .05); s_.box('steel', (-.3, -.7, 1.02), (.5, .4, .28), .03)
for i in range(5): s_.pipe('black', [(.1 + i * .06, .6, .95), (.12 + i * .06, 1.2, 1.16 + i * .02), (.3 + i * .05, 2.2, .98), (.36, 3.2 + i * .1, .84)], .018, 5)
# head block with four sheaves
s_.box('yellow', (0, 0, 1.72), (1.9, 2.7, .34), .04); s_.box('yellow', (0, 0, 1.5), (1.1, 2.0, .2), .03)
for x in (-.72, .72):
    for y in (-1.05, 1.05):
        s_.cyl('steel', (x, y, .86), (x, y, 1.6), .07, n=12); s_.box('yellow', (x, y, .95), (.24, .3, .2), .03)
        for e in (-.13, .13): s_.prism('yellow', [(y - .34, 1.86), (y + .34, 1.86), (y + .2, 2.62), (y - .2, 2.62)], x + e - .025, x + e + .025, 'x')
        s_.lathe('steel', [(.1, -.07), (.33, -.07), (.36, -.075), (.36, -.05), (.3, -.012), (.3, .012), (.36, .05), (.36, .075), (.33, .07), (.1, .07)], (x, y, 2.3), 'x', 32, flip=True); s_.cyl('dark', (x - .19, y, 2.3), (x + .19, y, 2.3), .07, n=14)
for sg in (-1, 1):
    for x in np.linspace(-.85, .85, 7): s_.prism('black', [(x - .07, 1.555), (x + .04, 1.555), (x + .16, 1.885), (x + .05, 1.885)], sg * 1.3505, sg * 1.354, 'y')
v, fa = text('40.6 T', .2, FONT); 
for sg in (-1, 1): s_.add('black', np.stack([np.full(len(v), sg * .776), sg * v[:, 0] + 0, v[:, 1] + 1.18 - .56 + .0], 1), fa) if False else None
ROPES = [(x + e, y, 2.3) for x in (-.72, .72) for y in (-1.05, 1.05) for e in (0,)]
KITS = {'frame_': f, 'trolley_': t, 'spreader_': s_}; GROUND = 0
if 'look.py' in ' '.join(sys.argv):
    p = os.environ.get('PART', 'all'); full = Kit()
    if p == 'spreader': full.put(s_, (0, 0, 4))
    else: full.put(f); full.put(t, (0, 14, HB + 1.86)); full.put(s_, (0, 14, 22), (0, 0, pi / 2))
    KITS = {'': full}
