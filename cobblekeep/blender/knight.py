"""鬧鬼騎士（Blender 版）。鎖子甲外面一層層的板甲、桶形大頭盔（金色十字、發光的眼縫）、紅罩袍、紅羽飾。
  python3 knight.py preview <輸出檔名前綴>
  python3 knight.py <輸出.bin> [面數]             劍和盾是遊戲載入時另外加的"""
import sys, math, numpy as np, bpy
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
from biped import biped, G

reset()
PREVIEW = len(sys.argv) > 1 and sys.argv[1] == 'preview'
TRIS = int(sys.argv[2]) if not PREVIEW and len(sys.argv) > 2 else 15000
K = biped(dict(hipY=.5, chestY=.72, neckY=.84, shX=.17, shY=.78, elbow=[.25, .6, 0], wrist=[.28, .45, .05], hipX=.08, knee=[.09, .27, .03], ankle=[.09, .07, -.01], toe=[.095, .02, .11]))
J = K['J']; mk = lambda name, VF, lv=2: make(name, VF[0], VF[1], lv)
Js = lambda k, s: J[k + ('L' if s > 0 else 'R')]
lerp = lambda p, q, t: tuple(p[k] + (q[k] - p[k]) * t for k in range(3))
add = lambda a, b: (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def squash(ob, c, sx=1, sy=1, sz=1): a = co(ob); a[:] = np.array(c) + (a - np.array(c)) * [sx, sy, sz]; setco(ob, a); return ob
ring = lambda z, rx, n=20: superring((0, 0, z), rx, rx * .8, rx * .76, n, 2.3)

# ---------- 鎖子甲（裡面那層身體） ----------
mail = [mk('torso', loft([superring((0, 0, z), rx, f, b, 16, 2.2) for z, rx, f, b in [(.43, .06, .05, .05), (.47, .112, .084, .084), (.53, .118, .088, .088), (.6, .112, .084, .084), (.7, .136, .098, .094), (.78, .132, .094, .094), (.825, .07, .06, .06), (.88, .05, .05, .05)]]))]
for s in (-1, 1):
    mail.append(mk('arm', loft(tube([Js('sh', s), Js('el', s), Js('wr', s), Js('hd', s)], [.048, .04, .034, .03], 10))))
    mail.append(mk('leg', loft(tube([add(Js('hp', s), (0, 0, .03)), Js('kn', s), Js('an', s)], [.07, .05, .038], 10))))
mail = fuse(join(mail, 'mail'), voxel=.008, smooth=3, factor=.5)

# ---------- 板甲 ----------
cuir = mk('cuirass', loft([superring((0, cy, z), rx, f, b, 20, p) for z, rx, f, b, cy, p in [(.575, .118, .092, .088, 0, 2.3), (.61, .128, .102, .094, 0, 2.3), (.66, .146, .118, .102, -.004, 2.3), (.72, .162, .132, .11, -.008, 2.4), (.77, .16, .128, .112, -.008, 2.4), (.805, .135, .105, .1, -.004, 2.3), (.83, .09, .075, .075, 0, 2.2)]]))
a = co(cuir); w = np.clip(1 - np.abs(a[:, 0]) / .035, 0, 1) ** 2 * (a[:, 1] < 0) * sstep(.6, .66, a[:, 2]) * sstep(.82, .76, a[:, 2]); a[:, 1] -= w * .016; setco(cuir, a)   # 胸甲中線的稜
body = [cuir, mk('gorget', loft([ring(.812, .072), ring(.838, .092), ring(.86, .088), ring(.866, .06)]), 1)]
hipp = [mk('fauld', loft([ring(z, r) for z, r in [(.592, .126), (.563, .141), (.558, .134), (.531, .149), (.526, .142), (.497, .157), (.492, .12)]]), 1)]   # 三層裙甲
for s in (-1, 1):
    body.append(squash(mk('pauldron', sphere((.176 * s, .01, .802), .084), 2), (.176 * s, .01, .802), sz=.72))
    body.append(squash(mk('lame', sphere((.202 * s, .01, .762), .08), 2), (.202 * s, .01, .762), sz=.56))
    el, wr, hd, hp, kn, an, to = (Js(k, s) for k in ('el', 'wr', 'hd', 'hp', 'kn', 'an', 'to'))
    body.append(mk('couter', sphere(el, .047), 1))
    body.append(squash(mk('couterfin', sphere(add(el, (.03 * s, .01, 0)), .034), 1), add(el, (.03 * s, .01, 0)), sx=.45))
    body.append(mk('vambrace', loft(tube([lerp(el, wr, .12), lerp(el, wr, .7), wr], [.046, .044, .04], 12))))
    body.append(mk('cuff', loft(tube([lerp(el, wr, .72), lerp(el, wr, .98)], [.044, .055], 12)), 1))
    hc = lerp(wr, hd, .55); body.append(squash(mk('gauntlet', sphere(hc, .04), 2), hc, sx=.82, sy=.95, sz=1.08))
    body.append(mk('thumb', sphere(add(hc, (-.022 * s, -.03, .012)), .017), 1))
    body.append(mk('cuisse', loft(tube([add(hp, (0, 0, .0)), lerp(hp, kn, .5), lerp(hp, kn, .88)], [.08, .074, .062], 12))))
    hipp.append(mk('tasset', loft(tube([(.112 * s, -.05, .55), (.13 * s, -.062, .475), (.134 * s, -.056, .405)], [.058, .068, .05], 12, up=(0, -1, 0), squash=[(1, .22)] * 3))))
    body.append(mk('poleyn', sphere(add(kn, (0, -.022, 0)), .053), 1))
    body.append(squash(mk('kneefin', sphere(add(kn, (.04 * s, -.005, 0)), .036), 1), add(kn, (.04 * s, -.005, 0)), sx=.4))
    body.append(mk('greave', loft(tube([add(kn, (0, 0, -.03)), (kn[0], .0, .17), add(an, (0, 0, .0))], [.057, .058, .045], 12))))
    body.append(mk('sabaton', loft(tube([(an[0], .045, .048), (an[0], -.035, .044), (to[0], -.1, .034), (to[0], -.14, .022)], [.048, .05, .04, .012], 12, up=(0, 0, 1), squash=[(1.05, .82)] * 4))))
body = join(body, 'plate'); hipp = join(hipp, 'platehip')

# ---------- 頭盔：桶形大盔，正面一道眼縫 ----------
helm = mk('helm', loft([superring((0, cy, z), rx, f, b, 20, p) for z, rx, f, b, cy, p in [(.838, .082, .086, .08, -.01, 2.4), (.862, .1, .108, .096, -.012, 2.8), (.9, .106, .116, .1, -.014, 3.0), (.95, .106, .114, .1, -.012, 3.0), (.99, .1, .106, .096, -.01, 2.8), (1.016, .08, .084, .078, -.008, 2.4), (1.028, .04, .04, .04, -.006, 2.0)]]))
VZ = .928
a = co(helm); w = np.clip(1 - np.abs(a[:, 2] - VZ) / .011, 0, 1) * (a[:, 1] < -.06) * (np.abs(a[:, 0]) < .082); a[:, 1] += w * .02; setco(helm, a)
crest = mk('crest', loft(tube([(0, -.11, 1.0), (0, -.05, 1.032), (0, .03, 1.036), (0, .09, 1.008)], [.008, .013, .013, .008], 8, up=(0, 0, 1), squash=[(.55, 1)] * 4)), 1)
helm = join([helm, crest], 'helm')
front = lambda z, off, lim=62: [p for p, t in zip(superring((0, -.014, z), .106 + off, .116 + off, .1, 40, 3.0), range(40)) if min(t, 40 - t) / 40 * 360 <= lim]
def bar(z):
    pts = front(z, .003); pts = pts[len(pts) // 2 + 1:] + pts[:len(pts) // 2 + 1]   # 從左到右排好
    return mk('bar', loft(tube(pts, [.008] * len(pts), 6, up=(0, 0, 1), squash=[(.5, 1)] * len(pts))), 1)
hgold = join([bar(VZ + .02), bar(VZ - .02), mk('vbar', loft(tube([(0, -.128, 1.0), (0, -.134, .95), (0, -.134, .9), (0, -.124, .862)], [.011] * 4, 6, up=(0, -1, 0), squash=[(1, .45)] * 4)), 1)], 'helmgold')
plume = mk('plume', loft(tube([(0, .0, 1.03), (0, .05, 1.1), (0, .14, 1.09), (0, .205, 1.0), (0, .225, .91)], [.02, .046, .054, .042, .008], 12, squash=[(.85, 1)] * 5)), 2)
a = co(plume); a += (np.stack([vnoise(a * [1, 1, 3.5], 50, 1), vnoise(a * [1, 1, 3.5], 50, 2), vnoise(a * [1, 1, 3.5], 50, 3)], 1) - .5) * .022; setco(plume, a)

# ---------- 金飾、罩袍 ----------
gold = [mk('belt', ringtube(ring(.6, .131, 28), .013), 1), squash(mk('buckle', sphere((0, -.112, .6), .03), 1), (0, -.112, .6), sy=.45)]
for s in (-1, 1): gold.append(mk('rim', ringtube([(.202 * s + math.cos(t) * .081, .01 + math.sin(t) * .081, .752) for t in np.linspace(0, 2 * math.pi, 20, endpoint=False)], .008), 1))
gold = join(gold, 'gold')
flaps = []
for y0, y1 in ((-.112, -.084), (.106, .07)):
    flaps.append(mk('flap', loft(tube([(0, y0, .59), (0, y0 * .97, .52), (0, (y0 + y1) / 2, .41), (0, y1, .285)], [.07, .078, .084, .09], 16, up=(0, -1, 0), squash=[(1, .09)] * 4))))
tab = join(flaps, 'tabard')

if not PREVIEW:
    for ob, k in ((mail, .1), (body, .47), (hipp, .09), (helm, .13), (hgold, .035), (plume, .05), (gold, .06), (tab, .05)): decimate(ob, int(TRIS * k))

# ---------- 上色 ----------
ST, STD, MAILC, GOLD, TB, PL = (hexc(h) for h in ('#b6bcca', '#646a80', '#565c6c', '#e8b85a', '#96182c', '#c8283c'))
def steel(P, N):
    c = mixc(ST, STD, .12 + (vnoise(P, 30) - .5) * .35 + sstep(.1, 1, -N[:, 2]) * .45 + (vnoise(P, 9, 4) > .7) * .18)
    return c
def helmc(P, N):
    c = steel(P, N); ax = np.abs(P[:, 0]); slit = (np.abs(P[:, 2] - VZ) < .009) * (P[:, 1] < -.06) * (ax < .08)
    c = mixc(c, hexc('#0a0c12'), slit * 1.)
    for i in range(3):   # 呼吸孔
        for j in range(2): c = mixc(c, hexc('#0a0c12'), (np.hypot(ax - .03 - i * .017, P[:, 2] - .888 + j * .017) < .0055) * (P[:, 1] < -.07) * .9)
    return c
mailc = lambda P, N: MAILC * (np.where(np.sin(P[:, 2] * 700) * np.sin(P[:, 0] * 700 + P[:, 1] * 700) > .2, 1.15, .72))[:, None]
def tabc(P, N):
    c = TB * (.85 + vnoise(P, 40)[:, None] * .25); ax = np.abs(P[:, 0]); edge = .07 + (.59 - P[:, 2]) / .305 * .02
    c = mixc(c, GOLD, ((ax > edge - .016) | (P[:, 2] < .3)) * 1.)
    return c
flat = lambda col, v=.2, f=60: (lambda P, N: col * (1 - v / 2 + vnoise(P, f)[:, None] * v))
for ob, fn in ((mail, mailc), (body, steel), (hipp, steel), (helm, helmc), (hgold, flat(GOLD)), (gold, flat(GOLD)), (tab, tabc), (plume, lambda P, N: PL * (.7 + vnoise(P * [1, 1, 4], 60)[:, None] * .5))): paint(ob, fn)
ALL = [mail, body, hipp, helm, hgold, plume, gold, tab]
bake_ao(ALL, strength=.85)

if PREVIEW:
    preview(sys.argv[2], look=(0, 0, .55)); preview(sys.argv[2] + '_f', views=((0, -1.0, .95), (.7, -.7, .95)), look=(0, 0, .9)); sys.exit()

one, allw, hipw = K['one'], K['allw'], K['hipw']
meta = dict(HOLD=[0, 0, 0], HC=[0, 0, 0], HK=1, J=K['Jg'], visor=G((0, -.118, VZ)))
parts = [(mail, 'metal', allw), (body, 'steel', allw), (hipp, 'steel', hipw), (helm, 'steel', one('head')), (hgold, 'gold', one('head')), (gold, 'gold', allw), (tab, 'cloth', hipw), (plume, 'cloth', one('head'))]
print('tris', export_sck(sys.argv[1], 'knight', K['B'], parts, meta))
