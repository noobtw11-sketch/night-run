// 自動通關測試：node tests/run.js
// 讀取 src/core.js（遊戲邏輯），用腳本機器人照固定時機操作，檢查整條路線能通關、犯錯會失敗。
const fs = require('fs'), path = require('path');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../src/core.js'), 'utf8'));
const C = window.Core, S = C.S, L = C.L;
const J = s => ({ s, k: 'j' }), D = s => ({ s, k: 'd' });
const PLAN = [J(39), D(52), J(61.5), J(83), J(130.5), D(133.5), J(166.5), D(178.5), D(200.5), D(217), D(233), J(248.6), J(275.6), D(317.5), D(382.5), D(501), D(626.5), J(824.5), D(866), J(894.3), D(923.5), J(933), D(957.5), J(989.6), D(1140.5), J(1182.5), J(1256), J(1553.4), J(1768.6), J(1801.4), J(1821.3), J(1831.6), J(1857.6), D(1928), D(2001.5), J(2009.6), J(2048.6), J(2091.4), J(2229.4), D(2394), D(2919.5), J(3164.5), D(3342.5), D(3629.5)];

function run(opt = {}) {
  C.OPT.tut = !opt.noTut; C.OPT.goal = opt.goal || 0;
  C.reset(opt.cp || 0, true); C.drain();
  const acts = (opt.acts || PLAN).map(a => ({ ...a, done: false }));
  let t = 0, react = null, reactAt = 0, dashAt = -1, dashDir = 0, holdX = null, minGap = 99;
  while (!S.over && t < 480) {
    const inp = { lat: 0, jump: false, slide: false, dash: 0 };
    if (opt.hook) opt.hook(S, C, inp);
    if (dashAt >= 0 && t >= dashAt) { inp.dash = dashDir; dashAt = -1; holdX = S.p.x + dashDir * 1.8; }
    for (const a of acts) if (!a.done && S.p.s >= a.s) { a.done = true; inp[a.k === 'j' ? 'jump' : 'slide'] = true; }
    if (react && t >= reactAt) { inp[react] = true; react = null; }
    let tx = holdX !== null ? holdX : opt.tx ? opt.tx(S, C) : 0;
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
  tx: S => (S.p.s > 666 && S.p.s < 730 && !S.riding && S.p.y >= 12.3 && S.mode !== 'ground') ? -2.25 : (S.p.s > 666 && S.p.s < 725 && !S.riding && S.p.y < 12.3) ? -4.05 : S.riding ? -2.25 : 0,
  hook: (S, C, inp) => { if (!S.riding && S.p.y > 12.3 && S.p.y < 12.5 && S.mode === 'ground' && C.L.trainBoxes.find(b => b.col && b.minS < S.p.s + 1 && b.maxS > S.p.s + 3)) inp.jump = true; }
};
const cases = [
  ['機翼上不跳下飛機', { cp: 7, acts: PLAN.filter(a => a.s > 1190 && a.s !== 1256) }, 'plane'],
  ['跳上飛機、跳到塔台', { cp: 7, acts: PLAN.filter(a => a.s > 1190), check: S => S.pl.on && S.pl.lift }, 'win'],
  ['從松山區出發（富錦街）', { cp: cpAt(3082), acts: PLAN.filter(a => a.s > 3082) }, 'win'],
  ['民生社區頂樓不跳防火巷', { cp: cpAt(3082), acts: PLAN.filter(a => a.s > 3082 && a.s !== 3164.5) }, ['caught', 'fall']],
  ['南京東路天橋招牌不滑鏟', { cp: cpAt(3232), acts: PLAN.filter(a => a.s > 3232 && a.s !== 3342.5) }, 'caught'],
  ['從南港車站出發', { cp: cpAt(2284), acts: PLAN.filter(a => a.s > 2284) }, 'win'],
  ['板南線月台招牌不滑鏟', { cp: cpAt(2284), acts: PLAN.filter(a => a.s > 2284 && a.s !== 2394) }, 'caught'],
  ['跑完要剛好 00:00 經過 101 旁邊', { check: S => L.midS > L.t101.s - 10 && L.midS < L.t101.s + 10 && L.finishS > L.t101.s }, 'win'],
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
  ['從第 9 個檢查點出發（內湖）', { cp: 8, acts: PLAN.filter(a => a.s > 1434) }, 'win'],
  ['不跳橋上的伸縮縫', { cp: 8, acts: PLAN.filter(a => a.s > 1434 && a.s !== 1553.4) }, 'river'],
  ['後巷不貼牆跑', { cp: 8, acts: PLAN.filter(a => a.s > 1434 && a.s !== 1768.6) }, 'pit'],
  ['從南港出發', { cp: cpAt(1990), acts: PLAN.filter(a => a.s > 1990) }, 'win'],
  ['雙塔之間不牆跑', { cp: cpAt(1990), acts: PLAN.filter(a => a.s > 1990 && a.s !== 2048.6) }, 'fall'],
  ['從松山出發（彩虹橋）', { cp: cpAt(2746), acts: PLAN.filter(a => a.s > 2746) }, 'win'],
  ['從信義出發', { cp: cpAt(3510), acts: PLAN.filter(a => a.s > 3510) }, 'win'],
  ['夜市招牌不滑鏟', { cp: cpAt(2878), acts: PLAN.filter(a => a.s > 2878 && a.s !== 2919.5) }, 'caught'],
  ['B 線：騎樓頂 → 鐵窗 → 破窗進站', { routeB: true, tx: S => (S.p.s > 515 && S.p.s < 547 ? 0.9 : 0), acts: [...PLAN, J(523.6), J(529.4), J(540)].sort((a, b) => a.s - b.s), check: S => S.glassN >= 1 }, 'win'],
];
// 選關：每一段的起點都要能跑到 101，也要能只跑那一段
L.segs.forEach((g, i) => {
  const ci = L.segCp[i], s0 = L.cps[ci].s, end = i + 1 < L.segs.length ? L.segs[i + 1].s : L.finishS;
  cases.push(['選關 ' + g.n + ' → 101', { cp: ci, acts: PLAN.filter(a => a.s > s0) }, 'win']);
  cases.push(['選關 只跑 ' + g.n, { cp: ci, goal: end, acts: PLAN.filter(a => a.s > s0), check: S => S.p.s < end + 3 }, 'win']);
});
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
