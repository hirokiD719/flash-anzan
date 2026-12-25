// データの引き継ぎ。記録を短い文字（引き継ぎコード）にして、別のアプリや端末で読みこむ。どこにも送信しない。
import { S, $ } from './state.js';
import { save, levelOf } from './progress.js';
import { sfx } from './sound.js';

const HEAD = 'INKROOM1', KEYS = ['inkroom.save', 'inkroom.pad', 'inkroom.pad.speed'], OLD = 'inkroom.before';
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const sum = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36).padStart(7, '0'); };
const pack = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unpack = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const through = async (bytes, t) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(t)).arrayBuffer());

export async function makeCode() {
  const d = { v: 1, save, pad: read(KEYS[1]), speed: read(KEYS[2]) }, raw = new TextEncoder().encode(JSON.stringify(d));
  let kind = 'a', b = raw; try { b = await through(raw, new CompressionStream('deflate')); kind = 'b'; } catch {}      // 古いiPhoneでは、縮めずにそのまま
  const body = kind + pack(b); return `${HEAD}.${body}.${sum(body)}`;
}
// 人から受け取ったコードでもこわれないよう、数・真偽・短い文字だけを通す
function clean(x, depth = 0) {
  if (typeof x === 'number') return Number.isFinite(x) ? x : 0;
  if (typeof x === 'boolean') return x;
  if (typeof x === 'string') return x.slice(0, 60);
  if (!x || typeof x !== 'object' || depth > 5) return null;
  if (Array.isArray(x)) return x.slice(0, 200).map(v => clean(v, depth + 1));
  const o = {}; for (const k of Object.keys(x).slice(0, 200)) if (/^[\w.-]{0,40}$/.test(k) && k !== '__proto__') o[k] = clean(x[k], depth + 1); return o;
}
export async function readCode(text) {
  const m = /INKROOM(\d+)\.([ab])([\w-]+)\.([0-9a-z]{7})/.exec(text.replace(/\s+/g, ''));
  if (!m) throw Error(/INKROOM/.test(text) ? 'コードが途中で切れています。もう一度、全部コピーしてください。' : '引き継ぎコードが見つかりません。INKROOM1 から始まる文字を貼ってください。');
  if (m[1] !== '1') throw Error('新しい版のコードです。アプリを開き直してから、もう一度ためしてください。');
  if (sum(m[2] + m[3]) !== m[4]) throw Error('コードの一部が抜けているか、変わっています。もう一度、全部コピーしてください。');
  let d; try { let b = unpack(m[3]); if (m[2] === 'b') b = await through(b, new DecompressionStream('deflate')); d = JSON.parse(new TextDecoder().decode(b)); } catch { throw Error('このiPhoneでは読めませんでした。iOSを新しくしてから、ためしてください。'); }
  const s = clean(d?.save); if (!s || typeof s.xp !== 'number' || Array.isArray(s)) throw Error('コードの中身が正しくありません。');
  s.xp = Math.max(0, Math.min(1e7, s.xp)); return { save: s, pad: typeof d.pad === 'string' ? d.pad.slice(0, 20000) : null, speed: typeof d.speed === 'string' ? d.speed.slice(0, 8) : null };
}
const put = l => { KEYS.forEach((k, i) => l[i] == null ? localStorage.removeItem(k) : localStorage.setItem(k, l[i])); };
const about = s => `レベル${levelOf(s.xp).lv}・コイン${Math.floor(s.bank) || 0}枚・称号のことば${(s.titles?.length || 0) + (s.parts?.length || 0)}個${s.name ? `・${s.name}` : ''}`;
const note = (t, bad) => { $('vNote').textContent = t; $('vNote').classList.toggle('bad', !!bad); };
let code = '', got = null;

function swap(l) { const now = KEYS.map(read); try { localStorage.setItem(OLD, JSON.stringify(now)); put(l); return true; } catch { try { put(now); } catch {} note('保存できませんでした。端末の空き容量を確かめてください。', true); return false; } }
const again = () => { note('読みこみました。開き直します…'); S.locked = true; setTimeout(() => location.reload(), 900); };
function ask(d) { got = d; $('vAsk').hidden = !d; $('vPaste').hidden = !!d; if (d) $('vWhat').textContent = `${about(d.save)}\n\n今のデータ（${about(save)}）は、置きかわります。`; }
async function check(text) { ask(null); try { ask(await readCode(text)); note(''); sfx.ready(); } catch (e) { note(e.message, true); sfx.empty(); } }

const tab = id => { for (const b of $('vTabs').children) { b.setAttribute('aria-pressed', b.dataset.tab === id); $(b.dataset.tab).hidden = b.dataset.tab !== id; } };
$('vTabs').onclick = e => { const b = e.target.closest('button'); if (b) { sfx.tap(); note(''); tab(b.dataset.tab); } };
$('moveB').onclick = async () => {
  sfx.tap(); note(''); tab('vOut'); ask(null); $('vIn').value = ''; $('move').hidden = false; $('move').scrollTop = 0; $('vNow').textContent = about(save); $('vUndo').hidden = !read(OLD); $('vShare').hidden = !navigator.share;
  code = await makeCode(); $('vCode').value = code;
};
$('vBack').onclick = () => { sfx.tap(); $('vIn').blur(); $('move').hidden = true; };
$('vCopy').onclick = async () => {
  try { await navigator.clipboard.writeText(code); } catch { $('vCode').focus(); $('vCode').select(); $('vCode').setSelectionRange(0, code.length); if (!document.execCommand('copy')) return note('コピーできませんでした。上の文字を長押しして、コピーしてください。', true); }
  sfx.safe(); note('コピーしました。メモ帳などに貼って、残しておいてください。');
};
$('vShare').onclick = () => navigator.share({ text: code }).then(() => note('送りました。届いているか確かめてください。'), () => {});
$('vPasteB').onclick = async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch {} if (t) { $('vIn').value = t; check(t); } else { note('下の枠を長押しして「ペースト」をえらんでください。'); $('vIn').focus(); } };
$('vRead').onclick = () => check($('vIn').value);
$('vNo').onclick = () => { sfx.tap(); ask(null); };
$('vYes').onclick = () => { if (got && swap([JSON.stringify(got.save), got.pad, got.speed])) { sfx.level(); again(); } };
$('vUndo').onclick = () => { let l; try { l = JSON.parse(read(OLD)); } catch {} if (Array.isArray(l) && swap(l)) { sfx.ready(); again(); } };
