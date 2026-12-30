"""Small modelling kit for Blender in the background. Everything is measured in metres.
Shapes are collected per material as plain arrays, then turned into one object per material."""
import bpy, math, sys, os, numpy as np
from mathutils import Matrix, Vector
pi = math.pi
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def V(*a): return np.array(a, float)
def lerp(a, b, t): return a + (b - a) * t
def ss(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))) if a != b else float(x >= b)
    return t * t * (3 - 2 * t)
def key(k, x):
    """Piecewise linear curve through (x, value) pairs."""
    return float(np.interp(x, [p[0] for p in k], [p[1] for p in k]))
def frame(p0, p1, up=(0, 0, 1)):
    d = V(*p1) - V(*p0); L = np.linalg.norm(d); d = d / L; u = V(*up)
    if abs(d @ u) > .98: u = V(0, 1, 0) if abs(d[1]) < .9 else V(1, 0, 0)
    s = np.cross(d, u); s /= np.linalg.norm(s); return d, s, np.cross(s, d), L
class Kit:
    def __init__(s): s.m = {}; s.U = {}; s.T = [Matrix.Identity(4)]
    def add(s, mat, v, f, uv=None):
        v = np.asarray(v, float); M = np.array(s.T[-1]); v = v @ M[:3, :3].T + M[:3, 3]
        if np.linalg.det(M[:3, :3]) < 0: f = [tuple(q)[::-1] for q in f]
        s.U.setdefault(mat, []).append(np.zeros((len(v), 2)) if uv is None else np.asarray(uv, float)); a = s.m.setdefault(mat, [[], [], 0]); a[0].append(v); n = a[2]; a[1] += [tuple(int(i) + n for i in q) for q in f]; a[2] += len(v)
    def push(s, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        from mathutils import Euler
        s.T.append(s.T[-1] @ Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*scale, 1)))
        return s
    def pop(s): s.T.pop()
    def __enter__(s): return s
    def __exit__(s, *a): s.pop()
    def put(s, other, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        with s.push(loc, rot, scale):
            for m, (v, f, n) in other.m.items(): s.add(m, np.concatenate(v), f, np.concatenate(other.U[m]))
    # ---- shapes
    def box(s, mat, c, d, b=0., skip=()):
        x, y, z = (q / 2 for q in d); c = V(*c)
        if b <= 0:
            v = [(i * x, j * y, k * z) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
            f = {'-x': (0, 1, 3, 2), '+x': (4, 6, 7, 5), '-y': (0, 4, 5, 1), '+y': (2, 3, 7, 6), '-z': (0, 2, 6, 4), '+z': (1, 5, 7, 3)}
            return s.add(mat, V(*v) + c if False else np.array(v) + c, [q for k, q in f.items() if k not in skip])
        b = min(b, x * .98, y * .98, z * .98); v = []; ix = {}
        for i in (-1, 1):
            for j in (-1, 1):
                for k in (-1, 1):
                    for ax, p in enumerate(((x, y - b, z - b), (x - b, y, z - b), (x - b, y - b, z))): ix[i, j, k, ax] = len(v); v.append((i * p[0], j * p[1], k * p[2]))
        f = []
        for ax in range(3):
            for sg in (-1, 1):
                o = [a for a in range(3) if a != ax]; q = []
                for a, b2 in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    t = [0, 0, 0]; t[ax] = sg; t[o[0]] = a; t[o[1]] = b2; q.append(ix[(*t, ax)])
                f.append(q)
        for ax in range(3):
            o = [a for a in range(3) if a != ax]
            for a in (-1, 1):
                for b2 in (-1, 1):
                    q = []
                    for e, w in ((-1, o[0]), (1, o[0]), (1, o[1]), (-1, o[1])):
                        t = [0, 0, 0]; t[ax] = e; t[o[0]] = a; t[o[1]] = b2; q.append(ix[(*t, w)])
                    f.append(q)
        for i in (-1, 1):
            for j in (-1, 1):
                for k in (-1, 1): f.append([ix[i, j, k, 0], ix[i, j, k, 1], ix[i, j, k, 2]])
        v = np.array(v); out = []
        for q in f:
            n = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); out.append(q if n @ v[q].mean(0) > 0 else q[::-1])
        s.add(mat, v + c, out)
    def cyl(s, mat, p0, p1, r, r1=None, n=12, cap=True, up=(0, 0, 1)):
        r1 = r if r1 is None else r1; d, a, b, L = frame(p0, p1, up); v = []
        for p, q in ((V(*p0), r), (V(*p1), r1)): v += [p + (a * math.cos(2 * pi * i / n) + b * math.sin(2 * pi * i / n)) * q for i in range(n)]
        f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        f = [q[::-1] for q in f] if np.dot(np.cross(v[1] - v[0], v[n] - v[0]), v[0] - V(*p0)) < 0 else f
        if cap: v = v; f += [tuple(range(n)) if np.dot(np.cross(v[1] - v[0], v[2] - v[0]), d) < 0 else tuple(range(n))[::-1]]; f += [tuple(range(n, 2 * n)) if np.dot(np.cross(v[n + 1] - v[n], v[n + 2] - v[n]), d) > 0 else tuple(range(n, 2 * n))[::-1]]
        s.add(mat, v, f)
    def pipe(s, mat, pts, r, n=8, closed=False, cap=True):
        P = [V(*p) for p in pts]; v = []; N = len(P)
        up = V(0, 0, 1); prev = None
        for i, p in enumerate(P):
            a = P[i - 1] if i or closed else p; b = P[(i + 1) % N] if i < N - 1 or closed else p
            t = b - a; t = t / np.linalg.norm(t)
            if prev is None: prev = np.cross(t, up if abs(t[2]) < .95 else V(1, 0, 0))
            e = prev - t * (prev @ t); e /= np.linalg.norm(e); prev = e; g = np.cross(t, e); k = 1.
            if 0 < i < N - 1 or closed:
                u, w = p - a, b - p; c = (u @ w) / (np.linalg.norm(u) * np.linalg.norm(w)); k = 1 / max(.5, math.sqrt((1 + c) / 2))
            v += [p + (e * math.cos(2 * pi * j / n) + g * math.sin(2 * pi * j / n)) * r * (k if k < 1.05 else 1 + (k - 1) * .6) for j in range(n)]
        f = [(i * n + j, i * n + (j + 1) % n, ((i + 1) % N) * n + (j + 1) % n, ((i + 1) % N) * n + j) for i in range(N if closed else N - 1) for j in range(n)]
        if cap and not closed: f += [tuple(range(n))[::-1], tuple(range((N - 1) * n, N * n))]
        s.add(mat, v, f)
    def loft(s, mat, rings, close=False, flip=False, cap0=False, cap1=False, uv=None):
        """Rings are equally long lists of points; close joins the last point of a ring to the first."""
        n = len(rings[0]); v = np.array(rings, float).reshape(-1, 3); f = []; w = n if close else n - 1
        for i in range(len(rings) - 1):
            for j in range(w):
                a, b = i * n + j, i * n + (j + 1) % n; q = [a, b, b + n, a + n]; p = v[q]; u = []
                for e in range(4):
                    if np.linalg.norm(p[e] - p[(e + 1) % 4]) > 1e-6: u.append(q[e])
                if len(u) > 2: f.append(u[::-1] if flip else u)
        if cap0: f.append(list(range(n)) if flip else list(range(n))[::-1])
        if cap1: f.append([(len(rings) - 1) * n + j for j in range(n)][::-1 if flip else 1])
        s.add(mat, v, f, None if uv is None else np.array(uv, float).reshape(-1, 2))
    def lathe(s, mat, prof, o=(0, 0, 0), axis='z', n=24, flip=False):
        """prof: (radius, height) pairs along the axis."""
        ax = {'z': (V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)), 'y': (V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)), 'x': (V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))}[axis]; o = V(*o)
        s.loft(mat, [[o + (ax[0] * math.cos(2 * pi * i / n) + ax[1] * math.sin(2 * pi * i / n)) * r + ax[2] * h for i in range(n)] for r, h in prof], True, flip)
    def prism(s, mat, poly, a, b, axis='x'):
        """Extrudes a flat outline from a to b. The outline lies across the axis: x -> (y,z), y -> (x,z), z -> (x,y)."""
        at = {'x': lambda p, t: (t, p[0], p[1]), 'y': lambda p, t: (p[0], t, p[1]), 'z': lambda p, t: (p[0], p[1], t)}[axis]; n = len(poly)
        area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n)); ccw = area > 0
        if axis == 'y': ccw = not ccw
        v = [at(p, a) for p in poly] + [at(p, b) for p in poly]; fwd = (b > a) == ccw
        f = [tuple(range(n))[::-1] if fwd else tuple(range(n)), tuple(range(n, 2 * n)) if fwd else tuple(range(n, 2 * n))[::-1]]
        f += [((i, (i + 1) % n, n + (i + 1) % n, n + i) if fwd else (n + i, n + (i + 1) % n, (i + 1) % n, i)) for i in range(n)]; s.add(mat, v, f)
    def quad(s, mat, a, b, c, d): s.add(mat, [a, b, c, d], [(0, 1, 2, 3)])
    def rail(s, mat, pts, h=1.1, bars=3, every=1.6, r=.022, n=5, posts=True):
        """Handrail along points on the deck."""
        P = [V(*p) for p in pts]
        for k in range(bars): z = V(0, 0, h * (k + 1) / bars); s.pipe(mat, [p + z for p in P], r if k == bars - 1 else r * .75, n)
        if posts:
            for i, (a, b) in enumerate(zip(P, P[1:])):
                L = np.linalg.norm(b - a); m = max(1, round(L / every))
                for j in range(m + (i == len(P) - 2)): p = a + (b - a) * j / m; s.cyl(mat, p, p + V(0, 0, h), r, n=n, cap=False)
    # ---- to Blender
    def build(s, name='', angle=38, mats=None, uv=None):
        obs = []
        for m, (v, f, n) in s.m.items():
            me = bpy.data.meshes.new(name + m); me.from_pydata(np.concatenate(v).tolist(), [], f); me.validate(); me.update()
            ob = bpy.data.objects.new(name + m, me); bpy.context.scene.collection.objects.link(ob); me.materials.append(material(m, mats)); u = np.concatenate(s.U[m])
            if np.abs(u).max() > 0: li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li); lay = me.uv_layers.new(name='uv'); lay.data.foreach_set('uv', u[li].astype(np.float32).ravel())
            for p in me.polygons: p.use_smooth = True
            me.set_sharp_from_angle(angle=math.radians(angle)); obs.append(ob)
        return obs
LOOK = {}
def material(name, look=None):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c, me, ro = ({**LOOK, **(look or {})}).get(name, ((.5, .5, .5), 0, .5))[:3]
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = me; b.inputs['Roughness'].default_value = ro; return m
def text(s, size, font, depth=0, spacing=1.):
    """A word as a flat mesh in the xy plane, centred. Returns vertices and faces."""
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.font = bpy.data.fonts.load(font, check_existing=True); c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = spacing; c.resolution_u = 6; c.extrude = depth
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    v = np.array([q.co[:] for q in me.vertices]); f = [tuple(p.vertices) for p in me.polygons]; bpy.data.objects.remove(o); return v, f
def tris(obs): return sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons)
def ao_vertex(obs, dist=3., samples=48, floor=False):
    """Contact shade per corner, stored as a colour."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get("TH", 7))
    w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = dist
    for o in obs:
        a = o.data.color_attributes.get('ao') or o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = a
        i = o.data.color_attributes.find('ao'); o.data.color_attributes.render_color_index = i
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
def shot(path, views, w=900, h=560, samples=24, sun=(.5, -.6, .75), ground=None, eevee=False):
    """views: name -> (eye, target, lens)"""
    sc = bpy.context.scene; wd = sc.world or bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.42, .58, .8, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .9
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 4; l.angle = .01; lo = bpy.data.objects.new('sun', l); sc.collection.objects.link(lo); lo.rotation_euler = Vector(sun).to_track_quat('Z', 'Y').to_euler()
    if ground is not None: bpy.ops.mesh.primitive_plane_add(size=4000, location=(0, 0, ground)); g = bpy.context.object; g.data.materials.append(material('ground', {'ground': ((.03, .09, .14), 0, .25)}))
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 5000
    sc.render.engine = 'BLENDER_EEVEE_NEXT' if eevee else 'CYCLES'
    if not eevee: sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get("TH", 7))
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.render.resolution_x = w; sc.render.resolution_y = h; out = []
    for n, (e, t, lens) in views.items():
        co.location = e; cam.lens = lens; d = Vector(t) - Vector(e); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{path}_{n}.png'; bpy.ops.render.render(write_still=True); out.append(sc.render.filepath)
    return out

def pchip(keys):
    """Smooth curve through (x, value) pairs that never overshoots."""
    x = np.array([p[0] for p in keys], float); y = np.array([p[1] for p in keys], float); h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x))
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0: a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    m[0], m[-1] = d[0], d[-1]
    def f(q):
        q = min(x[-1], max(x[0], q)); i = min(len(h) - 1, max(0, int(np.searchsorted(x, q) - 1))); t = (q - x[i]) / h[i]
        return float((2 * t ** 3 - 3 * t * t + 1) * y[i] + (t ** 3 - 2 * t * t + t) * h[i] * m[i] + (3 * t * t - 2 * t ** 3) * y[i + 1] + (t ** 3 - t * t) * h[i] * m[i + 1])
    return f
