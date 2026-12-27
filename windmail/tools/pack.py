#!/usr/bin/env python3
"""bake.js 的 PNG 疊上水彩紙的紋理，存成 windmail/img/*.webp；另外做一張給角色用的蠟筆顆粒 grain.webp。
用法：python3 windmail/tools/pack.py <PNG 資料夾>（需要 pillow、numpy、scipy）"""
import sys, glob, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img'); os.makedirs(out, exist_ok=True)
r = np.random.default_rng(7)
for f in sorted(glob.glob(sys.argv[1] + '/*.png')):
    a = np.asarray(Image.open(f).convert('RGB')).astype(float); h, w, _ = a.shape
    n = G(r.normal(size=(h, w)), 1.1); n /= n.std(); m = G(r.normal(size=(h, w)), 3.2); m /= m.std(); big = G(r.normal(size=(h // 8 + 1, w // 8 + 1)), 9); big /= big.std(); big = np.asarray(Image.fromarray(big).resize((w, h), 3))
    tooth = np.clip(1 + .022 * n + .02 * m + .018 * big, .8, 1.12)[..., None]      # 紙的凹凸
    pits = (n + .7 * m > 2.7)[..., None]                                           # 沒塗到的小白點
    a = a * tooth; a = np.where(pits, a * .55 + np.array([255, 246, 224]) * .45, a)
    p = f'{out}/{os.path.basename(f)[:-4]}.webp'; Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize((1200, 1000), 1).save(p, quality=54, method=6); print(p[-24:], os.path.getsize(p) // 1024, 'KB')
s = 320; n = r.normal(size=(s, s)); t = G(n, (1, 5), mode='wrap'); t /= t.std(); u = G(r.normal(size=(s, s)), 1, mode='wrap'); u /= u.std(); v = .7 * t + .7 * u
g = np.zeros((s, s, 4)); d = v > .75; l = v < -.9; g[d] = [60, 20, 30, 0]; g[l] = [255, 248, 226, 0]; g[..., 3] = np.where(d, np.clip((v - .75) * 20, 0, 20), np.where(l, np.clip((-v - .9) * 110, 0, 95), 0))
Image.fromarray(g.astype('uint8'), 'RGBA').save(f'{out}/grain.webp', quality=60, method=6); print('grain', os.path.getsize(f'{out}/grain.webp') // 1024, 'KB')
