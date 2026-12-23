// 対戦の通信（最大4人）。最初の橋渡しだけ PeerJS の公開サーバーを使い、
// つながった後は、部屋を作った人（番号0）を中心に端末どうしで直接やりとりする。
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // 見まちがえやすい文字は除く
const PREFIX = 'oheya-drone-v2-';                  // やりとりの中身を変えたら番号を上げる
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

// on: { open(id), message(obj, from), lost(id), error(text) }  id は相手の番号
export class Link {
  constructor(code, host, max, on) { Object.assign(this, { code, host, max, on, closed: false, locked: false, conns: new Map(), tries: 0 }); }
  get settled() { return this.closed || (this.host ? this.locked : this.conns.size > 0); }   // もう引き合わせが要らない
  async start() {
    try { await loadPeer(); } catch { return this.fail('通信の準備ができませんでした。電波を確かめてください。'); }
    if (this.closed) return;
    this.wake = () => { if (!document.hidden) this.revive(); };   // 招待を送りに別アプリへ行って戻ったとき
    document.addEventListener('visibilitychange', this.wake);
    this.beat = setInterval(() => {
      this.send({ t: 'ping' });
      if (!document.hidden) for (const [id, c] of this.conns) if (performance.now() - c.seen > LOST_MS) this.drop(id);
    }, 2000);
    this.makePeer();
  }
  makePeer() {
    const opt = { debug: 0, ...globalThis.PEER_OPTIONS };
    const p = this.peer = this.host ? new Peer(PREFIX + this.code, opt) : new Peer(opt);
    p.on('open', () => { this.tries = 0; if (!this.host) this.dial(); });
    p.on('connection', c => this.greet(c));
    p.on('disconnected', () => this.retry(() => this.revive()));
    p.on('error', e => {
      if (this.settled || p !== this.peer) return;
      if (e.type === 'browser-incompatible') return this.fail('このブラウザでは対戦できません。');
      if (e.type === 'peer-unavailable') { this.trying = null; return this.retry(() => this.dial(), 'へやが見つかりません。コードを確かめてください。'); }
      this.retry(() => this.revive(), 'サーバーにつながりません。電波を確かめてください。');
    });
  }
  revive() {
    if (this.settled || !this.peer) return;
    if (this.peer.destroyed) { this.trying = null; this.makePeer(); } else if (this.peer.disconnected) this.peer.reconnect();
  }
  retry(fn, text) {
    if (this.settled || this.timer) return;
    if (++this.tries > 20 && !this.conns.size) return this.fail(text || 'サーバーにつながりません。電波を確かめてください。');
    this.timer = setTimeout(() => { this.timer = 0; if (!this.settled) fn(); }, 2000);
  }
  greet(c) {                          // 部屋に入ってきた人へ番号を配る
    c.on('open', () => {
      let id = 1; while (this.conns.has(id)) id++;
      if (!this.host || this.closed || this.locked || id >= this.max) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
      this.attach(c, id);
    });
  }
  dial() {
    if (this.trying || this.peer.destroyed || this.peer.disconnected) return;
    const c = this.trying = this.peer.connect(PREFIX + this.code, { reliable: true, serialization: 'json' });
    const giveUp = setTimeout(() => {                // 相手は見つかったが直接つながらない
      if (this.settled || c !== this.trying) return;
      this.fail('相手と直接つながりませんでした。みんな同じWi-Fiにつないで、もう一度ためしてください。');
    }, 20000);
    c.on('open', () => { clearTimeout(giveUp); if (!this.closed && c === this.trying) this.attach(c, 0); });
  }
  attach(c, id) {
    c.seen = performance.now();
    this.conns.set(id, c);
    c.on('data', m => {
      if (this.closed || this.conns.get(id) !== c || !m || typeof m !== 'object') return;
      c.seen = performance.now();
      if (m.t === 'ping') return;
      if (!this.host) return this.on.message(m, Number.isInteger(m.f) ? m.f : 0);
      m.f = id;                       // だれの発言かは必ず部屋の主が書く
      const to = m.to;
      if (to === undefined) { for (const [k, o] of this.conns) if (k !== id && o.open) o.send(m); }
      else if (to !== 0) { const o = this.conns.get(to); if (o?.open) o.send(m); return; }
      this.on.message(m, id);
    });
    c.on('close', () => { if (this.conns.get(id) === c) this.drop(id); });
    this.on.open(id);
  }
  // to を付けるとその人だけ、付けないと全員に届く
  send(m, to) {
    if (this.host) { for (const [id, c] of this.conns) if ((to === undefined || to === id) && c.open) c.send(m); }
    else { const c = this.conns.get(0); if (c?.open) c.send(to === undefined ? m : { ...m, to }); }
  }
  drop(id) {
    if (this.closed || !this.conns.has(id)) return;
    const c = this.conns.get(id); this.conns.delete(id); c.close();
    if (!this.host) this.close();
    this.on.lost(id);
  }
  fail(text) { if (!this.closed) { this.close(); this.on.error(text); } }
  close() {
    this.closed = true;
    clearInterval(this.beat); clearTimeout(this.timer);
    document.removeEventListener('visibilitychange', this.wake);
    const p = this.peer;
    if (p) setTimeout(() => p.destroy(), 300);       // 送りかけの内容を出しきってから閉じる
  }
}
