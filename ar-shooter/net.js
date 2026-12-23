// 対戦の通信。最初の橋渡しだけ PeerJS の公開サーバーを使い、つながった後は端末どうしで直接やりとりする。
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // 見まちがえやすい文字は除く
const PREFIX = 'oheya-drone-v1-';
const LOST_MS = 12000;

export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), n => ABC[n % ABC.length]).join('');

let lib;
function loadPeer() {
  return lib ||= new Promise((ok, ng) => {
    const s = document.createElement('script');
    s.src = new URL('./vendor/peerjs.min.js', import.meta.url);
    s.onload = ok; s.onerror = () => { lib = null; s.remove(); ng(new Error('load')); };
    document.head.append(s);
  });
}

// on: { open(), message(obj), lost(), error(text) }
export class Link {
  constructor(code, host, on) { Object.assign(this, { code, host, on, closed: false, conn: null, tries: 0 }); }
  async start() {
    try { await loadPeer(); } catch { return this.fail('通信の準備ができませんでした。電波を確かめてください。'); }
    if (this.closed) return;
    this.wake = () => { if (!document.hidden) this.revive(); };   // 招待を送りに別アプリへ行って戻ったとき
    document.addEventListener('visibilitychange', this.wake);
    this.makePeer();
  }
  makePeer() {
    const opt = { debug: 0, ...globalThis.PEER_OPTIONS };
    const p = this.peer = this.host ? new Peer(PREFIX + this.code, opt) : new Peer(opt);
    p.on('open', () => { if (!this.host && !this.conn) this.dial(); });
    p.on('connection', c => {
      if (this.conn) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); }); return; }
      this.attach(c);
    });
    p.on('disconnected', () => this.retry(() => this.revive()));
    p.on('error', e => {
      if (this.closed || this.ready || p !== this.peer) return;
      if (e.type === 'browser-incompatible') return this.fail('このブラウザでは対戦できません。');
      if (e.type === 'peer-unavailable') { this.conn = null; return this.retry(() => this.dial(), 'へやが見つかりません。コードを確かめてください。'); }
      this.retry(() => this.revive(), 'サーバーにつながりません。電波を確かめてください。');
    });
  }
  revive() {
    if (this.closed || this.ready) return;
    if (this.peer.destroyed) { this.conn = null; this.makePeer(); } else if (this.peer.disconnected) this.peer.reconnect();
  }
  retry(fn, text) {
    if (this.closed || this.ready || this.timer) return;
    if (++this.tries > 20) return this.fail(text || 'サーバーにつながりません。電波を確かめてください。');
    this.timer = setTimeout(() => { this.timer = 0; if (!this.closed && !this.ready) fn(); }, 2000);
  }
  dial() {
    if (this.conn || this.peer.destroyed || this.peer.disconnected) return;
    this.attach(this.peer.connect(PREFIX + this.code, { reliable: true, serialization: 'json' }));
  }
  attach(c) {
    this.conn = c;
    const giveUp = setTimeout(() => {                // 相手は見つかったが直接つながらない
      if (this.closed || this.ready || c !== this.conn) return;
      c.close(); this.conn = null;
      if (this.host) return;
      this.fail('相手と直接つながりませんでした。2人とも同じWi-Fiにつないで、もう一度ためしてください。');
    }, 20000);
    c.on('open', () => {
      if (this.closed || c !== this.conn) return;
      clearTimeout(giveUp);
      this.ready = true; this.seen = performance.now();
      this.beat = setInterval(() => {
        this.send({ t: 'ping' });
        if (!document.hidden && performance.now() - this.seen > LOST_MS) this.lose();
      }, 2000);
      this.on.open();
    });
    c.on('data', m => {
      if (this.closed || c !== this.conn || !m || typeof m !== 'object') return;
      this.seen = performance.now();
      if (m.t !== 'ping') this.on.message(m);
    });
    c.on('close', () => { if (c === this.conn && this.ready) this.lose(); });
  }
  send(m) { if (this.ready && this.conn.open) this.conn.send(m); }
  lose() { if (!this.closed) { this.close(); this.on.lost(); } }
  fail(text) { if (!this.closed) { this.close(); this.on.error(text); } }
  close() {
    this.closed = true;
    clearInterval(this.beat); clearTimeout(this.timer);
    document.removeEventListener('visibilitychange', this.wake);
    const p = this.peer;
    if (p) setTimeout(() => p.destroy(), 300);       // 送りかけの内容を出しきってから閉じる
  }
}
