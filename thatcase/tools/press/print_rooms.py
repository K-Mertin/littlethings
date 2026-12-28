"""把 rooms.py 算好的圖拆版、描線、印出來：python print_rooms.py lobby …  → /tmp/rooms/<名字>.png"""
import sys, numpy as np
from scipy import ndimage as nd
from press import *


def plates(name, lo=.16, mid=.42, gain=1.0, line=1.0, shade=1.0, sunset=0, night=0):
    z = np.load(f'/tmp/rooms/{name}.npz'); L = z['clay'].mean(2); L = np.maximum(nd.zoom(L, 2, order=1), 0); v = z['ids']; air = (v[..., 1] < .001) | (not night) & ((np.abs(v[..., 0] - v[..., 1]) < 1e-4) & (np.abs(v[..., 0] - v[..., 2]) < 1e-4)); L = L / np.percentile(L[~air], 92) * gain; f = np.clip(z['flat'], 0, 1); f[air] = 0; L[air] = 1; h, w = L.shape
    if 'lit' in z.files: q = z['lit'][..., 0]; L = np.maximum(L, q); f = np.where((air & (q > .5))[..., None], np.clip(z['flat'], 0, 1), f); air = air & (q < .5)
    n = z['normal']; i = z['ids']; e = np.zeros((h, w))
    for dy, dx in ((0, 1), (1, 0)):
        a = np.roll(n, (dy, dx), (0, 1)); who = i[..., 2] > .5; nn = (np.abs(n - a).sum(2) > .5) & ~who; ii = np.abs(i[..., 0] - np.roll(i[..., 0], (dy, dx), (0, 1))) > .002; d = i[..., 1]; r = np.roll(d, (dy, dx), (0, 1)); dd = np.abs(d - r) > .06 * np.minimum(d, r)
        e = np.maximum(e, np.where(dd, 1., np.where(nn, .8, np.where(ii, .75, 0))))
    e[:2] = e[-2:] = 0; e[:, :2] = e[:, -2:] = 0
    dep = np.clip(i[..., 1], 1, 60); near = np.clip(1.25 - np.log(dep) / 4.4, .35, 1.1)
    thick = nd.gaussian_filter(e, .75) * 2.6 * near; keep = noise(h, w, 34, 5) * .5 + noise(h, w, 9, 6) * .5
    ln = np.clip((thick - .42 - .13 * keep) * 3, 0, 1) * line
    ln *= np.where((keep > 1.45) & (e < .95), 0, 1)
    S = nd.gaussian_filter(L, .8); s1 = np.clip((mid - S) / .06 + .5, 0, 1); s2 = np.clip((lo - S) / .05 + .5, 0, 1); grad = np.clip((.8 - S) / .8, 0, 1)
    k = f[..., 2]; g = np.maximum(f[..., 0], 0); c = f[..., 1]
    g2 = np.clip(g + s1 * .9 * shade * (1 - g), 0, 1); k2 = np.clip(k + (1 - k) * ((s1 * g + s2 * (1 - s1 * g)) * .42 + s2 * .2 * s1 + grad * .07) * shade, 0, 1)
    k2 = np.where(k > .8, k, k2)
    # 深色東西的亮邊：反白線
    dark = k > .8; k2 = np.where(dark & (ln > .5) & (S > lo), 0, k2); g2 = np.where(dark & (ln > .5) & (S > lo), .6, g2)
    k2 = np.where(~dark, np.maximum(k2, ln), k2)
    if sunset: y = np.linspace(0, 1, h)[:, None] * np.ones((1, w)); c = np.where(air, np.clip(.2 + y * 1.1, 0, .7), c)
    if night: k2 = np.where((f[..., 2] > .8) & (L > .5) & (i[..., 1] < 14), np.maximum(ln * .0 + .72, 0), k2)
    return dict(g=g2, c=c, k=k2)


def cover(p):
    """封面：長桌盡頭，坐主位的是陳協理。"""
    import people as P
    S = Sheet(640, 900, .47, 4); P.EX['calm']['name'] = 'calm'; P.tree.body(S); P.tree.face(S, P.EX['calm']); H, W = S.a.shape; x, y = 720 - W // 2, 742 - H
    for k in 'gck': q = p[k][y:y + H, x:x + W]; q[:] = q * (1 - S.a) + S.p[k] * S.a
    return p


CFG = {'exit': dict(sunset=1), 'night': dict(shade=.55, night=1), 'rooftop': dict(sunset=1), 'gate': dict(sunset=1), 'e_ontime': dict(sunset=1)}
def room(n):
    p = plates(n, **CFG.get(n, {}))
    if n == 'cover': return cover(p)
    import stills
    return stills.with_tree(p) if n == 'e_tree' else stills.with_gm(p) if n == 'gmscreen' else p


if __name__ == '__main__':
    for n in sys.argv[1:]:
        p = room(n); press(p, pitch=5.2, wob=.8, seed=sum(map(ord, n))).save(f'/tmp/rooms/{n}.png')
