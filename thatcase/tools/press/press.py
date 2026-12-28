"""紙、三塊版、一枝筆：把形狀印成三色特別色的雜誌插圖。
三塊版＝暖灰 G、磚紅 C、藍黑 K，每塊存 0..1 的網點濃度；最後過網、加油墨顆粒、錯版，疊到紙上。"""
import numpy as np, re
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd

PAPER = np.array([234, 227, 212.]) / 255
INK = {'g': np.array([176, 166, 150.]) / 255, 'c': np.array([176, 78, 56.]) / 255, 'k': np.array([29, 35, 49.]) / 255}
rng = np.random.default_rng(7)


def noise(h, w, scale, seed=0, octaves=1):
    r = np.random.default_rng(seed); out = np.zeros((h, w))
    for o in range(octaves):
        s = max(1.5, scale / 2 ** o); a = r.standard_normal((int(h / s) + 4, int(w / s) + 4))
        out += nd.zoom(a, (h / (a.shape[0] - 3), w / (a.shape[1] - 3)), order=3)[:h, :w] / 2 ** o
    return out / out.std()


# ---------- 形狀 ----------
def spline(txt, closed=True, n=10):
    """'x,y x,y! …' 走過這些點的平滑曲線；有 ! 的是尖角。"""
    pts = [(tuple(float(v) for v in p.rstrip('!').split(',')), p.endswith('!')) for p in txt.split()]
    P = [np.array(p) for p, _ in pts]; C = [c for _, c in pts]; N = len(P); out = []
    segs = N if closed else N - 1
    for i in range(segs):
        p1, p2 = P[i], P[(i + 1) % N]
        p0 = P[i - 1] if (closed or i > 0) and not C[i] else 2 * p1 - p2 if not C[i] else p1
        p3 = P[(i + 2) % N] if (closed or i + 2 < N) and not C[(i + 1) % N] else p2
        d = np.linalg.norm(p2 - p1) + 1e-6
        t1 = (p2 - p0); t2 = (p3 - p1)
        t1 = t1 / (np.linalg.norm(t1) + 1e-6) * d if not C[i] else (p2 - p1) * .9
        t2 = t2 / (np.linalg.norm(t2) + 1e-6) * d if not C[(i + 1) % N] else (p2 - p1) * .9
        for k in range(n):
            t = k / n; h = (2 * t**3 - 3 * t**2 + 1, t**3 - 2 * t**2 + t, -2 * t**3 + 3 * t**2, t**3 - t**2)
            out.append(h[0] * p1 + h[1] * t1 * .8 + h[2] * p2 + h[3] * t2 * .8)
    if not closed: out.append(P[-1])
    return np.array(out)


def ell(cx, cy, rx, ry, rot=0, n=48, a0=0, a1=360):
    t = np.radians(np.linspace(a0, a1, n, endpoint=a1 - a0 < 360)); x, y = rx * np.cos(t), ry * np.sin(t); r = np.radians(rot)
    return np.stack([cx + x * np.cos(r) - y * np.sin(r), cy + x * np.sin(r) + y * np.cos(r)], 1)


def shape(s, closed=True):
    return spline(s, closed) if isinstance(s, str) else np.asarray(s, float)


class Sheet:
    """一張要印的圖。單位是設計座標，S 是放大倍率。"""
    def __init__(self, w, h, S=1.5, ss=2, seed=1):
        self.w, self.h, self.S, self.ss = w, h, S, ss; self.H, self.W = int(h * S), int(w * S)
        self.a = np.zeros((self.H, self.W)); self.p = {k: np.zeros((self.H, self.W)) for k in 'gck'}; self.seed = seed; self.ox = self.oy = 0; self.lines = np.zeros((self.H, self.W))

    def mask(self, polys):
        s = self.S * self.ss; im = Image.new('L', (self.W * self.ss, self.H * self.ss)); d = ImageDraw.Draw(im)
        for p in polys if isinstance(polys, list) else [polys]:
            if len(p) > 2: d.polygon([((x + self.ox) * s, (y + self.oy) * s) for x, y in p], fill=255)
        return np.asarray(im.resize((self.W, self.H), Image.BOX), float) / 255

    def fill(self, s, g=0, c=0, k=0, clip=None):
        m = self.mask(shape(s)) if not isinstance(s, np.ndarray) or s.ndim == 2 and s.shape[1] == 2 else s
        if clip is not None: m = m * clip
        for n, v in zip('gck', (g, c, k)): self.p[n] = self.p[n] * (1 - m) + v * m
        self.a = np.maximum(self.a, m); self.lines *= 1 - m; return m

    def add(self, s, g=0, c=0, k=0, clip=None, soft=0):
        m = self.mask(shape(s)) if not (isinstance(s, np.ndarray) and s.shape == (self.H, self.W)) else s
        if soft: m = nd.gaussian_filter(m, soft * self.S)
        if clip is not None: m = m * clip
        for n, v in zip('gck', (g, c, k)):
            if v > 0: self.p[n] = np.maximum(self.p[n], np.minimum(1, self.p[n] + v * m))
            elif v < 0: self.p[n] = np.clip(self.p[n] + v * m, 0, 1)
        return m

    def pen(self, s, w=2.6, closed=False, gap=0, taper=.55, k=1, white=False, clip=None):
        """一筆：粗細會變，頭尾收細；gap 是中間斷開的機會。"""
        p = shape(s, closed)
        if closed: p = np.vstack([p, p[:1]])
        seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; L = seg[-1]
        if L < 1: return
        n = max(4, int(L / 3)); t = np.linspace(0, L, n); q = np.stack([np.interp(t, seg, p[:, i]) for i in (0, 1)], 1)
        self.seed += 1; r = np.random.default_rng(self.seed * 31)
        wob = nd.gaussian_filter1d(r.standard_normal((n, 2)), 9, axis=0) * 1.9; q = q + wob
        tan = np.gradient(q, axis=0); tan /= np.linalg.norm(tan, axis=1, keepdims=True) + 1e-6; nor = np.stack([-tan[:, 1], tan[:, 0]], 1)
        u = t / L; prof = np.minimum(1, np.minimum(u, 1 - u) * L / 26) ** .7 * taper + (1 - taper)
        prof = prof * (1 + .55 * nd.gaussian_filter1d(r.standard_normal(n), 7) * 2.2); prof = np.clip(prof, .25, 1.9)
        half = (w / 2 * prof)[:, None]
        if gap:
            g = nd.gaussian_filter1d(r.standard_normal(n), 4); g /= g.std() + 1e-6; half = half * (g < 1.9 - gap)[:, None]
        polys = [np.array([q[i] + nor[i] * half[i], q[i + 1] + nor[i + 1] * half[i + 1], q[i + 1] - nor[i + 1] * half[i + 1], q[i] - nor[i] * half[i]]) for i in range(n - 1) if half[i] > .05 and half[i + 1] > .05]
        m = self.mask(polys)
        if clip is not None: m = m * clip
        if white:
            for z in 'gck': self.p[z] *= 1 - m
        else:
            self.p['k'] = np.maximum(self.p['k'], m * k); self.a = np.maximum(self.a, m)

    def text(self, x, y, s, size, font, k=1, c=0, white=False, rot=0, anchor='mm', track=0):
        sc = self.S * self.ss; f = ImageFont.truetype(font, int(size * sc)); im = Image.new('L', (self.W * self.ss, self.H * self.ss)); d = ImageDraw.Draw(im)
        if track:
            tw = sum(f.getlength(ch) for ch in s) / sc + track * (len(s) - 1); cx = x - tw / 2 if anchor[0] == 'm' else x
            for ch in s: d.text((cx * sc, y * sc), ch, font=f, fill=255, anchor='l' + anchor[1]); cx += f.getlength(ch) / sc + track
        else: d.text((x * sc, y * sc), s, font=f, fill=255, anchor=anchor)
        if rot: im = im.rotate(rot, center=(x * sc, y * sc), resample=Image.BICUBIC)
        m = np.asarray(im.resize((self.W, self.H), Image.BOX), float) / 255
        if white:
            for z in 'gck': self.p[z] *= 1 - m
        else:
            self.p['k'] = np.maximum(self.p['k'], m * k); self.p['c'] = np.maximum(self.p['c'], m * c)
            if c and not k: self.p['k'] *= 1 - m


# ---------- 印 ----------
def screen(v, pitch, ang, seed):
    """把連續濃度變成網點；0 和 1 附近保持乾淨。"""
    h, w = v.shape; y, x = np.mgrid[0:h, 0:w]; a = np.radians(ang); u, z = (x * np.cos(a) + y * np.sin(a)) / pitch, (-x * np.sin(a) + y * np.cos(a)) / pitch
    d = (np.cos(2 * np.pi * u) + np.cos(2 * np.pi * z)) / 4 + .5
    d = d + noise(h, w, 2.2, seed) * .035
    # 等面積化
    q = np.linspace(0, 1, 257); cd = np.quantile(d[::3, ::3], q); d = np.interp(d, cd, q)
    s = np.clip((v - (1 - d)) * pitch * .42 + .5, 0, 1)
    solid = nd.maximum_filter(v, 3) > .93   # 實心的邊、筆畫、字：不過網，保持俐落
    s = np.where(solid & (v > .02), np.clip((v - .5) * 2.4 + .5, 0, 1), s)
    return np.where(v > .97, 1, np.where(v < .03, 0, s))


def press(p, alpha=None, pitch=5.2, wob=.8, seed=3, shift=((1.6, -1.1), (-1.3, 1.5), (0, 0)), paper=True):
    h, w = p['k'].shape; y, x = np.mgrid[0:h, 0:w].astype(float)
    dx, dy = noise(h, w, 26, seed) * wob * .6 + noise(h, w, 9, seed + 1) * wob * .22, noise(h, w, 26, seed + 2) * wob * .6 + noise(h, w, 9, seed + 3) * wob * .22
    warp = lambda m, s=(0, 0): nd.map_coordinates(m, [y + dy - s[1], x + dx - s[0]], order=1, mode='nearest')
    G = screen(warp(p['g'], shift[0]), pitch, 15, seed + 5); C = screen(warp(p['c'], shift[1]), pitch, 75, seed + 6); K = screen(warp(p['k'], shift[2]), pitch, 45, seed + 7)
    # 油墨吃不滿的地方
    speck = noise(h, w, 2, seed + 8) + .7 * noise(h, w, 9, seed + 9); big = noise(h, w, 60, seed + 10)
    G = G * (1 - .5 * (speck > 2.35)) * (.94 + .04 * big.clip(-1, 1)); C = C * (1 - .55 * (speck > 2.2)) * (.95 + .04 * big.clip(-1, 1)); K = K * (1 - .32 * (speck > 2.5))
    out = np.ones((h, w, 3)) * PAPER
    for m, n in ((G, 'g'), (C, 'c'), (K, 'k')): out = out * (1 - m[..., None] * (1 - INK[n] / (1 if n != 'k' else 1)))
    out = np.clip(out, INK['k'] * .82, 1)
    im = (out * 255).round().astype('uint8')
    if alpha is None: return Image.fromarray(im)
    A = (np.clip(warp(alpha) * 1.6 - .3, 0, 1) * 255).astype('uint8'); return Image.fromarray(np.dstack([im, A]))
