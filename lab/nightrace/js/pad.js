// 手機方向盤（主機端）：手機打開 lab/nightrace/pad.html，用 PeerJS（WebRTC）連到這一頁；
// 同一個瀏覽器的兩個分頁可以用 BroadcastChannel 傳一樣的訊息（測試用：pad.html?local#房號）。
// 不經過我們的伺服器（worker），只有一開始配對要連 PeerJS 的公用配對服務。
// 協定（跟 racing/pad.html 一樣）：
//   手機 → 遊戲：{t:'hello', name}、{t:'in', steer -1~1, gas 0/1, brake 0/1, drift 0/1, auto}、{t:'btn', b:'pause'|'cam'|'start'|'reset'}
//   遊戲 → 手機：{t:'welcome', track}、{t:'st', state, pos, of, lap, laps, kmh, track}、{t:'fx', k:'crash'|'boost'|'pad', v}、{t:'bye'}
const PEER_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm', QR_URL = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm';

export class PhonePad {
  constructor({ onButton, onStatus, trackName }) {
    this.id = null; this.peer = null; this.conn = null; this.bc = null; this.bcOn = false; this.name = '';
    this.in = { steer: 0, gas: 0, brake: 0, drift: 0 }; this.last = 0; this.url = '';
    this.onButton = onButton; this.onStatus = onStatus; this.trackName = trackName;
  }
  // 1.5 秒內有收到手機的訊息才算「連著」
  live() { return !!(this.conn || this.bcOn) && performance.now() - this.last < 1500; }
  send(m) {
    if (this.conn && this.conn.open) try { this.conn.send(m); } catch { /* 斷線就算了 */ }
    if (this.bcOn && this.bc) this.bc.postMessage(m);
  }
  msg(m) {
    if (!m || typeof m !== 'object') return;
    this.last = performance.now();
    if (m.t === 'in') { this.in = { steer: Math.max(-1, Math.min(1, +m.steer || 0)), gas: +m.gas || 0, brake: +m.brake || 0, drift: +m.drift || 0 }; return; }
    if (m.t === 'hello') { this.name = m.name || ''; this.onStatus(true); return; }
    if (m.t === 'btn') this.onButton(m.b);
  }
  // 開房：產生房號、QR code，等手機連進來（只做一次）
  async open(qrEl) {
    if (this.id) return;
    const code = Math.random().toString(36).slice(2, 8);
    this.id = 'nightrace-' + code;
    this.bc = new BroadcastChannel(this.id); this.bc.onmessage = (e) => { this.bcOn = true; this.msg(e.data); };
    // 方向盤頁就在這一頁旁邊；在別的地方（預覽、本機以外）就用正式網站的
    const here = /workers\.dev$|github\.io$|^localhost$|^127\./.test(location.hostname);
    const url = new URL('pad.html', here ? location.href : 'https://littleland.mwstudio.workers.dev/lab/nightrace/'); url.search = ''; url.hash = code;
    this.url = url.href;
    import(QR_URL).then((m) => {
      const qrcode = m.default || m.qrcode || m; const q = qrcode(0, 'M'); q.addData(this.url); q.make();
      qrEl.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    }).catch(() => { qrEl.textContent = '載不到 QR code：請在手機打開下面的網址。'; });
    this.onStatus(false);
    try {
      const mod = await import(PEER_URL), Peer = mod.Peer || mod.default;
      const peer = this.peer = new Peer(this.id);
      peer.on('connection', (conn) => {
        if (this.conn && this.conn !== conn) try { this.conn.close(); } catch { /* 舊的那支手機 */ }
        this.conn = conn;
        conn.on('data', (d) => this.msg(d));
        conn.on('open', () => { this.last = performance.now(); conn.send({ t: 'welcome', track: this.trackName() }); this.onStatus(true); });
        conn.on('close', () => { if (this.conn === conn) { this.conn = null; this.onStatus(false); } });
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch { /* 等下一次 */ } });
      peer.on('error', (e) => { if (!this.live()) this.onStatus(false, e && (e.type === 'network' || e.type === 'server-error') ? '連不到配對服務，請檢查網路。' : `連線出問題（${(e && e.type) || '不明'}），再試一次。`); });
    } catch { this.onStatus(false, '載不到連線用的程式庫，請檢查網路。'); }
  }
  disconnect() {
    if (this.conn) try { this.conn.send({ t: 'bye' }); this.conn.close(); } catch { /* 已經斷了 */ }
    if (this.bcOn && this.bc) this.bc.postMessage({ t: 'bye' });
    this.conn = null; this.bcOn = false; this.in = { steer: 0, gas: 0, brake: 0, drift: 0 }; this.onStatus(false);
  }
}
