"""第二章以後的場景。零件都在 rooms.py，這裡只排場面；取景故意每張不一樣（俯視、正立面、梯井、剪影、留白）。
用法：python rooms2.py waiting [behind …]，產出 /tmp/rooms/<名字>.npz，再用 bake.py rooms <名字> 印。"""
from rooms import *
from rooms import cubicle
D2, D3 = (1, 0, .6), (1, 0, .82)      # 中灰、深灰（夜裡的東西）


# ---------- 多出來的零件 ----------
def tube(pts, r, c=IK, smooth=True, q=0, cyc=False):
    d = bpy.data.curves.new('p', 'CURVE'); d.dimensions = '3D'; d.bevel_depth = r; d.bevel_resolution = 4; s = d.splines.new('NURBS' if smooth else 'POLY'); s.points.add(len(pts) - 1)
    for p, v in zip(s.points, pts): p.co = (*v, 1)
    if smooth: s.use_endpoint_u = True; s.order_u = 3
    s.use_cyclic_u = cyc; o = bpy.data.objects.new('p', d); bpy.context.collection.objects.link(o)
    if q: quiet(o)
    return add(o, c)
def mesh(v, f, c=P, q=0):
    m = bpy.data.meshes.new('m'); m.from_pydata(v, [], f); m.update(); o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o)
    if q: quiet(o)
    return add(o, c)
def tent(x, y, w, l, h, c, rz=0, inside=IK):
    a = math.radians(rz); T = lambda u, v, z: (x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a), z); e = .02
    mesh([T(-w / 2, -l / 2, 0), T(w / 2, -l / 2, 0), T(0, -l / 2, h), T(-w / 2, l / 2, 0), T(w / 2, l / 2, 0), T(0, l / 2, h)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2)], c)
    mesh([T(-w * .2, -l / 2 - e, 0), T(w * .2, -l / 2 - e, 0), T(0, -l / 2 - e, h * .86)], [(0, 1, 2)], inside)
def model(**k):
    """做一個人的樣板，之後用 put 複製很多份（共用網格，幾百個人也不慢）。"""
    o = person(0, 0, 0, 0, **k); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.location = (0, 0, -90); return o
def put(o, x, y, z=0, rz=0, s=1):
    c = o.copy(); c.location = (x, y, z); c.rotation_euler = (0, 0, math.radians(rz)); c.scale = (s, s, s); bpy.context.collection.objects.link(c); return c
def cast(n=6, seed=1, **k):
    r = random.Random(seed); S = [IK, GR, IK, P, D2, GR, IK, BR]; H_ = [IK, IK, D3, GR, IK]
    return [model(suit=S[i % 8], hair=H_[i % 5], h=1.6 + r.random() * .2, turn=r.random() * 24 - 12, **k) for i in range(n)]
def chair(x, y, rz=0, c=IK, z=0):
    a = math.radians(rz); b = lambda dx, dy, dz, sx, sy, sz: box(x + dx * math.cos(a) - dy * math.sin(a), y + dx * math.sin(a) + dy * math.cos(a), z + dz, sx, sy, sz, c, rz)
    b(0, 0, .42, .44, .44, .05); b(0, .21, .47, .44, .04, .45); [b(i * .19, j * .19, 0, .03, .03, .42) for i in (-1, 1) for j in (-1, 1)]
def solid(o):
    """把好幾個零件併成一個可以複製的樣板。"""
    bpy.ops.object.select_all(action='DESELECT'); [i.select_set(True) for i in o]; bpy.context.view_layer.objects.active = o[0]; bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.location = (0, 0, -90); return o
def seat_model(c=IK):
    n = len(bpy.data.objects); had = set(bpy.data.objects); chair(0, 0, 0, c); return solid([o for o in bpy.data.objects if o not in had])
def plan(x, y, z, w, up=0):
    """正上方往下看的平行投影。"""
    d = bpy.data.cameras.new('c'); d.type = 'ORTHO'; d.ortho_scale = w; o = bpy.data.objects.new('c', d); o.location = (x, y, z); o.rotation_euler = (math.radians(up), 0, 0); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o
def front(x, z, w, y=-20):
    """正立面：沒有透視，像施工圖。"""
    d = bpy.data.cameras.new('c'); d.type = 'ORTHO'; d.ortho_scale = w; o = bpy.data.objects.new('c', d); o.location = (x, y, z); o.rotation_euler = (math.pi / 2, 0, 0); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o


# ---------- 第二章 ----------
def r_waiting():
    """三樓半：從高處看，幾百張椅子朝著一扇小小的窗。圍巾繞過柱子。"""
    s = reset(); sky(.3); X = 9.5
    box(0, 6, -.1, 2 * X, 34, .1, P); box(0, 17, 0, 2 * X, .3, 5, P); box(-X, 6, 0, .3, 34, 5, P); box(X, 6, 0, .3, 34, 5, P)
    box(0, 16.8, 1.0, 2.5, .1, 1.7, IK); box(0, 16.72, 1.12, 2.2, .04, 1.45, GR); box(0, 16.4, .85, 3.0, .8, .12, IK); box(0, 16.7, 2.85, 3.4, .1, .72, BR); text('單一窗口', 0, 16.6, 3.2, .62, P)
    box(5.2, 16.75, 2.4, 2.3, .14, 1.15, IK); text('0007', 5.2, 16.6, 2.96, .8, BR, 'sans700'); box(-5.4, 16.75, 2.5, 3.6, .1, .95, IK); text('等候區自治會', -5.4, 16.62, 2.98, .5, P)
    m = cast(10, 3, sit=True, legs=False); st = seat_model(GR); r = random.Random(8)
    for j in range(13):
        for i in range(-8, 9):
            if i == 0: continue
            x, y = i * 1.0 + (.25 if i > 0 else -.25), 13.6 - j * 1.55
            if abs(x) > 8.4 or (x > 5 and j > 9): continue
            put(st, x, y, 0, 180)
            if r.random() < .95: put(m[r.randrange(10)], x, y + .06, 0, 180 + r.random() * 16 - 8)
    for x in (-3.8, 3.8): box(x, 5.9, 0, .55, .55, 5, P)
    k = [(-1.8, 2.2, .75), (-.5, 1.9, .3), (.05, 3.0, .03), (0, 5.4, .03), (.9, 6.75, .06), (3.2, 6.8, .1), (4.45, 6.5, .12), (4.5, 5.3, .12), (3.4, 5.05, .08), (1.2, 5.2, .05), (.1, 7.6, .03), (-.1, 11.0, .03), (.2, 14.9, .03)]
    for d in (-.1, 0, .1): tube([(a + d, b + d * .4, c) for a, b, c in k], .075, BR)
    # 小菜園
    box(6.9, -4.2, 0, 3.4, 3.6, .28, IK); [ball(5.7 + i * .8, -5.4 + j * .8, .36, .26, .26, .2, GR if (i + j) % 2 else P) for i in range(4) for j in range(4)]
    sun(38, -34, 4.2, 3); cam(-1.6, -13.5, 11.8, .1, 8.2, .3, 34); shoot('waiting')


def r_behind():
    """窗口的背面：桌上一盞燈，玻璃外面所有人同時抬起頭。"""
    s = reset(); sky(.05)
    box(0, 8, -.1, 30, 24, .1, GR); box(0, 19, 0, 30, .2, 8, P)
    # 牆和窗
    box(-4.7, 1.6, 0, 6, .2, 5, IK); box(4.7, 1.6, 0, 6, .2, 5, IK); box(0, 1.6, 2.75, 4, .2, 2.4, IK); box(0, 1.6, 0, 4, .2, .82, IK); box(0, 1.5, .8, 3.6, .3, .06, P)
    for x in (-1.66, 1.66): box(x, 1.55, .8, .07, .24, 1.95, GR)
    o = text('單一窗口', 0, 1.48, 2.98, .44, P, 'serif900'); o.scale[0] = -1
    m = cast(12, 5); r = random.Random(2)
    for j in range(7):
        for i in range(-7, 8): put(m[r.randrange(12)], i * .72 + (j % 2) * .34, 2.9 + j * 1.05, -.1 + j * .11, r.random() * 10 - 5 - i * 3)
    area(0, 5.5, 5.5, 9, 7, 620, (-25, 0, 0))
    # 桌子
    box(0, .55, .0, 4.6, 1.3, .74, IK); box(0, .55, .74, 4.8, 1.4, .05, GR)
    box(-.95, .75, .79, .3, .2, .03, IK); box(-.95, .8, .82, .05, .05, .2, IK); box(-.95, .8, .98, .78, .05, .5, IK, bev=.015); lit(box(-.95, .77, 1.02, .7, .01, .42, P)); lit(text('請叫號', -.95, .76, 1.32, .12, IK)); lit(box(-.95, .76, 1.08, .34, .01, .13, BR)); lit(text('0008', -.95, .75, 1.145, .11, P, 'sans700'))
    cyl(.12, .3, .79, .13, .05, IK); cyl(.12, .3, .84, .095, .06, BR)
    lit(box(.84, .39, .79, .74, .01, .27, P)); box(.84, .43, .79, .74, .07, .27, P); text('本窗口承辦人', .84, .37, .985, .072, IK, 'serif600'); text('測試帳號 01', .84, .37, .885, .118, IK)
    cyl(1.62, .75, .79, .16, .03, IK); tube([(1.62, .8, .8), (1.7, .85, 1.2), (1.4, .7, 1.42)], .018, IK, False); cyl(1.33, .66, 1.28, .17, .17, BR, .07); area(1.33, .62, 1.27, .16, .16, 9)
    cyl(-.28, .35, .79, .05, .09, P); box(.45, .75, .79, .3, .22, .02, P, 7)
    cam(0, -1.95, 1.72, 0, 5, 1.42, 30); shoot('behind')


def r_e_liver():
    """幸福休息室：躺著看上去，每一朵雲都一樣。"""
    s = reset(); sky(.45); X, Y, Z = 3.6, 5.2, 3.0
    box(0, 1, -.1, 2 * X, 12, .1, GR); box(0, Y, 0, 2 * X, .2, Z, P); box(-X, 1, 0, .2, 12, Z, P); box(X, 1, 0, .2, 12, Z, P); box(0, 1, Z, 2 * X, 12, .1, (.62, 0, 0))
    for j in range(5):
        for i in range(-2, 3):
            x, y = i * 1.5 + (j % 2) * .1, -.6 + j * 1.25
            for a, b, c in ((-.3, 0, .2), (0, .1, .29), (.3, 0, .21), (0, -.09, .22)): quiet(cyl(x + a, y + b, Z - .02 - c * .02, c, .012, P))
    # 床
    box(0, 1.9, .28, 2.5, 4.4, .3, P, bev=.05); box(0, 1.15, .55, 2.62, 3.2, .16, BR, bev=.07); box(0, 2.62, .66, 2.62, .42, .1, P, bev=.045); box(0, 3.5, .58, 1.6, .7, .26, P, bev=.12); box(0, 4.15, .1, 2.7, .1, 1.25, IK)
    for x in (-1.2, 1.2): cyl(x, -.35, 0, .05, .9, IK); box(0, -.35, .82, 2.5, .06, .08, IK); 
    o = text('你累了，我們知道。', 0, 1.0, .725, .25, P, 'serif900', rot=(0, 0, 0)); o.scale[1] = 2.6
    # 床頭：在線上、問卷
    box(2.35, 3.9, 0, .9, .7, .72, P); box(2.35, 3.8, .76, .46, .03, .6, P, -14); text('滿意度', 2.36, 3.76, 1.22, .11, IK, rot=(90, 0, -14)); [quiet(ball(2.2 + i * .075, 3.8 - i * .018, 1.02, .024, .01, .024, BR if i < 1 else GR)) for i in range(5)]
    box(-2.0, Y - .14, 1.7, 1.25, .06, .56, IK); text('在線上', -2.0, Y - .19, 1.98, .3, P, 'sans700'); quiet(ball(-2.0 + .5, Y - .2, 2.18, .035, .01, .035, BR))
    area(0, .8, 2.7, 4, 5, 110); cam(0, -3.7, 1.95, 0, 4, 1.72, 26); shoot('e_liver')


# ---------- 第三章 ----------
NOTES14 = ['明顯', '不要被看到', '有彈性', '尺寸固定', '全自動', '每步確認', '像別人家的', '不像別人家', '白色', '暖一點的白', '不要出聲', '有人記得', '可以說不', '都可以']
def r_wall14():
    s = reset(); sky(.4)
    box(0, 0, -.1, 16, 12, .1, GR); box(0, 2.6, 0, 16, .2, 6, P); box(0, 2.48, 0, 16, .05, .14, IK); r = random.Random(6)
    for i, t in enumerate(NOTES14):
        x, z, a, c = (i % 7 - 3) * .86 + r.random() * .08, 2.42 - (i // 7) * .92 + r.random() * .08, r.random() * 9 - 4.5, [BR, P, (1, 0, 0), P][(i * 3 + i // 7) % 4]
        o = box(x, 2.46, z - .33, .66, .02, .66, c); o.rotation_euler = (0, math.radians(a), 0); n = [t] if len(t) < 4 else [t[:(len(t) + 1) // 2], t[(len(t) + 1) // 2:]]
        for k, q in enumerate(n): text(q, x + math.sin(math.radians(a)) * (.0 - k * .18), 2.44, z + (0 if len(n) == 1 else .1 - k * .2), .165, P if c == BR else IK, 'serif900', rot=(90, a, 0))
    # 第十五張：舊的，在最底下
    o = box(3.12, 2.46, .42, .4, .02, .4, (1, .25, .3)); o.rotation_euler = (0, math.radians(8), 0); [quiet(box(3.12, 2.445, .52 + i * .08, .24, .01, .018, IK)) for i in range(3)]
    chair(-1.15, .2, 205); box(1.5, .5, 0, 1.0, .6, .02, P, 12); [quiet(box(1.4 + i * .12, .5 + (i % 3) * .1, .02, .2, .2, .01, [BR, P, GR][i % 3], i * 20)) for i in range(5)]
    sun(52, 38, 4.4, 1); area(0, -1, 5, 6, 3, 120); cam(0, -5.2, 1.6, 0, 3, 1.62, 38); shoot('wall14')


def r_doors():
    """五扇門，一扇比一扇小。正立面。"""
    s = reset(); sky(.4); box(0, -8, -.1, 20, 24, .1, GR); box(0, 1, 0, 20, .2, 6, P); box(0, .86, 0, 20, .04, .16, IK); box(0, .88, 3.72, 20, .03, .03, IK, q=1)
    D = [(-3.12, 1.62, 3.1, '14 人', D2), (-1.32, 1.14, 2.36, '7 人', GR), (.06, .82, 1.74, '3.5 人', D2), (1.1, .56, 1.2, '2 人', GR), (2.82, 1.24, 2.5, '會議室 B', IK)]
    for i, (x, w, h, t, c) in enumerate(D):
        box(x, .87, 0, w + .14, .06, h + .07, IK); box(x, .82, 0, w, .06, h, c); box(x + w * .38, .76, h * .43, w * .035, .06, h * .11, P if c == IK else IK)
        box(x, .78, h * .73, w * .76, .02, h * .13, P, q=1); text(t, x, .76, h * .73 + h * .065, min(w * .17, h * .1), IK, 'serif900'); quiet(ball(x - w * .32, .77, h + .24, .055, .02, .055, BR)); text('使用中', x - w * .32 + .3, .78, h + .24, .085, IK, 'sans700')
    box(2.82, .78, .0, 1.18, .02, .035, P, q=1); area(2.82, .55, .05, 1.1, .06, 7, (60, 0, 0))
    person(-2.05, -.2, 0, 196, IK, IK, h=1.7); box(-1.8, -.35, .55, .28, .05, .2, P, 16)
    sun(58, -30, 3.6, 1); d = 0; cam(0, -9.5, 1.62, 0, 1, 1.86, 46); shoot('doors')


def r_closet():
    """一個人的會。整面暗牆，中間一條亮的。"""
    s = reset(); sky(.02); box(0, -1, -.1, 14, 8, .1, IK); box(-4.02, .6, 0, 6.6, .2, 6, IK); box(4.02, .6, 0, 6.6, .2, 6, IK); box(0, .6, 3.0, 1.6, .2, 3, IK)
    box(0, 2.4, 0, 1.6, .1, 3.2, P); box(-.76, 1.5, 0, .06, 1.9, 3.2, P); box(.76, 1.5, 0, .06, 1.9, 3.2, P); box(0, 1.5, -.02, 1.6, 1.9, .03, GR); box(0, 1.5, 3.1, 1.6, 1.9, .06, P)
    # 門往外開
    box(1.42, -.12, 0, .06, 1.42, 2.95, GR, -62 + 90 - 8); 
    # 架子
    for z in (1.95, 2.45): box(0, 2.2, z, 1.44, .34, .03, IK)
    for i, (h, c) in enumerate([(.3, BR), (.22, P), (.34, GR), (.26, P), (.2, BR), (.3, IK)]): cyl(-.55 + i * .22, 2.18, 1.98 if i < 6 else 2.48, .08, h, c, .06)
    for i in range(4): cyl(-.45 + i * .3, 2.2, 2.5 + .1, .12, .2, P, rot=(math.pi / 2, 0, 0))
    # 坐在水桶上的人和拖把
    cyl(-.3, 1.45, 0, .23, .4, BR, .19); person(-.3, 1.45, -.03, 38, GR, IK, sit=True, h=1.64); box(-.05, 1.03, .7, .3, .22, .015, P, 38)
    tube([(.5, 1.35, .22), (.62, 2.1, 1.75)], .02, IK, False); [tube([(.49, 1.34, .32), (.49 + math.cos(i) * .1, 1.34 + math.sin(i) * .1, .16), (.49 + math.cos(i) * .19, 1.34 + math.sin(i) * .19, .02)], .026, P) for i in range(12)]
    box(.52, 1.55, 1.12, .3, .01, .17, P, 8); text('保留態度', .52, 1.54, 1.205, .062, IK, 'serif900', rot=(90, 0, 8))
    quiet(ball(0, 1.4, 2.86, .09, .09, .1, P)); tube([(0, 1.4, 2.95), (0, 1.4, 3.12)], .012, IK, False); area(0, 1.3, 2.8, .3, .3, 46); area(0, .2, 2.4, .8, .8, 16, (30, 0, 0))
    lit(box(-1.45, .48, 1.5, .62, .02, .34, P)); text('會議中', -1.45, .46, 1.67, .17, IK, 'serif900')
    cam(0, -4.6, 1.35, 0, 1.4, 1.42, 40); shoot('closet')


# ---------- 第四章 ----------
def r_parking():
    """地下二樓：停的是議題。"""
    s = reset(); sky(.12); Z = 2.7
    box(0, 12, -.1, 40, 44, .1, GR); box(0, 12, Z, 40, 44, .3, D2); [box(x, 12, Z - .3, .4, 44, .3, D2) for x in (-7.8, -2.6, 2.6, 7.8)]; box(0, 32, 0, 40, .2, Z, D2)
    for i in range(-4, 5): box(i * 2.6 + 1.3, 8, 0, .09, 5.0, .006, P, q=1); box(i * 2.6 + 1.3, 19, 0, .09, 5.0, .006, P, q=1)
    for x in (-7.8, -2.6, 2.6, 7.8):
        for y in (11.2, 21.8): box(x + .0, y, 0, .5, .5, Z, P); box(x, y, .7, .52, .52, .5, BR); box(x, y, 1.75, .52, .52, .3, IK)
    for y in range(0, 30, 5): box(0, y, Z - .12, 9, .14, .08, P); area(0, y, Z - .16, 8, .3, 60)
    T = [(-5.2, 7.6, '要不要換', '飲水機', 0, 10), (-1.35, 7.0, '廁所的門為什麼', '會自己打開', 0, 4), (2.35, 6.3, '大家是不是', '都不太快樂', 1, -7)]
    def board(x, y, a, b, flat, rz, w=2.15, h=1.35):
        r = math.radians(rz); R = lambda dx, dy: (x + dx * math.cos(r) - dy * math.sin(r), y + dx * math.sin(r) + dy * math.cos(r))
        box(x, y, .5, w, .06, h, P, rz); box(x, y, .46, w + .08, .09, .05, IK, rz); box(x, y, .5 + h, w + .08, .09, .05, IK, rz); [box(*R(i * (w / 2 + .02), 0), .12, .06, .1, h + .4, IK, rz) for i in (-1, 1)]
        for i in (-1, 1): box(*R(i * w / 2, 0), .1, .07, .8, .05, IK, rz); [cyl(*R(i * w / 2, j * .36), .0, .08 if not (flat and i > 0) else .05, .06, IK) for j in (-1, 1)]
        if a: text(a, *R(0, -.05), .5 + h * .63, w / 8.4, IK, 'serif900', rot=(90, 0, rz)); text(b, *R(0, -.05), .5 + h * .33, w / 8.4, IK, 'serif900', rot=(90, 0, rz))
        q = R(w * .4, -.06); box(*q, .5 + h * .8, .26, .02, .34, BR, rz); quiet(box(*R(w * .4, -.075), .5 + h * .9, .18, .01, .03, P, rz))
    for t in T: board(*t)
    r = random.Random(4)
    for i in range(-3, 4): board(i * 2.6, 18.4 + r.random(), '', '', 0, r.random() * 16 - 8, 1.9, 1.2)
    # 蓋著帆布的那一塊
    x, y = 5.7, 7.2; mesh([(x - 1.2, y - .5, .05), (x + 1.25, y - .45, .02), (x + 1.2, y + .55, .05), (x - 1.15, y + .5, .03), (x - 1.0, y - .08, 1.95), (x + 1.02, y - .06, 1.9), (x + 1.0, y + .1, 1.9), (x - 1.0, y + .1, 1.95)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], BR); [tube([(x - .8 + i * .42, y - .16, 1.9), (x - .86 + i * .46, y - .34, 1.0), (x - .9 + i * .5, y - .5, .1)], .008, IK) for i in range(5)]
    # 管理員的小房間、柵欄
    x0 = -3.6; box(-3.35, 2.4, 0, 1.9, 1.7, 1.0, IK); box(-3.35, 2.4, 2.05, 2.1, 1.9, .16, IK); [box(-3.35 + i * .9, 2.4 + j * .8, 1.0, .07, .07, 1.05, IK) for i in (-1, 1) for j in (-1, 1)]; person(-3.2, 2.5, .2, 60, P, GR, legs=False)
    box(-2.2, 1.2, 0, .22, .22, 1.0, BR); [box(-1.85 + i * .55, 1.2, .8, .55, .05, .1, P if i % 2 else BR) for i in range(8)]
    cam(.75, -4.6, 1.75, .85, 12, 1.3, 33); shoot('parking')


# ---------- 第五章 ----------
def r_finance():
    """所有東西都跟桌邊對齊。整面抽屜。"""
    s = reset(); sky(.42); box(0, 0, -.1, 14, 14, .1, P); box(0, 4, 0, 14, .2, 6, GR); w, h = .92, .5
    for j in range(12):
        for i in range(-5, 6):
            x, z = i * w, .1 + j * h; box(x, 3.86, z, w - .05, .08, h - .05, GR); quiet(box(x, 3.8, z + h * .5, .4, .01, .13, P)); box(x, 3.79, z + h * .24, .2, .05, .035, IK)
    box(-2.3, 3.6, 2.72, 1.79, .1, .9, P); text('關帳日', -2.3, 3.53, 3.38, .25, IK); text('今天 17:00', -2.3, 3.53, 3.0, .27, BR)
    clock(2.3, 3.62, 3.12, .44, 9, 1)
    box(0, .4, 0, 5.6, 1.4, .76, IK); box(0, .4, .76, 5.8, 1.5, .06, P)
    for x, c, n in ((-2.4, P, 7), (-1.72, BR, 5), (-1.04, P, 3)): [box(x, .05, .82 + i * .035, .5, .7, .033, c) for i in range(n)]
    box(1.05, -.1, .82, .5, .36, .1, IK); quiet(box(1.05, -.0, .925, .42, .1, .004, P)); [quiet(box(.88 + (i % 4) * .113, -.12 - (i // 4) * .08, .925, .08, .05, .004, P)) for i in range(8)]
    box(1.75, -.1, .82, .08, .6, .012, BR); box(1.98, -.1, .82, .04, .5, .03, IK); box(2.1, -.1, .82, .04, .5, .03, IK); box(2.22, -.1, .82, .04, .5, .03, IK); cyl(2.5, .1, .82, .06, .16, P); box(2.45, .72, .82, .3, .14, .22, IK); text('財務', 2.45, .64, .935, .11, P)
    sun(50, 30, 3.4, 1); cam(0, -5.2, 1.95, 0, 4, 2.12, 34); shoot('finance')


def r_boxes():
    """貨到了。走廊只剩一條縫。"""
    s = reset(); sky(.16); box(0, 8, -.1, 14, 34, .1, GR); box(0, 8, 4.9, 14, 34, .1, P); box(0, 22, 0, 14, .2, 5, P); r = random.Random(9)
    for sd in (-1, 1):
        for d in range(2):
            y = -3.0
            while y < 19:
                l = .7 + r.random() * .7; z = 0; w0 = .85 + r.random() * .3
                while z < 4.45 - r.random() * 1.3 * (d == 0):
                    h = .42 + r.random() * .55
                    if z + h > 4.88: break
                    x = sd * (1.25 + d * 1.0 + r.random() * .16 + (y > 9) * -.0); c = [P, GR, P, P, GR][r.randrange(5)]; box(x, y, z, w0, l - .05, h - .012, c, r.random() * 5 - 2.5); f = x - sd * (w0 / 2 + .012)
                    quiet(box(f, y, z + .01, .008, .09, h - .03, BR if r.random() < .55 else IK)); quiet(box(f, y - l * .28, z + h * .22, .008, l * .22, h * .26, P if c != P else GR)); z += h
                y += l
    for i in range(3): box(.2 - i * .1, 7 + i * 2.6, 0, .6, .5, .42, [P, GR, P][i], 12 * i); quiet(box(.2 - i * .1, 6.74 + i * 2.6, .0, .07, .01, .42, BR, 12 * i))
    person(.12, 4.2, 0, 180, IK, IK, h=1.7)
    for y in (0, 5, 10, 15, 20): box(0, y, 4.82, .5, 1.6, .06, P); area(0, y, 4.75, .5, 1.6, 70)
    area(0, 20, 3.5, 2, 2, 140, (90, 0, 0)); cam(.05, -3.9, .95, .05, 9, 2.15, 25); shoot('boxes')


# ---------- 第六章 ----------
def r_loop():
    s = reset(); sky(.42); box(0, 1, -.1, 14, 12, .1, GR); box(0, 5, 0, 14, .2, 5, P); box(0, 4.86, 0, 14, .05, .14, IK)
    y = 2.6; box(0, y, .82, 4.3, .08, 2.5, P); [box(0, y - .02, z, 4.4, .13, .07, IK) for z in (.78, 3.3)]; [box(i * 2.18, y - .02, .1, .08, .13, 3.2, IK) for i in (-1, 1)]; [box(i * 2.18, y, .06, .1, 1.0, .06, IK) for i in (-1, 1)]; [cyl(i * 2.18, y + j * .45, 0, .05, .07, IK) for i in (-1, 1) for j in (-1, 1)]
    cx, cz, R = 0, 2.02, .86; f = y - .055; pt = lambda a, r=R: (cx + r * 1.45 * math.sin(math.radians(a)), f, cz + r * math.cos(math.radians(a)))
    for a, t, c in ((0, '大概可以', BR), (120, '差不多', IK), (240, '客戶', IK)): x, _, z = pt(a); text(t, x, f, z, .28, c)
    for a0, a1 in ((30, 97), (143, 217), (263, 321)):
        tube([pt(a0 + (a1 - a0) * i / 14) for i in range(15)], .022, IK, q=1); e = pt(a1); v = np.array(pt(a1 + 4)) - np.array(pt(a1 - 4)); v /= np.linalg.norm(v); n = np.array([-v[2], 0, v[0]]); E = np.array(e); mesh([tuple(E + v * .19), tuple(E + n * .1), tuple(E - n * .1)], [(0, 1, 2)], IK, 1)
        m = pt((a0 + a1) / 2, R * (.62 if a0 != 143 else .64)); text('12 萬', m[0], f, m[2], .17, IK); text('手續費 30', m[0], f, m[2] - .17, .1, BR)
    box(-1.2, y - .1, .84, .3, .1, .05, IK); box(-.7, y - .1, .84, .3, .08, .04, BR)
    person(-1.75, .1, 0, 158, IK, IK, h=1.72); person(1.85, .25, 0, 200, GR, D3, h=1.8); box(2.2, -.05, .52, .5, .22, .26, IK, 20)
    sun(48, 34, 3.8, 1); cam(.4, -4.0, 1.62, .02, 4, 1.72, 35); shoot('loop')


def r_bank():
    s = reset(); sky(.24); X, Y, Z = 5.4, 7.0, 4.2
    box(0, 1, -.1, 2 * X, 14, .1, P); [quiet(box(-X + i * .9, 1, 0, .012, 14, .002, GR)) for i in range(1, 12)]; [quiet(box(0, -5 + i * .9, 0, 2 * X, .012, .002, GR)) for i in range(13)]
    box(0, Y, 0, 2 * X, .2, Z, P); box(-X, 1, 0, .2, 14, Z, GR); box(X, 1, 0, .2, 14, Z, GR); box(0, 1, Z, 2 * X, 14, .1, P); [box(i * 2.0, Y - .2, 0, .34, .24, Z, GR) for i in (-2, 2)]
    # 裱起來的存款單
    box(0, Y - .16, 1.95, 2.5, .08, 1.5, IK); quiet(box(0, Y - .21, 2.05, 2.3, .01, 1.3, P)); text('新臺幣', 0, Y - .23, 3.08, .2, IK, 'serif600'); text('120,000', 0, Y - .23, 2.72, .46, IK); text('生日　七年前的十號', 0, Y - .23, 2.32, .15, BR)
    box(0, Y - .15, 1.72, 1.1, .05, .22, BR); text('本月之星', 0, Y - .2, 1.83, .17, P)
    # 錦旗
    mesh([(2.55, Y - .2, 3.55), (3.55, Y - .2, 3.55), (3.55, Y - .2, 1.75), (3.05, Y - .2, 1.45), (2.55, Y - .2, 1.75)], [(0, 1, 2, 3, 4)], BR); box(3.05, Y - .22, 3.54, 1.16, .05, .05, IK); [text(q, 3.05, Y - .24, 3.25 - i * .4, .36, P) for i, q in enumerate('川流不息')]
    text('歡迎', -3.05, Y - .16, 3.1, .5, IK); text('它回來了', -3.05, Y - .16, 2.55, .32, BR)
    # 行員全部站起來
    for x, c in ((-3.2, IK), (-1.75, IK), (1.75, IK), (3.2, IK)): person(x, 5.4, 0, -x * 5, c, IK if x != 1.75 else GR, h=1.68)
    person(0, 5.2, 0, 0, IK, GR, h=1.62)
    box(0, 4.2, 0, 8.6, .8, 1.02, GR); box(0, 4.15, 1.02, 8.8, 1.0, .06, IK); [box(i * 1.42, 3.78, .1, 1.3, .03, .84, P) for i in range(-3, 4)]
    # 盤子上的那一筆，蓋著絨布
    cyl(0, 4.0, 1.08, .42, .03, P, n=48); ball(0, 4.0, 1.12, .33, .33, .2, BR); [quiet(box(-.08 + i * .08, 3.72, 1.11, .02, .02, .1, IK)) for i in range(3)]
    person(-.62, .9, 0, 176, IK, IK, h=1.72); person(.62, 1.0, 0, 184, GR, D3, h=1.8)
    area(0, 3, Z - .1, 6, 5, 190); cam(0, -4.6, 1.72, 0, 6, 1.86, 38); shoot('bank')


def r_workshop():
    s = reset(); sky(.07); box(0, 1, -.1, 12, 14, .1, GR); [quiet(box(-5.6 + i * .62, 1, 0, .012, 14, .002, IK)) for i in range(19)]; box(0, 5.4, 0, 12, .2, 4, P); box(-4.6, 1, 0, .2, 14, 4, P); box(0, 1, 3.55, 12, 14, .1, P); [box(0, -3 + i * 1.7, 3.3, 12, .16, .25, D2) for i in range(6)]
    # 右邊大窗，午後的光
    box(4.6, 1, 0, .2, 14, .95, P); box(4.6, 1, 3.0, .2, 14, .6, P); [box(4.6, -5 + i * 1.3, .95, .1, .08, 2.1, IK) for i in range(9)]; box(4.6, 1, 1.95, .08, 14, .05, IK)
    # 掛工具的牆
    box(-1.35, 5.27, 1.35, 4.4, .04, 1.75, P); area(-1.2, 2.9, 3.0, 3.5, .4, 120, (52, 0, 0)); y = 5.2
    def saw(x, z): mesh([(x, y, z), (x + 1.05, y, z - .06), (x + 1.05, y, z - .16), (x, y, z - .32)], [(0, 1, 2, 3)], P); box(x - .13, y, z - .33, .28, .05, .36, IK)
    saw(-3.0, 2.9)
    for x in (-1.6, -1.25, -.9): box(x, y, 2.3, .04, .04, .5, BR); box(x, y, 2.78, .24 - (x + 1.6) * .1, .07, .1, IK)
    for i in range(6): box(-.45 + i * .16, y, 2.42, .05, .04, .22, IK); box(-.45 + i * .16, y, 2.64, .025, .02, .2 + i * .03, P)
    tube([(.55 + .22 * math.cos(i * .5), y, 2.5 + .22 * math.sin(i * .5)) for i in range(11)], .02, IK); box(-3.05, y, 1.62, .9, .04, .07, P); quiet(box(-3.05, y - .03, 1.64, .8, .01, .015, IK)); mesh([(-1.9, y, 1.55), (-1.9, y, 2.1), (-1.2, y, 1.55)], [(0, 1, 2)], P); [box(-.9 + i * .3, y, 1.5, .16, .05, .36 - i * .05, [IK, P, IK, BR][i]) for i in range(4)]
    # 工作檯
    box(-.9, 3.6, .84, 4.8, 1.1, .1, P); [box(x, z, 0, .14, .14, .84, IK) for x in (-3.1, 1.3) for z in (3.2, 4.0)]; box(-.9, 3.6, .22, 4.4, .8, .05, GR); [box(-2.6 + i * .8, 3.6, .27, .6, .5, .2 + (i % 3) * .08, [P, IK, GR, P, BR][i]) for i in range(5)]
    box(-2.3, 3.4, .94, .5, .4, .56, P); box(-2.3, 3.18, 1.28, .3, .02, .05, IK)
    [box(-1.2 + i * .06, 3.5, .94 + i * .05, 1.1, .16, .05, [P, GR, P][i], 5 - i * 6) for i in range(3)]; box(-.1, 3.25, .94, .62, .44, .01, P, -9); quiet(box(-.1, 3.25, .952, .3, .012, .002, IK, -9)); quiet(box(-.05, 3.33, .952, .3, .012, .002, BR, -9))
    cyl(.75, 3.5, .94, .15, .3, IK, .11); cyl(.75, 3.5, 1.24, .1, .06, BR, .02); tube([(.88, 3.5, 1.16), (1.02, 3.5, 1.1), (.92, 3.5, .98)], .016, IK); cyl(1.15, 3.35, .94, .055, .1, P); cyl(.42, 3.2, .94, .055, .1, P)
    # 不會晃的桌子、椅子、木屑
    box(2.55, 2.0, .7, 1.3, .8, .07, P, -14); [box(2.55 + i * .5, 2.0 + j * .3 - i * .1, 0, .09, .09, .7 - (.03 if i > 0 and j < 0 else 0), GR) for i in (-1, 1) for j in (-1, 1)]; chair(-3.3, 1.5, 70, P); r = random.Random(3)
    for i in range(46): x, y = -2.4 + r.random() * 4.4, .2 + r.random() * 2.7; tube([(x, y, .01), (x + .05, y + .02, .06), (x + .1, y, .02), (x + .06, y - .04, .05)], .008, P if i % 3 else BR)
    [box(-4.3 + i * .12, 4.9 - i * .05, 0, .06, .3, 2.0 + i * .23, [P, GR, P, D2][i % 4]) for i in range(5)]
    sun(63, 78, 6.5, 1); area(0, 0, 3.2, 5, 4, 45); cam(1.6, -3.6, 1.7, -.9, 5, 1.42, 28); shoot('workshop')


# ---------- 第七章 ----------
def r_stairs28():
    """從頂樓往下看的樓梯井。兩隊人，一隊往上，一隊往下。"""
    s = reset(); sky(.04); a, b, H_ = 1.35, 3.05, 3.1; m = [model(suit=c, hair=IK, h=1.7) for c in (IK, GR, BR, P, IK)]; r = random.Random(5); n = 0
    for f in range(11):
        z0 = -f * H_
        for sd in range(4):                                      # 每一邊七階，四個角是平台
            t = math.radians(sd * 90); T = lambda u, v: (u * math.cos(t) - v * math.sin(t), u * math.sin(t) + v * math.cos(t)); z = z0 + sd * H_ / 4 - H_
            x, y = T(b - .85, -(b - .85)); box(x, y, z - .12, 1.7, 1.7, .12, P)
            for k in range(7): x, y = T(b - .85, -a + .19 + k * .386); box(x, y, z + (k + 1) * H_ / 32 - .1, *((1.7, .386) if sd % 2 == 0 else (.386, 1.7)), .1, P if k % 2 else GR)
            p0, p1 = T(a, -a), T(a, a); tube([(*p0, z + .95), (*p1, z + .95 + H_ / 4)], .035, IK, False); [tube([(*T(a, -a + q * 2 * a), z + q * H_ / 4), (*T(a, -a + q * 2 * a), z + .95 + q * H_ / 4)], .014, IK, False) for q in (0, .2, .4, .6, .8)]
            if f < 8:
                for k in range(2 if f < 5 else 1): q = .15 + k * .45 + r.random() * .2; x, y = T(b - (.5 if n % 2 else 1.2), -a + q * 2 * a); put(m[n % 5], x, y, z + q * H_ / 4 + .06, sd * 90 + (180 if n % 2 == 0 else 0)); n += 1
    for f in range(12): box(0, b + .1, -f * H_ - 3.1, 2 * b, .1, 2.9, GR if f % 2 else P); box(0, -b - .1, -f * H_ - 3.1, 2 * b, .1, 2.9, GR if f % 2 else P); box(b + .1, 0, -f * H_ - 3.1, .1, 2 * b, 2.9, GR if f % 2 else P); box(-b - .1, 0, -f * H_ - 3.1, .1, 2 * b, 2.9, GR if f % 2 else P)
    box(0, 0, -36, 9, 9, .1, IK); area(0, 0, 3.5, 5, 5, 420); area(0, 0, -9, 1.6, 1.6, 200); area(0, 0, -20, 1.6, 1.6, 160)
    cam(.18, -.3, 4.3, -.1, .12, -12, 26); shoot('stairs28')


def r_rooftop():
    """四十八個人在頂樓看夕陽。很大的天空。"""
    s = reset(); sky(.3); r = random.Random(12)
    box(0, 3, -.1, 26, 13, .1, GR); box(0, 9.4, 0, 26, .25, .55, P); box(0, 9.4, .55, 26, .35, .07, IK)
    m = cast(9, 7); [put(m[r.randrange(9)], -5.4 + i * .5 + r.random() * .16, 8.4 - (i % 3) * .55 + r.random() * .2, 0, 180 + r.random() * 30 - 15) for i in range(30)]
    # 水塔
    for i in (-1, 1): [cyl(-6.6 + i * .8, 7.4 + j * .8, 0, .07, 2.1, IK) for j in (-1, 1)]
    cyl(-6.6, 7.4, 2.1, 1.25, 2.3, IK, n=40); cyl(-6.6, 7.4, 4.4, 1.35, .6, IK, .1, n=40); [cyl(-6.6, 7.4, 2.4 + i * .6, 1.28, .05, D2, n=40) for i in range(4)]
    # 三角點
    box(2.9, 3.4, 0, .9, .6, .52, P, -6); box(2.95, 3.4, .52, .72, .5, .42, P, 5); box(2.93, 3.4, .94, .3, .3, .1, BR, 12); text('標高', 2.91, 3.13, .72, .17, IK, rot=(90, 0, 5)); text('89 公尺', 2.87, 3.08, .26, .2, IK, rot=(90, 0, -6)); person(1.75, 4.3, 0, 200, BR, IK, h=1.6)
    # 城市、河、真的山
    [box(-34 + i * 2.9 + r.random(), 34 + r.random() * 16, -20, 2.0 + r.random() * 1.5, 3, 16.5 + r.random() * 5.2, [GR, D2, GR, IK][i % 4]) for i in range(26)]
    [box(-60 + i * 5, 75 + r.random() * 20, -20, 4.4, 4, 17.6 + r.random() * 3.4, D2) for i in range(26)]
    M = [(-70, 0), (-46, 3), (-30, 1.4), (-14, 7), (-4, 5), (6, 13.5), (15, 8), (27, 9.5), (44, 2.8), (70, 4), (90, 0)]; mesh([(x, 170, -3) for x, _ in M] + [(x, 170, h + .4) for x, h in M], [(i, i + 1, i + 1 + len(M), i + len(M)) for i in range(len(M) - 1)], D2)
    quiet(cyl(31, 200, 15, 6.5, .1, P, rot=(math.pi / 2, 0, 0), n=64)).pass_index = 2
    sun(80, 171, 3.6, 1); cam(0, -3.8, 1.75, .2, 12, 3.0, 29); shoot('rooftop')


def r_camp(night=False):
    """走道上的帳篷，影印機旁邊的營火是紅色玻璃紙。"""
    s = reset(); X, Z = 7.0, 3.1; sky(.05 if night else .2); W0, G0, F0 = (IK, D3, IK) if night else (P, GR, GR)
    box(0, 6, -.1, 2 * X, 30, .1, F0)
    if night: ceiling(-X, X, -8, 20, Z, 1.2, IK); [quiet(box(i * 1.2 - X, 6, Z - .02, .02, 28, .01, D2)) for i in range(12)]; [quiet(box(0, -7 + i * 1.2, Z - .02, 2 * X, .02, .01, D2)) for i in range(22)]
    box(0, 20, 0, 2 * X, .2, Z, W0); box(-X, 6, 0, .2, 30, Z, W0); box(X, 6, 0, .2, 30, Z, W0)
    Q = [(-3.3, 2.6, BR, 14), (-3.6, 6.2, P, 6), (-3.2, 9.8, GR, -8), (-3.6, 13.4, BR, 5), (3.5, 3.4, GR, -16), (3.3, 7.2, BR, -4), (3.6, 10.8, P, 8), (3.3, 14.4, GR, -6), (0, 12.6, P, 3), (.2, 16.6, BR, 0)]
    for x, y, c, a in Q: tent(x, y, 2.3, 2.5, 1.55, {BR: (0, .5, .7), P: D3, GR: D2}[c] if night else c, a)
    for i in range(6): [box(sd * (X - .7), -1 + i * 3.4, 0, 1.2, 1.7, 1.25, D3 if night else GR) and box(sd * (X - 1.1), -1 + i * 3.4, 1.25, .06, .8, .5, IK) for sd in (-1, 1)]
    box(1.35, 5.6, 0, .8, .7, 1.02, D2 if night else P); box(1.35, 5.6, 1.02, .84, .74, .14, IK)
    return s, X, Z
def camp_day():
    s, X, Z = r_camp_(); [mesh([(-.02 + math.cos(i * 1.26) * .5, 4.0 + math.sin(i * 1.26) * .5, .02), (-.02 + math.cos(i * 1.26 + .8) * .44, 4.0 + math.sin(i * 1.26 + .8) * .44, .02), (.05 * math.cos(i * 2), 4.0 + .05 * math.sin(i * 2), 1.45 - .12 * (i % 3))], [(0, 1, 2)], BR) for i in range(6)]; [box(0, 4.0, .02 + i * .05, .95, .11, .1, IK, 40 + i * 70) for i in range(3)]
    for a, c in ((200, IK), (240, GR), (290, IK), (335, P), (20, BR), (150, GR), (115, IK)): x, y = 1.55 * math.cos(math.radians(a)), 4.0 + 1.55 * math.sin(math.radians(a)); person(x, y, -.4, a + 90 + 180 - 0, c, IK, sit=True, h=1.6)
    tube([(-X + 1, 8.6, 1.7), (0, 8.6, 1.35), (X - 1, 8.6, 1.7)], .025, IK); [mesh([(-3.8 + i * 1.1, 8.58, 1.5 - .12 * (1 - abs(i - 3.5) / 3.5)), (-3.4 + i * 1.1, 8.58, 1.5 - .12 * (1 - abs(i - 3.5) / 3.5)), (-3.6 + i * 1.1, 8.58, 1.08)], [(0, 1, 2)], [BR, P, GR][i % 3]) for i in range(8)]
    area(0, 6, 7, 12, 16, 900); area(0, 4, .6, .5, .5, 40); cam(1.0, -6.2, 6.6, .1, 7.2, .1, 34); shoot('camp')
def r_campnight():
    """躺著看天花板：緊急出口的光。走廊盡頭有一條亮的。"""
    s, X, Z = r_camp_(True); lit(box(0, 9.6, 2.3, 2.3, .08, .66, GR)); lit(text('緊急出口', 0, 9.54, 2.63, .46, P, 'sans700')); [tube([(i * .9, 9.6, 2.96), (i * .9, 9.6, 3.1)], .015, P, False, 1) for i in (-1, 1)]
    area(0, 9.0, 2.6, 2.2, .5, 150, (75, 0, 0)); lit(box(-1.35, 19.86, 0, .3, .02, 2.4, P)); quiet(mesh([(-1.5, 19.8, .005), (-1.2, 19.8, .005), (.75, 3.2, .005), (-.15, 3.2, .005)], [(0, 1, 2, 3)], D2))
    cam(-.1, -2.2, .62, 0, 9, 1.75, 25); shoot('campnight')


def r_roombin():
    """會議室 B：三台螢幕、一條摺好的毯子、一雙放整齊的皮鞋。"""
    s = reset(); sky(.015); X, Y, Z = 3.4, 4.6, 2.9
    box(0, 0, -.1, 2 * X, 12, .1, IK); box(0, Y, 0, 2 * X, .2, Z, IK); box(-X, 0, 0, .2, 12, Z, IK); box(X, 0, 0, .2, 12, Z, IK); ceiling(-X, X, -6, Y, Z, 1.1, IK)
    box(0, 3.4, .72, 4.2, 1.0, .06, D2); [box(i * 1.9, 3.4, 0, .1, .8, .72, IK) for i in (-1, 1)]
    for x, a, t in ((-1.25, 16, '收件匣'), (0, 0, '1,847'), (1.25, -16, '叫號中')):
        y = 3.7 - abs(x) * .1; box(x, y, .98, 1.08, .05, .66, IK, a, bev=.015); lit(box(x + math.sin(math.radians(a)) * .035, y - .035, 1.02, 1.0, .01, .58, P, a)); box(x, y + .04, .78, .08, .08, .22, IK); lit(text(t, x, y - .06, 1.42, .2 if x else .26, IK if x else BR, 'serif900', rot=(90, 0, a))); [lit(box(x, y - .05 - (0), 1.1 + i * .07, .66 - i * .08, .004, .022, GR, a)) for i in range(3)]; area(x * .9, y - .2, 1.3, 1, .55, 17, (90, 0, a))
    # 月曆：每一天都打叉
    box(-2.35, Y - .13, 1.55, 1.0, .03, .95, D2); text('預約', -2.35, Y - .16, 2.36, .15, IK); [quiet(box(-2.74 + (i % 7) * .13, Y - .16, 2.12 - (i // 7) * .12, .085, .004, .016, BR)).rotation_euler.__setitem__(1, q) for i in range(28) for q in (.8, -.8)]
    lit(box(2.35, Y - .13, 1.9, .8, .02, .3, BR)); lit(text('使用中', 2.35, Y - .16, 2.05, .2, P, 'sans700'))
    # 椅子、毯子、皮鞋、便當
    chair(.1, 2.3, 188, D2); box(-1.75, 1.9, 0, .8, .56, .1, GR, 4); box(-1.75, 1.9, .1, .78, .54, .1, P, 4); box(-1.75, 1.9, .2, .76, .5, .06, BR, 4)
    for x in (1.35, 1.6): ball(x, 1.75, .06, .075, .17, .065, D2); cyl(x, 1.86, .03, .065, .1, D2)
    box(1.72, 3.2, .78, .42, .3, .12, P, 6); box(1.72, 3.2, .9, .43, .06, .012, BR, 6); cyl(-.55, 3.15, .78, .05, .1, P)
    area(0, -3.5, 2.6, 1, 1, 12, (50, 0, 0)); cam(.15, -3.5, 1.62, 0, 4, 1.18, 30); shoot('roombin')


# ---------- 第八章 ----------
def r_backdoor():
    """成長中心，推開是後巷。"""
    s = reset(); sky(.55); r = random.Random(4)
    box(0, 14, -.1, 9, 50, .1, P); box(-6.1, 14, 0, 7, 50, 13, GR); box(6.3, 14, 0, 7, 50, 10, P); box(0, 41, 0, 10, 2, 7, GR); box(3, 48, 0, 10, 5, 14, P)
    for f in range(3):
        for i in range(6): box(-2.58, 3.6 + i * 3.4, 3.3 + f * 2.8, .06, 1.5, 1.6, IK); box(2.78, 4.6 + i * 3.4, 3.1 + f * 2.6, .06, 1.4, 1.5, GR); box(2.6, 4.6 + i * 3.4, 2.95 + f * 2.6, .4, 1.6, .08, IK)
    # 門
    box(-2.56, .2, 0, .1, 2.0, 3.0, IK); box(-2.0, 1.12, .06, 1.15, .07, 2.55, D2, 12); quiet(box(-2.02, 1.07, 1.78, .84, .01, .3, BR, 12)); text('成長中心', -2.02, 1.05, 1.93, .19, P, rot=(90, 0, 12))
    # 曬棉被、衣服
    tube([(-2.6, 9, 4.6), (0, 9, 4.25), (2.8, 9, 4.7)], .02, IK); x0 = -1.5; mesh([(-1.7, 9, 4.36), (.1, 9, 4.28), (.12, 8.95, 2.7), (-1.72, 8.95, 2.74)], [(0, 1, 2, 3)], P); [quiet(mesh([(-1.7 + i * .45, 8.93, 4.34), (-1.55 + i * .45, 8.93, 4.33), (-1.55 + i * .45, 8.9, 2.74), (-1.72 + i * .45, 8.9, 2.74)], [(0, 1, 2, 3)], BR)) for i in range(4)]; mesh([(.7, 9, 4.36), (1.9, 9, 4.5), (1.85, 8.96, 3.3), (.72, 8.96, 3.2)], [(0, 1, 2, 3)], GR)
    # 麵攤
    X, Y_ = 1.35, 5.2; box(X, Y_, 0, 2.3, 1.1, .92, P); box(X, Y_, .92, 2.45, 1.25, .06, IK); text('麵', X - .75, Y_ - .58, .5, .5, BR); text('小菜', X + .45, Y_ - .58, .5, .3, IK); [box(X + i * 1.12, Y_ + j * .5, .9, .05, .05, 1.4, IK) for i in (-1, 1) for j in (-1, 1)]
    for i in range(8): mesh([(X - 1.4 + i * .35, Y_ - 1.0, 2.05), (X - 1.05 + i * .35, Y_ - 1.0, 2.05), (X - 1.05 + i * .35, Y_ + .7, 2.55), (X - 1.4 + i * .35, Y_ + .7, 2.55)], [(0, 1, 2, 3)], BR if i % 2 else P)
    cyl(X - .5, Y_, .98, .3, .3, GR); cyl(X + .35, Y_ - .1, .98, .2, .12, P); cyl(X + .85, Y_ + .1, .98, .13, .2, P)
    for i, (dx, dy) in enumerate([(-.5, 0), (-.35, .1), (-.6, .15)]): tube([(X + dx, Y_ + dy, 1.35), (X + dx + .12, Y_ + dy, 1.6), (X + dx - .1, Y_ + dy, 1.85), (X + dx + .1, Y_ + dy, 2.05)], .02, P)
    person(X - .15, Y_ + .85, 0, 6, P, IK, h=1.66); person(X + .65, Y_ + .95, 0, -14, GR, IK, h=1.72); [cyl(-.35 - i * .1, 4.3 + i * 1.1, 0, .17, .42, IK, .15) for i in range(2)]
    # 花、貓
    [box(-2.1, 7.4 + i * .8, 0, .5, .6, .3, IK) for i in range(3)]; [ball(-2.1 + r.random() * .36 - .18, 7.2 + r.random() * 2.1, .45 + r.random() * .2, .09, .09, .08, BR if i % 3 else P) for i in range(22)]
    x, y = -.75, 1.9; ball(x, y, .16, .13, .2, .16, IK); ball(x - .02, y - .17, .34, .085, .08, .08, IK); [cyl(x - .02 + i * .05, y - .17, .39, .028, .07, IK, 0, n=8) for i in (-1, 1)]; tube([(x + .02, y + .18, .08), (x + .22, y + .3, .06), (x + .34, y + .16, .1)], .022, IK)
    sun(33, -30, 5.4, 1); cam(.25, -4.3, 1.55, -.05, 12, 2.0, 28); shoot('backdoor')


def r_review():
    """面談室：兩張椅子、一張桌子、一張比較表。百葉窗的影子。"""
    s = reset(); sky(.07); X, Y, Z = 4.0, 5.0, 3.1
    box(0, 0, -.1, 2 * X, 12, .1, GR); box(0, Y, 0, 2 * X, .2, Z, P); box(-X, 0, 0, .2, 12, Z, P); ceiling(-X, X + 1, -6, Y, Z, 1.2)
    for i in range(27): o = box(X, 0, .5 + i * .095, .1, 11, .012, P); o.rotation_euler = (0, math.radians(-38), 0)
    box(X, 0, 0, .2, 12, .5, P); [box(X + .12, -5 + i * 2, .5, .08, .1, 2.6, IK) for i in range(6)]
    # 投影的比較表
    lit(box(0, Y - .12, 1.05, 4.3, .03, 1.75, P)); area(0, 1.2, 2.9, 1.2, .3, 40, (65, 0, 0)); text('標竿比較', 0, Y - .16, 2.55, .24, IK)
    for i, (t, a, b) in enumerate((('出勤', 2.6, .12), ('抱怨', .0, .5), ('氧氣', 2.3, 0))):
        z = 2.13 - i * .36; text(t, -1.62, Y - .16, z, .19, IK, 'serif600'); [quiet(box(-1.2 + v / 2, Y - .16, z + dz, max(v, .015), .01, .11, c)) for v, dz, c in ((a, .015, IK), (b, -.12, BR))]
    text('協理', .72, Y - .16, 1.17, .12, IK); quiet(box(.45, Y - .16, 1.12, .14, .01, .1, IK)); text('你', 1.32, Y - .16, 1.17, .12, IK); quiet(box(1.14, Y - .16, 1.12, .14, .01, .1, BR))
    box(0, 1.9, 0, 3.4, 1.0, .72, IK); box(0, 1.9, .72, 3.6, 1.15, .05, P); quiet(box(-.1, 1.65, .772, .42, .3, .004, P, 4)); quiet(box(-.1, 1.65, .777, .3, .012, .004, IK, 4)); box(.35, 1.62, .77, .02, .3, .02, BR, -20); chair(0, -.35, 180)
    sun(56, 64, 7, .8); cam(-.1, -4.1, 1.5, 0, 4, 1.45, 29); shoot('review')


# ---------- 第九章 ----------
def r_mirror():
    """正上方：十四對十四，左右一模一樣。"""
    s = reset(); sky(.5); L = 10.4; box(0, 0, -.1, 14, 14, .1, GR); box(0, 0, .7, 2.6, L, .06, P); box(0, 0, 0, 1.6, L - 1, .7, IK); C = [IK, IK, GR, IK, IK, P, IK, IK, BR, IK, GR, IK, IK, IK]; M = {c: model(suit=c, hair=IK, sit=True, h=1.72) for c in (IK, GR, P, BR)}
    for i in range(14):
        y = L / 2 - .42 - i * (L - .84) / 13
        for sd in (-1, 1):
            box(sd * 2.02, y, .42, .06, .5, .5, IK); box(sd * 1.8, y, .4, .5, .5, .06, IK); put(M[C[i]], sd * 1.78, y, 0, -90 * sd); box(sd * .82, y, .76, .34, .25, .008, P); quiet(box(sd * .82, y, .77, .2, .012, .002, IK)); quiet(box(sd * .82, y + .06, .77, .2, .012, .002, IK)); cyl(sd * .5, y - .16, .76, .042, .12, P if i != 2 else BR); box(sd * .82, y - .18, .76, .22, .02, .015, IK, 6 * sd)
    quiet(box(0, 0, .765, .02, L, .003, IK)); [cyl(0, i * 3.2, .76, .16, .05, IK) for i in (-1, 0, 1)]; [ball(.07 * math.cos(k * 2.1), i * 3.2 + .07 * math.sin(k * 2.1), .85, .07, .07, .07, BR) for i in (-1, 0, 1) for k in range(3)]
    sun(20, 0, 3.0, 1); plan(0, 0, 14, 10.9); bpy.context.scene.camera.rotation_euler = (0, 0, math.pi / 2); shoot('mirror')


def r_gmscreen():
    """牆上的總經理，和一個視窗。人像在 print_rooms 疊進去。"""
    s = reset(); sky(.02); box(0, 3, 0, 14, .2, 6, IK); box(0, 0, -.1, 14, 10, .1, IK); box(0, 2.86, 1.12, 5.5, .1, 3.5, D3); lit(box(0, 2.8, 1.24, 5.26, .01, 3.26, GR)); m = [model(suit=IK, hair=IK, sit=True, legs=False), model(suit=D3, hair=IK, sit=True, legs=False)]
    for j in range(2): [put(m[(i + j) % 2], i * .78 + j * .39, .7 - j * 1.0, -.02 - j * .14, 180, 1.06) for i in range(-4, 5)]
    area(0, 2.5, 2.9, 5, 3, 150, (90, 0, 180)); area(0, -1, 4, 6, 1, 16); cam(0, -4.6, 1.75, 0, 3, 2.35, 33); shoot('gmscreen')


def r_gmroom():
    """三年沒有人坐的椅子，背對著門。椅背上掛一張卡片。"""
    s = reset(); sky(.1); X, Y, Z = 4.3, 5.6, 3.5
    box(0, 0, -.1, 2 * X, 14, .1, IK); box(0, 1.6, 0, 5.2, 4.6, .02, BR); box(-X, 0, 0, .2, 14, Z, P); box(X, 0, 0, .2, 14, Z, P); box(0, 0, Z, 2 * X, 14, .1, P)
    box(-3.2, Y, 0, 2.2, .2, Z, P); box(3.2, Y, 0, 2.2, .2, Z, P); box(0, Y, 0, 4.4, .2, .8, P); box(0, Y, 3.0, 4.4, .2, .5, P); [box(i * 1.08, Y, .8, .06, .12, 2.2, IK) for i in range(-2, 3)]; box(0, Y, 1.9, 4.4, .08, .05, IK)
    r = random.Random(6); [box(-14 + i * 1.9, 26 + r.random() * 5, -8, 1.5 + r.random(), 2, 8.6 + r.random() * 3.4, GR) for i in range(16)]
    box(-3.15, Y - .14, 1.35, 1.1, .05, 1.5, IK); quiet(box(-3.15, Y - .18, 1.42, .98, .01, 1.36, P)); [text(q, -3.38 + (i % 2) * .46, Y - .2, 2.42 - (i // 2) * .62, .42, IK) for i, q in enumerate('以和為貴')]
    [box(3.2, Y - .3, .1 + i * .52, 1.5, .4, .04, IK) for i in range(6)]; [box(2.56 + i * .16, Y - .34, .14 + j * .52, .13, .26, .26 + r.random() * .14, [IK, GR, P, BR, GR][r.randrange(5)]) for i in range(9) for j in range(5) if r.random() < .86]
    # 桌子在椅子後面，卡片掛在椅背
    box(0, 2.5, 0, 3.8, 1.3, .76, IK); box(0, 2.5, .76, 4.0, 1.45, .07, GR); box(-1.15, 2.4, .83, .72, .48, .02, IK, 12); o = box(-1.1, 2.66, .85, .72, .02, .46, IK, 12); lit(box(-1.105, 2.642, .88, .64, .01, .38, P, 12))
    for i in range(12): box(.85 + (i % 4) * .22, 2.2 + (i // 4) * .2, .83, .19, .13, .03 + (i % 3) * .012, BR, 3)
    cyl(1.75, 2.75, .83, .05, .22, IK); tube([(1.75, 2.75, 1.05), (1.8, 2.7, 1.25)], .012, IK, False); cyl(.35, 2.3, .83, .055, .1, P)
    x, y = 0, 1.15; box(x, y, .42, .86, .8, .16, IK, bev=.05); box(x, y - .36, .55, .88, .16, 1.18, IK, bev=.07); [box(x + i * .5, y, .62, .12, .7, .1, IK, bev=.03) for i in (-1, 1)]; cyl(x, y, .08, .05, .36, GR); [box(x + .24 * math.cos(i * 1.257), y + .24 * math.sin(i * 1.257), .02, .48, .07, .06, GR, math.degrees(i * 1.257)) for i in range(5)]
    [quiet(ball(x + (i % 3 - 1) * .24, y - .445, 1.02 + (i // 3) * .26 + 0, .016, .01, .016, GR)) for i in range(6)]
    box(x, y - .47, .78, .42, .012, .5, P); quiet(box(x, y - .48, 1.18, .24, .004, .03, BR)); [quiet(box(x, y - .48, 1.08 - i * .06, .28 - (i == 3) * .1, .004, .012, IK)) for i in range(4)]; tube([(x - .14, y - .47, 1.28), (x, y - .4, 1.74), (x + .14, y - .47, 1.28)], .008, P, False)
    sun(66, 172, 6, 1); area(0, -3, 3.2, 4, 2, 90, (35, 0, 0)); cam(.05, -3.6, 1.62, 0, 4, 1.32, 29); shoot('gmroom')


r_camp_ = r_camp; r_camp = camp_day


# ---------- 上線 ----------
def hall(night=False, z=6.0):
    s = reset(); W0 = IK if night else P; sky(.03 if night else .16); box(0, 4, -.1, 20, 30, .1, IK if night else GR); box(0, 13, 0, 20, .2, z, W0); box(-8, 4, 0, .2, 30, z, W0); box(8, 4, 0, .2, 30, z, W0); box(0, 4, z, 20, 30, .1, W0); return s
def backs(y, n, w, m, r, z=0, rows=1, dy=.8, sit=False):
    for j in range(rows): [put(m[r.randrange(len(m))], (i - (n - 1) / 2) * w + r.random() * .2 + (j % 2) * w / 2, y - j * dy + r.random() * .15, z, 180 + r.random() * 16 - 8) for i in range(n)]
def launch1():
    s = hall(True); r = random.Random(3); lit(box(0, 11.0, 1.15, 9.6, .1, 4.4, P)); box(0, 11.1, 1.0, 9.9, .1, 4.7, D3)
    lit(text('提醒您', 0, 10.9, 4.6, 1.2, BR)); lit(text('那件事', 0, 10.9, 3.45, .9, IK))
    for i in range(14): x, z = (i % 7 - 3) * 1.28, 2.35 - (i // 7) * .68; lit(box(x, 10.93, z - .24, 1.12, .02, .5, [GR, P, GR][i % 3])); [lit(box(x + a, 10.92, z + b, c, .02, d, IK)) for a, b, c, d in ((0, .25, 1.12, .025), (0, -.25, 1.12, .025), (-.555, -.25, .025, .52), (.555, -.25, .025, .52))]; lit(text('其他', x, 10.88, z, .3, IK))
    lit(cyl(4.75, 10.9, 5.35, .46, .05, BR, rot=(math.pi / 2, 0, 0))); lit(text('312', 4.75, 10.8, 5.37, .3, P, 'sans700'))
    m = cast(8, 4, sit=False); backs(5.6, 15, .72, m, r, 0, 4, 1.0); area(0, 9.5, 3, 9, 4, 700, (90, 0, 180)); area(0, 10, 3, 9, 4, 160, (90, 0, 0)); cam(0, -3.4, 1.95, 0, 11, 3.05, 36); shoot('launch1')
def launch2():
    s = hall(z=5.4); r = random.Random(3); Y = 8.0
    box(0, Y + 1, 0, 4.2, 2.4, 4.7, P); [box(i * 2.0, Y - .22, 0, .16, .06, 4.7, GR) for i in (-1, 1)]; [quiet(box(i * 1.3, Y - .22, .1, .012, .01, 4.5, GR)) for i in (-1, 0, 1)]; box(0, Y - .22, 3.2, 4.2, .05, .16, GR)
    for i in range(14): x, z = (i % 7 - 3) * .46, 4.25 - (i // 7) * .5; cyl(x, Y - .24, z, .15, .08, [BR, GR, IK, P][i * 3 % 4], rot=(math.pi / 2, 0, 0))
    text('請投入', 0, Y - .27, 2.85, .5, IK); box(0, Y - .26, 2.2, 1.7, .1, .28, IK); quiet(box(0, Y - .33, 2.32, 1.4, .02, .03, P)); box(0, Y - .26, 1.1, 1.9, .05, .72, IK); text('收到。', .06, Y - .31, 1.46, .52, P); ball(-1.55, Y - .3, 1.5, .14, .08, .14, BR)
    tube([(2.12, Y + .3, 2.2), (2.5, Y - .1, 2.2), (2.62, Y - .3, 3.1)], .055, IK, False); ball(2.62, Y - .3, 3.2, .17, .17, .17, BR)
    for q, c in (([(-1.4, Y + 1, 4.5), (-1.4, Y + 1, 5.0), (-3.6, Y + .6, 5.0), (-3.6, Y + .6, 6)], IK), ([(1.3, Y + 1, 4.5), (1.3, Y + 1, 6)], BR), ([(-2.1, Y + 1, 1.4), (-4.6, Y + 1, 1.4), (-4.6, Y + 1, 3.4), (-9, Y + 1, 3.4)], GR), ([(2.1, Y + 1.4, 3.9), (4.4, Y + 1.4, 3.9), (4.4, Y + 1.4, 1.0), (9, Y + 1.4, 1.0)], IK), ([(2.1, Y + .6, .9), (3.5, Y - .4, .9), (3.5, Y - .4, .3), (3.5, -6, .3)], BR), ([(-2.1, Y + .6, 2.6), (-6.2, Y + .6, 2.6), (-6.2, Y + .6, 6)], P)):
        tube(q, .24, c, False); [ball(*v, .27, .27, .27, c) for v in q[1:-1]]
    for x, y, z in ((-4.4, 6.9, .3), (4.6, 7.4, 4.6), (-6.0, 7, 4.9)): [ball(x + r.random() * 1.1, y, z + r.random() * .6, .42, .3, .32, P) for _ in range(5)]
    m = cast(8, 6); [put(m[i % 8], *q, 0, a) for i, (q, a) in enumerate([((-5.2, 5.6), 205), ((-4.3, 5.0), 200), ((-3.3, 5.7), 190), ((4.6, 5.4), 160), ((5.5, 6.0), 150), ((6.3, 5.2), 158), ((-6.3, 5.0), 210), ((1.32, 6.2), 172)])]
    area(0, 2, 5.2, 10, 8, 700); cam(0, -3.6, 1.8, 0, 8, 2.6, 30); shoot('launch2')
def launch3():
    s = hall(True, 7); r = random.Random(3); Y = 9
    box(0, Y + 1.6, 0, 11, 4, 1.05, D2); box(0, Y - .42, .95, 11.2, .1, .12, P); box(0, Y + 3.4, 1, 11, .1, 5.5, D3)
    for sd in (-1, 1): [cyl(sd * (4.3 + i * .32), Y - .1 + (i % 2) * .12, 1.05, .2, 5, BR, n=12) for i in range(5)]
    [cyl(-5.6 + i * .34, Y - .3 + (i % 2) * .1, 4.9 - .35 * abs(math.sin(i * .57)), .2, 2, BR, n=12) for i in range(34)]
    lit(box(0, Y + .4, 3.35, 6.8, .06, 1.0, P)); lit(text('那個案子　慶祝活動', 0, Y + .33, 3.85, .68, IK)); lit(text('第一期・共四期', 0, Y + .33, 2.96, .34, P))
    cyl(0, Y + .3, 1.05, .26, .04, IK); tube([(0, Y + .3, 1.05), (0, Y + .3, 2.3)], .025, P, False); ball(0, Y + .27, 2.36, .07, .07, .1, P)
    for x, z, c in ((-3.5, 2.9, BR), (-3.1, 3.3, P), (3.2, 3.2, P), (3.6, 2.8, GR)): ball(x, Y, z, .28, .28, .34, c); tube([(x, Y, z - .34), (x + .06, Y, z - 1.0), (x - .03, Y, 1.1)], .009, P)
    for i in range(130): o = box(-5 + r.random() * 10, Y - 5 + r.random() * 5.5, 1.2 + r.random() * 4, .16, .01, .07, [BR, P, GR][i % 3]); o.rotation_euler = (r.random() * 3, r.random() * 3, r.random() * 3)
    m = cast(9, 8, sit=True, legs=False)
    for j in range(7): backs(6.4 - j * 1.15, 13, .82, m, r, -.02)
    area(0, Y - .5, 6.2, 3, 1, 420, (12, 0, 0)); area(0, 2, 6.5, 12, 10, 330); cam(0, -3.6, 2.7, 0, 9, 2.35, 31); shoot('launch3')
def launch0():
    """它身上的東西開始掉下來，中間露出一個小小的亮點。"""
    s = reset(); sky(.012); box(0, 6, -.1, 40, 40, .1, IK); box(0, 20, 0, 40, .2, 20, IK); r = random.Random(41); cz = 1.25
    lit(box(0, 8, cz - .4, .5, .4, .8, P)); area(0, 7.4, cz, .8, .8, 130, (90, 0, 0)); area(0, 8, cz + 1.0, 1.4, 1.4, 260, (180, 0, 0)); area(0, 8, cz, 1.2, 1.2, 120, (90, 0, 90)); area(0, 8, cz, 1.2, 1.2, 120, (90, 0, -90)); area(0, 4.5, 6, 6, 3, 240, (-20, 0, 0))
    for i in range(120):
        a, d = r.random() * 6.283, 1.6 + r.random() ** .7 * 6.4; x, z = d * math.cos(a), cz + d * abs(math.sin(a)) * .95; y = 8 + r.random() * 5 - 3; c = [P, GR, BR, D2, P, GR][i % 6]; k = i % 5; rot = (r.random() * 6, r.random() * 6, r.random() * 6)
        if k == 0: o = box(x, y, z, .9, .06, .6, c)
        elif k == 1: o = cyl(x, y, z, .15, 1.2, c)
        elif k == 2: o = box(x, y, z, .5, .5, .45, c)
        elif k == 3: o = cyl(x, y, z, .3, .06, c)
        else: o = box(x, y, z, 1.3, .1, .1, c)
        o.rotation_euler = rot
    for i in range(80): a = r.random() * 6.283; d = 1.5 + r.random() * 3.6; o = box(d * math.cos(a), 8 + d * math.sin(a) * .7, r.random() * .5, .7, .1 + r.random() * .4, .1 + r.random() * .4, [P, GR, D2, BR][i % 4]); o.rotation_euler = (r.random(), r.random(), r.random() * 6)
    m = [model(suit=IK, hair=IK), model(suit=D3, hair=IK)]; [put(m[i % 2], -5.2 + i * .95 + r.random() * .2, 1.4 + r.random() * .5, 0, 180) for i in range(12) if i not in (5, 6)]
    cam(0, -3.2, 1.75, 0, 8, 3.0, 29); shoot('launch0')


# ---------- 變小以後 ----------
def dark(n, w=9):
    s = reset(); sky(.01); box(0, 6, -.1, 40, 40, .1, IK); box(0, 22, 0, 40, .2, 16, IK); return s
def pool(x, y, rx, ry, c=GR): pool.k = getattr(pool, 'k', 0) + .001; o = quiet(cyl(x, y, -.004 + pool.k, 1, .008, c, n=64)); o.scale = (rx, ry, 1); return o
def queue(m, r, x0, y0, n, dx, dy, rz): [put(m[r.randrange(len(m))], x0 + i * dx + r.random() * .14, y0 + i * dy, 0, rz + r.random() * 14 - 7) for i in range(n)]
def small1():
    s = dark(1); r = random.Random(5); pool(0, 5, 3.0, 2.3); cyl(0, 5, 0, .3, .05, IK); cyl(0, 5, .05, .04, .8, P); box(0, 5, .85, .5, .34, .05, P); box(0, 4.98, .9, .62, .05, 1.2, IK, bev=.04); lit(box(0, 4.945, .98, .54, .01, 1.02, P)); lit(text('今天這樣', 0, 4.92, 1.56, .105, IK)); lit(text('就可以了。', .02, 4.92, 1.4, .105, IK))
    m = cast(8, 12); person(1.15, 4.6, 0, 112, BR, GR, h=1.56, skirt=True); queue(m, r, 2.5, 5.5, 9, .72, .62, 118); area(0, 4.6, 6, 1.4, 1.4, 420); area(4, 5, 5, 6, 3, 120)
    cam(.55, -1.7, 1.55, .45, 6, 1.42, 40); shoot('small1')
def small2():
    s = dark(2); r = random.Random(5); pool(0, 5, 3.0, 2.3); box(0, 5, 0, .92, .7, 1.02, P, bev=.02); [tube([(-.4 + i * .2, 4.64, .06), (-.36 + i * .2, 4.64, .5), (-.42 + i * .2, 4.64, .98)], .008, GR, q=1) for i in range(5)]; box(0, 5, 1.02, 1.02, .8, .07, GR, bev=.01); box(0, 5, 1.09, .62, .1, .006, IK); o = box(.05, 5, 1.05, .42, .008, .5, P); o.rotation_euler = (0, math.radians(7), 0); quiet(box(.06, 4.985, 1.4, .28, .004, .02, BR)); quiet(box(.06, 4.985, 1.32, .28, .004, .014, IK))
    text('收到了，', 0, 4.63, .68, .155, IK); text('謝謝你。', 0, 4.63, .45, .155, IK)
    m = cast(8, 12); person(1.15, 4.6, 0, 112, BR, GR, h=1.56, skirt=True); queue(m, r, 2.5, 5.5, 9, .72, .62, 118); area(0, 4.6, 6, 1.4, 1.4, 420); area(4, 5, 5, 6, 3, 120)
    cam(.55, -1.7, 1.6, .45, 6, 1.2, 40); shoot('small2')
def small3():
    """椅子排一圈，就都一樣高了。"""
    s = dark(3); r = random.Random(2); pool(0, 0, 5.4, 5.4, D2); pool(0, 0, 3.4, 3.4, GR); m = cast(8, 14, sit=True); n = 16; st = seat_model(P)
    for i in range(n):
        a = 360 / n * i; x, y = 2.9 * math.sin(math.radians(a)), 2.9 * math.cos(math.radians(a)); put(st, x, y, 0, -a)
        if i not in (3, 8, 9, 13): put(m[i % 8], x, y, 0, -a)
    for i in range(26): a = 360 / 26 * i; put(st, 4.6 * math.sin(math.radians(a)), 4.6 * math.cos(math.radians(a)), 0, -a)
    area(0, 0, 9, 3, 3, 3200); cam(0, -7.6, 6.6, 0, .25, 0, 33); shoot('small3')


# ---------- 結局 ----------
def r_hillside():
    s = reset(); sky(.35); r = random.Random(7); N, M = 60, 40
    hgt = lambda x, y: .35 * math.sin(x * .32 + 1) + .3 * math.sin(y * .4 + x * .1) - max(0, y - 9) * .55 + (0 if y > 2 else 0)
    V = [(-24 + i * .8, -8 + j * .8, hgt(-24 + i * .8, -8 + j * .8)) for j in range(M) for i in range(N)]; o = mesh(V, [(j * N + i, j * N + i + 1, (j + 1) * N + i + 1, (j + 1) * N + i) for j in range(M - 1) for i in range(N - 1)], P)
    def ridge(y, base, amp, sd, c, k=26): R_ = random.Random(sd); xs = [-90 + i * 180 / k for i in range(k + 1)]; h = [base + amp * (.4 + .6 * abs(math.sin(i * .47 + sd))) * (.7 + R_.random() * .5) for i in range(k + 1)]; mesh([(x, y, -30) for x in xs] + [(x, y, q) for x, q in zip(xs, h)], [(i, i + 1, i + 2 + k, i + 1 + k) for i in range(k)], c)
    ridge(40, -5, 6, 1, D2); ridge(66, -4, 13, 4, GR); ridge(110, -2, 30, 2, (.55, 0, 0))
    # 咖啡樹一排一排
    for j in range(5):
        for i in range(-8, 9):
            x, y = i * 1.35 + j * .3, 4.2 + j * 1.25
            if abs(x + 1.2) < 1.9 and j < 1: continue
            z = hgt(x, y); [ball(x + r.random() * .4 - .2, y + r.random() * .3, z + .3 + k * .26, .4 - k * .09, .4 - k * .09, .24, IK if (i + j + k) % 3 else D2) for k in range(3)]; [quiet(ball(x + r.random() * .7 - .35, y - .38, z + .25 + r.random() * .6, .055, .03, .055, BR)) for _ in range(4)]
    # 大樹
    x, y = -3.5, 1.8; tube([(x, y, -.3), (x + .12, y, 1.4), (x - .1, y, 2.6), (x + .2, y, 3.6)], .2, IK); tube([(x, y, 2.2), (x + .8, y - .2, 3.1), (x + 1.4, y - .3, 3.5)], .09, IK); [ball(x + .3 + math.cos(i * 2.4) * (.3 + (i % 7) * .33), y + math.sin(i * 2.4) * 1.0, 4.0 + math.sin(i * 1.7) * .75 + (i % 3) * .2, .5 + (i % 3) * .1, .5, .34, [IK, D2, IK, D3, IK][i % 5]) for i in range(46)]
    # 棋桌、兩個老先生、電話
    zt = hgt(-2.0, 1.2); cyl(-2.0, 1.2, zt, .3, .62, GR, .24); cyl(-2.0, 1.2, zt + .62, .62, .07, P, n=40); quiet(box(-2.0, 1.2, zt + .69, .62, .62, .004, GR, 20)); [cyl(-2.0 + (i % 4 - 1.5) * .15, 1.2 + (i // 4 - 1) * .17, zt + .695, .045, .035, BR if i % 2 else IK) for i in range(11)]; box(-1.6, .9, zt + .69, .12, .2, .03, IK, 25)
    cyl(-3.05, 1.3, zt, .22, .42, IK); person(-3.05, 1.3, zt - .02, 82, P, GR, sit=True, h=1.62); cyl(-.95, 1.25, zt, .22, .42, IK); person(-.95, 1.25, zt - .02, -84, BR, GR, sit=True, h=1.58); 
    sun(48, -38, 4.6, 1); cam(.2, -5.2, 2.1, -.2, 6, 1.9, 29); shoot('hillside')


def r_e_tree():
    """新任總經理就職照。樹在 print_rooms 疊進去。"""
    s = reset(); sky(.12); Y = 4; box(0, 0, -.1, 12, 12, .1, IK); box(0, Y, 0, 12, .2, 6, P); [box(i * 1.5 + .75, Y - .13, 0, .05, .06, 6, GR) for i in range(-5, 5)]; box(0, Y - .12, 0, 12, .06, .16, IK)
    [mesh([(0, Y - .12, 2.35), (9 * math.cos(math.radians(a)), Y - .12, 2.35 + 9 * math.sin(math.radians(a))), (9 * math.cos(math.radians(a + 7)), Y - .12, 2.35 + 9 * math.sin(math.radians(a + 7)))], [(0, 1, 2)], (.6, 0, 0), 1) for a in range(-4, 184, 15)]
    for sd in (-1, 1): [cyl(sd * (2.95 + i * .2), 3.4 + (i % 2) * .08, 0, .14, 5, BR, n=12) for i in range(9)]
    box(0, 2.6, .7, 1.7, .2, 1.75, IK, bev=.1); [quiet(ball((i % 4 - 1.5) * .36, 2.47, 1.25 + (i // 4) * .36, .025, .01, .025, GR)) for i in range(12)]
    box(0, 1.2, 0, 4.4, 1.3, .8, IK); box(0, 1.2, .8, 4.7, 1.5, .08, GR); box(0, .62, .88, 1.5, .1, .32, IK); lit(box(0, .56, .9, 1.42, .01, .28, P)); lit(text('總經理　陳', 0, .54, 1.04, .185, IK))
    [box(-1.65, 1.0, .88 + i * .055, .56, .42, .05, [P, GR, P, BR][i % 4], i * 7 - 10) for i in range(6)]; box(1.55, 1.05, .88, .7, .5, .015, P, -8); quiet(box(1.55, 1.05, .897, .4, .02, .003, IK, -8)); [cyl(2.05, 1.3, .88, .05, .02, IK), tube([(2.05, 1.3, .9), (2.0, 1.28, 1.2)], .012, IK, False)]
    area(0, -1.5, 4.4, 4, 2, 260, (45, 0, 0)); cam(0, -4.4, 1.7, 0, 3, 1.62, 38); shoot('e_tree')


def r_gate():
    """五點。閘門全開，太陽一路照到登記簿上。"""
    s = reset(); sky(.2); X = 4.6; box(0, 4, -.1, 2 * X, 22, .1, P); box(0, 30, -.16, 60, 40, .1, P); [quiet(box(0, -5 + i * 1.3, 0, 2 * X, .012, .003, GR)) for i in range(16)]
    box(-X, 4, 0, .2, 22, 4.4, GR); box(X, 4, 0, .2, 22, 4.4, GR); box(0, 4, 4.4, 2 * X, 22, .1, D2); box(0, 14.6, 3.5, 2 * X, .3, .9, IK); text('大概可以股份有限公司', 0, 14.4, 3.95, .52, P); [box(i * 2.6, 14.6, 0, .1, .16, 3.5, IK) for i in (-1.5, -.5, .5, 1.5)]
    for i in range(6): x = -3.6 + i * 1.44; box(x, 8.4, 0, .28, 1.9, 1.04, IK, bev=.03); lit(box(x, 7.42, .84, .15, .02, .11, P)); box(x, 9.38, .3, .2, .03, .6, P)
    r = random.Random(3); [box(-26 + i * 3.6, 40 + r.random() * 8, 0, 2.9, 3, .8 + r.random() * 2.4, [GR, D2, GR][i % 3]) for i in range(16)]; quiet(cyl(-2.6, 140, 5.2, 4.4, .1, P, rot=(math.pi / 2, 0, 0), n=64)).pass_index = 2
    # 登記簿
    box(0, -1.05, 0, 3.4, 1.2, 1.0, IK); box(0, -1.05, 1.0, 3.6, 1.35, .05, D2)
    for sd in (-1, 1): o = box(sd * .47, -1.1, 1.05, .92, .72, .035, P); o.rotation_euler = (0, math.radians(-sd * 2), 0); [quiet(box(sd * .47, -1.38 + i * .1, 1.105 + 0, .78, .006, .002, IK)) for i in range(6)]; quiet(box(sd * .47 + .2, -1.12, 1.105, .006, .58, .002, BR))
    text('出', .8, -1.08, 1.112, .15, BR, rot=(0, 0, 0)); text('出', .8, -1.28, 1.112, .15, BR, rot=(0, 0, 0)); tube([(1.15, -1.35, 1.08), (1.42, -.95, 1.09)], .018, BR, False)
    sun(77, 176, 6.5, .8); area(0, 1.5, 4.2, 6, 5, 330); cam(.15, -3.7, 2.15, 0, 9, 1.75, 30); shoot('gate')


def r_e_ontime():
    """六點零幾分。四十八個人從同一扇門走出來，往四面八方回家。"""
    s = reset(); sky(.3); r = random.Random(16); box(0, 0, -.1, 60, 60, .1, P); [quiet(box(-15 + i * 1.5, 0, 0, .012, 60, .002, GR)) for i in range(21)]; [quiet(box(0, -15 + i * 1.5, 0, 60, .012, .002, GR)) for i in range(24)]
    box(0, 13.5, 0, 26, 8, 9, GR); box(0, 9.46, 0, 4.4, .12, 2.9, IK); [box(i * 1.05, 9.38, .1, .92, .03, 2.7, P if abs(i) < 1.2 else D2) for i in (-1.5, -.5, .5, 1.5)]; box(0, 9.3, 3.15, 7.4, .4, .75, BR); text('大概可以股份有限公司', 0, 9.08, 3.53, .5, P); box(0, 8.9, 2.95, 5.2, 1.2, .1, IK)
    box(4.4, 9.36, 1.15, 1.0, .06, 1.2, P); clock(4.4, 9.3, 1.78, .42, 6, 0)
    m = cast(9, 21); k = 0
    for ring, (d, n) in enumerate(((1.7, 5), (3.6, 9), (5.9, 11), (8.6, 12), (11.8, 11))):
        for i in range(n): a = math.radians(-168 + 156 * (i + .5) / n + r.random() * 8 - 4); x, y = d * math.cos(a) * 1.15, 9.0 + d * math.sin(a); o = put(m[r.randrange(9)], x + r.random() * .5, y + r.random() * .5, 0, math.degrees(a) + 90); k += 1
    [box(-12.6 + i * 25.2, -1, 0, .5, .5, .1, IK) for i in (0, 1)]
    sun(64, 82, 5, .8); cam(0, -11.5, 11.0, 0, 3.2, .4, 33); shoot('e_ontime')


def r_lobbynight():
    """下班以後的大廳。七八個人靠著牆坐在地板上。"""
    s = reset(); sky(.02); X, Z = 7, 4.6; box(0, 4, -.1, 2 * X, 22, .1, IK); box(0, 12, 0, 2 * X, .15, .3, IK); [box(-X + i * 2, 12, 0, .1, .2, Z, IK) for i in range(8)]; box(0, 12, 3.4, 2 * X, .2, 1.4, IK); box(0, 4, Z, 2 * X, 22, .1, IK); box(-5.45, 4, 0, .2, 22, Z, D3); box(X, 4, 0, .2, 22, Z, IK); r = random.Random(9)
    for i in range(18):
        x, w, h = -17 + i * 2.0, 1.6 + r.random(), 1.4 + r.random() * 5; box(x, 28 + r.random() * 5, -2, w, 1, h + 2, D3)
        for j in range(12): (lit(box(x - w / 2 + .2 + r.random() * (w - .4), 27.4, .2 + r.random() * h * .95, .2, .02, .15, P)) if r.random() < .7 else 0)
    box(0, 44, -4, 90, .1, 22, IK); text('大概可以股份有限公司', .6, 11.4, 3.85, .55, GR)
    # 靠牆坐著（左牆），看著右邊那一點光
    for i, (c, h) in enumerate([(P, 1.66), (BR, 1.7), (GR, 1.62), (P, 1.58), (BR, 1.72), (P, 1.6), (GR, 1.64)]): person(-4.9, 3.0 + i * 1.02, -.42, 90, c, IK, sit=True, h=h)
    person(-4.6, 10.5, 0, 90, GR, D3, h=1.8); box(-4.3, 10.4, .85, .03, .03, .9, P)
    lit(box(2.0, 6.6, 0, .55, .5, .95, P)); area(1.6, 6.6, .7, .9, .9, 210, (90, 0, 90)); area(2.6, 7.2, 1.2, 1.2, 1.2, 45, (180, 0, 0)); area(2.6, 6.8, .7, .8, .8, 40, (90, 0, 0)); lit(pool(2.0, 6.6, 2.4, 2.1, D2)); lit(pool(2.0, 6.6, 1.3, 1.1, GR))
    cam(1.6, -1.2, 1.7, -1.1, 8, 1.2, 29); shoot('lobbynight')


def r_e_real():
    """關掉大廳的燈，只留它的那一盞。牆上有人用鉛筆寫了兩個小字。"""
    s = reset(); sky(.008); box(0, 2, -.1, 20, 20, .1, D3); box(0, 6, 0, 20, .2, 8, D3); mesh([(-3.3, 5.88, 1.75), (3.3, 5.88, 1.75), (3.3, 5.88, 2.3), (-3.3, 5.88, 2.3)], [(0, 1, 2, 3)], P).pass_index = 2; lit(text('完成。', 2.5, 5.84, 2.02, .36, IK, 'serif400'))
    lit(box(0, 3.0, 0, .62, .55, .82, P)); pool(0, 2.6, 3.4, 2.7, D2); lit(pool(0, 2.6, 2.1, 1.7, GR)); lit(pool(0, 2.7, 1.1, .85, P)); area(0, 3.4, .9, .8, .8, 70, (90, 0, 0)); area(0, 3.4, 1.0, 1, 1, 70, (125, 0, 180)); area(0, 2.5, .6, .8, .8, 60, (90, 0, 180)); area(0, 3, .6, .6, .6, 40, (90, 0, 90)); area(0, 3, .6, .6, .6, 40, (90, 0, -90))
    for i, (a, c, d) in enumerate([(-158, IK, 2.3), (-131, BR, 2.55), (-106, GR, 2.7), (-79, P, 2.7), (-52, IK, 2.6), (-26, GR, 2.35), (-3, IK, 2.3), (182, BR, 2.35)]):
        x, y = d * 1.12 * math.cos(math.radians(a)), 2.9 + d * math.sin(math.radians(a)); person(x, y, -.42, a - 90 + 0, c, IK if i % 3 else D3, sit=True, h=1.6 + (i % 3) * .06)
    cam(0, -4.3, 2.6, 0, 4, .85, 34); shoot('e_real')


def r_e_mail():
    """四十七台電腦，同時叮了一聲。"""
    s = reset(); sky(.03); box(0, 8, -.1, 60, 30, .1, IK); box(0, 20, 0, 60, .2, 4, IK); ceiling(-18, 18, -5, 20, 3.4, 1.2, IK); r = random.Random(6); m = [model(suit=c, hair=IK, sit=True, legs=False, h=1.7) for c in (GR, D2, BR, P)]
    for j in range(7):
        for i in range(-5, 6):
            x, y = i * 1.55 + (j % 2) * .4, 5.2 + j * 2.0; box(x, y + .1, .7, 1.4, .7, .04, D3); box(x, y, .8, .8, .05, .5, IK); lit(box(x, y - .035, .83, .74, .01, .44, P)); lit(box(x, y - .045, 1.17, .74, .01, .08, BR)); [lit(box(x - .06, y - .045, 1.08 - k * .07, .5, .01, .022, GR)) for k in range(4)]; put(m[(i * 3 + j) % 4], x + .02, y + .85, 0, r.random() * 20 - 10); area(x, y + .3, 1.15, .6, .4, 5, (100, 0, 0)) if j < 3 else 0
    # 自己的螢幕
    box(0, .75, .62, 4.4, 1.0, .05, D3); box(0, .9, .78, 2.62, .07, 1.62, IK, bev=.03); box(0, .95, .62, .3, .1, .2, IK); lit(box(0, .85, .88, 2.46, .01, 1.42, P)); lit(box(0, .84, 2.12, 2.46, .01, .18, BR)); lit(text('離職', -1.02, .83, 2.205, .115, P)); lit(text('收件人：', -.87, .83, 1.98, .1, IK, 'serif600')); lit(box(.05, .835, 1.91, 1.12, .01, .145, GR)); lit(text('全公司（1,204）', .05, .825, 1.98, .1, IK, 'serif900'))
    lit(box(0, .84, 1.85, 2.2, .01, .008, IK)); [lit(box(-1.07 + w / 2, .84, 1.74 - i * .085, w, .01, .02, GR)) for i, w in enumerate((1.7, 1.5, 1.8, 1.2, 1.55, .9))]; lit(box(.62, .84, .97, 1.0, .01, .28, BR)); lit(text('全部回覆', .62, .83, 1.11, .16, P)); lit(mesh([(.98, .8, 1.06), (.98, .8, .84), (1.03, .8, .885), (1.075, .8, .79), (1.115, .8, .81), (1.07, .8, .9), (1.14, .8, .905)], [(0, 1, 2, 3, 4, 5, 6)], IK))
    box(-1.65, .55, .67, .3, .3, .02, BR, 9); cyl(1.75, .6, .67, .09, .16, P)
    area(0, 12, 3.2, 12, 14, 110); cam(0, -3.7, 2.55, 0, 6, 1.25, 33); shoot('e_mail')


r_launch0, r_launch1, r_launch2, r_launch3, r_small1, r_small2, r_small3 = launch0, launch1, launch2, launch3, small1, small2, small3


if __name__ == '__main__':
    import time
    for n in sys.argv[1:]: t = time.time(); globals()['r_' + n](); print('##', n, round(time.time() - t), 's', flush=True)
