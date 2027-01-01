// 自動通關測試：node tests/run.js
// 讀取 src/core.js（遊戲邏輯），用腳本機器人照固定時機操作，檢查整條路線能通關、犯錯會失敗。
const fs = require('fs'), path = require('path');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../src/core.js'), 'utf8'));
const C = window.Core, S = C.S, L = C.L;
const J = s => ({ s, k: 'j' }), D = s => ({ s, k: 'd' });
const PLAN = [J(39), D(52), J(61.5), J(83), J(130.5), D(133.5), J(166.5), D(178.5), D(200.5), D(217), D(233), J(248.6), J(275.6), D(317.5), D(382.5), D(501), D(626.5), J(824.5), D(866), J(894.3), D(923.5), J(933), D(957.5), J(989.6), D(1140.5), J(1182.5), J(1256), J(1366.5), J(1397.5), J(1417.6), D(1475.5), J(1703.4), J(1918.6), J(1951.4), J(1971.3), J(1981.6), J(2007.6), D(2078), D(2151.5), J(2159.6), J(2198.6), J(2241.4), J(2379.4), D(2544), D(3069.5), J(3314.5), D(3492.5), D(3779.5), J(5146.5), D(5217.5), D(5298.5)];

// 松山機場觀景台：植生牆岔路走左邊（咖啡廳）或右邊（花台），山形景觀牆左右繞
const airSteer = (s, fork) => s > 1461 && s < 1487 ? (fork === 'R' ? 3.2 : -4.2) : s > 1487 && s < 1532.2 ? (s < 1499.2 ? 2.2 : s < 1510.2 ? -2.2 : s < 1521.2 ? 2.2 : -2.2)
  : s > 4030 && s < 4052.4 ? (s < 4038.4 ? 1.8 : s < 4045.4 ? -1.8 : 1.8) : null; // 101 一樓的排隊區也要左右繞
function run(opt = {}) {
  C.OPT.tut = !opt.noTut; C.OPT.goal = opt.goal || 0;
  C.reset(opt.cp || 0, true); C.drain();
  const acts = (opt.acts || PLAN).map(a => ({ ...a, done: false }));
  let t = 0, react = null, reactAt = 0, dashAt = -1, dashDir = 0, holdX = null, minGap = 99;
  while (!S.over && t < 720) {
    const inp = { lat: 0, jump: false, slide: false, dash: 0 };
    if (opt.hook) opt.hook(S, C, inp);
    if (dashAt >= 0 && t >= dashAt) { inp.dash = dashDir; dashAt = -1; holdX = S.p.x + dashDir * 1.8; }
    for (const a of acts) if (!a.done && S.p.s >= a.s) { a.done = true; inp[a.k === 'j' ? 'jump' : 'slide'] = true; }
    if (react && t >= reactAt) { inp[react] = true; react = null; }
    let tx = holdX !== null ? holdX : opt.tx ? opt.tx(S, C) : null;
    if (tx === null || tx === undefined) { const a = holdX === null ? airSteer(S.p.s, opt.fork) : null; tx = a !== null ? a : 0; }
    if (holdX === null && S.p.s > 1238 && S.p.s < 1249) tx = 1.2;
    if (holdX === null && !opt.routeB && S.p.s > 523 && S.p.s < 546 && S.p.y < 6) tx = -2.5;
    for (const n of L.npcs) if (!n.hit && n.s > S.p.s + 0.5 && n.s < S.p.s + 9 && Math.abs(n.x - tx) < 1.0) tx = n.x > 0 ? n.x - 1.4 : n.x + 1.4;
    inp.lat = S.mode === 'wall' ? 0 : Math.max(-1, Math.min(1, (tx - S.p.x) * 2));
    C.update(1 / 60, inp);
    for (const e of C.drain()) {
      if (e.t === 'bnear' && !opt.noDash) { const bd = C.bounds(S.p.s, S.p.y); dashAt = t + (opt.delay || 0); dashDir = (S.p.x - bd[0]) > (bd[1] - S.p.x) ? -1 : 1; }
      if (e.t === 'bdodge' || e.t === 'hit' || e.t === 'spark') holdX = null;
      if (e.t === 'lunge' && !opt.noDodge) { react = e.d.type === 'grab' ? 'slide' : 'jump'; reactAt = t + (opt.delay || 0); }
    }
    if (!S.over) minGap = Math.min(minGap, S.gap);
    t += 1 / 60;
  }
  return { over: S.over, s: +S.p.s.toFixed(1), t: +t.toFixed(1), minGap: +minGap.toFixed(1), hp: S.hp };
}
const without = s => PLAN.filter(a => a.s !== s);
const cpAt = s => { const i = L.cps.findIndex(c => c.s === s); if (i < 0) throw new Error('沒有這個檢查點 ' + s); return i; };
const board = {
  tx: S => (S.p.s > 666 && S.p.s < 730 && !S.riding && S.p.y >= 12.3 && S.mode !== 'ground') ? -2.25 : (S.p.s > 666 && S.p.s < 725 && !S.riding && S.p.y < 12.3) ? -4.05 : S.riding ? -2.25 : null,
  hook: (S, C, inp) => { if (!S.riding && S.p.y > 12.3 && S.p.y < 12.5 && S.mode === 'ground' && C.L.trainBoxes.find(b => b.col && b.minS < S.p.s + 1 && b.maxS > S.p.s + 3)) inp.jump = true; }
};
const cases = [
  ['機翼上不跳下飛機', { cp: 7, acts: PLAN.filter(a => a.s > 1190 && a.s !== 1256) }, 'plane'],
  ['跳上飛機、跳到塔台', { cp: 7, acts: PLAN.filter(a => a.s > 1190), check: S => S.pl.on && S.pl.lift }, 'win'],
  ['從塔台底座出發（跳飛機）', { cp: cpAt(1330), acts: PLAN.filter(a => a.s > 1330), check: S => S.p.s > 1500 }, 'win'],
  ['兩架 ATR 的翼尖之間不跳', { cp: cpAt(1330), acts: PLAN.filter(a => a.s > 1330 && a.s !== 1366.5) }, 'caught'],
  ['不跳上 A321 的翼尖', { cp: cpAt(1330), acts: PLAN.filter(a => a.s > 1330 && a.s !== 1397.5) }, 'caught'],
  ['不爬 A321 的機身', { cp: cpAt(1330), acts: PLAN.filter(a => a.s > 1330 && a.s !== 1417.6) }, 'caught'],
  ['從觀景台出發（岔路走左邊咖啡廳）', { cp: cpAt(1449), acts: PLAN.filter(a => a.s > 1449), check: S => S.eggs.pass }, 'win'],
  ['岔路走右邊（沿著花台）', { cp: cpAt(1449), fork: 'R', acts: PLAN.filter(a => a.s > 1449) }, 'win'],
  ['咖啡廳的菜單看板不滑鏟', { cp: cpAt(1449), acts: PLAN.filter(a => a.s > 1449 && a.s !== 1475.5) }, 'caught'],
  ['直直撞上植生牆', { cp: cpAt(1449), tx: () => 0, acts: PLAN.filter(a => a.s > 1449) }, 'caught'],
  ['山形景觀牆不左右繞', { cp: cpAt(1449), tx: S => S.p.s > 1461 && S.p.s < 1487 ? -4.2 : 0, acts: PLAN.filter(a => a.s > 1449) }, 'caught'],
  ['從松山區出發（富錦街）', { cp: cpAt(3232), acts: PLAN.filter(a => a.s > 3232) }, 'win'],
  ['民生社區頂樓不跳防火巷', { cp: cpAt(3232), acts: PLAN.filter(a => a.s > 3232 && a.s !== 3314.5) }, ['caught', 'fall']],
  ['南京東路天橋招牌不滑鏟', { cp: cpAt(3382), acts: PLAN.filter(a => a.s > 3382 && a.s !== 3492.5) }, 'caught'],
  ['從南港車站出發', { cp: cpAt(2434), acts: PLAN.filter(a => a.s > 2434) }, 'win'],
  ['板南線月台招牌不滑鏟', { cp: cpAt(2434), acts: PLAN.filter(a => a.s > 2434 && a.s !== 2544) }, 'caught'],
  ['101：搭電梯上 89 樓、從 91 樓跳傘降落在市府前廣場', { cp: cpAt(3660), acts: PLAN.filter(a => a.s > 3660), check: S => S.chute && S.liftDone && S.landed && Math.abs(S.landAt - L.landS[0]) < 60 }, 'win'],
  ['101：一跳下去就開傘，也會降落在廣場', { cp: cpAt(3660), acts: PLAN.filter(a => a.s > 3660), hook: (S, C, inp) => { if (S.mode === 'sky' && S.sk.t > 0.6) inp.jump = true; }, check: S => S.landed && Math.abs(S.landAt - L.landS[0]) < 60 }, 'win'],
  ['101：排隊區不左右繞', { cp: cpAt(3660), tx: S => (S.p.s > 4030 && S.p.s < 4056 ? 0 : null), acts: PLAN.filter(a => a.s > 3660) }, 'caught'],
  ['00:00 剛好跑到 101 樓下（正門前）', { check: S => L.midS > L.lifts[0].s0 - 120 && L.midS < L.lifts[0].s0 - 60 && L.finishS > L.t101.s }, 'win'],
  ['完整通關', {}, 'win'],
  ['反應慢 0.45 秒也能通關', { delay: 0.45 }, 'win'],
  ['跳上列車', board, 'win'],
  ['站在列車軌道上', { tx: S => (S.p.s > 650 && S.p.s < 760 ? -2.25 : 0) }, 'train'],
  ['不貼牆跑過坑', { acts: without(248.6) }, 'pit'],
  ['不閃埋伏', { noDodge: true }, 'grab'],
  ['完全不閃子彈', { noDash: true }, 'shot'],
  ['不跳第一個樓距', { acts: without(39) }, 'fall'],
  ['從第 4 個檢查點出發', { cp: 3, acts: PLAN.filter(a => a.s > 571) }, 'win'],
  ['從第 6 個檢查點出發', { cp: 5, acts: PLAN.filter(a => a.s > 940) }, 'win'],
  ['不跳滑索', { acts: without(989.6) }, 'fall'],
  ['從第 8 個檢查點出發', { cp: 7, acts: PLAN.filter(a => a.s > 1190) }, 'win'],
  ['大樓間不跳', { acts: without(894.3), noDodge: true }, ['fall', 'grab']],
  ['關掉教學也能通關', { noTut: true }, 'win'],
  ['從第 9 個檢查點出發（內湖）', { cp: cpAt(1584), acts: PLAN.filter(a => a.s > 1584) }, 'win'],
  ['不跳橋上的伸縮縫', { cp: cpAt(1584), acts: PLAN.filter(a => a.s > 1584 && a.s !== 1703.4) }, 'river'],
  ['後巷不貼牆跑', { cp: cpAt(1584), acts: PLAN.filter(a => a.s > 1584 && a.s !== 1918.6) }, 'pit'],
  ['從南港出發', { cp: cpAt(2140), acts: PLAN.filter(a => a.s > 2140) }, 'win'],
  ['雙塔之間不牆跑', { cp: cpAt(2140), acts: PLAN.filter(a => a.s > 2140 && a.s !== 2198.6) }, 'fall'],
  ['從松山出發（彩虹橋）', { cp: cpAt(2896), acts: PLAN.filter(a => a.s > 2896) }, 'win'],
  ['從信義出發', { cp: cpAt(3660), acts: PLAN.filter(a => a.s > 3660) }, 'win'],
  ['夜市招牌不滑鏟', { cp: cpAt(3028), acts: PLAN.filter(a => a.s > 3028 && a.s !== 3069.5) }, 'caught'],
  ['B 線：騎樓頂 → 鐵窗 → 破窗進站', { routeB: true, tx: S => (S.p.s > 515 && S.p.s < 547 ? 0.9 : null), acts: [...PLAN, J(523.6), J(529.4), J(540)].sort((a, b) => a.s - b.s), check: S => S.glassN >= 1 }, 'win'],
];
// 選關：每一段的起點都要能跑到 101，也要能只跑那一段
L.segs.forEach((g, i) => {
  const ci = L.segCp[i], s0 = L.cps[ci].s, end = i + 1 < L.segs.length ? L.segs[i + 1].s : L.finishS;
  cases.push(['選關 ' + g.n + ' → 101', { cp: ci, acts: PLAN.filter(a => a.s > s0) }, 'win']);
  cases.push(['選關 只跑 ' + g.n, { cp: ci, goal: end, acts: PLAN.filter(a => a.s > s0), check: S => S.p.s < end + 3 }, 'win']);
});
// ⑬ 文山：從每個檢查點重來都要能跑完（號誌的時間要對）
for (const s0 of [4912, 5046, 5310, 5650, 6410]) { const ci = L.cps.findIndex(c => c.s === s0); cases.push(['文山 從檢查點 ' + s0 + ' 重來', { cp: ci, delay: 0.3, acts: PLAN.filter(a => a.s > s0) }, 'win']); }
// 檢查點要照順序排
cases.push(['檢查點照順序', { acts: [], check: () => L.cps.every((c, i) => i === 0 || c.s > L.cps[i - 1].s) }, ['caught', 'fall', 'grab', 'pit', 'shot']]);
// 跑過去會一個一個記到最後一個檢查點
cases.push(['檢查點一路記到最後', { check: S => S.cp === L.cps.length - 1 }, 'win']);
let fail = 0;
for (const [name, opt, want] of cases) {
  const r = run(opt); const ok = (Array.isArray(want) ? want.includes(r.over) : r.over === want) && (!opt.check || opt.check(S)); if (!ok) fail++;
  console.log((ok ? '✔' : '✘') + ' ' + name + `：結果=${r.over} 位置=${r.s}m 最近距離=${r.minGap}m`);
}
process.exit(fail ? 1 : 0);
