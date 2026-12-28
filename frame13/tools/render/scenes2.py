"""第二章以後的場景。python scenes2.py tower cafe …  輸出 raw/<名字>.png；每一張自己有一個光從哪裡來的理由。"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenes as sc
from scenes import *
import figure as fg
IMG = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../img')
def sun(tgt, frm, e=3, ang=1.5, col=(1, 1, 1)):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.angle = math.radians(ang); l.color = col; o = bpy.data.objects.new('sun', l); o.rotation_euler = (Vector(tgt) - Vector(frm)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
def pic(path, emit=0, x0=0, x1=1, y0=0, y1=1):   # 把洗好的照片貼回場景裡
    m = bpy.data.materials.new('pic'); m.use_nodes = True; nt = m.node_tree; b = [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path, check_existing=True); nt.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .45
    if emit: nt.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    return m
def card(p, w, h, m, rot=(0, 0, 0)):   # 立著的一張照片，正面朝 -Y，p 是中心
    o = mesh([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], m); u = o.data.uv_layers.new(); 
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = c
    o.location = p; o.rotation_euler = rot; return o
def flatpic(x, y, z, w, h, m, rot=0): return card((x, y, z), w, h, m, (-math.pi / 2, 0, rot))
def grass(m, pts, hmin=.3, hmax=.9, w=.02, seed=1, bend=.5):   # 草：一根一根彎的
    r = random.Random(seed); vs, fs = [], []
    for x, y, z in pts:
        a = r.uniform(0, 6.28); h = r.uniform(hmin, hmax); dx, dy = math.cos(a), math.sin(a); k = len(vs); n = 4; b = r.uniform(.2, 1) * bend * h
        for i in range(n + 1): t = i / n; q = w * (1 - t * .9); cx, cy, cz = x + dx * b * t * t, y + dy * b * t * t, z + h * t * (1 - .25 * t); vs += [(cx - dy * q, cy + dx * q, cz), (cx + dy * q, cy - dx * q, cz)]
        fs += [(k + 2 * i, k + 2 * i + 1, k + 2 * i + 3, k + 2 * i + 2) for i in range(n)]
    return mesh(vs, fs, m)
def branch(m, p, d, L, r, depth, rnd, leaves=None):   # 樹枝：自己分岔
    p = Vector(p); d = Vector(d).normalized(); pts = [p.copy()]; n = 6
    for i in range(n): d = (d + Vector((rnd.uniform(-.22, .22), rnd.uniform(-.22, .22), rnd.uniform(-.12, .2)))).normalized(); p = p + d * L / n; pts.append(p.copy())
    tube([tuple(q) for q in pts], r, m)
    if leaves is not None and depth <= 1: leaves += [tuple(q + Vector((rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), rnd.uniform(-.2, .2)))) for q in pts for _ in range(7)]
    end = p
    if depth:
        for _ in range(3): q = rnd.choice(pts[2:]); branch(m, q, d + Vector((rnd.uniform(-.9, .9), rnd.uniform(-.9, .9), rnd.uniform(-.3, .6))), L * rnd.uniform(.5, .75), r * .58, depth - 1, rnd, leaves)
    return end
def leafs(m, pts, s=.09, seed=2):
    r = random.Random(seed); vs, fs = [], []
    for x, y, z in pts: a, b = Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-.6, .6))).normalized() * s, Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-.6, .6))).normalized() * s * .5; c = Vector((x, y, z)); k = len(vs); vs += [c - a, c + b, c + a, c - b]; fs.append((k, k + 1, k + 2, k + 3))
    return mesh(vs, fs, m)
def rails(m, x, y0, y1, z=0, rot=0, gap=1.0, sl=.6, wide=1.7):
    def f():
        for q in (-gap / 2, gap / 2): box(q, (y0 + y1) / 2, z + .08, .065, y1 - y0, .11, mat('rl', .3, .25, metal=.9, var=.3, scale=6))
        for i in range(int((y1 - y0) / sl)): box(0, y0 + i * sl, z, wide, .22, .08, m.wood)
    return group(f, (x, 0, 0), rot)
def chair(m, x, y, rot=0, c=None, z=0):   # 塑膠椅
    c = c or m.cream
    def f():
        box(0, 0, .42, .42, .42, .03, c, bev=.01); box(0, .20, .45, .40, .03, .42, c, rot=(-.14, 0, 0), bev=.01)
        for a in (-1, 1):
            for b in (-1, 1): cyl((a * .21, b * .21, 0), (a * .17, b * .17, .43), .016, c, n=8)
    return group(f, (x, y, z), rot)
def back(d, hm):   # 背對鏡頭的人：頭髮長在後腦
    h = d.children[2]; h.rotation_euler = (0, 0, math.pi); h.scale = (1.06, 1.06, 1.0); h.data.materials[0] = hm; return d
def trousers(d, mt, z=.92):
    me = d.children[0].data; me.materials.append(mt); [setattr(p, 'material_index', 1) for p in me.polygons if p.center.z < z]; return d
def steam(m, x, y, z, w, h, d=.8):
    s = bpy.data.materials.new('st'); s.use_nodes = True; nt = s.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); v = nt.nodes.new('ShaderNodeVolumePrincipled'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3.5; r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = .5; r.inputs[2].default_value = .75; r.inputs[4].default_value = d; nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], v.inputs['Density']); nt.links.new(v.outputs[0], o.inputs['Volume']); v.inputs['Color'].default_value = (1, 1, 1, 1)
    return cyl((x, y, z), (x, y, z + h), w * .5, s, w, 20)
ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']

# ---------- 鐘樓：站在鐘的後面，光從整片鐘面透進來 ----------
def tower():
    m = mats(); w = mat('bw', .16, .85, bump=.6, scale=7, var=.5, stretch=(1, 1, .08)); R = 1.35; cx, cz = .55, 2.35; Y = 4.0
    gl = mat('gl', (1., .97, .9), .6, emit=.12, var=.16, scale=1.1); cyl((cx, Y + .10, cz), (cx, Y + .02, cz), R, gl, n=72); k = m.black
    for i in range(72):   # 鐘面的鐵框
        a, b = i * math.pi / 36, (i + 1) * math.pi / 36; mesh([(cx + math.sin(q) * r, Y - .06, cz + math.cos(q) * r) for q in (a, b) for r in (R * .985, R * 1.13)], [(0, 1, 3, 2)], k)
    for i in range(12): t = -i * math.pi / 6; o = text(ROMAN[i], cx + math.sin(t) * R * .80, Y - .02, cz + math.cos(t) * R * .78, .36, k, depth=.002); o.data.offset = .010; o.rotation_euler = (math.pi / 2, t, 0); o.scale = (-1, 1, 1)
    for i in range(60): t = i * math.pi / 30; o = box(0, 0, -.03, .018 if i % 5 else .045, .01, .08, k); o.location = (cx + math.sin(t) * R * .95, Y - .02, cz + math.cos(t) * R * .95); o.rotation_euler = (0, t, 0)
    for hh, L, wd in ((-(8 / 12) * 2 * math.pi, .70, .13), (0, 1.12, .085)): o = box(0, 0, -.2, wd, .02, L + .2, k); o.location = (cx, Y - .05, cz); o.rotation_euler = (0, hh, 0)
    # 右下角缺了一小片玻璃
    cyl((cx + .80, Y + .06, cz - .80), (cx + .80, Y - .03, cz - .80), .13, mat('hole', 1., .5, emit=14), n=5)
    # 牆：木板，中間開一個圓洞的位置用框蓋住
    for x, a in ((-2.55, 3.4), (3.9, 4.1)): box(x, Y + .1, -1, a, .12, 6, w)
    box(cx, Y + .1, cz + R + .02, 3.4, .12, 3, w); box(cx, Y + .1, -2, 3.4, .12, 2 + cz - R - .02, w)
    for s in (-1, 1):
        for t in (-1, 1): mesh([(cx + s * 1.75, Y + .03, cz + t * R * 1.05), (cx + s * R * 1.02, Y + .03, cz + t * R * 1.05), (cx + s * R * .76, Y + .03, cz + t * R * .76), (cx + s * R * 1.05, Y + .03, cz), (cx + s * 1.75, Y + .03, cz)], [(0, 1, 2, 3, 4)], w)
    box(-3.4, 1, -1, .12, 8, 6, w); box(4.6, 1, -1, .12, 8, 6, w)
    for y in (-.5, 1.4, 3.2): box(.5, y, 4.4, 9, .2, .26, m.wood, rot=(0, 0, 0))
    for x in (-2.6, 2.9): box(x, 3.6, -1, .24, .24, 6, m.wood)
    tube([(-3.3, 1.4, 2.6), (-1.4, 1.4, 4.4)], .09, m.wood); mesh([(-6, -4, 0), (6, -4, 0), (6, Y, 0), (-6, Y, 0)], [(0, 1, 2, 3)], mat('fl', .12, .5, bump=.5, scale=6, var=.5, stretch=(1, .08, 1)))
    br = mat('gear', .10, .38, metal=.8, var=.4, scale=6)
    def gear(x, y, z, r, n, tilt=0):
        vs = []; 
        for i in range(n * 4):
            a = 2 * math.pi * i / (n * 4); q = r * (1.10 if i % 4 in (0, 1) else .97); vs += [(q * math.cos(a), 0, q * math.sin(a)), (r * .80 * math.cos(a), 0, r * .80 * math.sin(a)), (q * math.cos(a), .07, q * math.sin(a)), (r * .80 * math.cos(a), .07, r * .80 * math.sin(a))]
        N = n * 4; fs = [f for i in range(N) for j in [(i + 1) % N] for f in ((4 * i, 4 * j, 4 * j + 1, 4 * i + 1), (4 * i + 2, 4 * i + 3, 4 * j + 3, 4 * j + 2), (4 * i, 4 * i + 2, 4 * j + 2, 4 * j), (4 * i + 1, 4 * j + 1, 4 * j + 3, 4 * i + 3))]; o = mesh(vs, fs, br); o.location = (x, y, z); o.rotation_euler = (0, tilt, 0)
        for i in range(5): b = box(0, .035, -r * .85, r * .11, .04, r * 1.7, br); b.location = (x, y + .0, z); b.rotation_euler = (0, tilt + i * math.pi / 5, 0)
        cyl((x, y - .1, z), (x, y + .2, z), r * .14, br)
    # 機芯：一座鐵架，擋在鐘的左下，逆光
    for x in (-1.75, .15): box(x, 2.6, 0, .09, .5, 1.75, m.dark)
    box(-.8, 2.6, 1.72, 2.05, .5, .07, m.dark); box(-.8, 2.6, .28, 2.05, .5, .06, m.dark)
    gear(-1.05, 2.5, 1.12, .50, 26); gear(-.28, 2.42, .88, .30, 16, .1); gear(-.42, 2.55, 1.45, .22, 12, .2); gear(-1.5, 2.45, .62, .24, 13)
    cyl((-.42, 2.7, 1.45), (cx, Y - .1, cz), .02, br); cyl((-1.05, 2.45, 1.12), (-1.05, 1.95, 1.12), .03, br); box(-1.05, 1.95, 1.09, .5, .04, .06, br); cyl((-.82, 1.95, 1.12), (-.82, 1.75, 1.12), .035, m.wood)
    tube([(-1.5, 2.6, .6), (-1.5, 2.6, -1)], .01, m.wire); [tube([(-2.9 + .02 * math.sin(i), 2.2, 4.4), (-2.9, 2.2, 1.2)], .012, m.wire) for i in (0,)]; cyl((-2.9, 2.2, .7), (-2.9, 2.2, 1.25), .13, m.iron)
    # 木箱、對時簿、拐杖
    box(2.6, 1.9, 0, 1.0, .6, .46, m.wood); box(2.5, 1.85, .46, .30, .22, .04, m.cream, rot=(0, 0, .3)); cyl((3.35, 2.6, 0), (3.6, 3.6, 1.05), .02, m.wood); [box(3.9, 3.2 - i * .02, i * .045, .3, .4, .04, m.dark if i % 2 else m.wood, rot=(0, 0, .05 * (i % 3))) for i in range(18)]
    world(.004, (.8, .9, 1.)); fogbox(.030, (-3.4, -3, 0), (4.6, Y - .1, 4.6), .55); spot(cx + 1.6, 9, cz + 2.8, (-1.2, .5, .2), 0, 30); area(cx, Y - .02, cz, (cx - 1.1, 0, .2), 90, 2.0).visible_camera = False; spot(cx + .80, Y - .06, cz - .80, (1.2, -1.2, .0), 260, 14, .3, .02); cam(2.35, -.75, .62, (-.05, 4, 2.42), 23); render('tower', spp=100, expo=1.0)

# ---------- 對時咖啡：坐在窗邊的位子，整片玻璃都是霧 ----------
def cafe():
    m = mats(); wall = mat('w', .13, .85, bump=.35, scale=2, var=.4, detail=9); fl = mat('f', .07, .35, bump=.25, scale=5, var=.4, stretch=(1, .08, 1), rvar=.15); D = 3.6; ground(m)
    # 左邊一面大窗，右邊是吧台
    box(-3.3, D, 0, 2.0, .2, 3, wall); box(3.6, D, 0, 5.0, .2, 3, wall); box(-.6, D, 0, 3.5, .2, .82, wall); box(-.6, D, 2.62, 3.5, .2, .5, wall); mesh([(-5, -4, .02), (6, -4, .02), (6, D, .02), (-5, D, .02)], [(0, 1, 2, 3)], fl); box(0, 0, 3.0, 12, 8, .1, wall)
    for x in (-2.32, -1.17, 1.12): box(x, D - .08, .8, .07 if x == -1.17 else .11, .12, 1.86, m.wood)
    box(-.6, D - .1, .80, 3.6, .32, .05, m.wood); box(-.6, D - .08, 2.60, 3.6, .14, .1, m.wood); box(-.6, D - .06, 2.18, 3.5, .05, .04, m.wood)
    t = text('對時', -1.74, D - .02, 1.98, .34, m.black, depth=.001, space=1.25); t.scale = (-1, 1, 1)
    group(lambda: station(m, 9, 0, None, .6), (-1.6, 25, 0), .10); lamp(m, 1.8, 12, on=False, d=-1)
    # 窗邊的桌子、杯子、三包糖
    box(-.95, 2.45, .70, 1.05, .72, .035, m.wood); cyl((-.95, 2.45, 0), (-.95, 2.45, .7), .035, m.dark); cyl((-.95, 2.45, 0), (-.95, 2.45, .03), .26, m.dark, n=28)
    cu = mat('cu', .74, .3, coat=.5); cyl((-.82, 2.40, .738), (-.82, 2.40, .75), .10, cu, n=32); cyl((-.82, 2.40, .75), (-.82, 2.40, .83), .038, cu, .055, 32); cyl((-.82, 2.40, .826), (-.82, 2.40, .829), .05, m.black, n=28); tube([(-.765, 2.40, .81), (-.735, 2.40, .80), (-.735, 2.40, .775), (-.77, 2.40, .765)], .007, cu)
    for i in range(3): box(-1.16 + i * .015, 2.32 + i * .055, .738 + i * .004, .13, .035, .010, cu, rot=(0, 0, .3 + i * .1))
    for x, r in ((-1.85, 1.4), (-.15, -1.5)): q = lambda: (box(0, 0, .43, .40, .40, .03, m.wood), [cyl((a * .18, b * .18, 0), (a * .16, b * .16, .43), .014, m.wood) for a in (-1, 1) for b in (-1, 1)], [cyl((a * .16, .18, .44), (a * .17, .23, .92), .014, m.wood) for a in (-1, 1)], box(0, .225, .78, .36, .02, .14, m.wood)); group(q, (x, 2.35, 0), r)
    # 吧台、收銀台後面的照片、杯子
    box(2.55, 2.1, 0, 1.0, 2.6, 1.05, mat('ct', .09, .5, bump=.4, scale=6, var=.4, stretch=(1, 1, .1))); box(2.55, 2.1, 1.05, 1.1, 2.7, .05, mat('tp', .14, .22, var=.4, scale=6)); box(3.0, D - .22, 1.95, 1.9, .24, .035, m.wood); box(3.0, D - .22, 1.50, 1.9, .24, .035, m.wood)
    r = random.Random(3)
    for z in (1.985, 1.535): [cyl((2.2 + i * .17, D - .22, z), (2.2 + i * .17, D - .22, z + r.choice([.09, .16, .2])), .045, r.choice([cu, m.dark, m.iron, cu]), .055, 20) for i in range(10)]
    box(1.62, D - .13, 1.40, .42, .03, .5, m.wood); pq = IMG + '/p_qing.webp'; card((1.62, D - .155, 1.65), .32, .32, pic(pq) if os.path.exists(pq) else m.cream)
    cyl((2.35, 1.35, 1.10), (2.35, 1.35, 1.32), .075, m.iron, .09, 24); cyl((2.65, 1.5, 1.10), (2.65, 1.5, 1.16), .05, cu, .06)
    tube([(1.95, 1.7, 3.0), (1.95, 1.7, 2.2)], .006, m.wire); cyl((1.95, 1.7, 2.02), (1.95, 1.7, 2.22), .17, m.enamel, .04, 36); spot(1.95, 1.7, 2.06, (2.2, 1.7, 1), 55, 120, .6, .05, (1., .85, .65))
    steam(m, -.82, 2.40, .85, .10, .35, 5)
    world(.30, (.9, .96, 1.)); fogbox(.024, (-60, D + .2, -.5), (60, 70, 26), .4); fogbox(.03, (-4.5, -3.5, 0), (5, D - .15, 3), .5); area(-.6, D + .25, 1.8, (-.4, 0, .5), 95, 3.2, 1.7).visible_camera = False
    cam(.55, -1.25, 1.32, (-.12, D, 1.38), 29); render('cafe', spp=110, expo=.6)

# ---------- 月台：最後一節車廂斜斜伸進霧裡 ----------
def coach(m, L=16, lit=None, door=5.0, open_=0):   # 車身沿 +Y 伸過去，側面朝 -X，月台高 .0（把手 1.42）
    pt = mat('pt', .055, .26, bump=.10, scale=2, var=.45, coat=.5, rvar=.12); H = -.75; g = lit or m.glass
    box(1.4, L / 2, H + .0, 2.8, L, .55, m.dark); box(1.4, L / 2, .02, 2.8, L, .98, pt); box(1.4, L / 2, 1.80, 2.8, L, .42, pt); box(1.45, L / 2, 1.0, 2.6, L, .8, m.dark)
    r = cyl((1.4, 0, 2.2), (1.4, L, 2.2), 1.45, mat('rf', .10, .5, bump=.3, scale=3, var=.4), n=48); r.scale = (1, .42, 1) if 0 else (1, 1, 1); r.scale = (1, .40, 1)
    for z in (.62, .70, 1.93): box(-.005, L / 2, z, .02, L, .025, m.cream)
    y = .6
    while y < L - .6:
        if abs(y - door) > .95: box(-.0, y, 1.0, .03, .84, .8, g); [box(-.02, y + q, .97, .05, .05, .86, m.iron) for q in (-.44, .44)]; box(-.02, y, 1.42, .05, .84, .035, m.iron); [box(-.02, y, z, .05, .92, .04, m.iron) for z in (.96, 1.80)]
        else: box(0, y, 1.0, .03, 1.25, .8, pt) if 0 else None
        y += 1.22
    box(-.02, door, .0, .07, 1.0, 2.05, m.dark); box(-.05, door, .02, .06, .86, 1.98, pt); box(-.075, door, 1.12, .03, .5, .62, g); [box(-.08, door + q, 1.10, .03, .035, .68, m.iron) for q in (-.26, .26)]; cyl((-.13, door - .36, 1.30), (-.13, door - .36, 1.54), .016, mat('hd', .7, .2, metal=1)); [cyl((-.05, door - .36, z), (-.13, door - .36, z), .012, m.cream) for z in (1.31, 1.53)]
    [cyl((-.10, door + q, .75), (-.10, door + q, 1.9), .016, m.cream) for q in (-.55, .55)]; box(-.16, door, -.16, .32, .95, .05, m.iron)
def platform():
    m = mats(); pl = mat('pl', .14, .30, bump=.45, scale=1.8, var=.45, rvar=.22, detail=11); mesh([(-9, -8, 0), (-.22, -8, 0), (-.22, 60, 0), (-9, 60, 0)], [(0, 1, 2, 3)], pl); box(-.45, 25, .0, .45, 70, .012, m.cream); box(-.3, 25, -.9, .2, 70, .9, m.stone); mesh([(-.2, -20, -.9), (60, -20, -.9), (60, 90, -.9), (-.2, 90, -.9)], [(0, 1, 2, 3)], m.road)
    group(lambda: coach(m, 19, None, 6.6), (0, -3.6, 0)); rails(m, 1.4, 15, 26, -.85)
    # 月台棚的柱子、站燈、長椅
    for y in (2.2, 7.4, 12.6, 17.8): box(-3.4, y, 0, .18, .18, 3.2, m.wood); box(-3.0, y, 2.75, 1.4, .09, .09, m.wood, rot=(0, -.75, 0)); box(-2.9, y, 3.2, 3.4, .14, .14, m.wood)
    box(-2.9, 10, 3.34, 3.6, 20, .08, m.iron); lamp(m, -1.6, 22, on=False, d=1); [box(-4.0, 5.0, z, .3 if z < .5 else .04, 1.7, .04 if z < .5 else .22, m.wood) for z in (.44, .68)]
    box(-1.55, 9.6, 1.05, .9, .05, .55, m.cream, rot=(0, 0, .2)); [cyl((-1.55 + q, 9.6 + q * .2, 0), (-1.55 + q, 9.6 + q * .2, 1.1), .03, m.wood) for q in (-.35, .35)]
    hills(m, 55, 5); world(1.0, (.88, .95, 1.)); fogbox(.045, (-40, -8, -1), (50, 70, 24), .5); area(-9, 16, 7, (0, 5, 0), 900, 6).visible_camera = False
    cam(-1.55, -1.7, 1.45, (-.35, 8, 1.62), 27); render('platform', spp=90, expo=.75)

# ---------- 舊宿舍：午後，太陽在霧的後面 ----------
def house(m, W=8.4, lit=None):   # 日式木造，正面朝 -Y
    D = 6; H = 2.7; bd = m.board; box(0, D / 2, .45, W, D, H - .45, m.dark); box(0, D / 2, 0, W - .4, D - .4, .45, m.stone)
    n = 13; [box(0, -.02, .5 + i * (H - .5) / n, W, .06, (H - .5) / n * .93, bd, rot=(.10, 0, 0)) for i in range(n)]
    for x in np.linspace(-W / 2, W / 2, 7): box(x, -.05, 0, .13, .14, H, m.wood)
    sh = lit or mat('sj', .72, .7, var=.12, scale=2)
    # 玄關
    box(.7, -.08, .32, 1.9, .06, 2.05, sh); [box(x, -.12, .32, .06, .06, 2.05, m.wood) for x in (-.25, .22, .7, 1.18, 1.65)]; [box(.7, -.12, z, 1.9, .06, .035, m.wood) for z in (.32, .95, 1.4, 1.85, 2.35)]; box(.7, -.10, .32, 1.86, .05, .55, m.wood); box(.7, -.6, .0, 2.3, 1.1, .28, m.stone)
    tiles(m, (-.75, -1.25, 2.55), (2.15, -1.25, 2.55), (2.15, .1, 3.05), (-.75, .1, 3.05)); [box(x, -1.05, 0, .10, .10, 2.55, m.wood) for x in (-.5, 1.9)]
    for x, w in ((-2.6, 1.9), (3.0, 1.3)): box(x, -.09, 1.0, w, .05, 1.15, sh if x < 0 else m.glass); [box(x - w / 2 + w * i / 4, -.13, 1.0, .035, .05, 1.15, m.wood) for i in range(5)]; [box(x, -.13, z, w, .05, .03, m.wood) for z in (1.0, 1.38, 1.76, 2.15)]; box(x, -.2, .92, w + .2, .3, .05, m.wood)
    e = .9; R = H; r1, r2 = (-W / 2 + 1.6, D / 2, 4.6), (W / 2 - 1.6, D / 2, 4.6); A, B, C, E = (-W / 2 - e, -e, R), (W / 2 + e, -e, R), (W / 2 + e, D + e, R), (-W / 2 - e, D + e, R); tiles(m, A, B, r2, r1); tiles(m, B, C, r2, r2); tiles(m, E, A, r1, r1); tiles(m, C, E, r1, r2); box(0, D / 2, 4.58, W - 3, .26, .2, m.tile)
def dorm():
    m = mats(); ground(m); group(lambda: house(m), (1.4, 9, 0), -.30); r = random.Random(6); lv = []
    bk = mat('bark', .03, .9, bump=.6, scale=8, var=.4); e = branch(bk, (-3.4, 3.4, 0), (.12, .1, 1), 2.9, .13, 0, r); branch(bk, e, (.75, .15, .55), 3.2, .075, 3, r, lv); branch(bk, e, (-.3, .3, .9), 2.6, .07, 3, r, lv); leafs(m.leaf, lv, .075)
    for i in range(7): c = cyl((.3 + i * .17 + .16 * (i % 2), .4 + i * 1.12, 0), (.3 + i * .17 + .16 * (i % 2), .4 + i * 1.12, .045), .30 + .05 * (i % 3), m.stone, n=9)
    r2 = np.random.default_rng(3); g = mat('gr', .06, .8, var=.4); grass(g, [(x, y, 0) for x, y in zip(r2.uniform(-6, 7, 1500), r2.uniform(1, 8, 1500)) if abs(x - .3 - y * .15) > .7], .08, .34, .008, 4)
    # 竹籬笆、掃把、水桶、貓
    [cyl((-7 + i * .17, 6.6, 0), (-7 + i * .17, 6.6, 1.35 + .05 * math.sin(i * 3)), .045, m.wood, n=8) for i in range(24)]; cyl((3.3, 7.2, .02), (3.55, 7.75, 1.5), .015, m.wood); cyl((2.0, 6.9, 0), (2.0, 6.9, .3), .14, m.iron, .17)
    def cat(): bpy.ops.mesh.primitive_uv_sphere_add(radius=.14, location=(0, 0, .15)); o = bpy.context.object; o.scale = (1.35, .8, .95); o.data.materials.append(m.black); bpy.ops.mesh.primitive_uv_sphere_add(radius=.078, location=(-.19, -.02, .30)); bpy.context.object.data.materials.append(m.black); [cyl((-.19 + a, -.02, .35), (-.19 + a * 1.2, -.02, .42), .028, m.black, .002, 8) for a in (-.04, .04)]; tube([(.17, 0, .08), (.30, -.05, .05), (.36, -.16, .10)], .02, m.black)
    group(cat, (1.05, 7.35, .28), .2)
    hills(m, 45, 8); world(.85, (.9, .95, 1.)); fogbox(.042, (-40, -6, -1), (40, 60, 24), .6); sun((0, 0, 0), (4.2, 20, 8), 5.5, 8); cam(-.35, -2.6, 1.25, (.55, 8, 2.35), 28); render('dorm', spp=90, expo=.55)

# ---------- 宿舍裡面：紙門透進來的光，衣櫃開了一條縫 ----------
RED = (.42, .02, .012)
def dormin():
    m = mats(); W, D, H = 5.2, 3.8, 2.6; wall = mat('w', .20, .95, bump=.35, scale=3, var=.35, detail=9); ta = mat('ta', .24, .75, bump=.45, scale=30, var=.25, stretch=(.04, 1, 1)); mesh([(-6, -4, 0), (6, -4, 0), (6, D, 0), (-6, D, 0)], [(0, 1, 2, 3)], ta)
    for x in (-1.75, 0, 1.75): box(x, 0, .001, .05, 8, .004, m.dark)
    box(0, 2.0, .001, 10, .05, .004, m.dark); box(0, D, 0, W + 1, .15, H, wall); box(W / 2 + .1, 0, 0, .2, 8, H, wall); box(0, 0, H, 8, 9, .1, m.wood); [box(x, 0, H - .06, .06, 9, .06, m.wood) for x in np.arange(-2.4, 2.7, .6)]
    # 左邊整排紙門，光在外面
    pp = mat('pp', (1., .96, .88), .8, emit=.9, var=.22, scale=.5); X = -W / 2; box(X - .05, 0, 0, .02, 8, 1.95, pp)
    for y in np.arange(-3.6, 3.9, .24): box(X, y, .0, .03, .016 if round((y + 3.6) / .24) % 4 else .07, 1.95, m.wood)
    for z in (0, .32, .72, 1.12, 1.52, 1.92): box(X, 0, z, .035, 8, .018 if 0 < z < 1.9 else .08, m.wood)
    box(X, 0, 1.95, .1, 8, .65, wall); [box(X, y, 0, .13, .13, H, m.wood) for y in (-2.6, 0.2, 3.0)]
    # 衣櫃：老檜木，右邊那扇開了一條縫，裡面一截紅色
    wd = mat('wd', .085, .35, bump=.3, scale=4, var=.55, stretch=(1, 1, .12), rvar=.12); x0 = 1.15; Y = D - .72; box(x0, Y + .62, 0, 1.75, .05, 2.05, m.black); box(x0 - .86, Y + .3, 0, .05, .64, 2.05, wd); box(x0 + .86, Y + .3, 0, .05, .64, 2.05, wd); box(x0, Y + .3, 2.05, 1.86, .72, .06, wd); box(x0, Y + .3, 0, 1.75, .62, .30, wd); box(x0 - .43, Y, .32, .84, .04, 1.72, wd); [box(x0 - .43, Y - .025, z, .64, .015, h, wd) for z, h in ((.42, .7), (1.2, .74))]
    group(lambda: (box(-.42, 0, .32, .84, .04, 1.72, wd), [box(-.42, -.025, z, .64, .015, h, wd) for z, h in ((.42, .7), (1.2, .74))]), (x0 + .84, Y, 0), .85)
    for z in (.05,): box(x0 - .43, Y - .02, z, .8, .02, .2, wd); box(x0 + .43, Y - .02, z, .8, .02, .2, wd)
    cyl((x0 - .06, Y - .03, 1.12), (x0 - .06, Y - .07, 1.12), .02, mat('br', .5, .3, metal=1)); cyl((x0 - .8, Y + .3, 1.88), (x0 + .8, Y + .3, 1.88), .015, m.iron)
    rd, un = mat('rd', RED, .85, bump=.3, scale=30, var=.25), mat('un', .06, .85, bump=.2, scale=30); r = random.Random(2)
    for i, x in enumerate(np.linspace(x0 + .02, x0 + .78, 7)):
        c = rd if i in (1, 2) else un; vs = []; L = 1.25 if c is rd else .82; hh = 1.80
        for a in range(17): t = a / 16; q = -.22 + .44 * t; vs += [(x + .02 * math.sin(a * 1.7), Y + .3 + q * .72, hh - .55 * abs(q)), (x + .03 * math.sin(a * 1.9 + 1), Y + .3 + q * (1.1 if c is rd else .8), hh - L)]
        mesh(vs, [(2 * a, 2 * a + 2, 2 * a + 3, 2 * a + 1) for a in range(16)], c, True)
    [cyl((1.02 + x0 - 1.15 + .10, Y + .10 + .0, 1.55 - i * .15), (1.02 + x0 - 1.15 + .10, Y + .085, 1.55 - i * .15), .016, rd) for i in range(0)]
    # 結婚照、錦旗
    framed(m, -.55, D - .08, 1.42, .62, .48, 2); card((-1.45, D - .09, 1.55), .46, .66, mat('fg', .34, .9, bump=.2, scale=20, var=.2)); [text(c, -1.45, D - .10, 1.76 - i * .17, .15, m.black, depth=.001) for i, c in enumerate('第三名')]; cyl((-1.72, D - .1, 1.89), (-1.18, D - .1, 1.89), .012, m.wood); [tube([(-1.67 + i * .023, D - .1, 1.22), (-1.67 + i * .023, D - .1, 1.12)], .005, m.cream) for i in range(20)]
    # 矮桌，三副碗筷
    tp = mat('tp', .10, .16, var=.4, scale=6, stretch=(.2, 1, 1), coat=.6); box(-.55, 1.35, .30, 1.35, .78, .045, tp, bev=.01); [box(-.55 + a * .58, 1.35 + b * .30, 0, .07, .07, .3, wd) for a in (-1, 1) for b in (-1, 1)]; cu = mat('cu', .72, .3, coat=.5)
    for x, y in ((-.95, 1.25), (-.45, 1.12), (-.20, 1.52)): cyl((x, y, .347), (x, y, .355), .035, cu); cyl((x, y, .355), (x, y, .405), .04, cu, .078, 32); cyl((x, y, .398), (x, y, .400), .068, m.black, n=28); [box(x + .13, y + q, .347, .014, .24, .008, m.wood, rot=(0, 0, .05)) for q in (0,)]
    cyl((-.72, 1.55, .345), (-.72, 1.55, .45), .06, m.iron, .05); tube([(-.67, 1.55, .38), (-.61, 1.53, .43)], .01, m.iron)
    for x, y in ((-1.5, 1.1), (-.35, .55), (.45, 1.5)): box(x, y, .005, .5, .5, .06, mat('zb', .16, .95, bump=.2, scale=20, var=.2), rot=(0, 0, .1), bev=.03)
    cyl((-.5, 1.4, 2.6), (-.5, 1.4, 2.0), .006, m.wire); cyl((-.5, 1.4, 1.98), (-.5, 1.4, 2.05), .19, m.enamel, .05, 30)
    world(.02, (.8, .9, 1.)); fogbox(.05, (X, -3.5, 0), (W / 2, D - .1, H), .5); area(X + .08, .6, 1.05, (1.2, 2.2, .7), 230, 1.8, 5.5, col=(1., .95, .86)).visible_camera = False; spot(-1.9, .6, 1.7, (x0 + .30, Y + .3, 1.15), 330, 17, .7, .12, (1., .93, .86)); cam(-.30, -2.0, 1.0, (-.35, 3.4, 1.16), 26); render('dormin', spp=110, expo=1.1)

# ---------- 竹坑：月台被竹子收回去了 ----------
def zhukeng():
    m = mats(); r = random.Random(7); gr = mat('gd', .05, .9, bump=.6, scale=3, var=.5); mesh([(-40, -10, 0), (40, -10, 0), (40, 70, 0), (-40, 70, 0)], [(0, 1, 2, 3)], gr); bm = mat('bm', .16, .28, var=.35, scale=3, coat=.3); lf = mat('bl', .05, .6, var=.3)
    ps = mat('ps', .20, .85, bump=.7, scale=2, var=.6, detail=11); box(-.8, 6.4, 0, 12, 3.4, .78, ps); box(-.8, 4.75, .74, 12, .28, .09, m.stone)
    lv = []
    def bam(x, y, h, lean, a, w=.05):
        n = int(h / .38); p = []; 
        for i in range(n + 1): t = i / n; p.append((x + math.cos(a) * lean * t * t, y + math.sin(a) * lean * t * t, h * t * (1 - .06 * t)))
        for i in range(n): cyl(p[i], p[i + 1], w * (1 - .6 * i / n), bm, w * (1 - .6 * i / n) * .97, 10); cyl((p[i][0], p[i][1], p[i][2] - .008), (p[i][0], p[i][1], p[i][2] + .012), w * (1 - .6 * i / n) * 1.18, bm, n=10)
        for i in range(int(n * .45), n + 1):
            for _ in range(2):
                q = r.uniform(0, 6.28); L = r.uniform(.4, 1.0); e = Vector(p[i]) + Vector((math.cos(q) * L, math.sin(q) * L, r.uniform(-.15, .35))); tube([p[i], tuple((Vector(p[i]) + e) / 2 + Vector((0, 0, .08))), tuple(e)], .006, bm); lv.extend([tuple(Vector(p[i]) + (e - Vector(p[i])) * r.uniform(.3, 1.05) + Vector((r.uniform(-.12, .12), r.uniform(-.12, .12), r.uniform(-.14, .08)))) for _ in range(9)])
    for i in range(46):
        x, y = r.uniform(-8, 8), r.uniform(4.0, 16)
        if -1.9 < x < 2.6 and y < 9: continue
        bam(x, y, r.uniform(5.5, 9), r.uniform(.4, 2.4), r.uniform(0, 6.28), r.uniform(.04, .065))
    for x, y, h, l, a in ((-2.3, 2.0, 7, 1.4, .3), (2.9, 2.4, 8, 1.8, 2.7), (1.12, 5.15, 5.2, 1.3, .9), (.86, 5.3, 4.6, .9, 1.7), (-3.2, 3.2, 8, 1, .9)): bam(x, y, h, l, a, .06)
    leafs(lf, lv, .12, 5)
    # 站名牌：只剩「竹」
    for x in (-1.15, 1.15): box(x, 5.7, .78, .12, .12, 1.75, m.wood)
    box(0, 5.66, 1.62, 2.75, .07, .82, m.cream); text('竹', -.66, 5.61, 2.04, .82, m.black, depth=.003); text('坑', .70, 5.61, 2.04, .82, m.black, depth=.003)
    cl = [(x + r.uniform(-.2, .2), 5.45 + r.uniform(-.12, .05), z) for x in np.linspace(.42, 1.3, 7) for z in np.linspace(1.6, 2.5, 7)]; leafs(lf, cl + cl, .26, 8)
    # 剝筍殼的阿婆：斗笠
    st = mat('st', .32, .9, bump=.3, scale=20, var=.3, stretch=(1, 1, .2)); cl2 = mat('cl2', .06, .9)
    def old(): cyl((0, 0, 0), (0, 0, .62), .30, cl2, .17, 20); cyl((0, 0, .62), (0, -.03, .74), .08, mat('sk', .4, .6)); bpy.ops.mesh.primitive_uv_sphere_add(radius=.10, location=(0, -.05, .80)); bpy.context.object.data.materials.append(mat('sk2', .4, .6)); cyl((0, -.05, .82), (0, -.07, 1.02), .33, st, .01, 28); tube([(-.16, 0, .58), (-.30, -.18, .40), (-.08, -.34, .36)], .05, cl2); tube([(.16, 0, .58), (.30, -.18, .40), (.06, -.36, .34)], .05, cl2)
    group(old, (-2.0, 3.5, .1), .35); [cyl((-1.72 + r.uniform(-.25, .5), 3.05 + r.uniform(-.2, .25), .03), (-1.72 + r.uniform(-.25, .6), 3.15 + r.uniform(-.2, .3), .10), .05, st, .008, 8) for _ in range(16)]
    rg = np.random.default_rng(4); grass(gr, [(x, y, 0) for x, y in zip(rg.uniform(-7, 7, 2200), rg.uniform(.5, 5, 2200))], .1, .5, .010, 3); mesh([(q + x * .02, 1.4 + i * .1, .07) for i in range(0) for q in (0, 1) for x in (0,)], [], m.iron) if 0 else None
    world(.55, (.92, .97, 1.)); fogbox(.050, (-40, -9, -1), (40, 60, 16), .55); sun((0, 5, 0), (3.2, 12, 11), 7, 2.5); cam(-.15, -2.5, 1.35, (-.05, 6, 2.05), 30); render('zhukeng', spp=100, expo=.55)

# ---------- 公所二樓：鐵櫃，百葉窗切成一條一條的光 ----------
def archive():
    m = mats(); wall = mat('w', .26, .9, bump=.2, scale=2, var=.25); fl = mat('f', .10, .22, bump=.1, scale=3, var=.3, rvar=.1); D = 7.2; mesh([(-6, -5, 0), (6, -5, 0), (6, D, 0), (-6, D, 0)], [(0, 1, 2, 3)], fl); box(-1.95, 1, 0, .2, 14, 2.9, wall); box(2.6, 1, 0, .2, 14, 2.9, wall); box(0, 1, 2.9, 6, 14, .1, wall); r = random.Random(5)
    # 盡頭的窗：百葉
    box(-1.35, D, 0, 1.2, .2, 2.9, wall); box(1.85, D, 0, 1.6, .2, 2.9, wall); box(.15, D, 0, 1.9, .2, .95, wall); box(.15, D, 2.45, 1.9, .2, .5, wall); [box(.15, D - .06, .97 + i * .062, 1.85, .058, .006, m.dark, rot=(.80, 0, 0)) for i in range(24)]
    st, dk = mat('cab', .13, .42, metal=.5, bump=.1, scale=3, var=.3), mat('fd', .20, .9)
    def cab(open_=None):   # 檔案架：一格一格的卷宗
        box(0, .3, 0, 2.0, .02, 2.3, st); [box(x, .15, 0, .03, .34, 2.3, st) for x in (-1, 0, 1)]; [box(0, .15, z, 2.0, .34, .025, st) for z in (0, .46, .92, 1.38, 1.84, 2.29)]
        for z in (.025, .485, .945, 1.405, 1.865):
            x = -.96
            while x < .93:
                w = r.uniform(.03, .085); h = r.uniform(.26, .38)
                if r.random() < .93 and abs(x + w / 2) > .03: box(x + w / 2, .13, z, w * .94, .25, h, mat('fo%d' % r.randrange(5), r.choice([.08, .18, .3, .5, .12]), .85), rot=(0, r.uniform(-.03, .03), 0)); box(x + w / 2, -.0, z + h * .55, w * .6, .01, .09, m.cream)
                x += w + .006
    for i in range(3): group(cab, (-1.52, 1.35 + i * 2.05, 0), math.pi / 2); 
    for i in range(3): group(cab, (2.2, 2.4 + i * 2.05, 0), -math.pi / 2)
    # 前面的桌子：攤開的鎮誌、一夾公文、放大鏡
    box(1.35, .55, .72, 1.9, 1.0, .04, m.wood); [box(1.35 + a * .88, .55 + b * .42, 0, .06, .06, .72, m.wood) for a in (-1, 1) for b in (-1, 1)]
    pg = mat('pg', .70, .85, var=.1, scale=30)
    for s in (-1, 1): n = 12; vs = [(s * t * .30, y, .775 + .045 * math.sin(t * 2.6)) for t in [i / n for i in range(n + 1)] for y in (-.2, .2)]; group(lambda: (mesh(vs, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], pg, True), [box(s * (.05 + k * .032), 0, .822 - .002 * abs(k - 3), .010, .32 * r.uniform(.6, 1), .0015, m.black) for k in range(7)]), (.98, .55, 0), .25)
    box(.98, .55, .76, .62, .42, .035, m.dark, rot=(0, 0, .25)); box(1.75, .72, .76, .30, .40, .03, mat('fl2', .28, .9), rot=(0, 0, -.2)); box(1.74, .70, .79, .24, .33, .004, pg, rot=(0, 0, -.12)); [box(-1.0 + i * .02, 4.6, .0, .3, .4, .3 + i * .04, mat('bx', .22, .9)) for i in (0,)]
    world(.02, (.85, .93, 1.)); fogbox(.045, (-1.9, -4, 0), (2.5, D - .1, 2.9), .55); area(.15, D + 1.6, 3.6, (.3, 3, 0), 800, 1.0).visible_camera = False; box(.15, D + 3, -1, 8, .05, 8, mat('sky', (.9, .96, 1.), .9, emit=.8)); area(.75, .75, 2.75, (1.1, .55, .75), 16, .35, spread=70).visible_camera = False; cam(-.35, -1.55, 1.62, (.55, 4.5, 1.02), 25); render('archive', spp=110, expo=1.0)

# ---------- 礦工那一桌：同一家麵店，換到圓桌這邊坐 ----------
def again(fn, name, extra, view, expo=1.2, spp=110):   # 借用同一間屋子，換位置看
    c, rd = sc.cam, sc.render; sc.cam = lambda *a, **k: None
    def hook(*a, **k): sc.cam, sc.render = c, rd; extra(); cam(*view[0], **view[1]); render(name, spp=spp, expo=expo)
    sc.render = hook; fn()
def noodle2():
    def more():
        m = mats(); cu = mat('cu', .70, .3, coat=.5); wd = mat('rt', .11, .22, var=.5, scale=5, stretch=(.15, 1, 1), coat=.5); x0, y0 = .55, .55; cyl((x0, y0, .70), (x0, y0, .74), .98, wd, n=72); cyl((x0, y0, 0), (x0, y0, .7), .09, m.wood); r = random.Random(4)
        for i in range(7):
            a = i * 2 * math.pi / 7 + .2; x, y = x0 + .74 * math.cos(a), y0 + .74 * math.sin(a); cyl((x, y, .742), (x, y, .75), .03, cu); cyl((x, y, .75), (x, y, .80), .035, cu, .068, 28); cyl((x, y, .792), (x, y, .795), .058, mat('sp', .10, .15), n=24); [cyl((x + .10 * math.cos(a + 1.4) + q, y + .10 * math.sin(a + 1.4), .748), (x + .10 * math.cos(a + 1.4) + q - .2 * math.cos(a), y + .10 * math.sin(a + 1.4) - .2 * math.sin(a), .748), .004, m.dark, n=6) for q in (0, .014)]
            u, v = x0 + 1.32 * math.cos(a), y0 + 1.32 * math.sin(a); cyl((u, v, .42), (u, v, .45), .16, m.wood); [cyl((u + b * .11, v + c * .11, 0), (u + b * .08, v + c * .08, .42), .014, m.wood) for b in (-1, 1) for c in (-1, 1)]
        for i in range(6):
            a = i * math.pi / 3; q = .34 if i else 0; x, y = x0 + q * math.cos(a), y0 + q * math.sin(a); cyl((x, y, .742), (x, y, .765), .06, cu, .12, 32); f = mat('fd%d' % i, (.08, .2, .35)[i % 3], .6); [cyl((x + r.uniform(-.06, .06), y + r.uniform(-.06, .06), .76), (x + r.uniform(-.06, .06), y + r.uniform(-.06, .06), .775 + r.uniform(0, .02)), .02, f, n=8) for _ in range(12)]
        [cyl((x0 + .12 + k * .09, y0 + .2, .742), (x0 + .12 + k * .09, y0 + .2, .95), .034, m.dark, .03, 20) for k in range(2)]; steam(m, x0, y0, .8, .16, .5, 4)
        # 門口照進來的正午
        a = area(3.4, -2.2, 2.6, (.4, 1.0, .7), 170, 1.0); a.visible_camera = False; b = spot(1.9, 2.4, 2.75, (1.55, 4.4, 1.95), 70, 45, .6, .1)
    again(noodle, 'noodle2', more, ((-.30, -1.55, 1.62), dict(tgt=(.72, 1.9, 1.12), lens=26)), 1.1)

# ---------- 坑口：水泥封了三十年 ----------
def pit():
    m = mats(); r = random.Random(3); rk = mat('rk', .07, .95, bump=1.2, scale=1.2, var=.6, detail=12); cm = mat('cm', .34, .9, bump=.55, scale=2.4, var=.5, detail=11); ground(m)
    # 山壁
    nx, nz = 90, 40; rg = np.random.default_rng(2); from scipy.ndimage import gaussian_filter as GF
    h = GF(rg.normal(size=(nz, nx)), 2.2) * 6 + GF(rg.normal(size=(nz, nx)), 6) * 14; X = np.linspace(-16, 16, nx); Z = np.linspace(-.5, 11, nz); vs = []; 
    for j in range(nz):
        for i in range(nx): vs.append((X[i], 8.4 + Z[j] * .38 + abs(X[i]) * -.10 + h[j, i] * .5, Z[j]))
    fs = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(nz - 1) for i in range(nx - 1) if not (abs(X[i]) < 2.3 and Z[j] < 3.6)]; mesh(vs, fs, rk)
    # 石拱和封口的水泥
    R = 2.0; box(0, 7.6, 0, 4.1, .3, 3.9, cm); arch = lambda ro, y, dep, mt, z0=1.75: [mesh([(math.cos(a) * q, y + d, z0 + math.sin(a) * q * .92) for a in (i * math.pi / 13, (i + .93) * math.pi / 13) for q in (R, ro) for d in (0, dep)], [(0, 2, 6, 4), (2, 3, 7, 6), (0, 4, 5, 1), (0, 1, 3, 2), (4, 6, 7, 5)], mt) for i in range(13)]
    arch(2.62, 6.9, 1.2, m.stone); [box(s * 2.31, 7.5, z, .62, 1.2, .56, m.stone) for s in (-1, 1) for z in (0, .59, 1.18)]
    [box(0, 7.43, z, 4.0, .02, .012, m.dark) for z in (.62, 1.24, 1.86, 2.5, 3.1)]; [box(x + .25 * (k % 2), 7.43, .62 * k, .012, .02, .62, m.dark) for k in range(6) for x in (-1.5, -.5, .5, 1.5)]
    box(0, 6.45, 3.86, 3.1, .1, .68, m.black); text('霧尾一坑', 0, 6.38, 4.20, .58, m.cream, space=1.15)
    # 用石頭刻的正字，一排
    for k in range(17):
        if k == 16: q = [(0, .10, .12, .012)]
        x, z = -1.25 + (k % 9) * .30, 1.62 - (k // 9) * .34; S = [(0, .12, .20, .014), (0, 0, .014, .12), (.05, .055, .09, .014), (-.06, 0, .014, .07), (0, -.008, .24, .014)]
        for dx, dz, w, hh in S[:2 if k == 16 else 5]: box(x + dx, 7.44, z + dz, w, .015, hh, m.cream)
    # 小榕樹，根抓著水泥
    lv = []; bk = mat('bk', .05, .9, var=.4); e = branch(bk, (1.05, 7.35, 3.2), (.25, -.5, .9), .9, .055, 0, r); [branch(bk, e, d, 1.0, .03, 2, r, lv) for d in ((.8, -.4, .6), (-.7, -.4, .7), (.1, -.7, .5))]; leafs(m.leaf, lv, .085); [tube([(1.05, 7.38, 3.25), (1.05 + a * .5, 7.42, 2.7), (1.05 + a, 7.42, 2.2 - abs(a))], .014, bk) for a in (-.5, -.2, .15, .42)]
    vn = []; [(tube([(x, 6.8 + .2 * k, 4.6), (x + .1, 6.75, 3.9 - .3 * k), (x + .02, 6.78, 3.1 - .4 * k)], .012, bk), vn.extend([(x + r.uniform(-.1, .15), 6.74, r.uniform(2.9 - .4 * k, 4.6)) for _ in range(26)])) for k, x in enumerate((-2.3, -1.7, 2.2, 2.55))]; leafs(m.leaf, vn, .08, 3)
    rails(m, .15, -4, 6.9, -.02, .03); g = np.random.default_rng(6); gm = mat('gm', .07, .9, var=.5); grass(gm, [(x, y, 0) for x, y in zip(g.uniform(-7, 7, 2600), g.uniform(-1, 7.4, 2600)) if abs(x) > .8 or g.random() < .3], .12, .6, .010, 5)
    [cyl((x, y, 0), (x, y, 1.1), .06, m.wood) for x, y in ((-3.3, 3.5), (-3.1, 5.0))]; tube([(-3.3, 3.5, .9), (-3.2, 4.3, .75), (-3.1, 5.0, .92)], .015, m.iron)
    world(.35, (.86, .93, 1.)); fogbox(.030, (-30, -8, -1), (30, 14, 14), .5); area(-7, .0, 8, (0, 7.5, 1.6), 2100, 2.4).visible_camera = False; sun((0, 0, 0), (-3, 16, 12), 3, 6); cam(1.7, -1.9, 1.05, (.05, 7.4, 2.75), 25); render('pit', spp=100, expo=.7)

# ---------- 旅社：樓梯上十二張照片 ----------
def hotel():
    m = mats(); wall = mat('w', .16, .55, bump=.25, scale=4, var=.4, stretch=(1, 1, .12)); up = mat('u', .24, .9, bump=.2, scale=3, var=.25); fl = mat('f', .055, .10, bump=.06, scale=3, var=.4, coat=.8, rvar=.05); W = 6.4; D = 6.0; H = 5.2; mesh([(-8, -6, 0), (8, -6, 0), (8, D, 0), (-8, D, 0)], [(0, 1, 2, 3)], fl); box(0, D, 0, W + 2, .2, H, up); box(0, D - .1, 0, W + 2, .06, 1.15, wall); box(0, D - .13, 1.15, W + 2, .08, .06, m.wood); box(-W / 2 - .1, 1, 0, .2, 12, H, up); box(W / 2 + .1, 1, 0, .2, 12, H, up); box(0, 1, H, W + 2, 12, .1, up)
    [box(-W / 2 + .03, y, 0, .05, .08, 1.15, m.wood) for y in np.arange(-3, 6, .7)]
    # 樓梯：從右前往左後上去
    n = 15; run, rise = .29, .185; x0, y0 = 2.0, D - 1.45
    for i in range(n): box(x0 - i * run, y0 + .7, i * rise, run + .03, 1.3, .045, wall); box(x0 - i * run + run / 2, y0 + .7, 0 if i < 1 else (i - 1) * rise, .025, 1.3, rise + .02, wall); cyl((x0 - i * run, y0 + .03, i * rise), (x0 - i * run, y0 + .03, i * rise + .86), .022, m.wood)
    mesh([(x0 + .1, y0 + .02, 0), (x0 + .1, y0 + .02, .06), (x0 - n * run, y0 + .02, n * rise + .06), (x0 - n * run, y0 + .02, n * rise - .22)], [(0, 1, 2, 3)], wall); tube([(x0 + .22, y0 + .03, .88), (x0 - n * run, y0 + .03, .88 + n * rise + .06)], .042, mat('hr', .10, .12, coat=1)); box(x0 + .25, y0 + .03, 0, .15, .15, 1.05, m.wood); bpy.ops.mesh.primitive_uv_sphere_add(radius=.09, location=(x0 + .25, y0 + .03, 1.12)); bpy.context.object.data.materials.append(mat('kn', .12, .1, coat=1))
    box(-W / 2 + .35, y0 + .7, n * rise - .05, 1.5, 1.4, .08, wall)
    for i in range(11): x = x0 - .15 - i * run * 1.32; framed(m, x, D - .16, 1.28 + (x0 - x) / run * rise, .33, .44 if i % 3 else .32, i + 1)
    # 櫃台、鑰匙
    box(-2.35, 2.9, 0, 1.0, 2.2, 1.05, wall); box(-2.35, 2.9, 1.05, 1.15, 2.35, .05, mat('tp', .07, .12, coat=1)); kb = mat('kb', .07, .5); box(-W / 2 + .06, 3.0, 1.55, .06, 1.7, .85, kb); [(cyl((-W / 2 + .10, 2.35 + i * .26, 2.25 - j * .27), (-W / 2 + .16, 2.35 + i * .26, 2.25 - j * .27), .008, m.cream), box(-W / 2 + .13, 2.35 + i * .26, 2.10 - j * .27, .012, .05, .13, mat('ky', .65, .25, metal=1))) for i in range(6) for j in range(3) if (i * 3 + j) % 5]; cyl((-2.2, 2.2, 1.10), (-2.2, 2.2, 1.16), .06, mat('bl', .7, .2, metal=1), .02)
    # 吊燈
    cx, cy, cz = 1.05, 2.4, 3.15; tube([(cx, cy, H), (cx, cy, cz)], .012, m.dark); gs = mat('gs', (1., .86, .62), .4, emit=7)
    for i in range(6): a = i * math.pi / 3 + .2; tube([(cx, cy, cz), (cx + math.cos(a) * .3, cy + math.sin(a) * .3, cz - .16), (cx + math.cos(a) * .48, cy + math.sin(a) * .48, cz - .02)], .014, m.iron); cyl((cx + math.cos(a) * .48, cy + math.sin(a) * .48, cz), (cx + math.cos(a) * .48, cy + math.sin(a) * .48, cz + .15), .05, gs, .11, 20)
    point(cx, cy, cz + .3, 210, .35, (1., .84, .62)); point(cx, cy, cz - .35, 60, .3, (1., .84, .62)); box(1.5, -.5, .003, 2.4, 6, .012, mat('rug', (.10, .02, .015), .95, bump=.2, scale=30, var=.3)); lf = []; cyl((2.75, 1.7, 0), (2.75, 1.7, .4), .15, m.clay, .2); pot(m, 2.75, 1.7, .6, 5)
    world(.004); fogbox(.010, (-3.2, -5, 0), (3.2, D - .2, H), .4); area(-2.6, D - .4, 4.6, (-.4, 3.5, 1.5), 60, .8).visible_camera = False; cam(1.0, -1.7, 1.15, (-.42, 5, 2.02), 25); render('hotel', spp=120, expo=1.0)

# ---------- 旅社後院：太陽在床單後面 ----------
def hotelyard():
    m = mats(); st = mat('yd', .13, .55, bump=.7, scale=3, var=.4, rvar=.2); mesh([(-30, -10, 0), (30, -10, 0), (30, 40, 0), (-30, 40, 0)], [(0, 1, 2, 3)], st); r = random.Random(4); rg = np.random.default_rng(4)
    [cyl((x, y, -.02), (x, y, .02), r.uniform(.18, .34), m.stone, n=7) for x, y in zip(rg.uniform(-5, 5, 60), rg.uniform(-1, 10, 60))]
    group(lambda: house(m, 7.5), (-8.2, 7.5, 0), 1.15); box(6.6, 6, 0, .3, 16, 2.6, m.board); [box(6.4, y, 0, .14, .14, 2.8, m.wood) for y in (0, 3, 6, 9)]
    cl = mat('sheet', .82, .9, bump=.12, scale=5, var=.06); b = [n for n in cl.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]; tr = cl.node_tree.nodes.new('ShaderNodeBsdfTranslucent'); mx = cl.node_tree.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .62; o = [n for n in cl.node_tree.nodes if n.type == 'OUTPUT_MATERIAL'][0]; cl.node_tree.links.new(b.outputs[0], mx.inputs[1]); cl.node_tree.links.new(tr.outputs[0], mx.inputs[2]); cl.node_tree.links.new(mx.outputs[0], o.inputs[0])
    def sheet(x, y, w, h, sd, sw): 
        N, M = 40, 26; vs = []
        for j in range(M + 1):
            for i in range(N + 1): u, v = i / N, j / M; fo = math.sin(u * 19 + sd) * .05 + math.sin(u * 7 + sd * 2) * .07; vs.append((x + (u - .5) * w, y + fo * (.3 + v) + sw * v * v + .05 * math.sin(v * 5 + u * 3 + sd), 2.22 - .10 * 4 * u * (1 - u) * .3 - v * h + .03 * math.sin(u * 9 + sd)))
        mesh(vs, [(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i) for j in range(M) for i in range(N)], cl, True)
    for k, (y, xs) in enumerate(((2.9, (-1.05, .85, 2.75)), (5.0, (-2.6, -.7, 1.2, 3.1)), (7.4, (-3.2, -1.2, .8, 2.8)))):
        wire((-5.2, y, 2.32), (6.4, y, 2.32), .08, .008, m.wire)
        for i, x in enumerate(xs): sheet(x + r.uniform(-.1, .1), y, r.uniform(1.6, 1.85), r.uniform(1.45, 1.75), k * 3 + i * 1.7, r.uniform(-.35, .5)); [box(x + q, y, 2.22, .025, .03, .1, m.wood) for q in (-.7, 0, .7)]
    # 井
    wx, wy = -2.35, 1.95; [box(wx + math.cos(a) * .52, wy + math.sin(a) * .52, z, .30, .18, .20, m.stone, rot=(0, 0, a + math.pi / 2)) for z in (0, .21, .42) for a in [(i + (z > .1) * .5) * math.pi / 6 for i in range(12)]]; cyl((wx, wy, .3), (wx, wy, .32), .45, m.black); [box(wx + s * .62, wy, 0, .11, .11, 1.95, m.wood) for s in (-1, 1)]; box(wx, wy, 1.9, 1.6, .12, .12, m.wood); cyl((wx - .06, wy, 1.72), (wx + .06, wy, 1.72), .12, m.dark); tube([(wx, wy - .1, 1.7), (wx, wy - .1, .72)], .01, m.wire); cyl((wx + .1, wy - .38, .63), (wx + .1, wy - .38, .86), .10, m.wood, .13)
    cyl((-1.55, 1.2, 0), (-1.55, 1.2, .20), .24, m.iron, .30, 28)
    world(.10, (.9, .96, 1.)); fogbox(.009, (-28, -9, -1), (28, 38, 14), .2); sun((0, 0, 0), (1.8, 14, 9), 6.5, 2); cam(-.55, -2.3, 1.15, (.12, 4, 1.50), 30); render('hotelyard', spp=110, expo=.4)

# ---------- 旅社的飯桌：燈壓得很低，窗外是霧 ----------
def hoteldine():
    m = mats(); wall = mat('w', .10, .55, bump=.25, scale=4, var=.4, stretch=(1, 1, .12)); D = 4.4; fl = mat('f', .05, .3, var=.4, scale=4); room(m, 6.4, D, 3.0, wall, fl); cu = mat('cu', .74, .25, coat=.6); cl = mat('cl', .60, .9, bump=.1, scale=10); x0, y0 = -.55, 1.35
    # 右邊的窗，遠遠的鐘
    wx = 1.55; [bpy.data.objects.remove(o) for o in list(bpy.context.collection.objects) if o.type == 'MESH' and abs(o.location.y - D) < .001 and o.dimensions.x > 6]
    box(-1.35, D, 0, 4.3, .2, 3, wall); box(3.0, D, 0, 1.0, .2, 3, wall); box(wx + .1, D, 0, 1.75, .2, .85, wall); box(wx + .1, D, 2.45, 1.75, .2, .6, wall); [box(x, D - .08, .85, .07, .1, 1.6, m.wood) for x in (.82, 1.62, 2.42)]; [box(1.62, D - .08, z, 1.7, .1, .05, m.wood) for z in (.85, 1.95, 2.42)]
    cr = mat('cr', (.10, .02, .015), .9, bump=.2, scale=20, var=.2)
    for s, x in ((-1, .72), (1, 2.62)): n = 30; mesh([(x + s * -.0 + (i / n - .5) * .42, D - .22 + .05 * math.sin(i * 1.3), z) for i in range(n + 1) for z in (.25, 2.62)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], cr, True)
    ground(m); group(lambda: station(m, 6, 40, None, 3), (3.4, 26, 0), 0); lamp(m, 5.4, 15, d=-1, e=130); fogbox(.05, (-40, D + .3, -.5), (40, 60, 20), .5)
    # 圓桌、白桌布垂到一半
    n = 90; R = .98; vs = [(x0, y0, .755)] + [(x0 + R * math.cos(a), y0 + R * math.sin(a), .755) for a in [i * 2 * math.pi / n for i in range(n)]] + [(x0 + (R + .06 + .035 * math.sin(a * 17)) * math.cos(a), y0 + (R + .06 + .035 * math.sin(a * 17)) * math.sin(a), .40) for a in [i * 2 * math.pi / n for i in range(n)]]; mesh(vs, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)], cl, True); r = random.Random(9)
    for i, (a, q, w) in enumerate(((.4, .42, .19), (1.7, .40, .16), (2.8, .42, .19), (3.9, .40, .15), (5.2, .44, .20))): x, y = x0 + q * math.cos(a), y0 + q * math.sin(a); cyl((x, y, .757), (x, y, .775), w * .5, cu, w, 40); f = mat('fd%d' % i, (.10, .22, .06, .3, .14)[i], .4); [cyl((x + r.gauss(0, w * .4), y + r.gauss(0, w * .4), .77), (x + r.gauss(0, w * .4), y + r.gauss(0, w * .4), .79 + r.uniform(0, .03)), .025, f, n=8) for _ in range(18)]
    cyl((x0, y0, .757), (x0, y0, .86), .09, cu, .16, 40); cyl((x0, y0, .84), (x0, y0, .845), .145, mat('sp', .16, .08, coat=1), n=40)
    for a in (-1.45, .9, 2.55): 
        x, y = x0 + .80 * math.cos(a), y0 + .80 * math.sin(a); cyl((x, y, .757), (x, y, .815), .035, cu, .065, 28); q = lambda: (box(0, 0, .43, .44, .42, .05, m.wood), [box(b * .19, c * .18, 0, .045, .045, .43, m.wood) for b in (-1, 1) for c in (-1, 1)], [box(b * .19, .19, .45, .04, .04, .62, m.wood) for b in (-1, 1)], [box(b * .1, .19, .5, .03, .02, .5, m.wood) for b in (-1, 0, 1)], box(0, .19, 1.0, .44, .05, .09, m.wood)); group(q, (x0 + 1.42 * math.cos(a), y0 + 1.42 * math.sin(a), 0), a - math.pi / 2)
    framed(m, -1.9, D - .12, 1.45, .62, .82, 4); framed(m, -.7, D - .12, 1.6, .4, .3, 7)
    lz = 1.62; tube([(x0 - .1, y0, 3), (x0 - .1, y0, lz + .2)], .008, m.wire); cyl((x0 - .1, y0, lz), (x0 - .1, y0, lz + .24), .30, mat('sh', .05, .5), .07, 40); spot(x0 - .1, y0, lz - .02, (x0 - .1, y0, 0), 260, 140, .35, .06, (1., .82, .58)); point(x0 - .1, y0, lz - .05, 26, .05, (1., .82, .58)); bpy.ops.mesh.primitive_uv_sphere_add(radius=.045, location=(x0 - .1, y0, lz - .01)); bpy.context.object.data.materials.append(m.bulb)
    world(.006, (.6, .75, 1.)); fogbox(.018, (-3.1, -3.5, 0), (3.1, D - .2, 3), .4); area(2.4, -2.4, 2.4, (-1, 3, 1), 22, 1.4).visible_camera = False; cam(.62, -2.1, 1.42, (.18, 3, 1.24), 27); render('hoteldine', spp=120, expo=1.15)

# ---------- 第八格的那個房間：街燈從窗戶爬進來 ----------
def hotelroom():
    m = mats(); wall = mat('w', .17, .9, bump=.3, scale=2, var=.4); D = 3.6; fl = mat('f', .06, .35, bump=.2, scale=5, var=.5, stretch=(1, .08, 1)); W = 4.6; mesh([(-6, -4, 0), (6, -4, 0), (6, D, 0), (-6, D, 0)], [(0, 1, 2, 3)], fl); box(-W / 2 - .1, 0, 0, .2, 8, 2.8, wall); box(W / 2 + .1, 0, 0, .2, 8, 2.8, wall); box(0, 0, 2.8, 6, 9, .1, wall); wx = -.75
    box(-2.05, D, 0, .9, .2, 2.8, wall); box(1.35, D, 0, 2.5, .2, 2.8, wall); box(wx, D, 0, 1.7, .2, .72, wall); box(wx, D, 2.4, 1.7, .2, .45, wall); [box(wx + q, D - .02, .72, .07, .24, 1.7, m.wood) for q in (-.82, .82)]; [box(wx, D - .02, z, 1.7, .24, .06, m.wood) for z in (.70, 2.38)]
    # 往裡開的兩扇窗
    for s in (-1, 1): 
        def leaf(): [box(q, 0, .76, .05, .035, 1.62, m.wood) for q in (.025, .72)]; [box(.37, 0, z, .72, .035, .05, m.wood) for z in (.76, 1.55, 2.34)]
        group(leaf, (wx + s * .80, D - .14, 0), (-math.pi / 2 - .45) if s < 0 else (-math.pi / 2 + .35))
    sh = mat('cur', .45, .95, bump=.1, scale=10); 
    for s in (-1, 1): n = 34; mesh([(wx + s * (1.02 + .02 * math.sin(i)) + (i / n - .5) * .40, D - .20 + .05 * math.sin(i * 1.2) - (.25 if s > 0 else .1) * (2.5 - z) ** 2 * .16, z) for i in range(n + 1) for z in (2.5, 1.9, 1.3, .7, .25)], [(5 * i + k, 5 * i + 5 + k, 5 * i + 6 + k, 5 * i + 1 + k) for i in range(n) for k in range(4)], sh, True)
    ground(m).location = (0, 0, -3.4); group(lambda: station(m, 10, 10, None, 5), (-6.5, 27, -4.0), .10); lamp_ = group(lambda: lamp(m, 0, 0, on=True, d=1, e=90, h=4.4), (-4.4, 15, -3.4)); fogbox(.030, (-40, D + 6, -3.5), (40, 60, 20), .5)
    # 床、床頭櫃、檯燈沒開、明信片壓在玻璃下
    bl = mat('bl', .38, .95, bump=.35, scale=9, var=.2); box(1.35, 1.6, .05, 1.35, 2.2, .32, m.wood); q = box(1.35, 1.6, .36, 1.32, 2.12, .20, bl, bev=.07); box(1.35, 2.35, .54, .80, .40, .13, m.cream, bev=.05); box(1.35, 2.75, 0, 1.45, .07, 1.05, m.wood); mesh([(.70 + .02 * math.sin(i), .5 + i * .06, .565 + .03 * math.sin(i * 1.7) + .02 * j) for i in range(22) for j in range(2)], [], bl) if 0 else None
    box(.32, 2.9, 0, .5, .45, .55, m.wood); box(.32, 2.9, .55, .52, .47, .012, m.glass); box(.28, 2.85, .563, .20, .14, .002, m.cream, rot=(0, 0, .2)); cyl((.45, 3.0, .56), (.45, 3.0, .80), .015, m.dark); cyl((.45, 3.0, .78), (.45, 3.0, .98), .13, mat('ls', .3, .9), .08, 28)
    spot(wx - .5, D + 3.4, -1.7, (wx + 1.05, 1.3, 2.8), 2600, 42, .2, .03, (1., .9, .72)); world(.010, (.55, .72, 1.)); fogbox(.016, (-2.3, -3.5, 0), (2.3, D - .15, 2.8), .3); cam(.55, -1.75, 1.18, (-.18, 3.4, 1.35), 26); render('hotelroom', spp=130, expo=1.5)

# ---------- 陽台：一整片霧，鐘浮在裡面 ----------
def balcony():
    m = mats(); ground(m).location = (0, 0, -3.8); group(lambda: station(m, 9, 30, None, 5), (4.2, 30, -3.8), -.10); wn = mat('wn', (1., .82, .55), .5, emit=3, var=.4, scale=.8); r = random.Random(5)
    for x, y, h in ((-8, 20, 6.5), (-3.2, 24, 5.6), (11, 26, 6), (-13, 14, 7)): group(lambda: neighbour(m, 5, h, int(x + 20), wn), (x, y, -3.8), .15)
    [group(lambda: lamp(m, 0, 0, on=True, d=s, e=110), (x, y, -3.8)) for x, y, s in ((-2.4, 14, 1), (7.2, 22, -1))]
    # 欄杆，木頭柱子，屋簷
    wd = m.wood; box(0, 1.6, 0, 9, .10, .07, wd); box(0, 1.6, .98, 9, .16, .07, wd); [box(x, 1.6, .05, .05, .05, .95, wd) for x in np.arange(-4.4, 4.5, .19)]; box(-1.95, 1.6, 0, .17, .17, 3.0, wd); box(3.2, 1.6, 0, .17, .17, 3.0, wd); box(0, .8, 2.72, 9, 2.2, .1, wd); [box(x, .8, 2.60, .07, 2.2, .13, wd) for x in np.arange(-4.4, 4.6, .55)]; mesh([(-6, -4, 0), (6, -4, 0), (6, 1.7, 0), (-6, 1.7, 0)], [(0, 1, 2, 3)], m.wood); [box(0, y, .0, 12, .008, .004, m.black) for y in np.arange(-2, 1.7, .16)]
    cyl((-.95, 1.6, 1.05), (-.95, 1.6, 1.13), .03, mat('cu', .7, .3), .04); lz = 2.3; tube([(-3.0, .7, 2.7), (-3.0, .7, lz)], .008, m.wire); cyl((-3.0, .7, lz - .14), (-3.0, .7, lz), .16, m.enamel, .05, 28); spot(-2.9, .7, lz - .1, (-1.6, 1.1, 0), 55, 130, .7, .05, (1., .82, .58))
    world(.05, (.6, .74, 1.)); fogbox(.036, (-60, 1.9, -4), (60, 80, 24), .5); hills(m, 60, 5).location = (0, 0, -6); cam(.35, -1.9, 1.62, (.55, 12, 2.35), 28); render('balcony', spp=110, expo=1.2)

# ---------- 火：暗房的紅，跑到外面來了 ----------
def fire():
    m = mats(); ground(m); red = (1., .10, .025); hot = mat('hot', (1., .22, .06), .5, emit=6, var=.6, scale=.8); a = -.42; P = (-1.2, 8.6, 0)
    m2 = mats(); m2.glass = hot; group(lambda: shop(m2, hot), P, a); group(lambda: neighbour(m, 5, 6.2, 2), (P[0] - 5.2 * math.cos(a), P[1] - 5.2 * math.sin(a), 0), a); group(lambda: neighbour(m, 5.6, 7.4, 5), (P[0] + 5.5 * math.cos(a), P[1] + 5.5 * math.sin(a), 0), a)
    # 火舌
    fm = [mat('fm%d' % i, (1., .16 + .14 * i, .03 + .05 * i), .5, emit=8 + 8 * i) for i in range(3)]; r = random.Random(12); from mathutils import noise as NZ
    def flame(x, y, z, h, w, k):
        N, M = 14, 26; vs = []
        for j in range(M + 1):
            t = j / M; q = w * (math.sin(min(1, t * 2.6) * math.pi / 2) * (1 - t) ** .75 + .01)
            for i in range(N): b = 2 * math.pi * i / N; n1 = NZ.noise((x + math.cos(b), t * 2.6 + k, y + math.sin(b))); ox = NZ.noise((k * 3.1, t * 2.2, x)) * w * 2.2 * t; vs.append((x + ox + math.cos(b) * q * (1 + n1 * .8), y + math.sin(b) * q * .6 + ox * .3, z + t * h * (1 + .15 * n1)))
        mesh(vs, [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(M) for i in range(N)], fm[k % 3], True)
    ca, sa = math.cos(a), math.sin(a); W = lambda u, v, z: (P[0] + u * ca - v * sa, P[1] + u * sa + v * ca, z)
    for i in range(20): u = r.uniform(-2.5, 2.5); flame(*W(u, r.uniform(.4, 2.6), 6.7), r.uniform(1.6, 4.2), r.uniform(.25, .55), i)
    for u in (-1.6, 0, 1.6): [flame(*W(u + r.uniform(-.35, .35), -.18, r.uniform(4.6, 5.4)), r.uniform(1.4, 2.6), .22, i + 3) for i in range(3)]
    for q, e in ((W(-1, -1.3, 1.7), 900), (W(1.5, -1.2, 1.6), 500), (W(0, 1, 8.6), 3800), (W(-1.6, -.9, 5), 500), (W(1.6, -.9, 5), 500)): point(*q, e, .5, red)
    # 圍著看的人、最前面拄拐杖的
    k = m.black; pts = [(-3.2, 3.4, .5), (-2.4, 2.6, .2), (1.7, 3.0, -.4), (2.5, 3.9, -.6), (3.2, 2.7, -.5), (-4.1, 4.3, .8)]; [place(dummy(m, 1.56 + .05 * (i * 7 % 5), k, k, i), x, y, 0, 3.14 + rr) for i, (x, y, rr) in enumerate(pts)]
    ct = mat('ct', .03, .9); f = figure('man', 1.62, k, ct, k, None, k, face=False, cap=ct, coat=.62, look=.1, arms=[((.27, -.02, 1.08), (.25, -.10, .84)), ((-.27, -.06, 1.10), (-.30, -.24, .90))]); place(f, .35, 4.3, 0, 3.05); cyl((.62, 4.72, 0), (.60, 4.62, .92), .014, k)
    fogbox(.035, (-40, -8, -.5), (40, 40, 26), .5); world(.004, (1., .3, .2)); cam(1.0, -3.4, 1.35, (.15, 8, 3.35), 24); render('fire', spp=110, expo=.6)

# ---------- 便橋：人在橋下往上看 ----------
def bridge():
    m = mats(); r = random.Random(8); rg = np.random.default_rng(8); gd = mat('gd', .055, .95, bump=.8, scale=2, var=.5); from scipy.ndimage import gaussian_filter as GF
    N = 90; X = np.linspace(-14, 14, N); Y = np.linspace(-6, 26, N); no = GF(rg.normal(size=(N, N)), 3) * 1.6; H = np.array([[max(0, min(2.6, (abs(x - .4 * math.sin(y * .3)) - 1.3) * .95)) for x in X] for y in Y]) + no * .5; mesh([(X[i], Y[j], H[j, i]) for j in range(N) for i in range(N)], [(j * N + i, j * N + i + 1, (j + 1) * N + i + 1, (j + 1) * N + i) for j in range(N - 1) for i in range(N - 1)], gd, True)
    hz = lambda x, y: H[min(N - 1, max(0, int((y + 6) / 32 * (N - 1)))), min(N - 1, max(0, int((x + 14) / 28 * (N - 1))))]
    pts = [(x, y, hz(x, y)) for x, y in zip(rg.uniform(-7, 7, 9000), rg.uniform(-1.6, 12, 9000)) if hz(x, y) > .25]; grass(mat('gr', .06, .9, var=.5), pts, .35, 1.05, .010, 5, .7)
    [cyl((x, y, hz(x, y) - .1), (x, y, hz(x, y) + r.uniform(.03, .16)), r.uniform(.10, .34), m.stone, r.uniform(.05, .2), 7) for x, y in zip(rg.uniform(-1.3, 1.5, 70), rg.uniform(-1, 11, 70))]
    # 橋：兩根大樑、枕木、斜撐
    yb = 6.2; zb = 2.95; [box(0, yb + d, zb, 9, .24, .30, m.wood) for d in (-.6, .6)]; [box(x, yb, zb + .30, .20, 1.9, .14, m.wood) for x in np.arange(-4.4, 4.5, .46)]; [box(0, yb + d, zb + .44, 9, .07, .11, m.iron) for d in (-.42, .42)]
    for x in (-1.75, 1.95): [cyl((x, yb + d * .9, .1), (x, yb + d * .6, zb), .13, m.wood) for d in (-1, 1)]; [box(x, yb, z, .14, 1.8, .14, m.wood) for z in (.9, 2.1)]; 
    [cyl((-1.75, yb + d, 1.2), (.1, yb + d, zb), .07, m.wood) for d in (-.62, .62)]; [cyl((1.95, yb + d, 1.2), (.1, yb + d, zb), .07, m.wood) for d in (-.62, .62)]
    [cyl((x, yb - .9, zb + .3), (x, yb - .9, zb + 1.15), .035, m.wood) for x in (-4, -2.4, -.8, .8)]; wire((-4, yb - .9, zb + 1.1), (.8, yb - .9, zb + 1.1), .05, .012, m.wire)
    world(.62, (.9, .96, 1.)); fogbox(.050, (-40, -8, -1), (40, 60, 16), .6); sun((0, 0, 0), (-3, 18, 9), 5, 6); cam(.85, -1.7, 1.0, (-.05, 6, 2.55), 27); render('bridge', spp=90, expo=.45)

# ---------- 隧道口：月亮在右上，小鐵門在左邊 ----------
def tunnelmouth():
    m = mats(); r = random.Random(3); rg = np.random.default_rng(5); from scipy.ndimage import gaussian_filter as GF; rk = mat('rk', .06, .95, bump=1.2, scale=1.4, var=.6, detail=12); gd = mat('gd', .05, .95, bump=.8, scale=2, var=.5); mesh([(-30, -10, 0), (30, -10, 0), (30, 40, 0), (-30, 40, 0)], [(0, 1, 2, 3)], gd)
    nx, nz = 100, 46; h = GF(rg.normal(size=(nz, nx)), 2) * 5 + GF(rg.normal(size=(nz, nx)), 6) * 12; X = np.linspace(-18, 18, nx); Z = np.linspace(-.5, 9.5, nz); cy = 8.2; V = [(X[i], cy + .35 + max(0, Z[j] - 4.2) * .9 + (Z[j] * .16) + h[j, i] * .45 - max(0, abs(X[i]) - 4) * .28, Z[j] * (1 - .035 * max(0, X[i]))) for j in range(nz) for i in range(nx)]
    mesh(V, [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(nz - 1) for i in range(nx - 1) if not (-3.4 < X[i] < 2.5 and Z[j] < 4.3)], rk)
    # 紅磚
    R = 2.15; bk = [mat('bk%d' % i, v, .85, bump=.4, scale=12, var=.35) for i, v in enumerate((.12, .16, .09, .2))]; box(0, cy + .16, 0, 4.6, .1, 4.5, m.black)
    for j in range(38):
        z = j * .115
        for i in range(-10, 11):
            x = i * .235 + (.117 if j % 2 else 0); q = max(0, z - 1.95)
            if x * x + q * q * 1.0 < R * R * .985: box(x, cy + r.uniform(-.012, .012), z, .222, .12, .103, r.choice(bk))
    [mesh([(math.cos(a) * q, cy - .28 + d, 1.95 + math.sin(a) * q) for a in (i * math.pi / 17, (i + .93) * math.pi / 17) for q in (R, 2.75) for d in (0, .6)], [(0, 2, 6, 4), (2, 3, 7, 6), (0, 4, 5, 1), (0, 1, 3, 2), (4, 6, 7, 5)], m.stone) for i in range(17)]; [box(s * 2.45, cy, z, .62, .6, .63, m.stone) for s in (-1, 1) for z in (0, .655, 1.31)]; box(0, cy - .02, 4.78, 6.2, .7, .26, m.stone)
    # 左邊的小鐵門，開了一條縫
    dx = -3.12; box(dx, cy - .02, .62, .74, .3, .06, m.stone); box(dx, cy + .06, .68, .66, .1, .92, m.black); [box(dx + s * .37, cy - .05, .62, .09, .26, 1.06, m.stone) for s in (-1, 1)]; box(dx, cy - .05, 1.62, .84, .26, .12, m.stone); ir = mat('ir', .16, .55, bump=.6, scale=5, var=.7, metal=.4); group(lambda: (box(.32, 0, .70, .64, .035, .90, ir), [box(.32, -.03, z, .64, .02, .05, ir) for z in (.82, 1.42)], cyl((.55, -.03, 1.12), (.55, -.09, 1.12), .03, ir)), (dx - .33, cy - .12, 0), -.85)
    # 藤蔓
    vm = mat('vm', .03, .9); lf = []
    for k in range(17):
        x = r.uniform(-2.6, 2.7); z0 = 4.9 + r.uniform(-.1, .3); L = r.uniform(.9, 3.1); p = [(x + .10 * math.sin(i * .9 + k) + .02 * i, cy - .36 - .05 * math.sin(i), z0 - L * i / 9) for i in range(10)]; tube(p, .014, vm); lf += [tuple(Vector(q) + Vector((r.uniform(-.12, .12), r.uniform(-.08, .02), r.uniform(-.12, .12)))) for q in p for _ in range(4)]
    leafs(m.leaf, lf, .085, 4); g = zip(rg.uniform(-7, 7, 3400), rg.uniform(-1, 8.0, 3400)); grass(mat('gm', .06, .9, var=.5), [(x, y, 0) for x, y in g if abs(x - .1) > .7 or rg.random() < .25], .12, .62, .010, 6); rails(m, .1, -4, 8, -.03, 0)
    bt = mat('st2', .2, .85, bump=.6, scale=3, var=.4); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.55, location=(-1.55, 5.3, .1)); o = bpy.context.object; o.scale = (1.2, .9, .8); o.data.materials.append(bt)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.05, location=(9.6, 36, 17.4)); bpy.context.object.data.materials.append(mat('moon', (1., .98, .92), .5, emit=9)); sun((0, 0, 0), (3.4, -3.0, 6.2), 1.5, .6, (.85, .93, 1.)); area(9, 22, 14, (0, 6, 2), 1500, 5).visible_camera = False
    world(.020, (.6, .75, 1.)); fogbox(.024, (-30, -9, -.2), (30, 38, 20), .5); cam(1.35, -2.3, 1.1, (-.25, 8, 2.62), 25); render('tunnelmouth', spp=110, expo=1.9)

# ---------- 隧道裡面：只有一支手電筒 ----------
def tunnel():
    m = mats(); r = random.Random(4); br = mat('br', .17, .85, bump=.9, scale=5, var=.55, detail=11); R = 2.0; n = 26; Y0, Y1 = -4, 40; ny = 120; V = []; from mathutils import noise as NZ
    for j in range(ny + 1):
        y = Y0 + (Y1 - Y0) * j / ny
        for i in range(n + 1): a = math.pi * i / n; q = R * (1 + .02 * NZ.noise((math.cos(a) * 3, y * 1.2, math.sin(a) * 3))); V.append((math.cos(a) * q, y, 1.35 + math.sin(a) * q))
    NY0, NY1 = 4.5, 5.65; hole = lambda j, i: NY0 < Y0 + (Y1 - Y0) * (j + .5) / ny < NY1 and i < 2
    mesh(V, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(ny) for i in range(n) if not hole(j, i)], br)
    box(-R - .1, 18, -.2, .2, 44, 1.56, br); box(R + .1, (Y0 + NY0) / 2, -.2, .2, NY0 - Y0, 1.56, br); box(R + .1, (NY1 + Y1) / 2, -.2, .2, Y1 - NY1, 1.56, br)
    for z in np.arange(.0, 2.4, .30): [box(-R + .015 + max(0, z - 1.35) ** 2 * .3, y, z, .02, .012, .30, m.black) for y in ()]
    # 避車洞
    yc = (NY0 + NY1) / 2; box(R + .95, yc, 0, .1, 1.3, 2.3, br); [box(R + .5, y, 0, .95, .1, 2.3, br) for y in (NY0 - .05, NY1 + .05)]; box(R + .5, yc, 1.86, 1, 1.3, .1, br); [box(R - .03, y, z, .16, .20, .28, m.stone) for y in (NY0 - .08, NY1 + .08) for z in np.arange(0, 1.8, .30)]; [box(R - .05, NY0 + .12 + i * .23, 1.80, .16, .20, .26, m.stone) for i in range(5)]
    box(R + .62, yc + .22, 0, .34, .30, .12, mat('oil', .22, .35, bump=.3, scale=12), rot=(0, 0, .2), bev=.02)
    bed = mat('bed', .05, .55, bump=1.2, scale=7, var=.6, rvar=.25); mesh([(-2.2, -4, 0), (3, -4, 0), (3, 40, 0), (-2.2, 40, 0)], [(0, 1, 2, 3)], bed); rails(m, -.05, -4, 38, 0, 0, 1.0, .6, 1.75); mesh([(.95, 1, .025), (1.7, 1, .025), (1.7, 9, .025), (.95, 9, .025)], [(0, 1, 2, 3)], mat('wtr', .01, .02, spec=1))
    s = spot(-.75, -1.9, 1.02, (1.95, 5.2, 1.12), 620, 33, .55, .03, (1., .92, .78)); world(.0); fogbox(.030, (-2, -3.5, 0), (3, 39, 3.3), .6); cam(-.62, -1.7, 1.42, (.38, 6, 1.22), 24); render('tunnel', spp=130, expo=1.6)

# ---------- 二十二個紙袋，清晨的窗子 ----------
def letters():
    m = mats(); fl = mat('fl', .085, .34, bump=.35, scale=6, var=.5, stretch=(.08, 1, 1), rvar=.15); mesh([(-8, -4, 0), (8, -4, 0), (8, 10, 0), (-8, 10, 0)], [(0, 1, 2, 3)], fl); [box(0, y, .0, 16, .008, .003, m.black) for y in np.arange(-2, 9, .30)]; box(0, 6.4, 0, 12, .2, 3, mat('w', .16, .9, bump=.4, scale=2, var=.4)); box(0, 6.28, 0, 12, .05, .16, m.wood); r = random.Random(11); pg = mat('pg', .74, .85, var=.08, scale=20)
    for i in range(22):
        c, q = i % 6, i // 6; x = -1.62 + c * .66 + q * .05 + r.uniform(-.05, .05); y = 3.9 - q * .92 + r.uniform(-.05, .05); a = r.uniform(-.14, .14); kf = mat('kf%d' % i, .30 + r.uniform(-.05, .05), .8, bump=.25, scale=16, var=.15)
        def bag(): box(0, 0, .004, .40, .54, .012 + r.uniform(0, .02), kf); box(0, .23, .024, .40, .09, .006, kf, rot=(.10, 0, 0)); text('林府', 0, .09, .036, .098, m.black, rot=(0, 0, 0), depth=.0006); text(str(77 + i), 0, -.02, .036, .062, m.black, rot=(0, 0, 0), depth=.0006); box(-.02, -.15, .034, .24, .006, .0008, m.iron); box(-.05, -.18, .034, .17, .006, .0008, m.iron)
        group(bag, (x, y, 0), a)
        if i in (1, 4, 9, 14, 15, 20): group(lambda: (box(0, 0, .012, .23, .16, .004, pg), [box(0, .045 - k * .026, .017, .16, .004, .0006, m.black) for k in range(4)]), (x + .22, y - .24, .03), a + r.uniform(-.7, .7))
        if i in (0, 7, 12, 17): group(lambda: (box(0, 0, .012, .13, .13, .004, m.cream), box(0, .008, .017, .105, .095, .001, mat('ph%d' % i, .2, .3, var=.8, scale=20))), (x - .20, y - .20, .035), r.uniform(-.6, .6))
    # 最近的一封信，攤開
    group(lambda: (box(0, 0, .006, .52, .36, .003, pg, rot=(.0, .0, 0)), [box(.17 - k * .06, .02, .010, .006, .26 * r.uniform(.5, 1), .0006, m.black) for k in range(6)]), (.62, .42, 0), .22); box(1.45, .55, .0, .40, .27, .02, m.cream, rot=(0, 0, -.35)); [box(1.58, .56, .021, .07, .08, .001, m.iron, rot=(0, 0, -.35))]
    # 左邊的窗，格子影子斜斜拉過整片地板
    wb = m.black; wx = -4.4
    for z in (0, 1.25, 1.95, 2.6): box(wx, 3, z, .06, 6, (.85 if z == 0 else 2.4 if z > 2.5 else .06), wb)
    for y in (-.3, 1.0, 1.9, 2.8, 3.7, 5.2): box(wx, y, 0, .06, 1.3 if y < 0 or y > 5 else .08, 3, wb)
    spot(-11.5, 1.6, 5.2, (.1, 2.7, 0), 13500, 26, .1, .06, (1., .95, .88)); world(.030, (.75, .86, 1.)); fogbox(.030, (-4.3, -2, 0), (4, 6.2, 3), .5); area(-3.8, 2.4, 1.9, (0, 2.6, 0), 24, 1.6).visible_camera = False; cam(.05, -1.45, 1.75, (.02, 2.75, .22), 29); render('letters', spp=110, expo=.8)

# ---------- 漁港：唯一沒有霧的地方 ----------
def sea(m, y0=3, y1=400):
    w = mat('sea', .03, .10, bump=.0, spec=.9); nt = w.node_tree; b = [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55, 1.5, 1); nt.links.new(tc.outputs['Object'], mp.inputs[0]); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.1; n.inputs['Detail'].default_value = 8; nt.links.new(mp.outputs[0], n.inputs['Vector']); q = nt.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = .55; q.inputs['Distance'].default_value = .30; nt.links.new(n.outputs[0], q.inputs['Height']); nt.links.new(q.outputs[0], b.inputs['Normal']); return mesh([(-300, y0, -1.1), (300, y0, -1.1), (300, y1, -1.1), (-300, y1, -1.1)], [(0, 1, 2, 3)], w)
def boat(m, L=6, W=1.9, col=.3):
    hl = mat('hl', col, .4, bump=.2, scale=3, var=.35); wh = mat('wh', .7, .5, var=.15); n = 18; vs = []
    for i in range(n + 1): t = i / n; x = (t - .5) * L; b = W / 2 * math.sin(min(1, (1 - t) * 1.9) * math.pi / 2) ** .7; top = .55 + .75 * max(0, t - .45) ** 1.6; vs += [(x, 0, -.35), (x, b * .72, -.2), (x, b, top), (x, -b * .72, -.2), (x, -b, top)]
    fs = [f for i in range(n) for k in [5 * i] for f in ((k, k + 5, k + 6, k + 1), (k + 1, k + 6, k + 7, k + 2), (k, k + 3, k + 8, k + 5), (k + 3, k + 4, k + 9, k + 8), (k + 2, k + 7, k + 9, k + 4))]; mesh(vs, fs + [(0, 1, 2, 4, 3)], hl); box(-L * .16, 0, .45, L * .24, W * .55, 1.15, wh); box(-L * .16, 0, 1.6, L * .29, W * .66, .07, hl); [box(-L * .16 + q, -W * .28, 1.05, .34, .03, .34, m.black) for q in (-.32, .12)]; cyl((L * .10, 0, .5), (L * .10, 0, 3.1), .045, m.dark, .03); [wire((L * .10, 0, 3.0), (x, 0, z), .02, .010, m.wire) for x, z in ((L * .48, 1.05), (-L * .46, .6))]; cyl((L * .10, 0, 1.2), (L * .34, 0, 2.5), .03, m.dark); [cyl((x, -W * .47, .30), (x, -W * .56, .30), .17, m.black, n=20) for x in (-L * .3, -.2, L * .16)]
def harbour(m):
    sea(m); cc = mat('cc', .30, .85, bump=.5, scale=2, var=.35); box(0, -2, -1.4, 80, 9.6, 1.4, cc); box(0, 2.7, .0, 80, .5, .16, cc); r = random.Random(3)
    for x, y, rot, L, c in ((-4.2, 6.2, .10, 6.2, .16), (3.9, 9.2, 2.95, 6.8, .10), (-.6, 14, .3, 5.6, .30), (8.5, 17, 3.3, 7, .2), (-10, 13, -.1, 7, .12)): group(lambda: boat(m, L, 2.0, c), (x, y, -1.0), rot)
    box(12, 42, -1.2, 46, 3, 1.6, cc); wh = mat('lw', .72, .6, var=.1); lx = 5.2; cyl((lx, 42, .3), (lx, 42, 6.6), .85, wh, .58, 28); cyl((lx, 42, 6.6), (lx, 42, 6.8), .85, m.dark, n=28); cyl((lx, 42, 6.8), (lx, 42, 7.7), .42, m.glass, n=20); cyl((lx, 42, 7.7), (lx, 42, 8.3), .55, m.dark, .02, 24); hl = hills(m, 190, 9); hl.scale = (2.2, 1, .8)
def harbor():
    m = mats(); harbour(m); [cyl((x, 2.35, .0), (x, 2.35, .42), .13, m.dark, .17, 18) for x in (-1.75, 2.4)]; tube([(-1.75, 2.35, .3), (-2.5, 3.0, .2), (-3.4, 5.0, -.1)], .03, m.wood)
    # 魚籃、秤、攤開的帳本
    r = random.Random(6); fi = mat('fi', .55, .18, metal=.7, var=.4, scale=12)
    for x, y, a in ((1.05, .7, .2), (1.75, .95, -.1), (1.35, 1.35, .4)):
        def bk(): cyl((0, 0, .0), (0, 0, .26), .24, m.wood, .31, 26); cyl((0, 0, .20), (0, 0, .22), .29, m.black, n=26); [group(lambda: (lambda o: setattr(o, 'scale', (1, .32, .30)))(cyl((-.16, 0, 0), (.16, 0, 0), .10, fi, .015, 12)), (r.uniform(-.13, .13), r.uniform(-.13, .13), .25 + k * .010), r.uniform(0, 6.2)) for k in range(9)]
        group(bk, (x, y, 0), a)
    [wire((-3 + i * .4, 1.0, .02), (-2.6 + i * .3, 1.8, .03), -.02, .01, m.wood) for i in range(6)]
    from mathutils import noise as NZ; world(.55, (.92, .97, 1.)); fogbox(.0035, (-120, -9, -1), (120, 180, 40), .6); sun((0, 0, 0), (-1.5, 18, 6.2), 6.5, 1.2, (1., .96, .88)); cam(.25, -2.3, 1.55, (.15, 10, 1.55), 27); render('harbor', spp=80, expo=.1)
def harbor2():   # 若晴寄來的那張：光線不對，兩個人都在暗的那一邊
    m = mats(); harbour(m)   # 人、收音機、坐的那道堤防是手畫的：photos2.py harbor2
    world(.55, (.92, .97, 1.)); fogbox(.0035, (-120, -9, -1), (120, 180, 40), .6); sun((0, 0, 0), (-3.5, 18, 8), 6.5, 1.2, (1., .96, .88)); cam(.12, -2.15, 1.12, (.02, 6, .93), 32); render('harbor2_empty', spp=90, expo=.55)

# ---------- 攝影棚掛滿十三張照片，一盞大燈從左邊打過來 ----------
SHOTS = ['s1', 's2', 'f03', 'f04', 's5', 'f06', 'f07', 'f08', 'f09', 's10', 'f11', 'f12', 'f13']
def print_(n):   # 找得到洗好的就貼洗好的
    for p in (f'{IMG}/p_{n}.webp', f'{IMGP}/p_{n}.webp', f'/tmp/f13/raw/{n}.png', f'{OUT}/{n}.png'):
        if os.path.exists(p): return pic(p)
    return mat('blank', .3, .5)
IMGP = os.environ.get('IMG', IMG)
def gallery():
    m = mats(); wall = mat('w', .30, .9, bump=.4, scale=1.8, var=.35, detail=10); fl = mat('f', .085, .30, bump=.35, scale=5, var=.5, stretch=(1, .08, 1), rvar=.15); room(m, 6.8, 4.4, 3.2, wall, fl); box(0, 4.25, .9, 6.8, .06, .06, m.wood); [box(-3.1 + i * 1.2, 4.27, 0, .012, .02, .9, m.wood) for i in range(6)]
    r = random.Random(7); k = 0
    for z, y, n, x0, x1, sg in ((2.62, 3.72, 7, -2.75, 2.75, .13), (1.98, 3.50, 6, -2.35, 2.35, .11)):
        wire((-3.4, y, z), (3.4, y, z), sg, .006, m.black)
        for i in range(n):
            t = i / (n - 1); x = x0 + (x1 - x0) * t; zz = z - sg * 4 * ((x + 3.4) / 6.8) * (1 - (x + 3.4) / 6.8); a = r.uniform(-.16, .16) * (-1 if k == 8 else 1); w = .56; g = lambda: (card((0, 0, -.33), w, .62, m.cream), card((0, -.004, -.32), w - .07, w - .07, print_(SHOTS[k])), [box(q, -.01, -.055, .018, .03, .085, m.wood) for q in (-.17, .17)]); group(g, (x, y, zz), a); k += 1
    # 他坐的那張椅子，影子拉得很長
    def ch(): [cyl((a * .19, b * .19, 0), (a * .18, b * .18, .45), .02, m.wood) for a in (-1, 1) for b in (-1, 1)]; cyl((0, 0, .45), (0, 0, .49), .22, m.wood, n=30); [cyl((a * .16, .19, .49), (a * .19, .25, .96), .016, m.wood) for a in (-1, -.33, .33, 1)]; box(0, .25, .93, .44, .03, .09, m.wood, bev=.01)
    group(ch, (.55, 2.25, 0), .5); group(ch, (-1.35, 2.9, 0), -.4); group(ch, (2.2, 2.9, 0), .9)
    lx, ly, lz = -2.95, 1.0, 1.75; cyl((lx, ly, 0), (lx, ly, lz), .02, m.dark); [cyl((lx, ly, .5), (lx + math.cos(a) * .4, ly + math.sin(a) * .4, .02), .012, m.dark) for a in (0, 2.1, 4.2)]; h = Vector((.72, .60, .16)).normalized(); c = Vector((lx, ly, lz)); cyl(tuple(c - h * .12), tuple(c + h * .10), .06, m.enamel, .24, 36)
    s = spot(lx + h.x * .14, ly + h.y * .14, lz + h.z * .14, (.9, 3.9, 1.7), 620, 84, .7, .07, (1., .92, .78)); world(.006, (.7, .8, 1.)); fogbox(.022, (-3.4, -3.5, 0), (3.4, 4.2, 3.2), .4); area(1, -2.5, 2.8, (0, 3, 1.5), 14, 1.5).visible_camera = False
    cam(.45, -1.75, 1.38, (-.02, 3.6, 1.72), 27); render('gallery', spp=120, expo=1.0)

# ---------- 八點零一分：鐘停了，沒有人 ----------
def stopclock():
    m = mats(); ground(m); group(lambda: station(m, 8, 1), (0, 0, 0)); r = random.Random(1); bd = m.black
    for x, z, w in ((-.95, 8.52, .20), (-.70, 8.52, .18), (.9, 8.52, .2)): 
        def bird(): bpy.ops.mesh.primitive_uv_sphere_add(radius=.10, location=(0, 0, .12)); o = bpy.context.object; o.scale = (1.5, .8, .9); o.data.materials.append(bd); bpy.ops.mesh.primitive_uv_sphere_add(radius=.055, location=(-.15, 0, .23)); bpy.context.object.data.materials.append(bd); cyl((-.19, 0, .23), (-.27, 0, .22), .02, bd, .002, 8); mesh([(.10, -.03, .13), (.33, -.03, .06), (.33, .03, .06), (.10, .03, .13)], [(0, 1, 2, 3)], bd)
        group(bird, (x, -.45, z + .06), .3 if x < 0 else 2.6)
    # 不走了的鐘：玻璃裂了一道、藤爬上來
    lv = []; [(lambda p: (tube(p, .016, m.wire), lv.extend([tuple(Vector(q) + Vector((r.uniform(-.16, .16), -.05, r.uniform(-.16, .16)))) for q in p for _ in range(5)])))([(x + .16 * math.sin(i * .8 + x * 3) + i * .05 * s, 1.70, 3.9 + i * .33) for i in range(n)]) for x, s, n in ((-1.2, .3, 9), (1.1, -.2, 7), (.75, .1, 5))]; leafs(m.leaf, lv, .10)
    [wire((-9 + q, -6, 7.4 + q), (12, -3 + q, 9.6), .5, .014, m.wire) for q in (0, .35, .6)]
    world(1.0, (.86, .93, 1.)); fogbox(.050, (-60, -30, -.5), (60, 60, 24), .4); cam(-7.6, -11.5, 1.3, (-.1, 1.8, 6.05), 40); render('stopclock', spp=90, expo=.55)

# ---------- 廣場：兩百張塑膠椅的背影 ----------
def plaza():
    m = mats(); ground(m); group(lambda: station(m, 10, 0), (1.2, 25, 0), -.05); ch = mat('ch', .55, .45, var=.1); r = random.Random(3)
    c0 = chair(m, 0, 0, 0, ch); ch_o = [o for o in bpy.context.collection.objects if o.parent == c0]
    for o in ch_o: o.hide_render = True
    seats = []
    for j in range(8):
        for i in range(13):
            if abs(i - 6) < .5: continue
            x, y, a = (i - 6) * .60 + (.22 if i > 6 else -.22) + r.uniform(-.03, .03), 1.6 + j * 1.02 + r.uniform(-.04, .04), math.pi + r.uniform(-.10, .10); seats.append((x, y))
            e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e); e.location = (x, y, 0); e.rotation_euler = (0, 0, a - math.pi)
            for o in ch_o: q = o.copy(); q.hide_render = False; q.parent = e; bpy.context.collection.objects.link(q); q.rotation_euler = o.rotation_euler; q.location = (o.location[0], -o.location[1], o.location[2]); q.rotation_euler = (-o.rotation_euler[0], o.rotation_euler[1], o.rotation_euler[2])
    cs = [mat('d%d' % i, v, .9) for i, v in enumerate((.05, .12, .22, .08))]; sk = mat('sk', (.4, .32, .26), .6); wh = mat('gh', .45, .8)
    for n, (x, y) in enumerate(seats):
        if y > 3.4 and r.random() < .42:   # 坐著的背影：肩膀和頭就夠了
            d = dummy(m, 1.56 + r.uniform(-.05, .06), cs[n % 4], sk, n % 9, .04); back(d, wh if n % 3 else m.black); place(d, x, y + .02, -.42, 3.14 + r.uniform(-.2, .2))
    # 台子、紅布條、麥克風
    box(.2, 11.6, 0, 6.4, 2.6, .72, m.wood); rd = mat('rd', (.17, .02, .014), .9, bump=.15, scale=6, var=.2); [box(x, 11.0, 0, .10, .10, 3.55, m.wood) for x in (-3.0, 3.4)]; n = 30; mesh([(-2.95 + 6.3 * i / n, 10.95 + .03 * math.sin(i), z - .10 * math.sin(math.pi * i / n)) for i in range(n + 1) for z in (2.62, 3.42)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], rd, True); text('封坑三十週年紀念會', .2, 10.88, 2.95, .55, m.cream, depth=.004, space=1.10)
    cyl((.3, 10.9, .72), (.3, 10.9, 2.02), .016, m.iron); cyl((.3, 10.9, 2.02), (.3, 10.80, 2.12), .035, m.dark); box(-1.9, 11.2, .72, .5, .4, .35, m.cream)
    m.lant = mat('lant', (.62, .55, .44), .7, var=.15, scale=4)
    [lanterns(m, (-7, y, z), (7.5, y + .3, z + .1), s, 13, 1.25) for y, z, s in ((4.2, 4.3, .5), (7.2, 4.5, .55), (10.2, 4.8, .55), (14, 5.4, .6))]
    [pole(m, x, y, 6.2) for x, y in ((-7.2, 4.2), (7.8, 4.4))]; world(1.05, (.9, .96, 1.)); fogbox(.036, (-60, -10, -.5), (60, 80, 24), .45); area(-14, 6, 9, (0, 8, 0), 1300, 5).visible_camera = False; cam(-.75, -2.2, 1.72, (.35, 11, 2.35), 28); render('plaza', spp=90, expo=.45)

# ---------- 貼在車站牆上：大家都看著，沒有人說話 ----------
def wall():
    m = mats(); ground(m); n = 22; [box(0, 5.0, .25 + i * .17, 14, .07, .158, m.board, rot=(.10, 0, 0)) for i in range(n)]; box(0, 5.3, 0, 14, .4, 4.2, m.dark); [box(x, 4.93, 0, .16, .12, 4.2, m.wood) for x in (-5.2, -2.9, 2.95, 5.2)]; box(0, 4.6, 4.05, 14, 1.4, .1, m.wood); r = random.Random(9); tp = mat('tp', .50, .7)
    def pr(x, z, w, k): card((x, 4.86, z), w * 1.10, w * 1.14, m.cream, (0, r.uniform(-.05, .05), 0)); card((x, 4.852, z + .01 * w), w, w, print_(SHOTS[k])); [box(x + s * w * .48, 4.845, z + w * .52, .16, .006, .045, tp, rot=(0, r.uniform(-.7, .7), 0)) for s in (-1, 1)]
    pr(.05, 2.40, 1.32, 3); P = [(-2.35, 2.72), (-1.50, 2.78), (-2.30, 1.98), (-1.42, 1.98), (1.50, 2.82), (2.36, 2.74), (1.50, 2.04), (2.34, 1.98), (-3.45, 2.6), (-3.5, 1.9), (3.5, 2.62), (3.5, 1.9)]; [pr(x + r.uniform(-.03, .03), z, .66, [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12][i]) for i, (x, z) in enumerate(P)]
    world(.16, (.86, .93, 1.)); sun((0, 0, 0), (-5, -6.5, 7), 3.2, 2); area(4, -1, 5, (0, 5, 2), 60, 3).visible_camera = False; fogbox(.018, (-9, -5, 0), (9, 4.7, 6), .3); cam(-.30, -1.5, 1.74, (.03, 5, 1.80), 31); render('wall_empty', spp=100, expo=.75)   # 人站在牆前面，是手畫的背影：photos2.py wall

# ---------- 一百二十盞燈籠，十點九分 ----------
def doorset(mm=9, lens=30, name='doornight', view=(-.05, -3.35, 1.40, (.02, 1, 1.62)), dw=1.9, **k):
    m = mats(); frame(m, dw, 2.52); outside(m, 10, mm, mat('sl', (1., .82, .55), .5, emit=2.2, var=.5, scale=.7), 1.5, lan=0, sx=.55, sy=24); m.lant = mat('lant', (1., .74, .42), .6, emit=8, var=.2, scale=5)
    for y, z, n, s in ((2.0, 3.42, 9, .20), (4.2, 4.08, 11, .24), (7.0, 4.90, 13, .28), (10.5, 5.95, 15, .32), (15, 7.3, 17, .36), (19, 7.6, 21, .30)): lanterns(m, (-6 - y * .25, y + .2, z), (6.6 + y * .25, y, z + .15), s, n, 1.1)
    for x, y, e in ((-1.2, 3.2, 90), (1.6, 5, 120), (-2.5, 8, 150), (3.5, 11, 200)): point(x, y, 2.9, e, .4, (1., .78, .5))
    world(.012, (.6, .75, 1.)); fogbox(.032, (-60, .4, -.5), (60, 75, 26), .5); area(-2.6, -3.0, 2.6, (0, .5, 1), 20, 1.4).visible_camera = False; cam(*view, lens); render(name, expo=1.1, spp=120, **k)
def doornight(): doorset()
def f14e(): doorset(10, 36, 'f14_empty', (0, -3.1, 1.48, (.06, 1, 1.42)), 2.1, **PH)
def qing_empty():   # 民國一百零六年四月，早上十點十分，光從左邊來
    m = mats(); frame(m, 1.12, 2.32); outside(m, 10, 10, None, 0, lan=0, sx=3.0, sy=26); world(.75, (.9, .96, 1.)); fogbox(.030, (-60, .5, -.5), (60, 75, 26), .5); area(-3.2, -2.4, 2.3, (.4, 0, 1.2), 150, 1.2).visible_camera = False; area(-14, 14, 9, (0, 14, 0), 1600, 5).visible_camera = False; cam(.05, -2.75, 1.40, (.06, 0, 1.40), 44); render('qing_empty', spp=90, expo=-.35, **PH)

# ---------- 放大的底片 ----------
def f09b():
    def more():
        m = mats(); ch = mat('hd', .85, .15, metal=1); cyl((.60, 1.02, 2.06), (.60, 1.02, 2.34), .020, ch); [cyl((.60, 1.10, z), (.60, 1.02, z), .014, ch) for z in (2.08, 2.32)]
        for q in bpy.data.materials:
            if q.name.startswith('hr'): [n for n in q.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0].inputs['Roughness'].default_value = .85
    again(f09, 'f09b', more, ((-.62, -3.6, 2.02), dict(tgt=(-.66, 1, 1.80), lens=43)), 1.0, 130); 
def f03():   # 七點，旅社後院（人是手畫的：photos2.py f03）
    fg.wrinkle = lambda *a: 0; m = night(.030); r = random.Random(5); group(lambda: house(m, 9, mat('sj', (1., .85, .6), .6, emit=1.3, var=.2, scale=2)), (-1.0, 9.5, 0), .05)
    lanterns(m, (-6, 2.0, 3.1), (6, 2.2, 3.15), .3, 11, 1.1); wx, wy = -2.55, 1.35; [box(wx + math.cos(a) * .5, wy + math.sin(a) * .5, z, .30, .18, .20, m.stone, rot=(0, 0, a + math.pi / 2)) for z in (0, .21, .42) for a in [(i + (z > .1) * .5) * math.pi / 6 for i in range(12)]]; flash(.2, -3.0, 2.6, 520, (0, 3, 1.1)); cam(.35, -2.5, 1.85, (.12, 3, 1.38), 36); render('f03bg', spp=110, expo=.75, **PH)
def f08in():   # 旅社二樓的窗：左邊一扇拉上窗簾；人是手畫的，見 photos2.py
    m = night(.012); wl = mat('w', .10, .85, bump=.4, scale=3, var=.4, stretch=(1, 1, .15)); W, Z0, Z1 = 2.7, 2.6, 5.0; [box(s * (W / 2 + 1.5), 4, 0, 3, .2, 7, wl) for s in (-1, 1)]; box(0, 4, 0, W, .2, Z0, wl); box(0, 4, Z1, W, .2, 2, wl); box(0, 6.3, 2.2, 5, .1, 3.4, mat('in', (.8, .7, .52), .9, emit=.75, var=.15, scale=.8)); box(0, 5, 5.3, 5, 3, .1, m.cream); box(0, 5, 2.35, 5, 3, .1, m.wood)
    [box(x, 3.88, Z0 - .05, w, .14, Z1 - Z0 + .1, m.black) for x, w in ((-W / 2, .12), (-.50, .10), (W / 2, .12))]; [box(0, 3.88, z, W, .14, h, m.black) for z, h in ((Z0 - .1, .12), (4.35, .07), (Z1, .1))]; point(.2, 5.2, 4.9, 90, .2, (1., .84, .6)); tube([(.2, 5.2, 5.3), (.2, 5.2, 4.95)], .01, m.black); cyl((.2, 5.2, 4.86), (.2, 5.2, 5.0), .2, m.enamel, .05)
    n = 40; mesh([(-W / 2 - .1 + (W / 2 - .36) * i / n, 4.35 + .05 * math.sin(i * 1.3), z) for i in range(n + 1) for z in (2.5, 5.2)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], mat('ctn', .05, .95, bump=.3, scale=20))
    cam(0, -4.2, 2.6, (0, 4, 3.82), 86); render('f08in', spp=120, expo=.6, **PH)
def f08out():   # 玻璃上的倒影：燈籠底下，一個揹帆布袋的高個子仰著頭
    m = night(.030); lanterns(m, (-3.5, 3.4, 2.9), (3.5, 3.5, 2.95), .28, 8, 1.15); lanterns(m, (-6, 7, 3.7), (6, 7, 3.8), .4, 12, 1.1); cl = mat('c', .34, .85, bump=.2, scale=20); dk = mat('dk', .10, .9); sk = mat('sk', (.62, .5, .42), .55)
    f = figure('man', 1.78, sk, cl, dk, mat('hr', .01, .5), m.dark, face=False, look=.0, pitch=-.55, arms=[((.26, .02, 1.08), (.24, -.06, .84)), ((-.24, -.16, 1.18), (-.10, -.20, 1.36))]); place(f, .55, 2.6, 0, .25); bg = mat('bag', .42, .95, bump=.5, scale=9, var=.3); q = cyl((.72, 2.95, .55), (.22, 2.92, 1.52), .22, bg, .24, 28); cyl((.22, 2.92, 1.52), (.16, 2.92, 1.64), .24, bg, .08, 28); tube([(.10, 2.86, 1.58), (.36, 2.42, 1.42), (.72, 2.9, .75)], .022, m.dark)
    crowd(m, [(-2.4, 5.2, 0, 1), (-1.4, 6, 0, 2.2), (2.6, 5.6, 0, 4), (-3.4, 6.4, 0, 0)]); flash(.2, -2, 2.6, 210, (.5, 2.6, 1.2)); cam(.3, -2.7, 1.7, (.36, 3, 1.66), 44); render('f08out', spp=90, expo=1.0, **PH)
def f06bg():   # 麵攤
    m = night(.020); st = mat('st', .5, .3, metal=.9, var=.2, scale=6); [box(x, 2.6, 0, .09, .09, 3.0, m.wood) for x in (-2.0, 2.2)]; n = 40; mesh([(-2.3 + 4.8 * i / n, 1.7 + .02 * math.sin(i), z - (.10 * abs(math.sin(i * math.pi / 5)) if z < 2.6 else 0)) for i in range(n + 1) for z in (2.52, 2.92)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], m.cream); text('麵', -.95, 1.6, 2.72, .36, m.black, depth=.002); text('湯', 1.15, 1.6, 2.72, .36, m.black, depth=.002); lanterns(m, (-3.6, 1.8, 3.3), (3.8, 1.8, 3.3), .14, 7, 1.2); lanterns(m, (-5, 6, 3.8), (5, 6, 3.9), .4, 11, 1.1)
    # 後面：桌子、椅背上一件大衣、水桶
    box(1.05, 4.3, .72, 1.3, .75, .05, m.wood); [cyl((1.05 + a * .55, 4.3 + b * .3, 0), (1.05 + a * .55, 4.3 + b * .3, .72), .025, m.wood) for a in (-1, 1) for b in (-1, 1)]; [cyl((.8 + i * .22, 4.2, .77), (.8 + i * .22, 4.2, .83), .05, m.cream, .09) for i in range(3)]
    ct = mat('ct', .16, .9, bump=.35, scale=20, var=.2); cx = 1.98; [box(cx + a * .19, 3.7, 0, .04, .04, .95, m.wood) for a in (-1, 1)]; box(cx, 3.7, .92, .44, .05, .06, m.wood); N = 16; mesh([(cx - .30 + .6 * i / N + .02 * math.sin(i * 2) * (1.0 - z), 3.62 + .03 * math.sin(i * 1.4) - (.03 if z < .9 else 0), z) for i in range(N + 1) for z in (.22, .6, 1.02, 1.06)], [(4 * i + k, 4 * i + 4 + k, 4 * i + 5 + k, 4 * i + 1 + k) for i in range(N) for k in range(3)], ct, True); [cyl((cx + .05, 3.575, .92 - i * .16), (cx + .05, 3.565, .92 - i * .16), .022, m.black) for i in range(4)]
    crowd(m, [(-2.6, 6.5, 0, 2), (-1.5, 7.2, 0, 1), (3.1, 6.8, 0, 4), (2.0, 7.6, 0, 3)]); flash(.4, -2.6, 2.1, 260, (0.6, 3, 1.2)); cam(.0, -1.3, 1.5, (.1, 4, 1.50), 34); render('f06bg', spp=100, expo=.7, **PH)
def small(): pass
S2 = {k: v for k, v in globals().items() if callable(v) and getattr(v, '__module__', '') == '__main__' and k not in ('sun', 'pic', 'card', 'flatpic', 'grass', 'branch', 'leafs', 'rails', 'chair', 'steam', 'back', 'trousers', 'small', 'doorset', 'again', 'print_', 'coach', 'house', 'boat', 'harbour', 'sea')}
if __name__ == '__main__':
    import traceback
    for n in sys.argv[1:]:
        reset()
        try: S2[n]()
        except Exception: traceback.print_exc()
