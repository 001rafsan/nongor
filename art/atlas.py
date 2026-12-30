"""Photographs the detailed container straight on from four sides, for the hundreds of boxes in the stacks:
blender -b --factory-startup --python atlas.py -- OUTDIR. Pictures: base (paint white, the rest in its own colour), mask (paint = white), normal, shade."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit import *
fresh(); import container as C; out = sys.argv[sys.argv.index('--') + 1]; os.makedirs(out, exist_ok=True)
full = Kit(); full.put(C.KITS['shell_']); full.put(C.KITS['doorL_'], C.PIV['doorL_']); full.put(C.KITS['doorR_'], C.PIV['doorR_']); obs = full.build('a_')
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = 6; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.render.film_transparent = False
w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .5
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
L, W, H = C.L, C.W, C.H; PX = 168
VIEW = {'side': ((20, 0, H / 2), (0, 0, H / 2), L, H), 'door': ((0, -20, H / 2), (0, 0, H / 2), W, H), 'front': ((0, 20, H / 2), (0, 0, H / 2), W, H), 'roof': ((0, 0, 20), (0, 0, 0), L, W)}
paint = {'paint', 'cast'}
def look(kind):
    for m in bpy.data.materials:
        m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(e.outputs[0], o.inputs[0]); nm = m.name.split('_')[-1]
        if kind == 'base': e.inputs[0].default_value = (1, 1, 1, 1) if nm in paint else tuple(v ** (1 / 2.2) for v in C.LOOK.get(nm, ((.5, .5, .5),))[0]) + (1,)
        if kind == 'mask': e.inputs[0].default_value = (1, 1, 1, 1) if nm in paint else (0, 0, 0, 1)
        if kind == 'normal':
            g = nt.nodes.new('ShaderNodeNewGeometry'); a = nt.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); nt.links.new(g.outputs['Normal'], a.inputs[0]); nt.links.new(a.outputs[0], e.inputs[0])
        if kind == 'shade': a = nt.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 16; a.inputs['Distance'].default_value = .22; nt.links.new(a.outputs['Color'], e.inputs[0])
for kind, n in (('base', 9), ('mask', 9), ('normal', 9), ('shade', 9)):
    look(kind); sc.cycles.samples = n; sc.cycles.max_bounces = 0
    for v, (e, t, a, b) in VIEW.items():
        co.location = e; d = Vector(t) - Vector(e); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler() if v != 'roof' else (0, 0, pi / 2); cam.ortho_scale = max(a, b); sc.render.resolution_x = round(a * PX); sc.render.resolution_y = round(b * PX); sc.render.filepath = f'{out}/{v}_{kind}.png'; bpy.ops.render.render(write_still=True)
print('ATLAS DONE')
