"""用 SDF 捏人頭、上半身，再交給 Blender 打光。單位：1 = 10 公分；臉朝 -Y，下巴在 z=0，頭頂約 z=2.2。
head(P) 的 P 是一個人的骨架和表情參數；body(P) 是衣服。每個人長得不一樣靠 P，不靠換髮型。"""
import numpy as np, bpy
from skimage import measure
V = lambda *a: np.array(a, dtype=np.float32)

def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
class F:
    """一團空間取樣點，往上面加減形狀。"""
    def __init__(s, X, Y, Z): s.X, s.Y, s.Z = X, Y, Z; s.d = np.full(X.shape, 9., np.float32)
    def ell(s, c, r, rot=0):
        x, y, z = s.X - c[0], s.Y - c[1], s.Z - c[2]
        if rot: ca, sa = np.cos(rot), np.sin(rot); x, z = x * ca + z * sa, -x * sa + z * ca
        k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2) + 1e-6; k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2) + 1e-6
        return k0 * (k0 - 1) / k1
    def cap(s, a, b, ra, rb=None):
        rb = ra if rb is None else rb; ab = [b[i] - a[i] for i in range(3)]; L = sum(q * q for q in ab) + 1e-9
        t = np.clip(((s.X - a[0]) * ab[0] + (s.Y - a[1]) * ab[1] + (s.Z - a[2]) * ab[2]) / L, 0, 1)
        return np.sqrt((s.X - a[0] - t * ab[0]) ** 2 + (s.Y - a[1] - t * ab[1]) ** 2 + (s.Z - a[2] - t * ab[2]) ** 2) - (ra + (rb - ra) * t)
    def poly(s, pts, rs, k=.02):
        d = None
        for i in range(len(pts) - 1):
            e = s.cap(pts[i], pts[i + 1], rs[i], rs[i + 1]); d = e if d is None else smin(d, e, k)
        return d
    def blur(s, sig):
        if s.d.ndim == 3:
            from scipy.ndimage import gaussian_filter
            s.d = gaussian_filter(s.d, sig, mode='nearest')
    def add(s, d, k=.1): s.d = smin(s.d, d, k)
    def cut(s, d, k=.05): s.d = smax(s.d, -d, k)

D = dict(w=1., jaw=.5, jawz=.42, chin=.24, chinf=0., cheek=.18, brow=.1, nose=1., nosew=1., bridge=0., gaunt=0., fat=0., old=0., lip=1., neck=.4, ear=1., male=1., socket=1., brown=0., lidw=1., double=0.,
         open=1., browin=0., browout=0., corner=0., part=0., smilew=0., gaze=(0, 0), headtilt=0, yaw=0, pitch=0)

def headf(f, P):
    p = {**D, **P}; w = p['w']
    f.add(f.ell((0, .16, 1.36), (.755 * w, .95, .84)), .1); f.add(f.ell((0, -.22, .82), (.60 * w, .62, .80)), .12)
    for s in (-1, 1):
        f.add(f.ell((s * p['jaw'] * w, .02, p['jawz']), (.17, .34, .27)), .30); f.add(f.ell((s * .455 * w, -.52, .90), (.19, .17, .13)), .16)
        if p['fat']: f.add(f.ell((s * .36 * w, -.40, .48), (.30, .26, .30)), .28 * p['fat']); f.add(f.ell((s * .40 * w, -.44, .68), (.24, .22, .26)), .30 * p['fat'])
        f.add(f.ell((s * .60 * w, -.12, 1.32), (.12, .4, .34)), .2)
    f.add(f.ell((0, -.62 - p['chinf'], .12), (p['chin'], .2, .17)), .2)
    f.add(f.cap((-.36 * w, -.70, 1.33 + .02 * p['browin']), (.36 * w, -.70, 1.33), p['brow']), .1)
    f.add(f.ell((0, -.62, .50), (.33, .24, .27)), .14)      # 嘴的那一塊
    if p['double']: f.add(f.ell((0, -.32, .0), (.42, .36, .17)), .2)
    # 眼窩、太陽穴、凹臉頰
    for s in (-1, 1):
        f.cut(f.ell((s * .30 * w, -.95 - .04 * (1 - p['socket']), 1.15), (.22, .17, .12)), .10 * p['socket'] + .02)
        if p['gaunt']: f.cut(f.ell((s * .60 * w, -.62, .58), (.17, .3, .26)), .20 * p['gaunt'] + .01)
    f.blur(2.6)
    # 鼻子
    n, nw = p['nose'], p['nosew']
    f.add(f.poly([(0, -.74, 1.26), (0, -.84 - .05 * n + p['bridge'], 1.05), (0, -.95 - .07 * n, .82)], [.055 * nw, .065 * nw, .10 * nw]), .07)
    for s in (-1, 1): f.add(f.ell((s * .105 * nw, -.87, .765), (.075, .10, .07)), .035)
    for s in (-1, 1): f.cut(f.ell((s * .06 * nw, -.955, .70), (.032, .055, .035)), .02)
    # 眼皮：一層蓋在眼球外面的殼，挖一道縫
    for s in (-1, 1):
        ex, ez = s * .30 * w, 1.135
        lid = f.ell((ex, -.655, ez), (.185, .175, .175)); op = max(.010, .050 * p['open'])
        slit = f.ell((ex, -.86, ez - .016), (.152 * p['lidw'], .16, op), rot=-s * .10)
        f.d = smin(f.d, smax(lid, -slit, .012), .03)
        # 眼皮上緣、眼袋
        f.cut(f.poly([(ex - s * .15, -.80, ez + .05 + op * .6), (ex, -.845, ez + .085 + op * .7), (ex + s * .17, -.77, ez + .045 + op * .5)], [.006, .008, .006]), .015)
        if p['old']: f.cut(f.poly([(ex - s * .13, -.80, ez - .10), (ex + s * .03, -.80, ez - .155), (ex + s * .17, -.73, ez - .11)], [.010, .014, .008]), .03 * p['old'] + .005)
        # 眉毛的骨肉
        bi, bo = p['browin'] * .06, p['browout'] * .06
        f.add(f.poly([(s * .10 * w, -.80, 1.305 + bi), (s * .28 * w, -.80, 1.345 + (bi + bo) / 2), (s * .46 * w, -.66, 1.31 + bo)], [.035, .035, .02]), .06)
    # 嘴
    c, o, sw = p['corner'] * .07, p['part'], .235 + .05 * p['smilew']; L = p['lip']
    f.add(f.poly([(-sw, -.74, .475 + c), (-.07, -.865, .52), (0, -.868, .507), (.07, -.865, .52), (sw, -.74, .475 + c)], [.014, .034 * L, .032 * L, .034 * L, .014]), .03)
    f.add(f.poly([(-sw * .9, -.73, .46 + c - o * .05), (-.08, -.845, .425 - o * .1), (.08, -.845, .425 - o * .1), (sw * .9, -.73, .46 + c - o * .05)], [.012, .044 * L, .044 * L, .012]), .03)
    f.cut(f.poly([(-sw * 1.06, -.775, .468 + c), (-.09, -.90, .472 - o * .045), (.09, -.90, .472 - o * .045), (sw * 1.06, -.775, .468 + c)], [.008, .010 + .05 * o, .010 + .05 * o, .008]), .014)
    f.cut(f.ell((0, -.88, .345 - o * .06), (.14, .055, .03)), .05)
    # 皺紋：法令紋、額頭、嘴角
    q = p['old']
    if q or p['corner'] > .3:
        a = max(q, min(.45, p['corner'] * .5))
        for s in (-1, 1): f.cut(f.poly([(s * .15, -.87, .80), (s * .26, -.80, .66), (s * (.315 + .03 * p['smilew']), -.72, .46 + c)], [.008, .014, .010]), .045 * a + .004)
    if q:
        for i, z in enumerate((1.50, 1.60, 1.70)): f.cut(f.poly([(-.36, -.66 + i * .035, z), (-.1, -.80 + i * .04, z + .02), (.12, -.80 + i * .04, z + .015), (.36, -.66 + i * .035, z)], [.004, .009, .009, .004]), .03 * q)
        for s in (-1, 1):
            f.cut(f.cap((s * .045, -.83, 1.27), (s * .055, -.81, 1.38), .010), .025 * q)
            for dz in (-.03, .03, .085): f.cut(f.cap((s * .50 * w, -.60, 1.13 + dz * .6), (s * .62 * w, -.47, 1.12 + dz * 1.5), .006), .02 * q)
            if q > .5: f.cut(f.cap((s * .30, -.70, .40), (s * .33, -.62, .24), .012), .04 * q)
    # 耳朵
    for s in (-1, 1):
        f.add(f.ell((s * .785 * w, .12, 1.0), (.055, .16 * p['ear'], .27 * p['ear']), rot=s * .12), .03); f.cut(f.ell((s * .84 * w, .08, 1.03), (.04, .09, .16)), .03)
    # 脖子
    f.add(f.cap((0, .22, .35), (0, .42, -1.0), p['neck'] * w, p['neck'] * 1.08 * w), .16)
    if p['male']: f.add(f.ell((0, -.14 if p['old'] else -.05, -.18), (.08, .07, .1)), .1)
    for s in (-1, 1): f.add(f.cap((s * .5, .3, .55), (s * .14, -.02, -.75), .07), .12)

def grid(lo, hi, h):
    ax = [np.arange(lo[i], hi[i] + h, h, dtype=np.float32) for i in range(3)]
    return ax, np.meshgrid(*ax, indexing='ij')
def field_mesh(name, fn, lo, hi, h, mat=None, smooth=True):
    ax, G = grid(lo, hi, h); f = F(*G); fn(f); vs, fs, _, _ = measure.marching_cubes(f.d, 0, spacing=(h, h, h)); vs += np.array(lo)
    me = bpy.data.meshes.new(name); me.from_pydata(vs.tolist(), [], fs[:, ::-1].tolist()); me.update()
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if mat: me.materials.append(mat)
    return ob
def sample(fn, pts):
    f = F(pts[:, 0], pts[:, 1], pts[:, 2]); fn(f); return f.d
def grad(fn, pts, e=.01):
    return np.stack([sample(fn, pts + np.eye(3, dtype=np.float32)[i] * e) - sample(fn, pts - np.eye(3, dtype=np.float32)[i] * e) for i in range(3)], 1) / (2 * e)

def strands(name, fn, roots, dirs, length, mat, steps=18, grav=.25, stiff=.75, wave=0, wn=3, margin=.012, seed=1, rad=.0055, flow=None, jitter=.12):
    """從頭皮長出來的頭髮：往前走、被重力拉、碰到頭就滑開。"""
    r = np.random.default_rng(seed); n = len(roots); p = roots.astype(np.float32).copy(); d = dirs + r.normal(0, jitter, dirs.shape); d /= np.linalg.norm(d, axis=1)[:, None]
    L = np.broadcast_to(length, (n,)) * r.uniform(.8, 1.1, n); st = (L / steps)[:, None]; ph = r.uniform(0, 6.28, (n, 1)); out = [p.copy()]
    for i in range(steps):
        t = (flow(p) if flow else 0) + np.array([0, 0, -1.]) * grav; d = d * stiff + t * (1 - stiff) + 0; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-6
        q = p + d * st
        if wave: q += wave * np.concatenate([np.sin(ph + i * wn / 3), np.cos(ph * 1.3 + i * wn / 3), 0 * ph], 1) * st * 1.5
        s = sample(fn, q.astype(np.float32)); m = s < margin
        if m.any(): g = grad(fn, q[m].astype(np.float32)); g /= np.linalg.norm(g, axis=1)[:, None] + 1e-6; q[m] += g * (margin - s[m])[:, None]
        d = (q - p); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-6; p = q; out.append(p.copy())
    pts = np.stack(out, 1); cu = bpy.data.hair_curves.new(name); cu.add_curves([steps + 1] * n)
    cu.points.foreach_set('position', pts.reshape(-1).astype(np.float32)); rr = np.tile(np.linspace(1, .25, steps + 1) * rad, n).astype(np.float32)
    cu.attributes.new('radius', 'FLOAT', 'POINT') if 'radius' not in cu.attributes else None; cu.attributes['radius'].data.foreach_set('value', rr); cu.update_tag()
    ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob); cu.materials.append(mat); return ob
def scalp(fn, n, keep, seed=2, h=1.2):
    """在頭上撒髮根。keep(p) 決定哪裡長頭髮。"""
    r = np.random.default_rng(seed); u = r.normal(0, 1, (n * 6, 3)).astype(np.float32); u /= np.linalg.norm(u, axis=1)[:, None]; c = V(0, .1, 1.25); t = np.full(len(u), 1.6, np.float32)
    for _ in range(26): t -= np.clip(sample(fn, c + u * t[:, None]), -.2, .3) * .8
    p = c + u * t[:, None]; m = keep(p); p = p[m][:n]; g = grad(fn, p); g /= np.linalg.norm(g, axis=1)[:, None] + 1e-6; return p, g

# ---------- 身體和衣服 ----------
def wrinkle(f, a, s=1., seed=0):
    x, y, z = f.X * s + seed, f.Y * s, f.Z * s; q = np.sin(x * 1.7 + 1.3 * np.sin(z * 1.1 + seed)) * .6 + np.sin(z * 3.1 + 2.2 * np.sin(x * .9 + seed) + y) * .7 + np.sin((x * 2.6 + z * 2.1) + 1.7 * np.sin(z * 1.9)) * .5
    return a * (np.abs(q) ** .8 * np.sign(q))
def torso(f, B):
    """B: sh 肩寬, slope 肩斜, hunch 駝背, bulk 厚, arm 手臂往外"""
    sh, sl, hu, bk = B.get('sh', 1.65), B.get('slope', .5), B.get('hunch', 0), B.get('bulk', 1); g = F(f.X, f.Y, f.Z)
    g.add(g.ell((0, .55 + hu * .3, -2.5), (1.42 * bk, .86 * bk, 2.1))); g.add(g.ell((0, .72 + hu * .55, -1.35), (1.25, .62, .75)), .4)
    for s in (-1, 1):
        g.add(g.cap((s * .35, .50 + hu * .35, -.72), (s * sh, .45 + hu * .1, -.72 - sl), .36, .43 * bk), .35)
        g.add(g.cap((s * sh, .45 + hu * .1, -.75 - sl), (s * (sh + .28 + B.get('arm', 0)), .25 - hu * .2, -3.3), .43 * bk, .36), .12)
    if B.get('bust'): g.add(g.ell((0, -.05, -2.15), (1.1, .52, .55)), .3)
    g.add(g.cap((0, .35, -.2), (0, .45, -1.), .44), .3)
    return g.d
def mask(*c):   # 多個條件的交集（<0 在裡面）
    d = c[0]
    for q in c[1:]: d = np.maximum(d, q)
    return d
def collar(f, r0=.50, r1=.80, z0=-.98, z1=-.38, gap=.12, th=.035, cy=.36, flare=0):
    r = np.sqrt((f.X * .97) ** 2 + (f.Y - cy - (z1 - f.Z) * .12) ** 2); t = np.clip((z1 - f.Z) / (z1 - z0), 0, 1); R = r0 + (r1 - r0) * t ** 1.3 + flare * np.maximum(0, -(f.Y - cy))
    front = gap * (.3 + t * 1.6) - np.abs(f.X); front = np.where(f.Y < cy - .1, front, -9.)
    return mask(np.abs(r - R) - th, f.Z - z1 - .12 * np.clip((f.Y - cy), 0, 1), z0 - f.Z, front)
def cloth(name, fn, m, h=.028, lo=(-2.7, -1.3, -4.2), hi=(2.7, 2.2, -.15)): return field_mesh(name, fn, lo, hi, h, m)
def eyes(P, m_eye, m_iris, m_pupil):
    p = {**D, **P}; w = p['w']; out = []
    for s in (-1, 1):
        g = p['gaze']; c = (s * .30 * w, -.655, 1.128)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.150, location=c, segments=40, ring_count=24); a = bpy.context.object; a.data.materials.append(m_eye); bpy.ops.object.shade_smooth(); out.append(a)
        dx, dz = np.sin(g[0]), np.sin(g[1]); dy = -np.sqrt(max(.1, 1 - dx * dx - dz * dz))
        for r, off, m in ((.098, .071, m_iris), (.046, .121, m_pupil)):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(c[0] + dx * off, c[1] + dy * off, c[2] + dz * off), segments=28, ring_count=16); a = bpy.context.object; a.data.materials.append(m); bpy.ops.object.shade_smooth(); out.append(a)
    return out
def brows(fn, P, m, n=420, thick=1., length=.12, seed=5):
    p = {**D, **P}; w = p['w']; r = np.random.default_rng(seed); obs = []
    for s in (-1, 1):
        t = r.uniform(0, 1, n); bi, bo = p['browin'] * .06, p['browout'] * .06
        x = s * (.10 + .37 * t) * w; z = 1.325 + bi * (1 - t) + bo * t + .045 * np.sin(t * 2.6) + r.normal(0, .014 * thick, n) * (1.2 - t * .7); y = np.full(n, -1.25)
        q = np.stack([x, y, z], 1).astype(np.float32)
        for _ in range(16): q[:, 1] += np.clip(sample(fn, q), -.1, .2)
        d = np.stack([np.full(n, s * .9), np.full(n, .15), .35 - .8 * t], 1); obs.append(strands('brow', fn, q, d, length * thick, m, steps=6, grav=.1, stiff=.9, margin=.008, seed=seed + s, rad=.006, jitter=.2))
    return obs
def pose(obs, P, pivot=(0, .3, -.1), scale=1):
    p = {**D, **P}; e = bpy.data.objects.new('neck', None); e.location = pivot; bpy.context.collection.objects.link(e); bpy.context.view_layer.update()
    for o in obs: o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()
    e.rotation_euler = (p['pitch'], p['headtilt'], p['yaw']); return e
def cap_field(f):
    X, Y, Z = f.X, f.Y, f.Z; band = mask(np.sqrt((X / .83) ** 2 + ((Y - .12) / 1.02) ** 2) - 1, Z - 1.93, 1.55 - Z - .04 * (Y)) * .8
    crown = f.ell((0, .10, 2.02), (.98, 1.17, .30)); crown = np.maximum(crown, 1.86 - Z); f.d = smin(band, crown, .05)
    f.add(np.abs(f.ell((0, .10, 1.90), (.97, 1.16, .05))) - .01, .02)
    f.cut(f.ell((0, .1, 1.35), (.76, .95, .5)), .02)
def visor_field(f):
    X, Y, Z = f.X, f.Y, f.Z; zs = 1.60 + (Y + .85) * .52 - .32 * X ** 2; f.d = mask(np.abs(Z - zs) - .018, (np.sqrt((X / .80) ** 2 + ((Y + .70) / .72) ** 2) - 1) * .7, Y + .80 - .25 * X ** 2)
