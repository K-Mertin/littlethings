#!/usr/bin/env python3
"""手寫字型（芫荽 Iansui，OFL）只留便利貼、紙條會用到的字。用法：python hand_font.py <Iansui-Regular.ttf>"""
import re, glob, os, sys, subprocess
d = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); t = '　，。？！：；「」、…（）《》0123456789'
for f in glob.glob(d + '/story/ch*.js'): t += ''.join(re.findall(r'~card (?:note|letter)\n(.*?)\n~~', open(f, encoding='utf8').read(), re.S))
open('/tmp/hand.txt', 'w', encoding='utf8').write(''.join(sorted(set(t)))); o = d + '/font/hand.woff2'
subprocess.run([sys.executable, '-m', 'fontTools.subset', sys.argv[1], '--text-file=/tmp/hand.txt', '--flavor=woff2', f'--output-file={o}'], check=True); print(o, os.path.getsize(o) // 1024, 'KB')
