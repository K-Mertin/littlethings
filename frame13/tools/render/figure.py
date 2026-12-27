"""全身的人（公尺）。給遠景、老照片用：figure('woman'|'man'|…)。腳在 z=0，臉朝 -Y。"""
import numpy as np
from base import *
import people as pp
from people import F, smin, smax, mask, field_mesh, strands, scalp, V, grad, sample, wrinkle
H = .0715   # 1 個頭的單位換成公尺（臉部 SDF 的 2.2 單位 ≈ 23 公分）→ 0.1045；這裡直接用比例
def limb(f, pts, rs, k=.03): f.add(f.poly(pts, rs, k), .05 if k > .05 else .04)
def figure(kind='woman', h=1.62, skin=None, top=None, low=None, hair=None, shoe=None, arms=None, legs=None, coat=0, cap=None, P=None, look=0, pitch=0, face=True, res=.011, sleeve=1.0, hairlen=.5, tilt=0, skirt=0, seed=3, lean=0, long=0):
    """arms=[(肘,手) 左, 右]  legs=[(膝,踝) 左, 右]，人自己的左邊是 +X"""
    k = h / 1.65; g = .1045 * k; S = lambda *v: tuple(q * k for q in v); objs = []
    male = kind == 'man'; sw = .205 if male else .172; Zs = 1.36
    arms = arms or [((.27, .02, 1.08), (.29, -.04, .82)), ((-.27, .02, 1.08), (-.29, -.04, .82))]; legs = legs or [((.09, -.01, .47), (.09, .02, .07)), ((-.09, -.01, .47), (-.09, .02, .07))]
    lo, hi = S(-.62, -.62, -.02), S(.62, .5, 1.95)
    def trunk(f):
        f.add(f.ell(S(0, .02, 1.18), S(.165 if male else .148, .105, .26)), .05); f.add(f.ell(S(0, .02, .92), S(.155 if male else .165, .11, .15)), .08); f.add(f.poly([S(-sw, .02, Zs - .055), S(0, .02, Zs + .01), S(sw, .02, Zs - .055)], [.052 * k, .06 * k, .052 * k]), .07); f.add(f.cap(S(0, .02, 1.36), S(0, -.0, 1.47), .055 * k), .04)
        if not male: f.add(f.ell(S(0, -.06, 1.20), S(.13, .06, .08)), .05)
    def topf(f):
        trunk(f); f.d = np.maximum(f.d, f.Z - 1.435 * k)
        for (e, w), s in zip(arms, (1, -1)):
            wr = tuple(e[i] + (w[i] - e[i]) * sleeve for i in range(3)); limb(f, [S(s * sw, .02, Zs - (.085 if coat else .065)), S(*e), S(*wr)], [(.078 if coat else .056) * k, (.066 if coat else .048) * k, (.058 if coat else .040) * k], .06)
        if coat: f.add(f.poly([S(0, .02, 1.05), S(0, .03, .75), S(0, .04, coat)], [.18 * k, .215 * k, .27 * k], .05), .07); f.d = np.maximum(f.d, coat * k - f.Z)
        else: f.d = np.maximum(f.d, .86 * k - f.Z)
        f.d += wrinkle(f, .006, 16, seed)
    objs.append(field_mesh('top', topf, lo, hi, res * k, top))
    def lowf(f):
        for (n, a), s in zip(legs, (1, -1)): limb(f, [S(s * .085, .02, .90), S(*n), S(*a)], [.092 * k, .066 * k, .056 * k if male else .046 * k])
        if skirt: f.add(f.poly([S(0, .02, .98), S(0, .02, skirt)], [.13 * k, .20 * k]), .04); f.d = np.maximum(f.d, skirt * k - f.Z) if skirt > .3 else f.d
        f.add(f.ell(S(0, .02, .93), S(.15, .11, .10)), .05); f.d = np.maximum(f.d, f.Z - .98 * k); f.d += wrinkle(f, .005, 14, seed + 2)
    objs.append(field_mesh('low', lowf, lo, hi, res * k, low))
    if skirt:
        def shin(f):
            for (n, a), s in zip(legs, (1, -1)): limb(f, [S(*n), S(*a)], [.052 * k, .034 * k])
        objs.append(field_mesh('shin', shin, lo, hi, res * k, skin))
    def shoes(f):
        for (n, a), s in zip(legs, (1, -1)): f.add(f.cap(S(a[0], a[1] + .02, a[2] - .02), S(a[0] + s * .02, a[1] - .15, a[2] - .035), .042 * k, .034 * k), .02)
    objs.append(field_mesh('shoe', shoes, S(-.62, -.9, -.05), S(.62, .5, .9), res * k, shoe))
    def hands(f):
        for (e, w), s in zip(arms, (1, -1)):
            d = np.array(w) - np.array(e); d /= np.linalg.norm(d); w = np.array(w); m = w - d * .10; f.add(f.cap(S(*m), S(*w), .024 * k), .01); f.add(f.ell(S(*(w + d * .045)), S(.026, .040, .046)), .02)
    objs.append(field_mesh('hands', hands, S(-.8, -.9, .4), S(.8, .5, 2.0), .009 * k, skin))
    if hair and long:   # 長髮：前面兩綹、背後一片，貼著身體垂下來
        def lk(f):
            for q in (1, -1): f.add(f.poly([S(q * .088, -.02, 1.56), S(q * .098, -.055, 1.42), S(q * .112, -.098, 1.32), S(q * .100, -.128, 1.17 + .03 * q)], [.022 * k, .030 * k, .030 * k, .008 * k], .03), .01)
            f.add(f.poly([S(0, .06, 1.56), S(0, .11, 1.38), S(.01, .135, 1.12)], [.085 * k, .080 * k, .035 * k], .03), .03); f.d += .004 * np.sin(f.X * 420 + 2 * np.sin(f.Z * 14))
        objs.append(field_mesh('lock', lk, S(-.3, -.3, 1.0), S(.3, .3, 1.7), .006 * k, hair))
    # 頭：用臉部那套 SDF，縮小接上
    P = {**dict(male=male, neck=.36 if male else .30), **(P or {})}; fn = lambda f: pp.headf(f, P); hobj = []
    lo2, hi2 = (-1.1, -1.25, -.75), (1.1, 1.35, 2.35)
    hobj.append(field_mesh('head', fn, lo2, hi2, .028 if face else .05, skin))
    if face: hobj += pp.eyes(P, mat('eye', .6, .15), mat('iris', .04, .15), mat('pup', .004, .1)); hobj += pp.brows(fn, P, hair, 150, .55 if not male else .9, .10)
    if cap: hobj += [field_mesh('cap', pp.cap_field, (-1.15, -1.25, 1.3), (1.15, 1.45, 2.45), .03, cap), field_mesh('visor', pp.visor_field, (-1, -1.6, 1.0), (1, -.4, 1.9), .025, shoe)]
    if hair:
        if male:
            r, n = scalp(fn, 1800, lambda p: (p[:, 2] > 1.15 + .5 * (p[:, 1] < -.1)) & (p[:, 2] > .8)); hobj.append(strands('hair', fn, r, n * .3 + V(0, .5, -.6), .28, hair, steps=8, seed=3, rad=.014, margin=.02))
        else:
            HZ = lambda y: np.interp(y, [-1., -.62, -.42, -.18, .30, .52, 1.2], [1.74, 1.68, 1.36, 1.12, 1.12, .6, .5])
            def sh(f): fn(f); f.d = pp.smax(f.d - .06 - .05 * np.clip((f.Z - 1.3) / .6, 0, 1) * (1 - .8 * np.exp(-((f.X + .12) / .05) ** 2)), (HZ(f.Y) - f.Z) * .7, .05)
            hobj.append(field_mesh('shell', sh, (-1.1, -1.25, .3), (1.1, 1.5, 2.6), .03, hair)); ov = lambda f: (fn(f), setattr(f, 'd', f.d - .07))
            r, n = scalp(fn, 6500, lambda p: p[:, 2] > HZ(p[:, 1]) + .02); flow = lambda p: np.stack([1.3 * np.sign(p[:, 0] + .12) * (p[:, 2] > 1.5), 1.0 * (p[:, 1] < .15) * (p[:, 2] > .75), -.9 + 0 * p[:, 0]], 1)
            hobj.append(strands('hair', ov, r + n * .08, n * .15 + flow(r), 1.6 + hairlen * 2.4, hair, steps=34, grav=.35, stiff=.45, seed=3, rad=.011, flow=flow, jitter=.06, margin=.012))
    e = bpy.data.objects.new('hd', None); bpy.context.collection.objects.link(e)
    for o in hobj: o.parent = e
    e.scale = (g, g, g); e.location = S(0, -.015, 1.42); e.rotation_euler = (pitch, tilt, look)
    root = bpy.data.objects.new('fig', None); bpy.context.collection.objects.link(root)
    for o in objs + [e]: o.parent = root
    root.rotation_euler = (lean, 0, 0); return root
def place(o, x, y, z=0, rot=0): o.location = (x, y, z); o.rotation_euler = (o.rotation_euler[0], 0, rot); return o
def dummy(m, h=1.65, c=None, sk=None, seed=1, lod=.03):
    """人群用的簡單人"""
    r = random.Random(seed) if 0 else np.random.default_rng(seed); k = h / 1.65; a = .24 + r.uniform(0, .05); S = lambda *v: tuple(q * k for q in v)
    def b(f):
        f.add(f.ell(S(0, .02, 1.15), S(.18, .12, .30)), .05); f.add(f.cap(S(-.2, .02, 1.36), S(.2, .02, 1.36), .06), .06)
        for s in (-1, 1): f.add(f.poly([S(s * .21, .02, 1.34), S(s * a, .03, 1.06), S(s * (a - .02), -.05, .80)], [.056, .05, .04]), .04); f.add(f.poly([S(s * .09, .02, .92), S(s * .1, 0, .47), S(s * .11, .03, .05)], [.095, .07, .06]), .05)
        f.d += wrinkle(f, .008, 15, seed)
    def hd(f): f.add(f.ell(S(0, 0, 1.58), S(.078, .095, .115))); f.add(f.cap(S(0, .02, 1.4), S(0, 0, 1.55), .05), .03); f.add(f.ell(S(0, -.095, 1.565), S(.016, .02, .025)), .02)
    def hh(f): f.add(f.ell(S(0, .02, 1.61), S(.086, .098, .105))); f.d = np.maximum(f.d, -(f.Z - 1.60 * k + (f.Y + .02) * -1.0))
    os_ = [field_mesh('b', b, (-.5, -.35, -.02), (.5, .35, 1.5 * k), lod, c), field_mesh('h', hd, (-.2, -.25, 1.3 * k), (.2, .25, 1.8 * k), .012, sk), field_mesh('hh', hh, (-.2, -.25, 1.4 * k), (.2, .25, 1.85 * k), .014, m.black)]
    e = bpy.data.objects.new('d', None); bpy.context.collection.objects.link(e)
    for o in os_: o.parent = e
    return e
