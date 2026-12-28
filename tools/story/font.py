#!/usr/bin/env python3
"""把開源字型縮成只留這款故事用到的字，存成 woff2。
用法：python3 tools/story/font.py <slug> <字型.ttf> <輸出名> [wght=700]
需要 fonttools、brotli。改了故事文字以後要重跑，不然新字會變成系統字型。"""
import sys, glob, os, re, subprocess
slug, src, out, *rest = sys.argv[1:]
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
txt = ''.join(chr(c) for c in range(32, 127)) + '　、。，．・：；！？「」『』（）《》〈〉〔〕【】—…～％＋－／＝×○●★☆→←↑↓①②③④⑤⑥⑦⑧⑨⑩½'
for f in glob.glob(f'{root}/{slug}/**/*.js', recursive=True) + glob.glob(f'{root}/tools/story/engine/*.js') + [f'{root}/{slug}/index.html']:
    txt += open(f, encoding='utf8').read()
os.makedirs(f'{root}/{slug}/font', exist_ok=True)
tmp = src
if rest:
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    f = instantiateVariableFont(TTFont(src), {k: float(v) for k, v in (x.split('=') for x in rest)})
    tmp = f'/tmp/{out}-inst.ttf'; f.save(tmp)
open(f'/tmp/{out}-chars.txt', 'w', encoding='utf8').write(''.join(sorted(set(txt))))
dst = f'{root}/{slug}/font/{out}.woff2'
subprocess.run([sys.executable, '-m', 'fontTools.subset', tmp, f'--text-file=/tmp/{out}-chars.txt', '--flavor=woff2', '--layout-features=*', f'--output-file={dst}'], check=True)
print(dst, os.path.getsize(dst) // 1024, 'KB')
