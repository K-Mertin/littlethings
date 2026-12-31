#!/usr/bin/env python3
"""把故事的句子錄成自然的台灣中文語音（微軟 Edge 的神經語音）。在 MK 的 Mac 上跑，雲端連不到語音服務。

要先有：python3 -m pip install --user edge-tts、ffmpeg（brew install ffmpeg）。在 repo 根目錄跑：

    python3 tools/story/voice/record.py windmail --try       先聽三種旁白，各約半分鐘，存在 windmail/tools/voice/try/
    python3 tools/story/voice/record.py windmail --ch c1     只錄第一章
    python3 tools/story/voice/record.py windmail             錄全部還沒錄的
    python3 tools/story/voice/record.py windmail --status    看錄了多少
    python3 tools/story/voice/record.py windmail --redo --ch c1 --who gu    這些重錄

    python3 tools/story/voice/record.py windmail --watch 24 --push   在背景守 24 小時：聲音通了就補錄，錄到就提交並推上去；Claude 關掉也會繼續
    python3 tools/story/voice/record.py windmail --azure     改用正式的 Azure Speech 錄（同樣的聲音）。先設 AZURE_SPEECH_KEY、AZURE_SPEECH_REGION，不用裝 edge-tts

斷線、按 Ctrl-C 都沒關係，再跑一次同一行就會從沒錄到的接著錄。

句子在 <遊戲>/tools/voice/lines.json（node tools/story/lines.mjs <遊戲> 產生），誰用什麼聲音在 <遊戲>/tools/voice/cast.json。
同一個人連著講的幾句會整段一起唸，再照每個字的時間切開，語氣才會連著走，不會一句一句重新起頭。
成品：<遊戲>/audio/index.json 和 <遊戲>/audio/<章>-<號>.mp3（好幾句接成一包，每包約 300 KB，網站的檔案數才不會超過上限）。
"""
import argparse, array, asyncio, json, math, os, random, re, shutil, ssl, subprocess, sys, time, urllib.error, urllib.request
from xml.sax.saxutils import escape

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
RATE = 24000
ap = argparse.ArgumentParser(); ap.add_argument('game'); ap.add_argument('--ch', default=''); ap.add_argument('--who', default='')
ap.add_argument('--try', dest='audition', action='store_true'); ap.add_argument('--redo', action='store_true'); ap.add_argument('--status', action='store_true'); ap.add_argument('--jobs', type=int, default=2)
ap.add_argument('--azure', action='store_true'); ap.add_argument('--watch', type=float, default=0); ap.add_argument('--push', action='store_true')
a = ap.parse_args()
G = os.path.join(ROOT, a.game); V = os.path.join(G, 'tools/voice'); OUT = os.path.join(G, 'audio'); CLIPS = os.path.join(V, 'clips')
D = json.load(open(os.path.join(V, 'lines.json'), encoding='utf-8')); LINES, RUNS = D['clips'], D['runs']
CAST = json.load(open(os.path.join(V, 'cast.json'), encoding='utf-8'))
letters = lambda t: re.sub(r'[\W_]', '', t)

# ---------- 成品包：讀出來、放回去 ----------
def unpack():
    got, p = {}, os.path.join(OUT, 'index.json')
    if not os.path.exists(p): return got
    for name, items in json.load(open(p))['packs']:
        with open(os.path.join(OUT, name + '.mp3'), 'rb') as f:
            for i, n in items: got[i] = f.read(n)
    return got

def recorded():
    got = unpack()
    if os.path.isdir(CLIPS):
        for f in os.listdir(CLIPS):
            if f.endswith('.mp3'): got[f[:-4]] = open(os.path.join(CLIPS, f), 'rb').read()
    return got

def repack():
    got = recorded(); extra = [i for i in got if i not in LINES]
    if not any(i in LINES for i in got): return
    packs, cur, size, ch, no = [], [], 0, None, 0
    def flush():
        nonlocal cur, size, no
        if cur: packs.append((f'{ch}-{no}', cur)); no += 1
        cur, size = [], 0
    for i, c in LINES.items():
        if i not in got: continue
        if c['c'] != ch: flush(); ch, no = c['c'], 0
        elif size > 300_000: flush()
        cur.append(i); size += len(got[i])
    flush(); os.makedirs(OUT, exist_ok=True)
    for name, ids in packs:
        with open(os.path.join(OUT, name + '.tmp'), 'wb') as f:
            for i in ids: f.write(got[i])
        os.replace(os.path.join(OUT, name + '.tmp'), os.path.join(OUT, name + '.mp3'))
    with open(os.path.join(OUT, 'index.tmp'), 'w') as f: json.dump({'packs': [[n, [[i, len(got[i])] for i in ids]] for n, ids in packs]}, f, separators=(',', ':'))
    os.replace(os.path.join(OUT, 'index.tmp'), os.path.join(OUT, 'index.json'))
    names = {n + '.mp3' for n, _ in packs}
    for f in os.listdir(OUT):
        if re.fullmatch(r'\w+-\d+\.mp3', f) and f not in names: os.remove(os.path.join(OUT, f))
    n = sum(len(x) for _, x in packs); mb = sum(len(got[i]) for _, x in packs for i in x) / 1e6
    print(f'收成 {len(packs)} 包：{n}/{len(LINES)} 句，{mb:.1f} MB' + (f'；拿掉 {len(extra)} 句已經不用的' if extra else ''))

# ---------- 聲音 ----------
def style(who, face, narrator=None):
    c = dict(CAST['cast'].get(who) or CAST['cast']['narrator'])
    if who == 'narrator' and narrator: c = dict(narrator)
    m = CAST['faces'].get(face, {}) if who != 'narrator' else {}
    r, p = c.get('rate', 0) + m.get('rate', 0), c.get('pitch', 0) + m.get('pitch', 0)
    return c['voice'], f'{r:+d}%', f'{p:+d}Hz'

def readable(t):   # 只改唸法，不改畫面上的字
    for k, v in CAST.get('say', {}).items(): t = t.replace(k, v)
    t = re.sub(r'(……|…|——)+', '，', t); t = re.sub(r'[，、]+([，。！？])', r'\1', t); t = re.sub(r'([。！？])，', r'\1', t).strip('，、 ')
    return t if re.search(r'[。！？，]$', t) else t + '。'

def ff(args, data): return subprocess.run(['ffmpeg', '-v', 'error', '-nostdin' if data is None else '-hide_banner', *args], input=data, stdout=subprocess.PIPE, check=True).stdout
def decode(mp3): x = array.array('h'); b = ff(['-i', 'pipe:0', '-ac', '1', '-ar', str(RATE), '-f', 's16le', 'pipe:1'], mp3); x.frombytes(b[:len(b) // 2 * 2]); return x
def encode(pcm): return ff(['-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', '-f', 'mp3', 'pipe:1'], pcm.tobytes())
FR = RATE // 100   # 10 毫秒一格
def levels(x): return [math.sqrt(sum(v * v for v in x[i:i + FR]) / FR) for i in range(0, len(x) - FR + 1, FR)]

TRIES = 12
async def synth(text, st, tries=12):
    """回傳 (PCM, [(字, 開始秒, 結束秒), …])"""
    import edge_tts
    if os.environ.get('TTS_CA'):
        import edge_tts.communicate as ec; ec._SSL_CTX = ssl.create_default_context(cafile=os.environ['TTS_CA'])
    voice, rate, pitch = st; err = None
    for k in range(tries):
        try:
            async def go():
                buf, words = bytearray(), []
                async for c in edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary='WordBoundary').stream():
                    if c['type'] == 'audio': buf += c['data']
                    elif c['type'] == 'WordBoundary': words.append((c['text'], c['offset'] / 1e7, (c['offset'] + c['duration']) / 1e7))
                return bytes(buf), words
            mp3, words = await asyncio.wait_for(go(), 60)
            if len(mp3) < 500: raise RuntimeError('沒有聲音')
            return await asyncio.to_thread(decode, mp3), words
        except (KeyboardInterrupt, asyncio.CancelledError): raise
        except Exception as e: err = e; await asyncio.sleep(min(30, 1.6 ** k) + random.random())
    raise RuntimeError(f'試了 {tries} 次都不行：{err}')

# 正式的 Azure：沒有每個字的時間，所以句子中間放一段停頓，再照停頓切開
AZ_GAP = 60 / float(os.environ.get('AZURE_PER_MIN', '18'))   # 免費層每分鐘最多 20 次
az_next = 0
def az_call(texts, st):
    voice, rate, pitch = st; key, region = os.environ.get('AZURE_SPEECH_KEY'), os.environ.get('AZURE_SPEECH_REGION')
    body = '<break time="900ms"/>'.join(escape(t) for t in texts)
    ssml = f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-TW"><voice name="{voice}"><prosody rate="{rate}" pitch="{pitch}">{body}</prosody></voice></speak>'
    req = urllib.request.Request(os.environ.get('AZURE_TTS_URL') or f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1', data=ssml.encode(), method='POST', headers={
        'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'littleland-recorder'})
    with urllib.request.urlopen(req, timeout=60) as res: return res.read()

async def az_synth(texts, st, tries=8):
    global az_next; err = None
    for k in range(tries):
        now = time.time(); at = max(now, az_next); az_next = at + AZ_GAP; await asyncio.sleep(at - now)
        try:
            mp3 = await asyncio.to_thread(az_call, texts, st)
            if len(mp3) < 500: raise RuntimeError('沒有聲音')
            return await asyncio.to_thread(decode, mp3)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403): print(f'Azure 金鑰或區域不對（HTTP {e.code}）', flush=True); os._exit(1)
            err = e; await asyncio.sleep(min(60, 5 * 2 ** k))
        except Exception as e: err = e; await asyncio.sleep(min(60, 3 * 2 ** k))
    raise RuntimeError(f'試了 {tries} 次都不行：{err}')

def split_gaps(pcm, texts):
    """在最長的 N-1 段安靜的地方切。停頓數不夠、或切出來的長短不像話就回傳 None"""
    lv = levels(pcm); top = max(lv or [0]); gaps, st = [], None
    for i, v in enumerate(lv + [top + 1]):
        if v < max(45, top * .018): st = i if st is None else st
        elif st is not None:
            if st > 0 and i < len(lv): gaps.append((i - st, st))
            st = None
    gaps = sorted(sorted(gaps, reverse=True)[:len(texts) - 1], key=lambda g: g[1])
    if len(gaps) < len(texts) - 1 or any(g[0] < 80 for g in gaps): return None
    cuts = [0] + [(s + n // 2) * FR for n, s in gaps] + [len(pcm)]; out = [pcm[x:y] for x, y in zip(cuts, cuts[1:])]
    return out if all(len(o) / RATE > .07 * len(letters(t)) for o, t in zip(out, texts)) else None

def split(pcm, words, texts):
    """照字的時間把一整段切回一句一句。對不起來就回傳 None（改成一句一句錄）"""
    lv, cuts, w = levels(pcm), [0], 0
    for n, t in enumerate(texts[:-1]):
        need, have = len(letters(t)), 0
        while w < len(words) and have < need: have += len(letters(words[w][0])); w += 1
        if have != need or w >= len(words) or w == 0: return None
        lo, hi = int((words[w - 1][2] - .04) * 100), int((words[w][1] + .04) * 100)
        lo = max(0, min(lo, len(lv) - 2)); hi = max(lo + 1, min(hi, len(lv)))
        base = min(lv[lo:hi]); quiet = [i for i in range(lo, hi) if lv[i] <= base * 1.3 + 12]; cuts.append(quiet[len(quiet) // 2] * FR)
    cuts.append(len(pcm)); out = [pcm[x:y] for x, y in zip(cuts, cuts[1:])]
    return out if all(len(o) / RATE > .07 * len(letters(t)) for o, t in zip(out, texts)) else None

def finish(x):   # 剪掉頭尾空白、音量拉到一樣大、頭尾淡一下
    lv = levels(x); top = max(lv or [0])
    if top < 60: return None
    on = [i for i, v in enumerate(lv) if v > max(45, top * .018)]
    x = x[max(0, on[0] - 3) * FR:min(len(lv), on[-1] + 17) * FR]
    act = [v for v in levels(x) if v > top * .1]; rms = math.sqrt(sum(v * v for v in act) / len(act)); peak = max(abs(v) for v in x)
    g = min(max(3400 / rms, .4), 3, 29500 / peak); n, f = len(x), RATE // 100
    return array.array('h', (int(v * g * min(1, i / f, (n - 1 - i) / f)) for i, v in enumerate(x)))

async def record(ids, sem, stat, narrator=None, sink=None):
    async with sem:
        c = LINES[ids[0]]; st = style(c['w'], c['f'], narrator); texts = [readable(LINES[i]['t']) for i in ids]; parts = None
        try:
            if len(ids) > 1: parts = split_gaps(await az_synth(texts, st), texts) if a.azure else split(*(await synth(''.join(texts), st, TRIES)), texts)
            if parts is None:
                stat['alone'] += len(ids) > 1; parts = [await az_synth([t], st) if a.azure else (await synth(t, st, TRIES))[0] for t in texts]
            for i, x in zip(ids, parts):
                x = await asyncio.to_thread(finish, x)
                if x is None: raise RuntimeError('錄到的是空白')
                await asyncio.to_thread(sink or save, i, x)
        except Exception as e: stat['bad'] += [(i, LINES[i]['t'], str(e)) for i in ids]
        stat['n'] += len(ids)
        if stat['n'] // 20 != (stat['n'] - len(ids)) // 20 or stat['n'] == stat['all']: print(f"  {stat['n']}/{stat['all']}　{LINES[ids[-1]]['t'][:18]}", flush=True)

def save(i, x):
    p = os.path.join(CLIPS, i + '.mp3'); open(p + '.tmp', 'wb').write(encode(x)); os.replace(p + '.tmp', p)

async def audition():
    d = os.path.join(V, 'try'); os.makedirs(d, exist_ok=True); want = set(CAST['try']['ids'])
    for name, nar in CAST['try']['narrators'].items():
        got = {}; stat = dict(n=0, all=len(want), alone=0, bad=[]); sem = asyncio.Semaphore(a.jobs); print('試聽', name)
        await asyncio.gather(*(record([i for i in r if i in want], sem, stat, nar, got.__setitem__) for r in RUNS if want & set(r)))
        if stat['bad']: print('  沒錄成：', stat['bad'][0]); continue
        x = array.array('h')
        for i in LINES:
            if i in got: x += got[i]; x += array.array('h', bytes(2 * int(RATE * .28)))
        open(os.path.join(d, name + '.mp3'), 'wb').write(encode(x)); print('  →', os.path.relpath(os.path.join(d, name + '.mp3'), ROOT), f'{len(x) / RATE:.0f} 秒')

# ---------- 守著：通了才補 ----------
def missing(): have = recorded(); return {i for i in LINES if i not in have and (not a.ch or LINES[i]['c'] in a.ch.split(',')) and (not a.who or LINES[i]['w'] in a.who.split(','))}
git = lambda *x: subprocess.run(['git', '-C', ROOT, *x], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
def push(left):
    rel = os.path.relpath(OUT, ROOT); br = git('branch', '--show-current').stdout.strip()
    if br in ('', 'main', 'master'): return print('現在在', br or '沒有分支的狀態', '，不提交也不推')
    git('add', rel)
    if git('diff', '--cached', '--quiet', '--', rel).returncode:
        c = git('-c', 'user.name=Claude', '-c', 'user.email=noreply@anthropic.com', 'commit', '-q', '-m', f'{a.game} 語音：補錄，還缺 {left} 句', '--', rel); print(c.stdout.strip())
    p = git('push', 'origin', f'HEAD:{br}'); print('已推到' if not p.returncode else '推不上去，下次再推：', br if not p.returncode else p.stdout.strip()[-300:], flush=True)

async def watch():
    global TRIES
    end, rest = time.time() + a.watch * 3600, float(os.environ.get('WATCH_REST', '900')); say = lambda *x: print(time.strftime('%m-%d %H:%M'), *x, flush=True)
    say(f'開始守，還缺 {len(missing())} 句，最晚到', time.strftime('%m-%d %H:%M', time.localtime(end)))
    if set(recorded()) - set(unpack()):   # 上次中斷前存下、還沒收進成品的
        repack(); a.push and push(len(missing()))
    while time.time() < end and (miss := missing()):
        os.makedirs(CLIPS, exist_ok=True); runs = [x for x in ([i for i in r if i in miss] for r in RUNS) if x]
        async def go(rs, tries):   # 錄到幾句
            global TRIES
            TRIES = tries; stat = dict(n=0, all=sum(map(len, rs)) if tries > 2 else -1, alone=0, bad=[]); sem = asyncio.Semaphore(a.jobs)
            jobs = asyncio.gather(*(record(r, sem, stat) for r in rs), return_exceptions=True)
            try: await asyncio.wait_for(jobs, max(1, end - time.time()))
            except asyncio.TimeoutError: pass
            return len(miss) - len(missing())
        if await go(random.sample(runs, min(6, len(runs))), 2):   # 先試六段，有一段成功就全部跑
            say('有聲音了，開始補'); n = await go([r for r in runs if set(r) & missing()], 4); repack(); left = len(missing()); say(f'這輪補了 {n} 句，還缺 {left} 句')
            if a.push: push(left)
        else: say('還是沒有聲音'); await asyncio.sleep(max(0, min(rest, end - time.time())))
    say(f'結束，還缺 {len(missing())} 句')

def detach():   # 另外開一個不屬於 Claude 的程序，Claude 關掉也不會停；Mac 不自動睡眠
    os.makedirs(V, exist_ok=True); log = os.path.join(V, 'watch.log'); pid = os.path.join(V, 'watch.pid')
    if os.path.exists(pid):
        try: os.kill(int(open(pid).read()), 0); sys.exit(f'已經有一個在守了，看 {os.path.relpath(log, ROOT)}')
        except (OSError, ValueError): pass
    cmd = [sys.executable, '-u', os.path.abspath(__file__), *sys.argv[1:]]
    with open(log, 'a') as f: p = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=f, stderr=f, cwd=ROOT, env={**os.environ, 'VOICE_WATCHING': '1'}, start_new_session=True)
    if shutil.which('caffeinate'): subprocess.Popen(['caffeinate', '-i', '-w', str(p.pid)], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    open(pid, 'w').write(str(p.pid)); print(f'已經在背景守著（程序 {p.pid}）。\n看進度：tail -5 {os.path.relpath(log, ROOT)}\n要停：kill {p.pid}')

async def main():
    if a.audition: return await audition()
    pick = lambda i: (not a.ch or LINES[i]['c'] in a.ch.split(',')) and (not a.who or LINES[i]['w'] in a.who.split(','))
    have = recorded(); want = [i for i in LINES if pick(i)]; miss = {i for i in want if a.redo or i not in have}
    if a.redo and os.path.isdir(CLIPS):   # 這次已經重錄好的不要再錄一次
        mark = os.path.join(CLIPS, '.redo'); done = set(open(mark).read().split()) if os.path.exists(mark) else set(); miss -= done
    print(f'{a.game}：這次的範圍 {len(want)} 句，還要錄 {len(miss)} 句')
    if a.status or not miss: return repack() if not a.status else None
    os.makedirs(CLIPS, exist_ok=True); runs = [[i for i in r if i in miss] if a.redo else r for r in RUNS if miss & set(r)]
    runs = [r for r in runs if r]; stat = dict(n=0, all=sum(map(len, runs)), alone=0, bad=[]); sem = asyncio.Semaphore(a.jobs)
    def keep(i, x):
        save(i, x)
        if a.redo: open(os.path.join(CLIPS, '.redo'), 'a').write(i + '\n')
    try: await asyncio.gather(*(record(r, sem, stat, None, keep) for r in runs))
    finally: repack()
    if a.redo and not stat['bad']: os.path.exists(os.path.join(CLIPS, '.redo')) and os.remove(os.path.join(CLIPS, '.redo'))
    if stat['alone']: print(f"有 {stat['alone']} 段切不開，改成一句一句錄")
    if stat['bad']:
        print(f"還有 {len(stat['bad'])} 句沒錄成，再跑一次同一行就會補：")
        for i, t, e in stat['bad'][:8]: print('  ', i, t, '→', e)
        sys.exit(1)
    print('這個範圍都錄好了。')

if __name__ == '__main__':
    if a.push and not a.watch: sys.exit('--push 要和 --watch 一起用')
    if not a.status:
        if not shutil.which('ffmpeg'): sys.exit('找不到 ffmpeg，請先跑：brew install ffmpeg')
        if a.azure:
            if not (os.environ.get('AZURE_SPEECH_KEY') and (os.environ.get('AZURE_SPEECH_REGION') or os.environ.get('AZURE_TTS_URL'))): sys.exit('請先設定 AZURE_SPEECH_KEY 和 AZURE_SPEECH_REGION')
        else:
          try: import edge_tts  # noqa: F401
          except ImportError: sys.exit('還沒有 edge-tts，請先跑：python3 -m pip install --user --upgrade edge-tts')
          import inspect
          if 'boundary' not in inspect.signature(edge_tts.Communicate.__init__).parameters: sys.exit('edge-tts 太舊，請先跑：python3 -m pip install --user --upgrade edge-tts')
    if a.watch and not os.environ.get('VOICE_WATCHING'): detach(); sys.exit()
    try: asyncio.run(watch() if a.watch else main())
    except KeyboardInterrupt: sys.exit('\n先停在這裡，再跑一次同一行會接著錄。')
