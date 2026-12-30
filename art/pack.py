"""Bakes contact shade into the corners of a model and writes it for the browser: blender -b --factory-startup --python pack.py -- ship
File: gzip of [length of header][header JSON][streams]. Every stream is 16 bit, stored as differences, low bytes first, then high bytes (lib/three/mesh.ts reads it)."""
import sys, os, time, json, gzip, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); t0 = time.time()
from kit import *; import importlib
name = sys.argv[sys.argv.index('--') + 1]; fresh(); mod = importlib.import_module(name); HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'public', 'world'); os.makedirs(OUT, exist_ok=True)
CFG = {'ship': (4.5, 20), 'plane': (3., 16), 'container': (.7, 16), 'truck': (1.1, 16), 'crane': (6., 16)}[name]
def hide(obs, h):
    for o in obs: o.hide_render = h; o.hide_set(h)
parts = {}
for n, q in mod.KITS.items(): parts[n] = q.build(n)
def outward(objs, others):
    """Blender shows both sides of a face, the browser only the front. Every connected sheet is turned to the side that looks into the open."""
    from mathutils.bvhtree import BVHTree
    V_, F_, n0 = [], [], 0
    for o in objs + others:
        v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); V_.append(v.reshape(-1, 3)); F_ += [tuple(i + n0 for i in p.vertices) for p in o.data.polygons]; n0 += len(o.data.vertices)
    tree = BVHTree.FromPolygons(np.concatenate(V_).tolist(), F_); rng = np.random.default_rng(1); turned = 0; far = 6 * CFG[0]
    for o in objs:
        me = o.data; e = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); n = len(me.vertices); lab = np.arange(n); groups = {}
        while True:                              # every vertex takes the lowest number among its neighbours, until nothing changes
            m = np.minimum(lab[e[:, 0]], lab[e[:, 1]]); new = lab.copy(); np.minimum.at(new, e[:, 0], m); np.minimum.at(new, e[:, 1], m); new = new[new]
            if (new == lab).all(): break
            lab = new
        for p in me.polygons: groups.setdefault(lab[p.vertices[0]], []).append(p.index)
        flip = []
        for g in groups.values():
            ar = np.array([me.polygons[i].area for i in g]); 
            if ar.sum() <= 0: continue
            pick = rng.choice(g, min(len(g), 24), replace=False, p=ar / ar.sum()) if (ar > 0).sum() >= min(len(g), 24) else g; sc = 0.
            for i in pick:
                p = me.polygons[i]; N = Vector(p.normal); c = Vector(p.center); a = 0.
                if N.length < .5: continue
                for _ in range(6):
                    d = Vector(rng.normal(size=3)).normalized() * .75 + N; d.normalize(); h1 = tree.ray_cast(c + N * 1e-3, d, far)[3]; d2 = d - 2 * d.dot(N) * N; h2 = tree.ray_cast(c - N * 1e-3, d2, far)[3]; a += (h1 if h1 is not None else far) - (h2 if h2 is not None else far)
                sc += a * p.area
            if name == 'ship' and me.materials[0].name == 'deck': up = sum(me.polygons[i].normal.z * me.polygons[i].area for i in g); sc = up if abs(up) > .5 * ar.sum() else sc      # decks look up, whatever stands on them
            if sc < -1e-6: flip += g
        if flip:
            turned += len(flip); sharp = [ed.use_edge_sharp for ed in me.edges]
            for i in flip: me.polygons[i].flip()
            me.update(); me.edges.foreach_set('use_edge_sharp', sharp); me.update()
    print('TURNED', turned, 'faces PACK', flush=True)
extra = []                                       # things that throw shade but are not written
def proxy(q):
    for o in q.build('_x'): extra.append(o)
if name == 'ship':
    p = Kit(); TIERS = [4, 5, 5, 5, 5, 4, 3]
    for (y, n), t in zip(mod.BAYS, [4, 5, 5, 5, 5, 4, 3, 2]): p.box('px', (0, y, mod.HATCH + t * 2.9 / 2 + .06), (n * mod.ROW - .1, 12.1, t * 2.9))
    proxy(p)
if name == 'truck':
    p = Kit(); p.box('px', (0, (mod.C0 + mod.C1) / 2, mod.F + 1.5), (2.42, 12.1, 2.9)); [p.cyl('px', (x - .15, y, z), (x + .15, y, z), .5, n=24) for x, y, z, s in mod.WHEELS + mod.TWHEELS]; p.box('px', (0, -6, -.05), (12, 30, .1)); proxy(p)
if name == 'plane':
    p = Kit(); [p.put(mod.fan, (e[0], e[1] + .95, e[2])) for e in mod.ENG]; proxy(p)
if name == 'crane': pass
for n in parts: outward(parts[n], [])
def bake(obs, others):
    al = [o for v in parts.values() for o in v] + extra
    for o in al: o.hide_render = o not in obs and o not in others
    ao_vertex(obs, CFG[0], CFG[1])
if name == 'truck': bake(parts['cab_'] + parts['trailer_'], extra); bake(parts['wheel_'], [])
elif name == 'plane': bake(parts[''], extra); bake(parts['fan_'], [])
elif name == 'container': bake(parts['shell_'] + parts['cargo_'], []); bake(parts['doorL_'], []); bake(parts['doorR_'], [])
elif name == 'crane': [bake(parts[n], []) for n in parts]
else: bake(sum(parts.values(), []), extra)
print('BAKED', round(time.time() - t0, 1), flush=True)
streams = []; head = []
def put(a):                                      # a: (n, k) of whole numbers 0..65535
    a = np.asarray(a, np.int64); a = a.reshape(len(a), -1); d = np.diff(a, axis=0, prepend=0) & 0xffff; d = d.T.ravel(); o = sum(len(x) for x in streams); streams.append((d & 255).astype(np.uint8).tobytes()); streams.append((d >> 8).astype(np.uint8).tobytes()); return o
tot = 0
for n, obs in parts.items():
    for o in obs:
        me = o.data; me.calc_loop_triangles(); L = len(me.loops); T = len(me.loop_triangles)
        vi = np.empty(L, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        no = np.empty(L * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); tr = np.empty(T * 3, np.int32); me.loop_triangles.foreach_get('loops', tr)
        ca = np.empty(L * 4, np.float32); me.color_attributes['ao'].data.foreach_get('color', ca); ao = ca.reshape(-1, 4)[:, 0]
        uv = None
        if me.uv_layers: uv = np.empty(L * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
        P = co[vi][:, [0, 2, 1]] * (1, 1, -1); N = no[:, [0, 2, 1]] * (1, 1, -1)      # three.js: y up, forward = -z
        lo = P.min(0); sz = np.maximum(P.max(0) - lo, 1e-6); pq = np.round((P - lo) / sz * 65535).astype(np.int64)
        s = np.abs(N).sum(1, keepdims=True); s[s == 0] = 1; e = N / s; m = e[:, 2] < 0; x, y = e[:, 0].copy(), e[:, 1].copy(); e[m, 0] = (1 - np.abs(y[m])) * np.where(x[m] >= 0, 1, -1); e[m, 1] = (1 - np.abs(x[m])) * np.where(y[m] >= 0, 1, -1)
        nq = np.round((e[:, :2] * .5 + .5) * 4094).astype(np.int64); cols = [pq, nq]
        if uv is not None: ul = uv.min(0); us = np.maximum(uv.max(0) - ul, 1e-6); cols.append(np.round((uv - ul) / us * 65535).astype(np.int64))
        K = np.concatenate(cols, 1); u, inv = np.unique(K, axis=0, return_inverse=True); inv = inv.ravel(); a = np.bincount(inv, ao) / np.bincount(inv); ix = inv[tr]; t = ix.reshape(-1, 3); ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2]); t = t[ok]; ix = t.ravel()
        first = np.full(len(u), len(ix)); np.minimum.at(first, ix, np.arange(len(ix))); order = np.argsort(first); order = order[first[order] < len(ix)]; rank = np.empty(len(u), np.int64); rank[order] = np.arange(len(order)); ix = rank[ix]; u = u[order]; a = a[order]
        h = dict(part=n.strip('_') or 'main', mat=me.materials[0].name, v=len(u), i=len(ix), lo=[round(float(q), 5) for q in lo], sz=[round(float(q), 5) for q in sz], p=put(u[:, :3]), n=put(u[:, 3:5]), a=put(np.round(np.clip(a, 0, 1) * 255)))
        if uv is not None: h.update(uv=put(u[:, 5:7]), ul=[float(q) for q in ul], us=[float(q) for q in us])
        d = np.diff(ix, prepend=0); z = np.where(d >= 0, d * 2, -d * 2 - 1); h['ix'] = put(np.cumsum(z & 0xffff) & 0xffff); h['iy'] = put(np.cumsum(z >> 16) & 0xffff) if (z >> 16).any() else -1; head.append(h); tot += len(ix) // 3
J = json.dumps(head, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4); raw = struct.pack('<I', len(J)) + J + b''.join(streams); z = gzip.compress(raw, 9); open(os.path.join(OUT, name + '.mesh'), 'wb').write(z)
print('PACK', name, 'tris', tot, 'verts', sum(h['v'] for h in head), 'KB', len(z) // 1024, 'time', round(time.time() - t0, 1), flush=True)
info = {k: getattr(mod, k) for k in ('BAYS', 'ROW', 'HATCH', 'WHEELS', 'TWHEELS', 'ROPES', 'LAMPS', 'ENG', 'PIV', 'HB') if hasattr(mod, k)}
json.dump(info, open(os.path.join(HERE, name + '.json'), 'w'), default=lambda q: [float(i) for i in q])
