"""Preview pictures: blender -b --factory-startup --python look.py -- ship name:ex,ey,ez,tx,ty,tz,lens ..."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); t = time.time()
from kit import *; fresh(); a = sys.argv[sys.argv.index('--') + 1:]; import importlib; mod = importlib.import_module(a[0]); obs = []
for n, q in getattr(mod, 'KITS', {'': getattr(mod, 'k', None)}).items(): obs += q.build(n)
print('TRIS', tris(obs), 'in', round(time.time() - t, 1), 's', {o.name: tris([o]) for o in obs})
v = {}
for x in a[1:]: n, p = x.split(':'); q = [float(i) for i in p.split(',')]; v[n] = (q[:3], q[3:6], q[6])
if v: shot(os.environ.get('OUT', __import__('tempfile').gettempdir()) + '/' + a[0], v, int(os.environ.get('W', 900)), int(os.environ.get('H', 560)), int(os.environ.get('N', 16)), ground=getattr(mod, 'GROUND', None))
print('DONE', round(time.time() - t, 1), 's')
