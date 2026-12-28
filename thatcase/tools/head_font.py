#!/usr/bin/env python3
"""標題字（Noto Serif TC 900，OFL）只留標題會用到的字：介面、章名、人名、文件抬頭、對話紀錄的名字、~ask 的問題。
用法：python head_font.py <serif900.ttf>。改了標題或人名要重跑；內文用 tools/story/font.py。"""
import re, glob, os, sys, subprocess
d = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); rd = lambda f: open(f, encoding='utf8').read()
t = ''.join(map(chr, range(32, 127))) + '　，。？！：；「」『』、…（）《》％－—·→←'
for f in [d + '/index.html', d + '/art1.js', d + '/story/meta.js'] + glob.glob(d + '/engine/*.js'): t += rd(f)
for f in glob.glob(d + '/story/ch*.js'):
    s = rd(f); t += s.split('\n', 1)[0] + ''.join(re.findall(r'^~(?:card|ask|photo|end) .*$', s, re.M)) + ''.join(re.findall(r'^>?[^\s：@*~]{1,8}：', s, re.M))
open('/tmp/head.txt', 'w', encoding='utf8').write(''.join(sorted(set(t)))); o = d + '/font/ming9.woff2'
subprocess.run([sys.executable, '-m', 'fontTools.subset', sys.argv[1], '--text-file=/tmp/head.txt', '--flavor=woff2', f'--output-file={o}'], check=True); print(o, os.path.getsize(o) // 1024, 'KB')
