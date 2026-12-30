"""Pictures for the 3D scenes. python tex.py SRC sky day|gold|dusk , python tex.py SRC foam|grunge|wake|skin|boxes|marks|map|ground
SRC holds the downloads: Poly Haven skies (CC0), Natural Earth land (public domain), Poly Haven ground photos (CC0) and the atlas from atlas.py."""
import sys, os, json, math, numpy as np
from PIL import Image, ImageDraw, ImageFont; Image.MAX_IMAGE_PIXELS = None
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = sys.argv[1]; OUT = os.path.join(HERE, '..', 'public', 'world'); os.makedirs(OUT, exist_ok=True); pi = math.pi
def save(a, n, q=88, **k): p = os.path.join(OUT, n); (Image.fromarray(np.clip(np.round(a), 0, 255).astype(np.uint8)) if isinstance(a, np.ndarray) else a).save(p, quality=q, method=5, **k); print(n, os.path.getsize(p) // 1024, 'KB')
def hdr(p):
    import cv2; os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'; return cv2.imread(p, cv2.IMREAD_UNCHANGED)[:, :, ::-1].astype(np.float32)
def noise(n, cells, seed, oct=5, fall=.5):
    """Tileable value noise, 0..1."""
    r = np.random.default_rng(seed); o = np.zeros((n, n)); amp = 1
    for i in range(oct):
        c = cells * 2 ** i
        if c > n: break
        g = r.random((c, c)); g = np.pad(g, 3, mode='wrap'); z = nd.zoom(g, n / c, order=3, mode='nearest', grid_mode=True); s = round(3 * n / c); o += amp * z[s:s + n, s:s + n]; amp *= fall
    o -= o.min(); return o / o.max()
def sky(n):
    H = hdr(f'{SRC}/{n}.hdr'); h, w = H.shape[:2]; Y = H.mean(2); up = Y[:h // 2]; i = np.unravel_index(nd.gaussian_filter(np.minimum(up, 4000), 1).argmax(), up.shape); el = (.5 - (i[0] + .5) / h) * pi; u = (i[1] + .5) / w; az = (u - .5) * 2 * pi
    J = Image.open(f'{SRC}/{n}.jpg').convert('RGB'); sm = np.asarray(J.resize((w, h), Image.BOX), np.float32) / 255; lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    a = lin(sm[:h // 2]).mean(2).ravel(); b = up.ravel(); m = (a > .01) & (a < .93); ed = np.quantile(a[m], np.linspace(0, 1, 24)); x = []; y = []
    for p, q in zip(ed, ed[1:]):
        s = m & (a >= p) & (a <= q)
        if s.sum() > 20: x.append(np.median(a[s])); y.append(np.median(b[s]))
    y = np.maximum.accumulate(np.array(y)); x = np.array(x); print(n, 'sun az', round(math.degrees(az), 1), 'el', round(math.degrees(el), 1), 'curve', [(round(float(p), 2), round(float(q), 2)) for p, q in list(zip(x, y))[::5]])
    W, R = (8192, 1024) if n != 'dusk' else (4096, 512); im = J if J.size[0] == W else J.resize((W, W // 2), Image.LANCZOS); A = lin(np.asarray(im.crop((0, W // 4 - R, W, W // 4)), np.float32) / 255); L = A.mean(2, keepdims=True); f = np.interp(L, np.concatenate([[0], x, [1.0]]), np.concatenate([[0], y, [max(y[-1] * 1.5, y[-1] + .3)]])); A = A * f / np.maximum(L, 1e-4)
    MAX = 3.0; save(np.sqrt(np.clip(A / MAX, 0, 1)) * 255, f'sky-{n}.webp', 86)
    E = np.minimum(H, 14.); E = np.asarray([np.asarray(Image.fromarray(E[:, :, c]).resize((512, 256), Image.BOX)) for c in range(3)]).transpose(1, 2, 0).copy(); g = lambda e: .02 + .98 * (1 - math.sin(e)) ** 5; deep = {'day': (.006, .05, .085), 'gold': (.02, .045, .06), 'dusk': (.012, .02, .035)}[n]
    for j in range(128, 256): e = (j - 127.5) / 256 * pi; F = min(.55, g(e) * .8); E[j] = E[255 - j] * F + np.array(deep) * (1 - F)
    save(np.sqrt(np.clip(E / 14, 0, 1)) * 255, f'env-{n}.webp', 92)
    json.dump(dict(az=az, el=el, zenith=[float(q) for q in H[int(h * .1):int(h * .22)].mean((0, 1))], horizon=[float(q) for q in np.median(H[int(h * .47):int(h * .495)], (0, 1))]), open(f'{HERE}/sky-{n}.json', 'w'))
def cells(n, count, seed, warp=None):
    """Tileable cell edges: distance to the second nearest point minus the nearest."""
    from scipy.spatial import cKDTree; r = np.random.default_rng(seed); p = r.random((count, 2)); g = np.array([p + (i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]).reshape(-1, 2); y, x = np.mgrid[0:n, 0:n] / n
    if warp is not None: x = x + warp[0]; y = y + warp[1]
    d, _ = cKDTree(g).query(np.stack([x.ravel() % 1, y.ravel() % 1], 1), k=2, workers=4); return ((d[:, 1] - d[:, 0]) * math.sqrt(count)).reshape(n, n)
def foam():
    n = 1024; w = [(noise(n, 5, s, 5, .55) - .5) * .13 for s in (1, 2)]; w2 = [(noise(n, 14, s, 5, .6) - .5) * .05 for s in (3, 4)]
    a = np.exp(-cells(n, 130, 5, w) * 7.5); b = np.exp(-cells(n, 900, 6, [w[0] + w2[0], w[1] + w2[1]]) * 5.); c = np.exp(-cells(n, 6000, 7, w2) * 3.2); br = noise(n, 6, 8, 6, .62)
    lace = np.clip(a * .62 + b * .42 + c * .16, 0, None) * (.55 + .75 * br); lace = (lace - lace.min()) / np.percentile(lace, 99.7); q = np.argsort(np.argsort(lace.ravel())).reshape(n, n) / n ** 2; lace = .5 * np.clip(lace, 0, 1) + .5 * q
    save(np.stack([lace, .5 * noise(n, 9, 9, 6, .68) + .5 * (b * .5 + c * .5), noise(n, 4, 10, 6, .55)], 2) * 255, 'foam.webp', 90)
def grunge():
    n = 1024; a = noise(n, 4, 11, 7, .62); f = nd.gaussian_filter(np.random.default_rng(3).random((n, n)), .7, mode='wrap'); f = (f - f.min()) / (f.max() - f.min()); r = np.random.default_rng(5); s = np.zeros((n, n))
    for _ in range(420): x = r.integers(n); y = r.integers(n); L = int(r.uniform(40, 420)); wd = r.uniform(.6, 3.5); t = np.arange(L); yy = (y + t) % n; v = r.uniform(.3, 1) * (1 - t / L) ** 1.4; [np.maximum.at(s, (yy, (x + dx) % n), v * math.exp(-(dx / wd) ** 2)) for dx in range(-9, 10)]
    save(np.stack([a, f, np.clip(s, 0, 1)], 2) * 255, 'grunge.webp', 88)
def wake():
    """Around the ship, 256 m wide and 768 m long, the bow 128 m from the top edge. R foam, G air under water, B height (0.5 = calm)."""
    W, HH = 512, 1536; m = 256 / W; x = (np.arange(W) + .5) * m - 128; y = 128 + 42 - 0 - (np.arange(HH) + .5) * .5; X, Y = np.meshgrid(x, y); ax = np.abs(X)
    BOW, ST = 79.4, -83.; half = np.interp(Y, [-83, -70, -50, -30, 26, 40, 52, 62, 70, 76, 79.4], [9.5, 11.8, 13.3, 13.8, 13.8, 12.9, 10.4, 7.2, 4.2, 1.7, 0]); half = np.where((Y > BOW) | (Y < ST), 0, half); d = ax - half; s = BOW - Y; aft = ST - Y
    n1 = nd.zoom(np.random.default_rng(1).random((97, 33)), (HH / 97, W / 33), order=3); n2 = nd.zoom(np.random.default_rng(2).random((385, 129)), (HH / 385, W / 129), order=3); wob = (n1 - .5) * 7 + (n2 - .5) * 2.6
    al = np.clip(s / 162, 0, 1); on = (s > 0) & (aft < 0)
    band = np.where(on, np.exp(-np.maximum(d, 0) / (1.0 + 4.2 * al ** .8)) * (.95 - .15 * al), 0)                    # white water along the plating
    crest = 2.2 + 21 * (1 - np.exp(-np.maximum(s, 0) / 95)) + np.maximum(s, 0) * .055 + wob * np.clip(s / 60, 0, 1); cw = .9 + 5.5 * np.clip(s / 150, 0, 1); bow = np.where(s > -1.5, np.exp(-((ax - crest) / cw) ** 2) * np.interp(s, [-1.5, 3, 40, 120, 260, 420], [0, 1, .95, .7, .3, 0]), 0)
    fill = np.where(s > 0, (ax < crest) * np.interp(s, [0, 20, 90, 200, 380], [.2, .5, .5, .26, 0]) * np.clip((crest - ax) / 6 + .2, 0, 1) * (d > -1), 0)
    ww = 12.5 + np.maximum(aft, 0) * .035 + wob * .5; t = np.maximum(aft, -6); tur = np.where(aft > -6, np.interp(t, [-6, 6, 60, 200, 450, 600], [.3, 1, .9, .56, .2, 0]) * (1 / (1 + np.exp((ax - ww) / 2.2))) * (.72 + .4 * np.exp(-((ax - ww * .78) / 5) ** 2) + .3 * np.exp(-(ax / 5) ** 2)), 0)
    foam = np.clip(np.maximum.reduce([band, bow, fill, tur]) , 0, 1); air = np.clip(np.where(aft > -8, np.interp(t, [-8, 8, 120, 400, 600], [.2, 1, .75, .25, 0]) * np.exp(-(ax / (ww * 1.05)) ** 4), 0) + .55 * nd.gaussian_filter(np.maximum(band, bow), 5), 0, 1)
    hgt = 1.5 * bow * np.exp(-np.maximum(s, 0) / 130) + .95 * np.exp(-((s - 3) / 9) ** 2 - (np.maximum(d, 0) / 5) ** 2) * (s > -8) - .55 * np.exp(-(np.maximum(d, 0) / 9) ** 2) * np.exp(-((Y - 4) / 45) ** 2) + .55 * np.exp(-((aft - 14) / 11) ** 2 - (ax / 11) ** 2)
    th = math.radians(19.5); k = 2 * pi / 42; arm = np.where(s > 0, .5 * np.cos(k * (s * math.sin(math.radians(54.7)) * .82 - ax * 1.06)) * np.exp(-((ax - s * math.tan(th) * .92) / (4 + s * .06)) ** 2) * np.interp(s, [0, 30, 260, 640], [0, 1, .5, 0]), 0); tr = np.where(aft > 0, .28 * np.cos(2 * pi * aft / 58) * np.exp(-(ax / 26) ** 2) * np.interp(aft, [0, 20, 420], [0, 1, 0]), 0); hgt = hgt + arm + tr
    fade = np.clip((128 - ax) / 14, 0, 1) * np.clip((np.arange(HH)[::-1][:, None]) / 90, 0, 1) * np.clip(np.arange(HH)[:, None] / 20, 0, 1); save(np.stack([foam * fade, air * fade, .5 + np.clip(hgt * fade, -2, 2) / 4], 2) * 255, 'wake.webp', 92)
def skin():
    """Panel lines, doors, dirt: grey pictures that darken the paint. Left half of the file: fuselage, right half: wing."""
    r = np.random.default_rng(4); W, H = 2048, 1024; im = Image.new('L', (W, H), 255); d = ImageDraw.Draw(im); mx = W / 64
    X = lambda m: m * mx; A = lambda a: a % 1 * H          # a: 0 belly, .25 right, .5 top, .75 left
    for m in (3.2, 5.3, 8.6, 12.4, 16.2, 20.0, 24.2, 28.4, 32.6, 36.8, 40.8, 44.6, 48.4, 52.0, 55.6, 58.6, 61.2): d.line([(X(m), 0), (X(m), H)], fill=176, width=2)
    for a in (.07, .15, .235, .33, .43, .57, .67, .765, .85, .93): d.line([(X(4), A(a)), (X(59), A(a))], fill=202, width=1)
    def door(m0, m1, a0, a1, f=128, w=2): d.rounded_rectangle((X(m0), A(a0), X(m1), A(a1)), 12, outline=f, width=w)
    door(5.6, 6.7, .2, .32); door(5.6, 6.7, .68, .8); door(9.4, 13.8, .67, .86, 110, 3); door(10.5, 13.2, .1, .2); door(42.6, 45.4, .1, .2); door(47.6, 48.8, .1, .19); door(4.9, 8.2, .95, .998, 140); door(4.9, 8.2, .002, .05, 140)
    for m in np.arange(3.2, 60, .53): d.line([(X(m), 0), (X(m), H)], fill=242, width=1) if r.random() < .8 else None
    a = np.asarray(im, np.float32) / 255; c = nd.zoom(r.random((9, 65)), (H / 9, W / 65), order=3); b = np.exp(-((np.minimum(np.arange(H), H - np.arange(H)) / H) / .11) ** 2)[:, None]; st = nd.gaussian_filter1d(r.random((H, W)), 60, axis=1); st = (st - st.min()) / (st.max() - st.min()); a = a * (1 - .16 * b * (.5 + st)) * (.955 + .05 * c)
    im = Image.new('L', (W, H), 255); d = ImageDraw.Draw(im); u = lambda o: o * W; v = lambda c, up: (.5 - .5 * c if up else .5 + .5 * c) * H
    for up in (True, False):
        for o in np.linspace(.05, .97, 15): d.line([(u(o), v(.1, up)), (u(o), v(.72, up))], fill=206, width=1)
        for c_ in (.1, .16, .34, .55): d.line([(u(.04), v(c_, up)), (u(.96), v(c_, up))], fill=196, width=2)
        d.line([(u(.1), v(.73, up)), (u(.7), v(.73, up))], fill=120, width=3)
        for a0, a1, c0 in ((.1, .24, .73), (.255, .33, .73), (.345, .68, .73), (.7, .9, .76)): d.rectangle([u(a0), min(v(c0, up), v(.995, up)), u(a1), max(v(c0, up), v(.995, up))], outline=112, width=3)
        if up: [d.rectangle([u(o), v(.72, True), u(o + .055), v(.62, True)], outline=150, width=2) for o in (.12, .18, .28, .34, .4, .46, .52, .58)]
        d.line([(u(.03), v(.05, up)), (u(.97), v(.05, up))], fill=150, width=2)
    b = np.asarray(im, np.float32) / 255; ss = nd.gaussian_filter1d(r.random((H, W)), 40, axis=0); ss = (ss - ss.min()) / (ss.max() - ss.min()); b = b * (.93 + .09 * ss); save(np.concatenate([a, b], 1) * 255, 'skin.webp', 84)
def boxes():
    L = lambda n: np.asarray(Image.open(f'{SRC}/../atlas/{n}.png').convert('RGB'), np.float32) / 255; C = np.zeros((1536, 2048, 3), np.float32); N = np.zeros_like(C); N[..., :2] = .5; at = {'side': (0, 0), 'roof': (0, 487), 'door': (0, 897), 'front': (410, 897)}
    for n, (x, y) in at.items():
        b, m, w, s = (L(f'{n}_{k}') for k in ('base', 'mask', 'normal', 'shade')); w = w * 2 - 1; t = {'side': (w[..., 1], w[..., 2]), 'door': (w[..., 0], w[..., 2]), 'front': (-w[..., 0], w[..., 2]), 'roof': (w[..., 1], -w[..., 0])}[n]; s = np.asarray(Image.fromarray((s[..., 0] * 255).astype(np.uint8)), np.float32) / 255; s = nd.median_filter(s, 3); h, q = s.shape
        C[y:y + h, x:x + q] = b * (.25 + .75 * s[..., None]); N[y:y + h, x:x + q] = np.stack([t[0] * .5 + .5, t[1] * .5 + .5, m[..., 0]], 2); print(n, q, h)
    save(C * 255, 'box-color.webp', 88); save(N * 255, 'box-normal.webp', 92)
F = lambda n, s: ImageFont.truetype(f'{HERE}/fonts/mona-{n}.ttf', s)
def anchor(d, x, y, s, f=255):
    w = max(2, round(s * .15)); d.line([(x, y - s * .55), (x, y + s * .95)], fill=f, width=w); d.line([(x - s * .5, y - s * .3), (x + s * .5, y - s * .3)], fill=f, width=w); d.ellipse([x - s * .25, y - s * 1.02, x + s * .25, y - s * .52], outline=f, width=w); d.arc([x - s * .85, y - s * .75, x + s * .85, y + s * .97], 12, 168, fill=f, width=w)
    for q in (-1, 1): d.polygon([(x + q * s * 1.08, y + s * .28), (x + q * s * .62, y + s * .16), (x + q * s * .88, y - s * .24)], fill=f)
def marks():
    """Eight sides for the stacked boxes, 1024 x 243 each: two columns, four rows."""
    K = 2; im = Image.new('L', (2048 * K, 1024 * K), 0); d = ImageDraw.Draw(im); val = {c: v for c, v in zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', [n for n in range(10, 39) if n % 11])}; chk = lambda c: sum((val[q] if q.isalpha() else int(q)) * 2 ** i for i, q in enumerate(c)) % 11 % 10
    def word(cx, cy, s, size, f='bold', sp=0):
        ft = F(f, round(size * K)); w = sum(d.textlength(c, ft) for c in s) + sp * K * (len(s) - 1); x = cx * K - w / 2
        for c in s: d.text((x, cy * K), c, 255, ft, anchor='lm'); x += d.textlength(c, ft) + sp * K
    for i, (w, size, sp, own) in enumerate((('NONGOR', 158, 4, 'NGRU'), ('NONGOR', 74, 3, 'NGRU'), ('SAMPAN', 132, 10, 'SPNU'), ('SHAPLA LINES', 84, 3, 'SHLU'), ('BADWIP', 120, 16, 'BDWU'), ('JOLPATH', 104, 6, 'JLPU'), ('', 0, 0, 'NGRU'), ('NONGOR COLD', 86, 3, 'NGRU'))):
        x0, y0 = i % 2 * 1024, i // 2 * 256; cx, cy = x0 + 512, y0 + 124
        if i == 1: anchor(d, (x0 + 250) * K, (cy) * K, 58 * K); word(x0 + 585, cy, w, size * 1.35, sp=sp)
        elif i == 4: word(cx, cy, w, size, 'cond', sp); d.rectangle([(x0 + 180) * K, (cy + 74) * K, (x0 + 844) * K, (cy + 82) * K], fill=255)
        elif i == 7: word(cx, cy + 6, w, size, sp=sp); d.rectangle([(x0 + 14) * K, (y0 + 34) * K, (x0 + 1010) * K, (y0 + 48) * K], fill=200)
        elif w: word(cx, cy, w, size, sp=sp)
        num = f'{(i * 91357 + 482913) % 1000000:06d}'; word(x0 + 926, y0 + 27, f'{own} {num} {chk(own + num)}', 17, 'med', .6); word(x0 + 968, y0 + 47, '45G1', 15, 'med', .5)
    im = im.resize((2048, 1024), Image.LANCZOS); save(im.convert('RGB'), 'marks.webp', 80)
    im = Image.new('L', (1024, 1024), 0); d = ImageDraw.Draw(im); K = 1; num = '482913'       # door marks of the hero box: number, weights, plate
    d.text((40, 60), 'NGRU', 255, F('bold', 104)); d.text((360, 60), num, 255, F('bold', 104)); d.rectangle([800, 62, 884, 166], outline=255, width=7); d.text((842, 114), str(chk('NGRU' + num)), 255, F('bold', 84), anchor='mm'); d.text((40, 190), '45G1', 255, F('bold', 84))
    for i, (a, b, c) in enumerate((('MAX. GROSS', '32,500 KG', '71,650 LB'), ('TARE', '3,820 KG', '8,420 LB'), ('NET', '28,680 KG', '63,230 LB'), ('CU. CAP.', '76.4 CU.M', '2,700 CU.FT'))): y = 350 + i * 142; d.text((40, y), a, 255, F('med', 46)); d.text((984, y), b, 255, F('med', 46), anchor='ra'); d.text((984, y + 58), c, 255, F('med', 46), anchor='ra')
    anchor(d, 130, 952, 44); d.text((210, 930), 'NONGOR', 255, F('bold', 62), anchor='lm'); save(im.convert('RGB'), 'door.webp', 85)
    im = Image.new('L', (2048, 512), 0); d = ImageDraw.Draw(im); anchor(d, 330, 268, 150); d.text((560, 262), 'NONGOR', 255, F('bold', 300), anchor='lm'); save(im.convert('RGB'), 'side.webp', 85)
    im = Image.new('RGB', (512, 384), (196, 198, 194)); d = ImageDraw.Draw(im); K_ = (24, 26, 30); d.rectangle([10, 10, 501, 373], outline=K_, width=4); d.text((256, 40), 'CSC SAFETY APPROVAL', K_, F('bold', 32), anchor='mm')
    for i, (a, b) in enumerate((('BD - CTG - 0417 / 2025', ''), ('DATE MANUFACTURED', '03 / 2025'), ('IDENTIFICATION NO.', 'NGRU 482913'), ('MAX. GROSS MASS', '32,500 KG'), ('ALLOW. STACKING 1.8 G', '216,000 KG'), ('RACKING TEST FORCE', '150,000 N'))): y = 84 + i * 46; d.line([(10, y - 8), (501, y - 8)], fill=(110, 112, 112), width=1); d.text((24, y + 12), a, K_, F('med', 22), anchor='lm'); d.text((488, y + 12), b, K_, F('med', 22), anchor='rm')
    save(im, 'plate.webp', 88)
def map_():
    j = json.load(open(f'{SRC}/land.json')); S = 8; im = Image.new('L', (360 * S, 180 * S), 0); d = ImageDraw.Draw(im)
    for f in j['features']:
        g = f['geometry']; P = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
        for p in P: d.polygon([((x + 180) * S, (90 - y) * S) for x, y in p[0]], fill=255); [d.polygon([((x + 180) * S, (90 - y) * S) for x, y in h], fill=0) for h in p[1:]]
    a = np.asarray(im); o = []; st = 1.55; row = 0; la = 77.
    while la > -56:
        for lo in np.arange(-180 + (st / 2 if row % 2 else 0), 180, st):
            if a[min(179 * S, int((90 - la) * S)), min(360 * S - 1, int((lo + 180) * S))] > 128: o += [round((lo + 180) / 360 * 65535), round((90 - la) / 180 * 65535)]
        la -= st * .866; row += 1
    np.array(o, '<u2').tofile(os.path.join(OUT, 'land.bin')); print('dots', len(o) // 2)
def ground():
    import urllib.request
    for n, o in (('concrete_floor_worn_001', 'quay'), ('asphalt_02', 'road')):
        T = []
        for k, m in (('diff', 'diff'), ('nor_gl', 'nor_gl'), ('rough', 'rough')):
            p = f'{SRC}/{n}_{k}.jpg'
            if not os.path.exists(p): urllib.request.urlretrieve(urllib.request.Request(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{n}/{n}_{m}_2k.jpg', headers={'User-Agent': 'Mozilla/5.0'}).full_url, p) if False else open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{n}/{n}_{m}_2k.jpg', headers={'User-Agent': 'Mozilla/5.0'})).read())
            T.append(np.asarray(Image.open(p).convert('RGB').resize((1024, 1024), Image.LANCZOS), np.float32))
        save(T[0], f'{o}-color.webp', 84); save(np.stack([T[1][..., 0], T[1][..., 1], T[2][..., 0]], 2), f'{o}-normal.webp', 88)
c = sys.argv[2]; {'sky': lambda: sky(sys.argv[3]), 'foam': foam, 'grunge': grunge, 'wake': wake, 'skin': skin, 'boxes': boxes, 'marks': marks, 'map': map_, 'ground': ground}[c]()
