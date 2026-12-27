"""Blender 共用：材質、燈、鏡頭、算圖。"""
import bpy, math, sys, os, time, numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('OUT', '/tmp/f13/raw'); os.makedirs(OUT, exist_ok=True)
FONT = '/home/claude/fonts/f13-serif900.ttf'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', 2))
    s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.volume_bounces = 1; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False; s.cycles.sample_clamp_indirect = 3; s.cycles.adaptive_threshold = .035; s.cycles.volume_biased = True
    s.view_settings.view_transform = 'AgX'; s.render.image_settings.color_mode = 'RGBA'; return s
def mat(name, col=.5, rough=.6, bump=0, scale=8, var=0, metal=0, spec=.5, emit=0, sss=0, detail=6, stretch=(1, 1, 1), rvar=0, coat=0, trans=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF'] if 'Principled BSDF' in nt.nodes else [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]
    c = (col, col, col) if not isinstance(col, tuple) else col; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    if coat: b.inputs['Coat Weight'].default_value = coat
    if trans: b.inputs['Transmission Weight'].default_value = trans
    if emit: m.cycles.emission_sampling = 'NONE'; b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emit
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.12, .08, .06); b.inputs['Subsurface Scale'].default_value = .8
    if bump or var or rvar:
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; nt.links.new(tc.outputs['Object'], mp.inputs[0])
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = .62; nt.links.new(mp.outputs[0], n.inputs['Vector']); fac = n.outputs[0]
        if var:
            r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68; r.color_ramp.elements[0].color = (*[q * (1 - var) for q in c], 1); r.color_ramp.elements[1].color = (*[min(1, q * (1 + var)) for q in c], 1); nt.links.new(fac, r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
            if emit: nt.links.new(r.outputs[0], b.inputs['Emission Color'])
        if rvar:
            r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = .4; r.inputs[2].default_value = .6; r.inputs[3].default_value = max(.02, rough - rvar); r.inputs[4].default_value = min(1, rough + rvar); nt.links.new(fac, r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness'])
        if bump: q = nt.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .02 if bump < 1 else .05; nt.links.new(fac, q.inputs['Height']); nt.links.new(q.outputs[0], b.inputs['Normal'])
    return m
def box(x, y, z, sx, sy, sz, m, rot=(0, 0, 0), bev=0):
    """中心在 (x,y)，底在 z"""
    me = bpy.data.meshes.new('b'); a, b, c = sx / 2, sy / 2, sz; me.from_pydata([(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a, -b, c), (a, -b, c), (a, b, c), (-a, b, c)], [], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    o = bpy.data.objects.new('b', me); o.location = (x, y, z); o.rotation_euler = rot; bpy.context.collection.objects.link(o); me.materials.append(m)
    if bev: q = o.modifiers.new('v', 'BEVEL'); q.width = bev; q.segments = 2
    return o
def mesh(vs, fs, m, smooth=False):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in vs], [], fs); me.update(); o = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def cyl(a, b, r, m, r2=None, n=20):
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; r2 = r if r2 is None else r2; vs = [(math.cos(t) * r, math.sin(t) * r, 0) for t in [i * 2 * math.pi / n for i in range(n)]] + [(math.cos(t) * r2, math.sin(t) * r2, L) for t in [i * 2 * math.pi / n for i in range(n)]]
    fs = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))]; o = mesh(vs, fs, m, False); o.location = a; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o
def tube(pts, r, m):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1)
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def wire(a, b, sag, r, m, n=24): return tube([(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)) for t in [i / n for i in range(n + 1)]], r, m)
def text(s, x, y, z, size, m, rot=(math.pi / 2, 0, 0), depth=.015, space=1.1, align='CENTER', font=FONT):
    c = bpy.data.curves.new('tx', 'FONT'); c.body = s; c.font = bpy.data.fonts.load(font, check_existing=True); c.size = size; c.extrude = depth; c.align_x = align; c.align_y = 'CENTER'; c.space_character = space
    o = bpy.data.objects.new('tx', c); o.location = (x, y, z); o.rotation_euler = rot; bpy.context.collection.objects.link(o); c.materials.append(m); return o
def area(x, y, z, tgt, e, size=1, size_y=None, col=(1, 1, 1), spread=180):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = col; l.spread = math.radians(spread)
    if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
    o = bpy.data.objects.new('a', l); o.location = (x, y, z); o.rotation_euler = (Vector(tgt) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
def spot(x, y, z, tgt, e, ang=50, blend=.4, r=.05, col=(1, 1, 1)):
    l = bpy.data.lights.new('s', 'SPOT'); l.energy = e; l.spot_size = math.radians(ang); l.spot_blend = blend; l.shadow_soft_size = r; l.color = col
    o = bpy.data.objects.new('s', l); o.location = (x, y, z); o.rotation_euler = (Vector(tgt) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
def point(x, y, z, e, r=.08, col=(1, 1, 1)):
    l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.shadow_soft_size = r; l.color = col; o = bpy.data.objects.new('p', l); o.location = (x, y, z); bpy.context.collection.objects.link(o); return o
def world(strength=.1, col=(1, 1, 1), fog=0, aniso=.3, top=None):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; nt = w.node_tree; bg = [n for n in nt.nodes if n.type == 'BACKGROUND']; bg = bg[0] if bg else nt.nodes.new('ShaderNodeBackground'); out = [n for n in nt.nodes if n.type == 'OUTPUT_WORLD'][0]
    nt.links.new(bg.outputs[0], out.inputs['Surface']); bg.inputs[0].default_value = (*col, 1); bg.inputs[1].default_value = strength
    return w
def fogbox(density, lo, hi, aniso=.35, low=None, noise=0):
    """一箱霧。low：越靠近地面越濃的高度"""
    m = bpy.data.materials.new('fog'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); v = nt.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value = density; v.inputs['Anisotropy'].default_value = aniso; v.inputs['Color'].default_value = (.95, .95, .95, 1); nt.links.new(v.outputs[0], o.inputs['Volume'])
    return box((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2], hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], m)
def cam(x, y, z, tgt, lens=35, fstop=0, focus=None, shift=(0, 0)):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.lens = lens; c.shift_x, c.shift_y = shift; o = bpy.data.objects.new('c', c); o.location = (x, y, z); o.rotation_euler = (Vector(tgt) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); s.camera = o; c.clip_end = 500
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = focus or (Vector(tgt) - Vector((x, y, z))).length
    return o
def render(name, w=1400, h=1168, spp=64, alpha=False, mist=None, expo=0):
    s = bpy.context.scene; k = float(os.environ.get('K', 1)); s.render.resolution_x = int(w * k); s.render.resolution_y = int(h * k); s.cycles.samples = int(spp * float(os.environ.get('S', 1))); s.render.film_transparent = alpha; s.view_settings.exposure = expo
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_depth = '16'; s.render.filepath = f'{OUT}/{name}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER', name, round(time.time() - t), 's', flush=True)
