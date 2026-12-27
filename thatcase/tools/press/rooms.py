"""那個案子的房間。用 Blender 蓋出正確的透視和光，再拆成三塊版去印。
每個物件的顏色寫成 (暖灰, 磚紅, 藍黑)。用法：python rooms.py lobby [office …]，產出 /tmp/rooms/<名字>.npz"""
import bpy, math, sys, os, random
import numpy as np
F = '/home/claude/fonts/st/'; OUT = '/tmp/rooms/'; os.makedirs(OUT, exist_ok=True)
W, H = 1440, 1200
P, GR, BR, IK, DK = (0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, .55)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.view_settings.view_transform = 'Raw'
    s.cycles.max_bounces = 3; s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True
    MATS.clear(); FONTS.clear(); return s


MATS, FONTS = {}, {}
def mat(c):
    if c not in MATS:
        m = bpy.data.materials.new(str(c)); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*c, 1); o = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(e.outputs[0], o.inputs[0]); MATS[c] = m
    return MATS[c]


def add(o, c):
    o.data.materials.clear(); o.data.materials.append(mat(c)); return o
def quiet(o): o['q'] = 1; return o   # 不描線，只留色塊
def lit(o): o['q'] = 1; o.pass_index = 2; return o   # 自己會亮的東西（螢幕、燈箱）：暗處也不壓陰影
def box(x, y, z, sx, sy, sz, c=P, rz=0, bev=0, q=0):
    """x,y 是中心、z 是底。"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + sz / 2), rotation=(0, 0, math.radians(rz))); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3
    if q: quiet(o)
    return add(o, c)
def cyl(x, y, z, r, h, c=P, r2=None, rot=(0, 0, 0), n=32):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, y, z + h / 2), rotation=rot); o = bpy.context.object; bpy.ops.object.shade_smooth_by_angle(); return add(o, c)
def ball(x, y, z, rx, ry, rz, c=P):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=1, location=(x, y, z)); o = bpy.context.object; o.scale = (rx, ry, rz); bpy.ops.object.shade_smooth(); return add(o, c)
def text(s, x, y, z, size, c=IK, font='serif900', rot=(90, 0, 0), ext=0, align='CENTER', space=1):
    if font not in FONTS: FONTS[font] = bpy.data.fonts.load(F + font + '.ttf')
    d = bpy.data.curves.new('t', 'FONT'); d.body = s; d.font = FONTS[font]; d.size = size; d.extrude = ext; d.align_x = align; d.align_y = 'CENTER'; d.space_character = space; o = bpy.data.objects.new('t', d); o.location = (x, y, z); o.rotation_euler = [math.radians(a) for a in rot]
    bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); ref = bpy.data.curves.new('r', 'FONT'); ref.body = '國國國國'; ref.font = FONTS[font]; ro = bpy.data.objects.new('r', ref); bpy.context.collection.objects.link(ro); bpy.context.view_layer.update(); d.size = size * 4 / (ro.dimensions.x * 1.02); bpy.data.objects.remove(ro); quiet(o); return add(o, c)
def area(x, y, z, sx, sy, e, rot=(0, 0, 0)):
    d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y, d.energy = sx, sy, e; o = bpy.data.objects.new('a', d); o.location = (x, y, z); o.rotation_euler = [math.radians(a) for a in rot]; bpy.context.collection.objects.link(o)
def sun(rx, rz, e, ang=.5):
    d = bpy.data.lights.new('s', 'SUN'); d.energy = e; d.angle = math.radians(ang); o = bpy.data.objects.new('s', d); o.rotation_euler = (math.radians(rx), 0, math.radians(rz)); bpy.context.collection.objects.link(o)
def sky(v): bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value = (v, v, v, 1)
def cam(x, y, z, tx, ty, tz, lens=28, sx=0, sy=0):
    d = bpy.data.cameras.new('c'); d.lens = lens; d.shift_x, d.shift_y = sx, sy; o = bpy.data.objects.new('c', d); o.location = (x, y, z); v = np.array([tx - x, ty - y, tz - z]); from mathutils import Vector; o.rotation_euler = Vector(v).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o


# ---------- 人（遠遠的） ----------
def person(x, y, z=0, rz=0, suit=IK, hair=IK, sit=False, h=1.7, lean=0, arms=True, skirt=False, legs=True, turn=0):
    """rz=0 面向 -y（面對鏡頭）；180 是背對。"""
    a = math.radians(rz); R = lambda dx, dy: (x + dx * math.cos(a) - dy * math.sin(a), y + dx * math.sin(a) + dy * math.cos(a)); k = h / 1.7; parts = []
    def b(dx, dy, dz, rx, ry, rr, c, t=0):
        o = ball(*R(dx * k, dy * k), z + dz * k, rx * k, ry * k, rr * k, c); o.rotation_euler = (0, 0, a + math.radians(t)); parts.append(o)
    hip = .46 if sit else .86
    b(0, lean * .5, hip + .3, .19, .12, .36, suit); b(0, lean * .8, hip + .53, .23, .105, .1, suit); b(0, lean, hip + .68, .048, .05, .1, P)
    b(0, -.012 + lean * 1.2, hip + .82, .073, .092, .12, P, turn); b(0, .024 + lean * 1.2, hip + .865, .083, .096, .105, hair, turn); b(0, -.1 + lean * 1.2, hip + .81, .012, .02, .022, P, turn)
    for s in (-1, 1): b(s * .031, -.092 + lean * 1.2, hip + .835, .009, .012, .0075, IK, turn); b(s * .031, -.094 + lean * 1.2, hip + .858, .016, .01, .004, IK, turn); b(s * .074, .0 + lean * 1.2, hip + .81, .012, .02, .028, P, turn)
    b(0, -.088 + lean * 1.2, hip + .765, .02, .01, .003, IK, turn)
    if suit != P: b(0, -.075 + lean * .7, hip + .5, .052, .045, .13, P); b(0, -.112 + lean * .7, hip + .47, .013, .015, .13, BR if suit != BR else IK)
    if arms:
        for s in (-1, 1):
            b(s * .235, -.02 + lean * .5, hip + .34, .055, .065, .26, suit)
            if sit: b(s * .19, -.2 + lean, hip + .2, .05, .2, .05, suit); b(s * .12, -.38 + lean, hip + .22, .035, .055, .028, P)
            else: b(s * .245, -.03, hip + .04, .03, .035, .07, P)
    if legs:
        if sit:
            for s in (-1, 1): b(s * .1, -.22, hip + .02, .085, .28, .08, IK); b(s * .1, -.46, .24, .05, .06, .25, IK)
        elif skirt:
            b(0, 0, .72, .19, .13, .32, suit)
            for s in (-1, 1): b(s * .07, 0, .25, .045, .05, .28, P)
        else:
            for s in (-1, 1): b(s * .085, s * .07, .46, .08, .1, .5, IK); b(s * .085, s * .07 - .05, .03, .05, .13, .04, IK)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in parts]; bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.object; o.pass_index = 1; return o


def ceiling(x0, x1, y0, y1, z, step=1.2, c=P, lights=(), lw=.3, ll=1.2):
    box((x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, .1, c)
    n = int((x1 - x0) / step)
    for i in range(1, n): box(x0 + i * step, (y0 + y1) / 2, z - .012, .02, y1 - y0, .012, GR, q=1)
    for j in range(1, int((y1 - y0) / step)): box((x0 + x1) / 2, y0 + j * step, z - .012, x1 - x0, .02, .012, GR, q=1)


# ---------- 算圖 ----------
def override(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); o = n.nodes.new('ShaderNodeOutputMaterial')
    if kind == 'clay': b = n.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value = (.8, .8, .8, 1); n.links.new(b.outputs[0], o.inputs[0]); return m
    e = n.nodes.new('ShaderNodeEmission'); n.links.new(e.outputs[0], o.inputs[0])
    if kind == 'normal': g = n.nodes.new('ShaderNodeNewGeometry'); n.links.new(g.outputs['Normal'], e.inputs[0])
    if kind == 'lit': i = n.nodes.new('ShaderNodeObjectInfo'); q = n.nodes.new('ShaderNodeMath'); q.operation = 'GREATER_THAN'; q.inputs[1].default_value = 1.5; n.links.new(i.outputs['Object Index'], q.inputs[0]); n.links.new(q.outputs[0], e.inputs[0])
    if kind == 'ids':
        i = n.nodes.new('ShaderNodeObjectInfo'); c = n.nodes.new('ShaderNodeCameraData'); x = n.nodes.new('ShaderNodeCombineColor'); n.links.new(i.outputs['Random'], x.inputs[0]); n.links.new(c.outputs['View Distance'], x.inputs[1]); n.links.new(i.outputs['Object Index'], x.inputs[2]); n.links.new(x.outputs[0], e.inputs[0])
    return m


def shoot(name, spp=14):
    s = bpy.context.scene; v = s.view_layers[0]; out = {}
    for kind in ('flat', 'normal', 'ids', 'clay') + (('lit',) if any(o.pass_index == 2 for o in s.objects) else ()):
        for o in s.objects:
            if o.get('q'): o.hide_render = kind in ('normal', 'ids')
        v.material_override = None if kind == 'flat' else override(kind); s.cycles.samples = {'flat': 12, 'lit': 6, 'clay': spp}.get(kind, 1); s.cycles.use_denoising = kind == 'clay'; s.cycles.pixel_filter_type = 'BLACKMAN_HARRIS' if kind in ('flat', 'clay') else 'BOX'; s.cycles.filter_width = 1.2 if kind in ('flat', 'clay') else .01
        p = 50 if kind == 'clay' else 100; s.render.resolution_percentage = p; s.cycles.use_adaptive_sampling = kind == 'clay'; s.cycles.adaptive_threshold = .08; w, h = W * p // 100, H * p // 100
        s.render.filepath = f'/tmp/rooms/_{name}_{kind}.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(s.render.filepath); a = np.empty(w * h * 4, 'f'); im.pixels.foreach_get(a); out[kind] = a.reshape(h, w, 4)[::-1, :, :3].copy()
    np.savez_compressed(OUT + name, **out)


# ---------- 房間 ----------
def clock(x, y, z, r, hh, mm):
    """掛在面向 -y 的牆上。"""
    cyl(x, y + .04, z - .04, r, .08, P, rot=(math.pi / 2, 0, 0), n=48); f = y - .02
    for a, l, w in ((hh % 12 * 30 + mm / 2, .55 * r, .1 * r), (mm * 6, .8 * r, .065 * r)):
        t = math.radians(90 - a); o = quiet(box(x + math.cos(t) * l / 2, f, z + math.sin(t) * l / 2, l, .02, w, IK)); o.location.z = z + math.sin(t) * l / 2; o.rotation_euler = (0, -t, 0)
    for i in range(12): t = i * math.pi / 6; o = quiet(ball(x + .84 * r * math.cos(t), f, z + .84 * r * math.sin(t), .045 * r, .01, .045 * r, IK))


def r_lobby():
    s = reset(); sky(.12); X, Y, Z = 6.2, 11.5, 5.0
    box(0, 2, -.1, 2 * X, 20, .1, P); [box(-X + i * 1.55, 2, 0, .012, 20, .002, GR, q=1) for i in range(1, 8)]; [box(0, -7 + i * 1.55, 0, 2 * X, .012, .002, GR, q=1) for i in range(12)]
    box(0, Y, 0, 2 * X, .2, Z, P); box(-X, 2, 0, .2, 20, Z, P); box(X, 2, 0, .2, 20, Z, P); ceiling(-X, X, -7, Y, Z, 1.55)
    for j in range(4): [box(i, -2 + j * 3.4, Z - .04, 2.1, .22, .04, P) for i in (-3.4, 0, 3.4)]
    area(0, 4, Z - .1, 9, 9, 330)
    box(0, Y - .16, 2.95, 8.7, .1, 1.45, BR); text('大概可以股份有限公司', 0, Y - .23, 3.8, .74, P); text('PROBABLY FINE CO.', 0, Y - .23, 3.2, .22, P, 'serif600', space=1.7)
    clock(5.25, Y - .16, 3.75, .5, 8, 40)
    for x in (-4.6, -3.2): box(x, Y - .13, 0, 1.15, .06, 2.25, GR); box(x, Y - .17, 0, .02, .04, 2.2, IK, q=1); box(x, Y - .15, 2.36, .34, .05, .14, IK, q=1)
    # 櫃台、登記簿
    box(-3.7, 5.2, 0, 3.0, .8, 1.06, IK); box(-3.7, 5.1, 1.06, 3.2, 1.0, .06, P); box(-4.1, 5.0, 1.12, .62, .42, .06, BR, 8); box(-2.75, 4.85, 1.12, .56, .04, .24, P, -6); text('訪客登記', -2.75, 4.82, 1.24, .115, IK, 'sans700', rot=(90, 0, -6))
    # 閘門一整排
    for i in range(6):
        x = .3 + i * 1.02; box(x, 7.6, 0, .24, 1.7, 1.02, GR, bev=.03); box(x, 6.73, .8, .14, .02, .12, BR if i != 2 else P, q=1)
        if i < 5: box(x + .36, 7.6, .28, .5, .02, .55, P)
    # 等了兩年的人
    box(3.7, 2.7, 0, 2.2, .9, .4, IK, bev=.06); box(3.7, 3.1, .3, 2.2, .25, .5, IK, bev=.06); person(4.2, 2.75, 0, 12, GR, IK, sit=True); box(3.3, 2.5, .4, .42, .12, .3, BR)
    # 門外的直條影子
    for i in range(-5, 6): box(i * 1.25, -7.6, 0, .09, .1, 5, IK)
    box(0, -7.6, 2.4, 14, .1, .12, IK); sun(74, -19, 5); cam(.35, -5.6, 1.7, .35, 12, 2.15, 30); shoot('lobby')


def cubicle(x, y, w=1.6, face=1, items=0, lit=True, c=GR):
    """一格座位：隔板、桌面、螢幕、椅子。face=1 螢幕朝 -y。"""
    box(x, y + .75, 0, w, .05, 1.28, c); box(x - w / 2, y + .15, 0, .05, 1.2, 1.28, c); box(x, y + .4, .7, w - .06, .66, .035, P); box(x, y + .55, .82, .52, .035, .33, IK); box(x, y + .528, .845, .46, .01, .28, P if lit else IK, q=1); box(x, y + .57, .73, .05, .05, .1, IK)
    r = random.Random(items * 7 + 1)
    for i in range(items % 4): quiet(box(x - .5 + r.random() * 1.0, y + .72, 1.0 + r.random() * .12, .09, .01, .09, [BR, P, P][i % 3], q=1))


def r_office():
    s = reset(); sky(.3); X, Y, Z = 7.2, 24, 3.1
    box(0, 9, -.1, 2 * X, 34, .1, P); box(0, Y, 0, 2 * X, .2, Z, P); box(-X, 9, 0, .2, 34, Z, P); box(X, 9, 0, .2, 34, Z, P); ceiling(-X, X, -8, Y, Z, 1.2)
    for j in range(11):
        for i in (-5.4, -1.8, 1.8, 5.4): box(i, -4 + j * 2.4, Z - .03, .34, 1.5, .03, P)
    for y in (0, 7, 14, 21): area(0, y, Z - .08, 7, 2.4, 230)
    box(-2.0, 6.2, 2.3, 2.5, .05, .52, P); [box(-2.0 + i, 6.2, 2.8, .015, .015, .3, IK, q=1) for i in (-1, 1)]; text('本月目標', -2.62, 6.16, 2.56, .245, IK, 'serif600'); text('達成目標', -1.42, 6.16, 2.56, .245, BR, 'serif900')
    clock(2.6, Y - .16, 2.3, .5, 9, 3); box(0, Y - .12, 0, 1.8, .05, 2.2, GR); box(0, Y - .16, 0, .03, .03, 2.2, IK, q=1)
    # 中間走道，兩邊全是人，全部背對
    k = 0
    for j in range(9):
        for i in (-5.7, -4.05, -2.4, 2.4, 4.05, 5.7):
            y = .6 + j * 2.5; cubicle(i, y, 1.62, items=k % 5); k += 1
            if (j, i) != (1, 2.4): person(i + .02, y - .12, 0, 180, [IK, GR, IK, P, IK, GR, BR][(k * 5 + j) % 7] if (k * 5 + j) % 7 != 6 or k % 2 else IK, IK, sit=True, legs=False, h=1.62 + (k % 3) * .06)
            box(i, y - .2, .42, .5, .5, .06, IK, bev=.02); box(i, y - .52, .55, .46, .06, .46, IK, bev=.02); cyl(i, y - .2, .05, .03, .4, IK)
    # 影印機
    box(-1.0, 13, 0, .7, .7, 1.0, P); box(-1.0, 13, 1.0, .74, .74, .12, IK)
    cam(.25, -4.4, 1.92, .1, 20, 1.62, 30); shoot('office')


def r_seat():
    s = reset(); sky(.25); Z = 2.9
    box(0, 6, -.1, 20, 20, .1, P); box(0, 13, 0, 20, .2, Z, P); ceiling(-9, 9, -3, 13, Z, 1.2)
    for j in range(5): [box(i, 0 + j * 2.4, Z - .03, .34, 1.6, .03, P) for i in (-4.2, -1.4, 1.4, 4.2)]
    area(0, 5, Z - .08, 11, 10, 420); area(-1.2, -1.2, Z - .1, .8, .8, 60)
    # 後面一片隔板和頭
    for j in range(4):
        for i in range(-3, 4):
            x, y = i * 1.75 + (j % 2) * .3, 3.6 + j * 2.1; box(x, y, 0, 1.7, .05, 1.3, GR); (person(x + .1, y + .55, 0, 0, [IK, GR, IK][(i + j) % 3], IK, sit=True, legs=False, h=1.92, turn=(i * 37 + j * 20) % 50 - 25) if (i, j) not in ((0, 0), (-1, 0)) else 0)
    # 自己的座位
    box(0, 1.35, 0, 3.3, .06, 1.42, GR); box(0, 1.35, 1.42, 3.36, .1, .035, IK); box(-1.65, .6, 0, .06, 1.5, 1.42, GR); box(1.65, .6, 0, .06, 1.5, 1.42, GR)
    box(0, .82, .7, 3.24, 1.0, .05, P); box(0, .33, .5, 3.24, .03, .2, GR); box(1.05, .4, .05, .55, .5, .64, P); [box(1.05, .14, .1 + i * .2, .5, .02, .17, P) for i in range(3)]; [box(1.05, .12, .17 + i * .2, .14, .02, .02, IK, q=1) for i in range(3)]
    # 螢幕
    box(.1, 1.08, .92, .98, .05, .6, IK, bev=.015); box(.1, 1.05, .96, .9, .01, .52, P, q=1); box(.1, 1.1, .76, .09, .06, .2, IK); box(.1, 1.05, .75, .36, .24, .02, IK); text('測試帳號 02', .1, 1.035, 1.3, .1, IK, 'serif900'); box(.1, 1.04, 1.13, .5, .004, .06, GR, q=1); text('••••••••', .1, 1.034, 1.155, .05, IK, 'sans700'); box(.1, 1.04, 1.03, .22, .004, .055, BR, q=1); text('登入', .1, 1.034, 1.057, .04, P, 'sans700')
    box(.05, .62, .75, .52, .17, .025, P); [box(.05, .57 + i * .045, .775, .47, .028, .008, GR, q=1) for i in range(3)]; box(.52, .62, .75, .07, .11, .03, IK, bev=.012)
    # 便利貼
    for x, z, c, t, a in ((-1.05, 1.12, BR, '不要問', -4), (.98, 1.14, BR, '不要關', 3), (-.68, 1.02, P, '', 5), (1.32, 1.05, P, '', -5)):
        o = box(x, 1.31, z, .25, .008, .25, c); o.rotation_euler = (0, math.radians(a), 0)
        if t: o = text(t, x, 1.3, z + .125, .068, P, 'serif900', rot=(90, a, 0))
    # 仙人掌、杯子
    cyl(-1.12, .95, .75, .075, .13, BR, .095); ball(-1.12, .95, .98, .065, .065, .14, IK); [quiet(box(-1.12 + (i % 3 - 1) * .035, .885, .9 + i * .025, .006, .006, .02, P)) for i in range(9)]
    cyl(1.02, .8, .75, .062, .14, P); text('加油', 1.02, .733, .82, .042, BR, 'serif900')
    # 椅子，往左歪一點
    o = box(-.12, -.18, .5, .62, .56, .08, IK, bev=.03); o.rotation_euler = (0, math.radians(-3), 0); o = box(-.16, -.5, .66, .56, .08, .62, IK, bev=.05); o.rotation_euler = (math.radians(-6), math.radians(-3.5), 0); cyl(-.1, -.18, .08, .035, .42, IK); [box(-.1 + .2 * math.cos(i * 1.257), -.18 + .2 * math.sin(i * 1.257), .04, .34, .05, .04, IK, math.degrees(i * 1.257)) for i in range(5)]
    cam(.35, -2.5, 1.86, .1, 1.6, 1.12, 30); shoot('seat')


def r_meeting(cover=False):
    s = reset(); sky(.1); X, Y, Z = 4.0, 9.6, 3.0
    box(0, 2, -.1, 2 * X, 18, .1, GR); box(0, Y, 0, 2 * X, .2, Z, P); box(-X, 2, 0, .2, 18, Z, P); box(X, 2, 0, .2, 18, Z, P); ceiling(-X, X, -6, Y, Z, 1.0)
    for j in range(5): box(0, -2.2 + j * 2.2, Z - .05, .4, 1.7, .05, P); area(0, -2.2 + j * 2.2, Z - .1, .35, 1.6, 34)
    n = 7; L0, L1 = -.6, 7.0
    box(0, (L0 + L1) / 2 + .2, .68, 1.7, L1 - L0 + .8, .06, P); box(0, (L0 + L1) / 2 + .2, 0, .5, L1 - L0 - 1.2, .68, IK)
    for i in range(n):
        y = L0 + .25 + i * (L1 - L0 - .3) / (n - 1)
        for sd in (-1, 1):
            c = [IK, GR, IK, IK, BR, IK, GR, IK, IK, P, IK, GR, IK, IK][i * 2 + (sd > 0)]; person(sd * 1.22, y, 0, -90 * sd if cover else -90 * sd, c, IK, sit=True, legs=False, h=1.72, turn=0 if cover else sd * 24)
            box(sd * 1.42, y, .42, .06, .46, .62, IK, bev=.02); box(sd * .55, y, .74, .3, .22, .008, P); box(sd * .55, y + .16, .745, .16, .012, .012, IK, q=1); cyl(sd * .72, y - .2, .74, .035, .1, P)
    if not cover:
        box(-.45, Y - .13, 1.08, 3.5, .04, 1.72, P); text('那個案子　進度會議', -.45, Y - .18, 2.5, .24, IK, 'serif900'); text('97%', -.45, Y - .18, 1.92, .72, BR, 'serif900'); box(-.45, Y - .17, 1.36, 2.9, .02, .13, GR, q=1); box(-.45 - 1.45 + 1.4065, Y - .18, 1.36, 2.813, .02, .13, IK, q=1); text('更新日期　七年前', .35, Y - .18, 1.215, .17, IK, 'serif900')
        box(2.35, Y - .16, 1.35, 1.2, .08, .86, IK); box(2.35, Y - .21, 1.39, 1.12, .01, .78, GR, q=1); o = person(2.35, Y - .26, .72, 0, IK, GR, h=1.45, legs=False, arms=False); o.scale[1] = .12
        area(-.45, Y - .6, 2.4, 3, .3, 22, (60, 0, 0)); cam(.15, -3.6, 2.0, .1, 9, 1.45, 30); shoot('meeting')
    else:
        box(0, Y - .13, 1.0, 4.6, .04, 1.78, P)
        area(0, 8.4, 2.9, .8, .4, 60); cam(0, -3.5, 2.12, 0, 9, 1.28, 33); shoot('cover')


def r_cover(): r_meeting(True)


def r_pantry():
    s = reset(); sky(.15); X, Y, Z = 4.4, 6.4, 2.9
    box(0, 1.5, -.1, 2 * X, 12, .1, P); [box(-X + i * .73, 1.5, 0, .01, 12, .002, GR, q=1) for i in range(1, 12)]; [box(0, -4 + i * .73, 0, 2 * X, .01, .002, GR, q=1) for i in range(15)]
    box(0, Y, 0, 2 * X, .2, Z, P); box(-X, 1.5, 0, .2, 12, Z, GR); ceiling(-X, X, -4, Y, Z, 1.1); box(-1.6, 3, Z - .03, .34, 1.7, .03, P); box(1.6, 3, Z - .03, .34, 1.7, .03, P); area(0, 2.5, Z - .1, 5, 5, 120)
    for i in range(6): box(X, -3.6 + i * 1.9, 0, .2, .3, Z, P); 
    box(X, 1.5, 0, .2, 12, .85, P); box(X, 1.5, 2.5, .2, 12, .4, P)
    # 冰箱
    box(-2.5, Y - .5, 0, 1.0, .8, 1.95, P, bev=.04); box(-2.5, Y - .915, 1.28, 1.0, .02, .015, IK); box(-2.12, Y - .95, 1.36, .035, .05, .3, IK); box(-2.12, Y - .95, .82, .035, .05, .38, IK)
    for x, z, c, t, a in ((-2.62, 1.48, P, '有名字', -4), (-2.6, .92, BR, '不要偷吃', 4)): o = box(x, Y - .93, z, .5, .01, .34, c); o.rotation_euler = (0, math.radians(a), 0); text(t, x, Y - .945, z + .17, .115, IK if c == P else P, 'serif900', rot=(90, a, 0))
    # 櫃台、咖啡機
    box(.9, Y - .45, 0, 5.0, .7, .88, GR); box(.9, Y - .47, .88, 5.1, .78, .05, P); [box(-1.1 + i * 1.0, Y - .82, .08, .94, .02, .72, GR) for i in range(5)]
    box(.0, Y - .45, .93, .5, .42, .56, IK, bev=.03); box(.0, Y - .68, 1.0, .3, .03, .2, P); box(.0, Y - .68, 1.3, .4, .03, .1, P); text('維修中', .0, Y - .7, 1.35, .115, BR, 'serif900'); [cyl(.75 + i * .16, Y - .45, .93, .045, .1, P) for i in range(5)]; box(2.2, Y - .45, .93, .6, .42, .36, P, bev=.02); box(2.12, Y - .67, .97, .4, .01, .27, IK)
    text('幸福茶水間', 1.0, Y - .13, 2.36, .36, BR, 'serif900', space=1.15); text('咖啡機維修中（自 108 年）', 1.0, Y - .13, 1.93, .16, IK, 'serif600'); clock(-1.25, Y - .12, 2.3, .26, 12, 1)
    # 空桌、椅子
    for x, y in ((-1.7, 1.4), (1.9, 2.2)):
        cyl(x, y, .7, .62, .04, P, n=48); cyl(x, y, 0, .04, .7, IK); cyl(x, y, 0, .3, .03, IK)
        for a in (20, 200, 290): c, d = x + .85 * math.cos(math.radians(a)), y + .85 * math.sin(math.radians(a)); cyl(c, d, .43, .2, .04, IK); [cyl(c + .13 * math.cos(i * 1.57 + .7), d + .13 * math.sin(i * 1.57 + .7), 0, .014, .43, IK, n=8) for i in range(4)]
    cyl(1.8, 2.1, .74, .05, .1, P)
    sun(60, 68, 4.5); cam(-.1, -3.4, 1.62, .0, 6, 1.42, 29); shoot('pantry')


def r_tree():
    s = reset(); sky(.06); X, Y, Z = 4.2, 5.6, 3.1
    box(0, 1, -.1, 2 * X, 12, .1, GR); box(0, Y, 0, 2 * X, .2, Z, P); box(X, 1, 0, .2, 12, Z, P); box(0, 1, Z, 2 * X, 12, .1, P); area(1.5, -2.5, Z - .3, 3, 2, 60, (35, 0, 0))
    # 左邊整面百葉窗，斜光照進來
    for i in range(24): o = box(-X, 1, .5 + i * .105, .1, 11, .012, P); o.rotation_euler = (0, math.radians(35), 0)
    box(-X, 1, 0, .2, 12, .5, P); [box(-X - .12, -4 + i * 2, .5, .08, .1, 2.6, IK) for i in range(6)]
    # 踢腳板、壁板
    box(0, Y - .12, 0, 2 * X, .04, .95, GR); box(0, Y - .15, .95, 2 * X, .05, .06, IK); [box(-3.6 + i * 1.2, Y - .15, .1, 1.05, .02, .72, GR) for i in range(7)]
    # 五張優等
    for i in range(5): x = -1.75 + i * .98; box(x, Y - .14, 1.62, .74, .05, .96, IK); box(x, Y - .175, 1.67, .64, .01, .86, P, q=1); text('考績', x, Y - .19, 2.36, .11, IK, 'serif600'); text('優', x, Y - .19, 2.1, .3, IK, 'serif900'); quiet(cyl(x + .17, Y - .185, 1.79, .06, .005, BR, rot=(math.pi / 2, 0, 0)))
    # 桌子、空椅子、流程
    box(.9, 3.2, 0, 3.0, 1.1, .74, IK); box(.9, 3.15, .74, 3.2, 1.3, .06, P); box(.9, 4.35, .45, .8, .7, .1, IK, bev=.04); box(.9, 4.7, .55, .78, .14, 1.05, IK, bev=.06)
    box(1.75, 2.9, .8, .5, .34, .06, P, -8); box(1.75, 2.9, .86, .5, .34, .05, P, 5); box(1.75, 2.9, .91, .5, .34, .02, BR, -3); box(.2, 2.75, .8, .6, .06, .13, IK); text('協理', .2, 2.71, .865, .1, P, 'serif900'); cyl(2.3, 3.2, .8, .05, .02, IK); cyl(2.3, 3.2, .8, .012, .34, IK); cyl(2.22, 3.2, 1.1, .06, .16, IK, .13)
    sun(62, -70, 7, 1); cam(-.5, -3.3, 1.6, -.1, 6, 1.5, 30); shoot('tree')


def r_night():
    s = reset(); sky(.02); X, Y, Z = 7.2, 14, 3.4
    box(0, 4, -.1, 2 * X, 24, .1, IK); ceiling(-X, X, -8, Y, Z, 1.2, IK); box(-X, 4, 0, .2, 24, Z, IK); box(X, 4, 0, .2, 24, Z, IK)
    # 整面窗，外面的城市
    box(0, Y, 0, 2 * X, .15, .75, IK); [box(-X + i * 1.8, Y, .75, .06, .15, 2.7, IK) for i in range(9)]; box(0, Y, 1.9, 2 * X, .1, .05, IK)
    r = random.Random(5)
    for i in range(15):
        x, w, h = -13 + i * 1.95, 1.5 + r.random() * 1.2, .6 + r.random() * 2.3; box(x, 26 + r.random() * 4, -2, w, 1, h + 3.4, (1, 0, .6), q=1)
        for j in range(9): (box(x - w / 2 + .2 + r.random() * (w - .4), 25.4, .4 + r.random() * h, .2, .02, .13, P, q=1) if r.random() < .75 else 0)
    box(0, 34, -3, 60, .1, 14, GR, q=1)
    for j in range(5):
        for i in (-5.2, -3.5, -1.8, 1.8, 3.5, 5.2):
            y = -.6 + j * 2.5; me = (j, i) == (1, 1.8); c = (1, 0, .6) if not me else GR
            box(i, y + .75, 0, 1.62, .05, 1.25, c); box(i - .8, y + .15, 0, .05, 1.2, 1.25, c); box(i, y + .4, .7, 1.55, .66, .035, P if me else (1, 0, .6)); box(i, y + .55, .82, .52, .035, .33, IK); box(i, y - .5, .45, .46, .06, .5, IK, bev=.02)
            if me: box(i, y + .528, .845, .46, .01, .28, P, q=1); person(i, y - .15, 0, 180, P, IK, sit=True, legs=False)
    # 只有一盞燈
    box(1.8, 1.7, Z - .06, .4, 1.5, .06, P, q=1); area(1.8, 1.7, Z - .12, .5, 1.4, 260)
    # 主管室的燈還亮著
    box(-5.9, 12.2, 0, 2.4, .1, Z, IK); box(-5.9, 12.13, 1.1, 1.5, .02, 1.2, BR, q=1); [box(-5.9, 12.1, 1.12 + i * .13, 1.5, .02, .03, IK, q=1) for i in range(9)]
    cam(1.15, -3.6, 2.25, 1.0, 12, 1.3, 33); shoot('night')


def r_exit():
    s = reset(); sky(.5); 
    box(0, 10, -.1, 60, 50, .1, P); box(0, 13.5, 0, 60, 13, .12, P); [box(-14 + i * 1.6, 9.3, .12, .012, 4.6, .004, GR, q=1) for i in range(18)]; [box(0, 7.4 + i * 1.2, .12, 40, .012, .004, GR, q=1) for i in range(4)]
    # 公司大樓：每一格窗戶都還有人
    box(-1.5, 16.5, .1, 17, 9, 30, GR); r = random.Random(3)
    for f in range(8):
        for i in range(12):
            x, z = -9.2 + i * 1.4, 4.4 + f * 1.75; box(x, 11.97, z, 1.05, .06, 1.15, P if (f, i) not in ((1, 9), (4, 3)) else IK, q=0)
            if (f, i) not in ((1, 9), (4, 3)): k = r.choice((-.18, -.08, 0, .1, .2)); q = r.random() * .1; quiet(ball(x + k, 11.92, z + .62 - q, .085, .01, .11, IK)); quiet(ball(x + k, 11.92, z + .2 - q, .27, .01, .27, IK)); quiet(box(x - k * 1.4 - .1, 11.91, z + .02, .3, .01, .24, GR))
    box(-1.5, 11.8, 3.35, 9.4, .3, .7, BR); text('大概可以股份有限公司', -1.5, 11.62, 3.7, .52, P, 'serif900', space=1.1)
    box(-1.5, 11.95, .12, 7.4, .1, 2.9, IK); [box(-4.2 + i * 1.35, 11.88, .3, 1.15, .02, 2.55, P if i in (2, 3) else (1, 0, .5)) for i in range(5)]
    # 隔壁的樓、捷運
    box(-17, 19, 0, 12, 10, 17, P); box(14.5, 20, 0, 13, 12, 13, P); box(27, 26, 0, 12, 12, 22, GR); box(-30, 28, 0, 12, 12, 24, GR)
    [box(9.0 + i * 1.7, 13.97, 2 + f * 2.2, 1.0, .05, 1.3, GR) for i in range(6) for f in range(5)]
    box(6.6, 7.6, 0, .14, .14, 3.1, IK); box(6.6, 7.52, 2.5, 1.9, .12, .62, IK); text('捷運　→', 6.6, 7.44, 2.81, .36, P, 'sans700')
    # 唯一下班的人，影子很長
    person(3.4, 5.6, 0, 62, IK, IK, h=1.74); box(3.75, 5.35, .5, .12, .42, .3, BR, 62)
    sun(66, 118, 5.5); cam(.6, -6.5, 1.65, .5, 12, 4.1, 27); shoot('exit')


if __name__ == '__main__':
    for n in sys.argv[1:]: globals()['r_' + n]()
