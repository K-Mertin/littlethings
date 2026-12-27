"""畫人：python cast.py ho calm worry …  輸出去背的 PNG，之後由 grade.py 洗成銀鹽的樣子。"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *; import people as pp; from people import *
FACES = {   # 表情只動一點點：眼神、眉、嘴角、頭的角度
 'ho': dict(calm=dict(gaze=(.18, .10), pitch=.02, yaw=.12), shock=dict(open=1.35, browin=.8, browout=.7, part=.45, yaw=-.12, pitch=-.06, gaze=(-.1, .02)), worry=dict(open=.75, browin=1.2, browout=-.8, corner=-.9, pitch=.14, yaw=.02, gaze=(.1, -.32)),
            smile=dict(open=.62, corner=.9, smilew=.6, browout=-.2, yaw=-.04, gaze=(-.05, 0)), sad=dict(open=.55, browin=1.3, browout=-1, corner=-1.1, pitch=.2, yaw=.16, gaze=(.15, -.35)), think=dict(open=.7, browin=-.5, corner=-.5, yaw=.26, pitch=.04, gaze=(.35, .05)), angry=dict(open=.85, browin=-1.4, browout=.3, corner=-.9, yaw=-.1, pitch=.05)),
 'man': dict(calm=dict(yaw=.06), happy=dict(open=.42, corner=1.45, smilew=.8, part=.30, browin=.2, pitch=-.07, yaw=-.08, headtilt=.05), angry=dict(open=.95, browin=-1.7, browout=.5, corner=-1, part=.25, yaw=-.02, pitch=.05), sad=dict(open=.5, browin=1.2, browout=-.8, corner=-1, pitch=.2, yaw=.24, gaze=(.2, -.4)),
            shock=dict(open=1.5, browin=1.3, browout=1.2, part=.7, yaw=-.1, pitch=-.05), think=dict(open=.7, browin=-.7, browout=.7, corner=-.4, yaw=.28, gaze=(.4, .15)), smile=dict(open=.7, corner=1.1, smilew=.7, yaw=-.03), worry=dict(open=.9, browin=1.2, browout=-.6, corner=-.7, yaw=.1, pitch=.06)),
 'wei': dict(calm=dict(yaw=-.10, open=.9), smile=dict(corner=1.0, smilew=.8, open=.82, yaw=-.16, headtilt=-.03), happy=dict(corner=1.5, smilew=1, open=.5, part=.35, yaw=-.14, pitch=-.04), shock=dict(open=1.4, browin=.9, browout=.9, part=.3, yaw=-.02, pitch=-.03), worry=dict(open=.9, browin=1.1, browout=-.6, corner=-.6, yaw=.05, pitch=.08, gaze=(.2, -.2)),
            sad=dict(open=.6, browin=1.2, browout=-.9, corner=-1, pitch=.17, yaw=.1, gaze=(.1, -.35)), think=dict(open=.75, browin=-.5, yaw=.25, gaze=(.35, .05), corner=-.2), angry=dict(open=.85, browin=-1.4, browout=.3, corner=-.9, yaw=-.08)),
}
BONE = {
 'ho': dict(old=1, gaunt=.8, nose=1.05, brow=.11, corner=-.35, open=.85, jaw=.47, lip=.72, w=.98, cheek=.2, chinf=.03, ear=1.12),
 'man': dict(old=0, fat=.62, nose=.20, nosew=.96, brow=.045, jaw=.37, cheek=.2, lip=1.25, w=1.0, neck=.37, male=0, chin=.19, chinf=-.03, socket=.45, double=0, bridge=.05, lidw=.95, corner=.1),
 'wei': dict(old=0, gaunt=.15, nose=.62, nosew=.92, brow=.072, jaw=.41, lip=.9, w=.95, neck=.34, ear=.85, chin=.21, chinf=.02, bridge=.02, socket=.55, lidw=1.02),
}
TURN = {'ho': .52, 'man': -.30, 'wei': -.50}   # 整個人轉幾度，不要都正面看人
HY = [-1., -.62, -.42, -.18, .30, .52, 1.2]   # 髮際線：從額頭往後的位置，對應各自的高度
def over(fn, t0, t1):   # 頭髮絲要躺在這層底的外面
    def g(f): fn(f); f.d = f.d - t0 - t1 * np.clip((f.Z - 1.35) / .6, 0, 1)
    return g
def shell(fn, m, hz, t0, t1, part=None):   # 貼著頭皮的一層底，頭髮絲再鋪上去
    def g(f):
        fn(f); up = np.clip((f.Z - 1.35) / .6, 0, 1); f.d = f.d - t0 - t1 * up * (1 - (.85 * np.exp(-((f.X + part) / .05) ** 2) * (f.Y < .5) if part else 0)); f.d = pp.smax(f.d, (np.interp(f.Y, HY, hz) + .05 + .03 * np.sin(f.X * 23) * np.sin(f.Y * 17 + 1) - f.Z) * .7, .07)
    return field_mesh('shell', g, (-1.1, -1.25, .3), (1.1, 1.5, 2.6), .026, m)
def person(who, face, out):
    reset(); P = {**BONE[who], **FACES[who][face]}; 
    if 'corner' not in FACES[who][face]: P['corner'] = BONE[who].get('corner', 0)
    if who == 'ho': P['open'] = P.get('open', 1) * .9
    skin = mat('skin', {'ho': (.50, .37, .30), 'man': (.56, .42, .34), 'wei': (.60, .46, .38)}[who], .46 if who != 'man' else .38, bump=.32 if who == 'ho' else .16, scale=36, var=.13, sss=.10)
    m_eye, m_iris, m_pup = mat('eye', .62, .1), mat('iris', .05, .1), mat('pup', .004, .05)
    fn = lambda f: pp.headf(f, P); hd = field_mesh('head', fn, (-1.1, -1.25, -.95), (1.1, 1.35, 2.35), .02, skin); obs = [hd] + eyes(P, m_eye, m_iris, m_pup)
    white, black = mat('hw', .55, .45), mat('hb', .012, .35)
    B = {}
    if who == 'ho':
        obs += brows(fn, P, white, 300, 1.2, .16)
        k = lambda p: (p[:, 2] < 1.62) & (p[:, 1] > .0) & (p[:, 2] > .55) & ((np.abs(p[:, 0]) < .62) | (p[:, 2] > 1.2) | (p[:, 1] > .3)) | ((p[:, 1] > -.22) & (p[:, 1] < .05) & (p[:, 2] > 1.02) & (p[:, 2] < 1.6))
        r, g = scalp(fn, 3200, k); obs.append(strands('hair', fn, r, g * .15 + V(0, .5, -.8), .17, white, steps=7, stiff=.85, seed=3, rad=.0065, jitter=.25))
        # 鬍渣
        r, g = scalp(fn, 5200, lambda p: (p[:, 1] < -.12) & (p[:, 2] < .74) & (p[:, 2] > -.12) & ~((np.abs(p[:, 0]) < .24) & (np.abs(p[:, 2] - .46) < .075) & (p[:, 1] < -.7)) & ~((p[:, 1] < -.84) & (p[:, 2] > .66)), seed=9); obs.append(strands('stub', fn, r, g * .8 + V(0, 0, -.5), .05, white, steps=3, grav=.3, seed=4, rad=.005, jitter=.3))
        wool, vis = mat('capm', .10, .92, bump=.5, scale=70, var=.25), mat('vis', .01, .16, coat=.6); obs += [field_mesh('cap', cap_field, (-1.15, -1.25, 1.3), (1.15, 1.45, 2.45), .022, wool), field_mesh('visor', visor_field, (-1, -1.6, 1.0), (1, -.4, 1.9), .018, vis)]
        brass = mat('brass', .55, .3, metal=1); bpy.ops.mesh.primitive_torus_add(location=(0, -.93, 1.78), rotation=(1.45, 0, 0), major_radius=.10, minor_radius=.022); t = bpy.context.object; t.data.materials.append(brass); obs.append(t); q = box(0, -.945, 1.70, .05, .03, .16, brass); obs.append(q)
        obs.append(tube([(-.80, -.35, 1.58), (-.55, -.78, 1.60), (0, -.95, 1.62), (.55, -.78, 1.60), (.80, -.35, 1.58)], .022, brass))
        B = dict(sh=1.34, slope=.74, hunch=.8, bulk=.95); coat, shirt = mat('coat', .16, .95, bump=.6, scale=60, var=.22), mat('sh', .55, .9, bump=.2, scale=50)
        T = lambda f: torso(f, B) + wrinkle(f, .038, 1.2, 2)
        cloth('shirt', lambda f: setattr(f, 'd', np.minimum(torso(f, B) - .01, collar(f, .47, .52, -.75, -.22, .10, .03))), shirt)
        def jk(f):
            t = T(f); f.d = np.maximum(t - .08, (.10 + np.clip(-.62 - f.Z, 0, 3) * -.16) * 1. - np.abs(f.X) - np.where(f.Y < .2, 0, 9)); f.d = np.where(f.Z < -1.15, t - .08, f.d); f.add(collar(f, .60, .98, -1.12, -.42, .16, .04, .40), .03)
            for s in (-1, 1):
                f.d = np.minimum(f.d, mask(t - .115, np.abs(f.X - s * .72) - .30, np.abs(f.Z + 1.98) - .34, f.Y - .3)); f.d = np.minimum(f.d, mask(t - .14, np.abs(f.X - s * .72) - .32, np.abs(f.Z + 1.72) - .11, f.Y - .3)); f.d = np.minimum(f.d, mask(t - .13, np.abs(np.abs(f.X) - 1.18) - .30, np.abs(f.Y - .50 - B['hunch'] * .25) - .15, -1.5 - f.Z))
            f.d = np.maximum(f.d, -mask(np.abs(f.X - .03) - .008, f.Y - .3, f.Z + 1.12, -9 - f.Z) + 0 * t)
        cloth('jacket', jk, coat)
        for z in (-1.32, -1.95, -2.6, -3.2):
            q = np.array([[-.06, -1.6, z]], np.float32)
            for _ in range(20): q[:, 1] += np.clip(sample(lambda f: setattr(f, 'd', T(f) - .08), q), -.2, .3)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.07, location=q[0], segments=20, ring_count=12); b = bpy.context.object; b.scale = (1, .5, 1); b.data.materials.append(brass)
        head_off = (0, -.42, -.30)
    if who == 'man':
        obs += brows(fn, P, black, 120, .4, .09)
        # 花白的頭髮往後梳，紮一個髻，掉下來幾根
        grey = mat('grey', .085, .42); obs.append(shell(fn, grey, [1.74, 1.70, 1.40, 1.20, 1.30, .85, .75], .05, .03)); obs.append(field_mesh('bun', lambda f: (f.add(f.ell((.02, 1.10, 1.80), (.36, .32, .34))), f.add(f.ell((.02, .92, 1.76), (.18, .3, .18)), .06)), (-.5, .5, 1.2), (.6, 1.6, 2.3), .03, grey))
        k = lambda p: (p[:, 2] > np.interp(p[:, 1], HY, [1.74, 1.70, 1.40, 1.20, 1.30, .85, .75]) - .05); flow = lambda p: (np.array([.02, 1.05, 1.80]) - p) * .9
        r, g = scalp(fn, 9000, k); obs.append(strands('hair', over(fn, .05, .03), r + g * .05, g * .3 + flow(r), np.clip(np.linalg.norm(np.array([.02, .95, 1.80]) - r, axis=1) * 1.05, .2, 1.9), grey, steps=22, grav=.0, stiff=.35, seed=3, rad=.0085, flow=flow, jitter=.2, margin=.012))
        r, g = scalp(fn, 130, lambda p: (p[:, 1] < -.1) & (np.abs(p[:, 0]) > .5) & (np.abs(p[:, 2] - 1.45) < .2), seed=8); obs.append(strands('loose', fn, r, g * .5 + V(0, .2, -.6), .55, grey, steps=14, grav=.5, stiff=.8, wave=.4, wn=3, seed=4, rad=.0055, jitter=.3, margin=.03))
        a = np.linspace(0, 2 * np.pi, 5000); r = np.random.default_rng(4); u = r.normal(size=(2600, 3)); u /= np.linalg.norm(u, axis=1)[:, None]; q = (np.array([.02, 1.10, 1.80]) + u * [.355, .315, .335]).astype(np.float32); t = np.cross(u, [.3, 1, .2]); obs.append(strands('bunh', lambda f: f.add(f.ell((.02, 1.10, 1.80), (.36, .32, .34))), q, t, .5, grey, steps=12, grav=0, stiff=1, seed=6, rad=.006, jitter=.12, margin=.01))
        B = dict(sh=1.46, slope=.60, hunch=.25, bulk=1.22, bust=1); blouse, apron = mat('bl', .22, .9, bump=.4, scale=40, var=.6), mat('ap', .5, .85, bump=.3, scale=30, var=.2)
        T = lambda f: torso(f, B) + wrinkle(f, .034, 1.3, 5)
        cloth('blouse', lambda f: setattr(f, 'd', np.minimum(np.maximum(T(f) - .06, .55 * np.clip(-.35 - f.Z, -9, .9) * 0 + (np.where((f.Y < .1), .42 - np.abs(f.X) - np.clip(-.45 - f.Z, 0, 9) * .75, -9.))), collar(f, .62, .95, -1.0, -.62, .3, .035, .42))), blouse)
        cloth('apron', lambda f: setattr(f, 'd', np.minimum(mask(T(f) - .10, np.abs(f.X) - .78 - np.clip(-2.6 - f.Z, 0, 9) * 1.2, f.Z + 1.72, f.Y - .35), mask(T(f) - .10, np.abs(np.abs(f.X) - .66 + (f.Z + 1.7) * .04) - .10, f.Y - .9, -2.0 - f.Z))), apron)
        cloth('neckskin', lambda f: setattr(f, 'd', mask(torso(f, B) - .01, -1.15 - f.Z, np.abs(f.X) - .62)), skin, .035)
        head_off = (0, -.14, -.42)
    if who == 'wei':
        obs += brows(fn, P, black, 200, .55, .09)
        Z = [1.72, 1.68, 1.40, 1.02, 1.34, .74, .62]; obs.append(shell(fn, black, Z, .03, .06, .28)); k = lambda p: (p[:, 2] > np.interp(p[:, 1], HY, Z) - .04)
        flow = lambda p: np.stack([.75 * np.sign(p[:, 0] + .28) * (p[:, 2] > 1.75), .65 + 0 * p[:, 0], -.75 - .5 * (p[:, 2] < 1.75)], 1)
        r, g = scalp(fn, 10000, k); top = np.clip((r[:, 2] - 1.45) / .5, 0, 1); obs.append(strands('hair', over(fn, .03, .06), r + g * .04, g * .2 + flow(r), .13 + .25 * top, black, steps=14, grav=.2, stiff=.3, seed=3, rad=.0072, flow=flow, jitter=.08, margin=.012))
        B = dict(sh=1.42, slope=.46, hunch=.0, bulk=.98); suit, sh, tie = mat('suit', .035, .78, bump=.3, scale=80, var=.15), mat('shirt', .72, .8, bump=.1, scale=60), mat('tie', .06, .35, bump=.4, scale=90, stretch=(1, 1, 3))
        T = lambda f: torso(f, B) + wrinkle(f, .022, 1.0, 1); vee = lambda f: np.clip(.62 - (-.55 - f.Z) * .335, 0, 2)
        cloth('shirt', lambda f: setattr(f, 'd', np.minimum(torso(f, B) - .01, collar(f, .455, .66, -.80, -.24, .13, .03, .36))), sh)
        cloth('tie', lambda f: setattr(f, 'd', np.minimum(mask(torso(f, B) - .06, np.abs(f.X) - .10 - np.clip(-.8 - f.Z, 0, 9) * .055, f.Y - .2, f.Z + .62), f.ell((0, -.16, -.66), (.12, .10, .12)))), tie)
        def jk(f):
            t = T(f); v = vee(f); f.d = np.maximum(t - .07, np.where(f.Y < .45, v - np.abs(f.X), -9.)); lw = np.clip(.40 - np.abs(f.Z + 1.05) * .28, 0, 1); lap = mask(t - .125, np.abs(np.abs(f.X) - v - lw / 2) - lw / 2, f.Y - .42, -2.42 - f.Z); notch = mask(np.abs(f.Z + .98 + (np.abs(f.X) - v) * -.35) - .018, v + .16 - np.abs(f.X)); f.d = np.minimum(f.d, np.maximum(lap, -notch)); f.add(collar(f, .60, .86, -.98, -.44, .55, .035, .42), .02)
            f.d = np.minimum(f.d, mask(t - .10, np.abs(f.X - .95) - .24, np.abs(f.Z + 1.75 + (f.X - .95) * .1) - .035, f.Y - .3))
        cloth('jacket', jk, suit); head_off = (0, -.02, -.12)
    e = pose(obs, P); e.location = tuple(e.location[i] + head_off[i] for i in range(3))
    world(.0); rig = bpy.data.objects.new('rig', None); bpy.context.collection.objects.link(rig)
    for o in list(bpy.context.collection.objects):
        if o is not rig and o.parent is None: o.parent = rig
    rig.rotation_euler = (0, 0, TURN[who])
    if who == 'ho':   # 站前的霧光：主光從左後方來，右半邊沉進黑裡
        area(-5.5, -1.6, 2.6, (0, -.4, .6), 640, 1.2); area(4.5, 5.5, 3.5, (0, 0, .5), 380, 1.2); area(1, -9, 0, (0, 0, .4), 7, 4); cam(.6, -12.5, .1, (.05, -.2, -.12), 82)
    if who == 'man':  # 頭上一顆燈泡，加上鍋子的蒸氣反光
        area(3.4, -4.2, 3.4, (0, -.3, .8), 620, 2.6); area(-5, 4.5, 2.5, (0, 0, .5), 420, 1.5); area(-1, -9, -2, (0, 0, .3), 10, 4); cam(0, -12.5, .2, (0, 0, -.10), 78)
    if who == 'wei':  # 玻璃門外的冷光從右邊切過來
        area(5.4, -2.6, 1.8, (0, -.3, .7), 640, 2.0); area(-4.5, 5, 3.5, (0, 0, .4), 330, 1.2); area(-1, -9, 0, (0, 0, .4), 8, 4); cam(0, -12.4, .1, (0, 0, -.10), 82)
    render(f'{who}_{face}', 800, 1120, 40, alpha=True)
if __name__ == '__main__':
    who = sys.argv[1]
    for f in (sys.argv[2:] or list(FACES[who])): person(who, f, None)
