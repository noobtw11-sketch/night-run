/* 狂奔臺北：一起玩
 * 1. 影子賽跑：把一次跑法錄成一串代碼（放在連結裡），朋友打開就能跟半透明影子比快。
 * 2. 直接連線：兩支手機用 WebRTC 直接連，交換兩次代碼（或掃 QR code），不用伺服器。
 * 3. QR code：自己產生，不用外部函式庫。
 * 不碰遊戲畫面，遊戲本體在 game.js。 */
(function (G) {
'use strict';
const SITE = 'https://noobtw11-sketch.github.io/night-run/';

/* ---------- 連結要指向哪裡 ---------- */
function siteBase() {
  const h = G.location ? G.location.hostname : '';
  if (/github\.io$/.test(h) || h === 'localhost' || h === '127.0.0.1') return G.location.origin + G.location.pathname;
  return SITE; // App 裡、Claude 裡打開時，分享出去的連結都指向公開網頁
}

/* ---------- base64url + 壓縮 ---------- */
function b64e(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function b64d(str) { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
const CAN_Z = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
async function pipe(u8, T) { const r = new Response(new Blob([u8]).stream().pipeThrough(new T('deflate-raw'))); return new Uint8Array(await r.arrayBuffer()); }
async function pack(kind, u8) { if (CAN_Z) { try { return kind + '1z.' + b64e(await pipe(u8, CompressionStream)); } catch (e) {} } return kind + '1p.' + b64e(u8); }
const CODE_RE = /([GOA])1([zp])\.([A-Za-z0-9_-]{8,})/;
/** 從貼上的文字（連結或代碼）找出代碼 */
function findCode(text) { const m = CODE_RE.exec(String(text || '')); return m ? { kind: m[1], code: m[0] } : null; }
async function unpack(code, kind) {
  const m = CODE_RE.exec(code || '');
  if (!m || (kind && m[1] !== kind)) throw new Error('code');
  const raw = b64d(m[3]);
  if (m[2] === 'p') return raw;
  if (!CAN_Z) throw new Error('nozip');
  return pipe(raw, DecompressionStream);
}

/* ---------- 影子：錄跑法 ---------- */
function Rec(dt) { this.dt = dt || 0.1; this.reset(); }
Rec.prototype.reset = function () { this.pts = []; this.next = 0; };
Rec.prototype.tick = function (t, s, x, y, f) { let n = 0; while (t >= this.next && n++ < 6 && this.pts.length < 40000) { this.pts.push([s, x, y, f]); this.next += this.dt; } };

function vput(a, n) { n = Math.max(0, Math.round(n)); while (n > 127) { a.push((n & 127) | 128); n = Math.floor(n / 128); } a.push(n); }
function vget(u, p) { let n = 0, m = 1, b; do { if (p.i >= u.length) throw new Error('short'); b = u[p.i++]; n += (b & 127) * m; m *= 128; } while (b & 128); return n; }
const zz = n => (n = Math.round(n), n >= 0 ? n * 2 : -n * 2 - 1), unzz = n => (n % 2 ? -(n + 1) / 2 : n / 2);

/** g = {name, s0, goal, time, dt, lv, pts:[[s,x,y,f]...]} → 代碼字串（lv：路線長度，路線改過的舊影子對不上就不收） */
async function encodeGhost(g) {
  let pts = g.pts, dt = g.dt || 0.1;
  while (pts.length > 1300) { pts = pts.filter((_, i) => i % 2 === 0); dt *= 2; } // 長的路線降到每 0.2～0.4 秒一點，連結才不會太長
  const a = [2];
  vput(a, g.lv || 0); vput(a, g.s0 * 10); vput(a, g.goal * 10); vput(a, g.time * 100); vput(a, dt * 100);
  const nb = new TextEncoder().encode(String(g.name || '').slice(0, 12)); a.push(nb.length); for (const b of nb) a.push(b);
  vput(a, pts.length);
  let ps = 0, px = 0, py = 0;
  for (const p of pts) {
    const qs = Math.round(p[0] * 10), qx = Math.round(p[1] * 20), qy = Math.round(p[2] * 20);
    vput(a, zz(qs - ps)); vput(a, zz(qx - px)); vput(a, zz(qy - py)); a.push(p[3] & 255);
    ps = qs; px = qx; py = qy;
  }
  return pack('G', new Uint8Array(a));
}
async function decodeGhost(code) {
  const u = await unpack(code, 'G'), p = { i: 0 };
  const v = u[p.i++]; if (v !== 2) throw new Error(v === 1 ? 'old' : 'ver');
  const lv = vget(u, p);
  const g = { lv, s0: vget(u, p) / 10, goal: vget(u, p) / 10, time: vget(u, p) / 100, dt: vget(u, p) / 100 };
  const nl = u[p.i++]; g.name = new TextDecoder().decode(u.subarray(p.i, p.i + nl)); p.i += nl;
  const n = vget(u, p); if (n > 50000 || !(g.dt > 0)) throw new Error('size');
  g.pts = []; let ps = 0, px = 0, py = 0;
  for (let i = 0; i < n; i++) { ps += unzz(vget(u, p)); px += unzz(vget(u, p)); py += unzz(vget(u, p)); if (p.i >= u.length) throw new Error('short'); g.pts.push([ps / 10, px / 20, py / 20, u[p.i++]]); }
  return g;
}
/** 影子在 t 秒時的位置（兩點之間內插；死掉重來時的瞬移不內插） */
function ghostAt(g, t) {
  const n = g.pts.length; if (!n) return null;
  const f = Math.max(0, t / g.dt), i = Math.floor(f);
  if (i >= n - 1) { const q = g.pts[n - 1]; return { s: q[0], x: q[1], y: q[2], f: q[3], done: true }; }
  const a = g.pts[i], b = g.pts[i + 1], u = f - i;
  if (Math.abs(b[0] - a[0]) > 9) { const q = u < 0.5 ? a : b; return { s: q[0], x: q[1], y: q[2], f: q[3] }; }
  return { s: a[0] + (b[0] - a[0]) * u, x: a[1] + (b[1] - a[1]) * u, y: a[2] + (b[2] - a[2]) * u, f: u < 0.5 ? a[3] : b[3] };
}

/* ---------- 分享 / 複製 ---------- */
async function copy(t) {
  if (G.NRApp && G.NRApp.copy) { try { G.NRApp.copy(t); return true; } catch (e) {} }
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  try { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
}
/** 回傳 'app'（App 的分享選單）、'shared'、'cancel'、'copied' 或 'fail' */
async function share(text, url) {
  const all = url ? text + '\n' + url : text;
  if (G.NRApp && G.NRApp.share) { try { G.NRApp.share(all); return 'app'; } catch (e) {} }
  if (navigator.share) { try { await navigator.share(url ? { title: '狂奔臺北', text, url } : { title: '狂奔臺北', text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
  return (await copy(all)) ? 'copied' : 'fail';
}

/* ---------- 直接連線（WebRTC，不用伺服器） ---------- */
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
function slim(sdp) { return sdp.split('\r\n').filter(l => l && !/^a=extmap-allow-mixed/.test(l) && !(/^a=candidate:/.test(l) && / tcp /i.test(l))).join('\r\n') + '\r\n'; }
function gathered(pc, ms) { return new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, ms); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); }
function Link() { this.pc = null; this.dc = null; this.h = {}; this.open = false; }
Link.supported = typeof RTCPeerConnection !== 'undefined';
Link.prototype.on = function (ev, f) { this.h[ev] = f; return this; };
Link.prototype.emit = function (ev, d) { const f = this.h[ev]; if (f) try { f(d); } catch (e) { console.error(e); } };
Link.prototype._mk = function () {
  const pc = new RTCPeerConnection({ iceServers: ICE });
  const dc = pc.createDataChannel('nr', { negotiated: true, id: 0, ordered: true });
  dc.onopen = () => { this.open = true; this.emit('open'); };
  dc.onclose = () => { if (this.open) { this.open = false; this.emit('close'); } };
  dc.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (m && typeof m === 'object') this.emit('msg', m); };
  pc.onconnectionstatechange = () => { const s = pc.connectionState; this.emit('state', s); if (s === 'failed') this.emit('fail'); if ((s === 'disconnected' || s === 'closed') && this.open) { this.open = false; this.emit('close'); } };
  pc.oniceconnectionstatechange = () => { if (pc.iceConnectionState === 'failed') this.emit('fail'); };
  this.pc = pc; this.dc = dc;
};
Link.prototype.host = async function () {
  this.close(); this._mk();
  await this.pc.setLocalDescription(await this.pc.createOffer());
  await gathered(this.pc, 3500);
  return pack('O', new TextEncoder().encode(slim(this.pc.localDescription.sdp)));
};
Link.prototype.join = async function (code) {
  const sdp = new TextDecoder().decode(await unpack(code, 'O'));
  this.close(); this._mk();
  await this.pc.setRemoteDescription({ type: 'offer', sdp });
  await this.pc.setLocalDescription(await this.pc.createAnswer());
  await gathered(this.pc, 3500);
  return pack('A', new TextEncoder().encode(slim(this.pc.localDescription.sdp)));
};
Link.prototype.accept = async function (code) {
  const sdp = new TextDecoder().decode(await unpack(code, 'A'));
  if (!this.pc || this.pc.signalingState !== 'have-local-offer') throw new Error('state');
  await this.pc.setRemoteDescription({ type: 'answer', sdp });
};
Link.prototype.send = function (m) { if (this.dc && this.dc.readyState === 'open') { try { this.dc.send(JSON.stringify(m)); } catch (e) {} } };
Link.prototype.close = function () { const was = this.open; this.open = false; try { this.dc && this.dc.close(); } catch (e) {} try { this.pc && this.pc.close(); } catch (e) {} this.pc = this.dc = null; if (was) this.emit('close'); };

/* ---------- QR code（位元組模式，自動選版本和遮罩） ---------- */
const QR = (function () {
  const ECC = { L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28] };
  const BLK = { L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49] };
  const FMT = { L: 1, M: 0 };
  function rawModules(v) { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }
  const dataCw = (v, e) => Math.floor(rawModules(v) / 8) - ECC[e][v] * BLK[e][v];
  function mul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
  function rsDiv(deg) { const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1; for (let i = 0; i < deg; i++) { for (let j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
  function rsRem(data, div) { const r = div.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => r[i] ^= mul(c, f)); } return r; }
  function alignPos(v) { if (v === 1) return []; const n = Math.floor(v / 7) + 2, size = v * 4 + 17, step = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, r = [6]; for (let p = size - 7; r.length < n; p -= step) r.splice(1, 0, p); return r; }
  const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  function make(text, prefer, forceMask) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let v = 0, e = prefer || 'L';
    for (const ee of (e === 'M' ? ['M', 'L'] : ['L'])) { for (let t = 1; t <= 40; t++) { if (4 + (t <= 9 ? 8 : 16) + bytes.length * 8 <= dataCw(t, ee) * 8) { v = t; e = ee; break; } } if (v && (ee === 'L' || v <= 22)) break; v = 0; }
    if (!v) for (let t = 1; t <= 40; t++) if (4 + (t <= 9 ? 8 : 16) + bytes.length * 8 <= dataCw(t, 'L') * 8) { v = t; e = 'L'; break; }
    if (!v) throw new Error('too long');
    const size = v * 4 + 17, mod = [], fn = [];
    for (let y = 0; y < size; y++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    const set = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const ap = alignPos(v), na = ap.length;
    for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) { if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ap[i] + dx, ap[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
    const fmt = m => { const d = (FMT[e] << 3) | m; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412, g = i => ((b >>> i) & 1) !== 0;
      for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, g(i)); set(8, size - 8, true); };
    fmt(0);
    if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const c = ((b >>> i) & 1) !== 0, a = size - 11 + i % 3, bb = Math.floor(i / 3); set(a, bb, c); set(bb, a, c); } }
    /* 資料 */
    const bits = [], put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, v <= 9 ? 8 : 16); for (const b of bytes) put(b, 8);
    const cap = dataCw(v, e) * 8; put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; data.push(b); }
    const nb = BLK[e][v], el = ECC[e][v], raw = Math.floor(rawModules(v) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDiv(el), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1)); k += d.length; const ec = rsRem(d, div); if (i < nShort) d.push(0); blocks.push(d.concat(ec)); }
    const cw = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - el || j >= nShort) cw.push(b[i]); });
    let bi = 0;
    for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert; if (!fn[y][x] && bi < cw.length * 8) { mod[y][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; } } }
    const applyMask = m => { const f = MASK[m]; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && f(x, y)) mod[y][x] = !mod[y][x]; };
    const penalty = () => {
      let r = 0;
      const hist = (h, len) => { if (h[0] === 0) len += size; h.pop(); h.unshift(len); };
      const count = h => { const n = h[1], core = n > 0 && h[2] === n && h[3] === n * 3 && h[4] === n && h[5] === n; return (core && h[0] >= n * 4 && h[6] >= n ? 1 : 0) + (core && h[6] >= n * 4 && h[0] >= n ? 1 : 0); };
      for (let pass = 0; pass < 2; pass++) for (let a = 0; a < size; a++) {
        let col = false, run = 0; const h = [0, 0, 0, 0, 0, 0, 0];
        for (let b = 0; b < size; b++) { const m = pass ? mod[b][a] : mod[a][b]; if (m === col) { run++; if (run === 5) r += 3; else if (run > 5) r++; } else { hist(h, run); if (!col) r += count(h) * 40; col = m; run = 1; } }
        if (col) { hist(h, run); run = 0; } run += size; hist(h, run); r += count(h) * 40;
      }
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) r += 3; }
      let dark = 0; for (const row of mod) for (const c of row) if (c) dark++;
      return r + (Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1) * 10;
    };
    let best = 0, bp = Infinity;
    if (forceMask >= 0) best = forceMask; else for (let m = 0; m < 8; m++) { applyMask(m); fmt(m); const p = penalty(); if (p < bp) { bp = p; best = m; } applyMask(m); }
    applyMask(best); fmt(best);
    return { size, ver: v, ecc: e, mask: best, get: (x, y) => mod[y][x] };
  }
  /** 畫在 canvas 上（白底、四格留白），回傳 canvas */
  function draw(canvas, text, px) {
    const q = make(text, 'M'), n = q.size + 8, s = Math.max(2, Math.floor((px || 260) / n));
    canvas.width = canvas.height = n * s; const g = canvas.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, n * s, n * s); g.fillStyle = '#000';
    for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.get(x, y)) g.fillRect((x + 4) * s, (y + 4) * s, s, s);
    return q;
  }
  return { make, draw };
})();

/* ---------- 用相機掃 QR（只有支援 BarcodeDetector 的瀏覽器，例如 Android 的 Chrome） ---------- */
const Scan = {
  async ok() { try { return typeof BarcodeDetector !== 'undefined' && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && (await BarcodeDetector.getSupportedFormats()).includes('qr_code'); } catch (e) { return false; } },
  stream: null, timer: 0,
  async start(video, onText) {
    const det = new BarcodeDetector({ formats: ['qr_code'] });
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    video.srcObject = this.stream; video.setAttribute('playsinline', ''); video.muted = true; await video.play();
    const tick = async () => { if (!this.stream) return; try { const r = await det.detect(video); if (r && r.length && r[0].rawValue) { const t = r[0].rawValue; this.stop(video); onText(t); return; } } catch (e) {} this.timer = setTimeout(tick, 220); };
    tick();
  },
  stop(video) { clearTimeout(this.timer); if (this.stream) { for (const t of this.stream.getTracks()) t.stop(); } this.stream = null; if (video) video.srcObject = null; }
};

G.Net = { SITE, siteBase, findCode, encodeGhost, decodeGhost, ghostAt, Rec, copy, share, Link, QR, Scan, CAN_Z, _pack: pack, _unpack: unpack };
})(typeof window !== 'undefined' ? window : globalThis);
