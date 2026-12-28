"""把算好的圖洗成銀鹽照片。python grade.py bg street …｜char ho_calm …｜photo f13 …"""
import sys, os, math, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter as G, uniform_filter as U, map_coordinates, zoom
FONT = '/home/claude/fonts/f13-serif900.ttf'; HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.environ.get('OUT', '/tmp/f13/raw'); IMG = os.environ.get('IMG') or os.path.abspath(HERE + '/../../img'); os.makedirs(IMG, exist_ok=True)
def load(n, size=None):
    a = Image.open(f'{RAW}/{n}.png').convert('RGBA'); a = a.resize(size, Image.LANCZOS) if size else a; return np.asarray(a, np.float32) / 255
lum = lambda a: a[..., 0] * .30 + a[..., 1] * .59 + a[..., 2] * .11
def kuwahara(x, r):   # 溴油畫法的刷痕：把電腦算圖太滑的地方揉成一塊一塊
    P = 3 * r; x0 = x; x = np.pad(x, P, mode='reflect'); m = U(x, r + 1); s = U(x * x, r + 1) - m * m; o = (r + 1) // 2; best = np.full(x.shape, 9., np.float32); out = x.copy()
    for dy, dx in ((-o, -o), (-o, o), (o, -o), (o, o), (0, -o), (0, o), (-o, 0), (o, 0)):
        mm = np.roll(m, (dy, dx), (0, 1)); ss = np.roll(s, (dy, dx), (0, 1)); q = ss < best; best[q] = ss[q]; out[q] = mm[q]
    return out[P:-P, P:-P]
def noise(sh, seed, sig): r = np.random.default_rng(seed); n = G(r.normal(size=sh).astype(np.float32), sig); return n / n.std()
def curve(x, lo, hi, g, toe=.5):
    x = np.clip((x - lo) / (hi - lo), 0, 1) ** g; return x * (1 - toe) + toe * (x * x * (3 - 2 * x))
SH, MID, HI = np.array([9, 10, 12.]), np.array([96, 100, 102.]), np.array([238, 230, 211.])   # 冷黑、硒灰、暖白
def tone(x, sh=SH, mid=MID, hi=HI):
    x = np.clip(x, 0, 1)[..., None]; return np.where(x < .45, sh + (mid - sh) * x / .45, mid + (hi - mid) * (x - .45) / .55)
RSH, RMID, RHI = np.array([8, 3, 3.]), np.array([128, 20, 12.]), np.array([255, 120, 84.])
def scratches(sh, seed, n=7, dust=70):
    r = np.random.default_rng(seed); d = np.zeros(sh, np.float32); h, w = sh
    for _ in range(dust):
        y, x = r.integers(4, h - 4), r.integers(4, w - 4); s = r.integers(1, 3); d[y:y + s, x:x + s] += r.uniform(.15, .6) * r.choice([1, 1, -1])
    for _ in range(n):
        y, x = r.uniform(0, h), r.uniform(0, w); L = int(r.uniform(20, 130)); a = r.normal(1.57, .25); c = r.normal(0, .01)
        for i in range(L):
            a += c; y += np.sin(a); x += np.cos(a)
            if 0 <= int(y) < h and 0 <= int(x) < w: d[int(y), int(x)] += .22
    return G(d, .55)
def expose(x, seed, lo=None, hi=None, g=1., toe=.5, kw=5, kmix=.7, grain=.036, hal=.35, vig=.45, soft=.8, dust=70, over=.10):
    a, b = np.percentile(x, 1.), np.percentile(x, 99.4); lo = a - .04 * (b - a) if lo is None else lo; hi = b + over * (b - a) if hi is None else hi; y = curve(x, lo, hi, g, toe)
    if kw: k = kuwahara(y, kw); y = y * (1 - kmix) + k * kmix
    y = G(y, soft); b = np.clip(y - .62, 0, 1); y = y + G(b, 14) * hal * 1.3 + G(b, 50) * hal * 1.0     # 亮的地方往外暈
    h, w = y.shape; Y, X = np.mgrid[0:h, 0:w]; q = np.sqrt(((X / w - .5) * 1.05) ** 2 + ((Y / h - .48)) ** 2) * 1.42; un = G(np.random.default_rng(seed + 9).normal(size=(h // 40 + 2, w // 40 + 2)), 2.2); un = zoom(un / un.std(), (h / un.shape[0], w / un.shape[1]), order=1)[:h, :w]
    y = y * (1 - vig * np.clip(q + un * .06, 0, 1.3) ** 2.4)
    gr = noise(y.shape, seed, .75) * .6 + noise(y.shape, seed + 1, 1.5) * .5 + noise(y.shape, seed + 2, 3.5) * .22; y = y + gr * grain * (.35 + 1.3 * np.sqrt(np.clip(y, 0, 1)) * (1.15 - np.clip(y, 0, 1)))
    return y + scratches(y.shape, seed + 5, dust=dust) * .5
SET = {   # 每張底片的曝光：lo hi 是黑白兩端，g 越大越暗
 'street': dict(g=1.15, kw=3, toe=.55, over=.22, vig=.6), 'station': dict(g=1.15, toe=.55, over=.25, vig=.6), 'nightstreet': dict(g=1.15, kw=3, toe=.4, over=.15, hal=.2), 'cover': dict(g=1.0, toe=.6), 'door': dict(g=1.1, toe=.5), 'studio': dict(g=.9), 'backroom': dict(g=.82), 'noodle': dict(g=.95), 'darkroom': dict(g=1.0),
 'tower': dict(hal=.18, over=0), 'dormin': dict(g=.85), 'archive': dict(g=.95), 'pit': dict(g=1.1, toe=.6, over=.15), 'hotel': dict(g=.85), 'zhukeng': dict(g=1.1, kw=3, over=.18), 'hotelyard': dict(g=1.1, over=.15), 'fire': dict(g=1.1, kw=3, toe=.6, vig=.55), 'hoteldine': dict(g=.85), 'hotelroom': dict(g=.85), 'plaza': dict(kw=3, g=1.1, over=.12), 'wall': dict(kw=3), 'gallery': dict(kw=3), 'stopclock': dict(g=1.1, over=.12), 'letters': dict(kw=3), 'harbor2': dict(kw=3),
}
def bg(n, W=1200, H=1002, q=62):
    a = load(n, (W, H)); x = lum(a); x = x[:1000]; a = a[:1000]; n in ('doornight', 'fin14') and x.__setitem__(slice(0, 16), x[17:18]); seed = sum(map(ord, n)); y = expose(x, seed, **SET.get(n, {})); c = tone(y)
    if n in ('darkroom', 'fire'): c = tone(y, RSH, RMID, RHI)
    else:   # 只留紅色：安全燈的光
        r = np.clip((a[..., 0] - np.maximum(a[..., 1], a[..., 2]) * 1.25 - .01) * 5, 0, 1); r = G(r, 4)[..., None] if n in ('door', 'studio', 'backroom', 'dormin') else 0
        c = c * (1 - r) + tone(y * 1.15, RSH, RMID, RHI) * r
    save(c, n, q)
def save(c, n, q=62, alpha=None):
    c = np.clip(c + np.random.default_rng(1).uniform(-.5, .5, c.shape), 0, 255).astype(np.uint8); im = Image.fromarray(c if alpha is None else np.dstack([c, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)])); p = f'{IMG}/{n}.webp'; im.save(p, quality=q, method=6, alpha_quality=70); print(n, im.size, os.path.getsize(p) // 1024, 'KB')
CH = {'ho': dict(lo=.0, hi=.95, g=.88, over=0), 'man': dict(lo=.0, hi=1.02, g=1.0), 'wei': dict(lo=.0, hi=1.0, g=.92)}
def char(n, W=640, H=896, q=58):
    a = load(n, (W, H)); al = a[..., 3]; who = n.split('_')[0]; seed = sum(map(ord, who)); x = lum(a) * (al > .02) * .92; bgv = x + (1 - al) * .0
    y = expose(bgv, seed, kw=3, kmix=.45, vig=0, grain=.055, hal=.22, soft=1.0, dust=8, toe=.4, **CH[who]); Y = np.linspace(0, 1, H)[:, None]; y = y * (1 - .75 * np.clip((Y - .55) / .45, 0, 1) ** 1.2)
    e = noise(al.shape, seed + 3, 2.2) * .10; al = np.clip((G(al, 1.3) - .5 + e * .8) * 2.6 + .5, 0, 1) * (a[..., 3] > .01); al = G(al, .7); X = np.linspace(0, 1, W)[None]; al = al * np.clip(np.minimum(X, 1 - X) / .07, 0, 1) ** .8   # 邊緣像炭筆擦過
    save(tone(y), n, q, al)
def icon(n, q=62):
    a = load(n, (200, 200)); y = expose(lum(a), sum(map(ord, n)), kw=2, kmix=.4, over=.1, g=.9, grain=.05, vig=.3, dust=6); c = tone(y)
    if n[3:] in ('coat', 'button', 'tin', 'ruler', 'repay', 'contract'): r = np.clip((a[..., 0] - np.maximum(a[..., 1], a[..., 2]) * 1.6 - .015) * 8, 0, 1)[..., None]; c = c * (1 - r) + tone(np.clip(y * (.62 if n[3:] == 'coat' else 1.35), 0, 1), RSH, RMID, RHI) * r
    save(c, n, q)
CUT = {'ic_ring': ('f13', .50, .76, .22), 'ic_brother': ('f08', .135, .485, .22), 'ic_f13': ('f13', .1, .06, .8), 'ic_f09': ('f09', .1, .1, .8), 'ic_f08': ('f08', .08, .1, .84), 'ic_f04': ('f04', .33, .3, .62)}
def cut(n):   # 線索縮圖：從原來那張照片剪一塊
    src, x, y, w = CUT[n]; im = Image.open(f'{RAW}/{src}.png'); W = im.width; im = im.convert('RGB').crop((int(x * W), int(y * W), int((x + w) * W), int((y + w) * W))).resize((200, 200), Image.LANCZOS)
    if n == 'ic_ring': from PIL import ImageDraw; ImageDraw.Draw(im).line([(100, 115), (111, 129)], fill=(255, 250, 235), width=5)
    v = expose(lum(np.asarray(im, float) / 255), sum(map(ord, n)), **{**dict(kw=0, g=.95, over=.06, toe=.5, grain=.045, vig=.2, dust=5), **{k: q for k, q in PG.get(src, {}).items() if k in ('g', 'over')}}); save(tone(v), n, 66)
PG = {'f13': dict(g=.9, over=.02, kw=0, soft=.35, grain=.036, hal=.2), 'f09': dict(g=1.0, over=.05), 'f07': dict(g=1.0)}
def print_(n, S=600, seed=None, **k): x = lum(load(n, (S, S))); return expose(x, seed or sum(map(ord, n)), **{**dict(g=.95, over=.04, toe=.6, kw=3, kmix=.35, hal=.25, vig=.35, grain=.045, dust=45, soft=.6), **PG.get(n, {}), **k})
def photo(n):
    if n == 'sheet': return sheet()
    save(tone(print_(n)), 'p_' + n, 60)
def sheet():   # 接觸印樣：十二格的底片，多出一格
    from PIL import ImageDraw, ImageFont
    S = 640; y = np.full((S, S), .035, np.float32); c, gx, gy, x0, y0 = 134, 150, 156, 26, 14; names = ['s1', 's2', 'f03', 'f04', 's5', 'f06', 'f07', 'f08', 'f09', 's10', 'f11', 'f12', 'f13']; r = np.random.default_rng(5); pos = []
    for i, n in enumerate(names):
        q, w = divmod(i, 4); x, t = x0 + w * gx + int(r.integers(-1, 2)), y0 + q * gy; pos.append((x, t)); a = lum(load(n))
        if n in ('f04', 'f11', 'f12'): a = np.asarray(Image.fromarray(a).resize((46, 46), Image.LANCZOS))   # 小圖上看得到有字，讀不出來
        im = np.asarray(Image.fromarray(a).resize((c, c), Image.LANCZOS)); y[t:t + c, x:x + c] = np.clip(expose(im, i + 3, g=.95, over=.02, kw=0, grain=.03, hal=.1, vig=.3, soft=.35, dust=3), .05, 1)
    y = y + noise(y.shape, 4, .7) * .012; y += scratches(y.shape, 8, dust=80) * .4; k = Image.fromarray(np.clip(tone(y), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(k); f = ImageFont.truetype(FONT, 13)
    for i, (x, t) in enumerate(pos): d.text((x + 3, t + c + 1), str(i + 1), font=f, fill=(196, 182, 146)); d.text((x + 60, t + c + 1), 'SAFETY' if i % 3 == 0 else '12 EXP' if i % 3 == 1 else '', font=ImageFont.truetype(FONT, 9), fill=(110, 104, 88))
    big = k.resize((S * 2, S * 2), Image.BICUBIC); d = ImageDraw.Draw(big); x, t = [2 * (v + c / 2) for v in pos[12]]; pts = [(x + math.cos(a) * (158 + 6 * math.sin(a * 3) + a * 2), t + math.sin(a) * (152 + 5 * math.cos(a * 2) + a * 1.5)) for a in np.linspace(-1.1, 5.7, 420)]; g = np.random.default_rng(2)
    for (a, b) in pts:
        d.ellipse((a - 5, b - 5, a + 5, b + 5), fill=(208, 56, 34)) if g.random() < .97 else 0
    save(np.asarray(big.resize((S, S), Image.LANCZOS), np.float32), 'p_sheet', 68)
def extra():   # 霧、顆粒、灰塵、紙紋（可以左右接起來的小圖）
    r = np.random.default_rng(3); h, w = 260, 900; f = sum(G(r.normal(size=(h, w)), (s, s * 2.6), mode=('nearest', 'wrap')) * s * 1.6 * a for s, a in ((8, .5), (20, 1), (44, 1.3))); f = (f - f.min()) / (f.max() - f.min()); Y = np.linspace(-1, 1, h)[:, None]; al = np.clip((f - .42) * 2.0, 0, 1) * np.clip(1 - np.abs(Y) ** 2.2, 0, 1) * .8; save(np.ones((h, w, 3)) * np.array([206, 212, 214.]), 'fog', 40, al)
    g = noise((256, 256), 4, .7); g = G(r.normal(size=(256, 256)), .7, mode='wrap'); g /= g.std(); c = np.where(g[..., None] > 0, 255., 0.) * np.ones(3); save(c, 'grain', 30, np.clip(np.abs(g) * .22, 0, .6))
    d = np.abs(scratches((700, 600), 77, n=9, dust=26)); save(np.ones((700, 600, 3)) * 235, 'dust', 30, np.clip(d * 1.6, 0, 1))
    p = G(r.normal(size=(300, 300)), 1.1, mode='wrap'); p2 = G(r.normal(size=(300, 300)), 26, mode='wrap'); p = 246 + p / p.std() * 2.6 + p2 / p2.std() * 5; save(np.clip(p, 0, 255)[..., None] * np.array([1, .995, .98]), 'paper', 50)
if __name__ == '__main__':
    if sys.argv[1] == 'extra': extra()
    for n in sys.argv[2:]: {'bg': bg, 'char': char, 'icon': icon, 'cut': cut, 'photo': photo}[sys.argv[1]](n)
