// QA: bot chơi trọn game bằng API thật của core.js (không cheat tài nguyên), đo thời gian tới boss cuối.
global.window = global; global.GAME_DATA = require('../data/gamedata.json');
const store = {}; global.localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
global.Combat = require('../src/combat.js');
require('../src/core.js'); require('../src/lands.js');
const LIVE = process.argv.includes('live'); if (LIVE) { global.LiveCal = null; require('../src/live.js'); }
const G = global.G, D = G.D, F = G.F;
G.load();
// 'live': đo điểm sự kiện bot kiếm được mỗi pha 4 giờ so với mốc → chỉnh độ khó sự kiện
const EV = []; if (LIVE) { const lt = G.liveTick; G.liveTick = function (x) { const v = this.s.live, k = v && v.race.key, i = k ? this.raceInfo() : null, d = k ? this.duelInfo() : null; lt.call(this, x); if (k && this.s.live.race.key !== k) EV.push({ L: this.s.b.castle, th: i.id, r: +(i.pts / i.goals[2]).toFixed(2), d: d ? +(d.my / d.goal).toFixed(2) : 0 }); }; }
const LONG = process.argv.includes('long');
const STEP = LONG ? 10 : 5, LIMIT = (LONG ? 1200 : 120) * 60;
const milestones = {};  // bước 5 giây, tối đa 120 phút
let t = 0, log = [], questAt = {};
const say = m => log.push(`[${(t / 60).toFixed(1).padStart(5)}p] ${m}`);

function sim(army, hero, tg) {
  return Combat.battle(D, { army, heroId: hero, heroLevel: hero ? G.s.heroes[hero].lv : 1, enemyArmy: tg.army, enemyMult: tg.mult, research: G.s.research, extraBuffs: G.gearBuffs(hero), wounded: G.wounded() });
}
function bestHero() { return Object.keys(G.s.heroes).filter(h => !G.heroBusy(h)).sort((a, b) => G.s.heroes[b].lv - G.s.heroes[a].lv)[0] || null; }
function fullArmy(hero) {
  const cap = F.marchCap(hero), tot = Object.values(G.s.troops).reduce((a, b) => a + b, 0), k = Math.min(1, cap / Math.max(1, tot)), a = {};
  for (const x in G.s.troops) if (G.s.troops[x] > 0) a[x] = Math.floor(G.s.troops[x] * k);
  return a;
}
const sum = a => Object.values(a).reduce((x, y) => x + y, 0);

while (t < LIMIT && (LONG ? (G.s.b.castle || 0) < 40 || process.argv.includes("full") : !G.s.won)) {
  for (const m of [10, 15, 20, 25, 30, 35, 40]) if (!milestones[m] && (G.s.b.castle || 0) >= m) milestones[m] = (t / 60).toFixed(0);
  const s = G.s, q = G.questDef();
  for (const b of G.prodIds()) G.harvest(b);
  for (let i = 0; i < (s.chores || []).length; i++) G.claimChore(i);
  if (s.questClaim) { say(`✔ ${q.title}`); questAt[q.id] = t; G.claimQuest(); }
  // xây: ưu tiên mục tiêu nhiệm vụ, rồi Lâu Đài, rồi công trình thấp nhất
  for (let k = 0; k < 2; k++) {
    if (s.queue.length >= F.builders()) break;
    const want = [];
    const qd = G.questDef();
    if (qd && qd.goal.type === 'building') want.push(qd.goal.id);
    if (qd && qd.goal.type === 'hero') want.push('tavern');
    if (qd && qd.goal.type === 'train') want.push('barracks');
    for (const r of F.castleReqs((s.b.castle || 1) + 1)) if ((s.b[r.id] || 0) < r.lv) want.unshift(r.id);
    // người chơi thật: ưu tiên cốt lõi, tiện ích chỉ nâng tới nửa cấp Lâu Đài
    const util = ['market', 'watch', 'forge'], core = Object.keys(D.buildings).filter(b => !util.includes(b));
    const pri = b => (s.b[b] || 0) + (util.includes(b) ? 100 : 0) + (b === 'gate' || b === 'hospital' ? 2 : 0);
    const order = core.concat(util.filter(b => (s.b[b] || 0) < Math.floor((s.b.castle || 1) / 2))).filter(b => !s.queue.find(x => x.id === b)).sort((a, b) => pri(a) - pri(b));
    const cands = want.concat(['castle'], order);
    let done = false;
    for (const b of cands) { if (G.upgradeInfo(b).reason) continue; G.upgrade(b); done = true; break; }
    if (!done) break;
  }
  for (const qq of s.queue.slice()) { const c = F.speedCost((qq.end - G.now()) / 1000); if (c === 0 || (LONG && s.res.gold > c * 3 && qq.id === 'castle')) G.speedBuild(qq.id); }
  // nghiên cứu: ưu tiên Nông Học, Hành Quân, rồi quân
  if (!s.rq) for (const r of ['agri', 'march', 'blade', 'yew', 'saddle', 'arcana']) { if (!G.researchInfo(r).reason) { G.research(r); break; } }
  if (s.rq && F.speedCost((s.rq.end - G.now()) / 1000) === 0) G.speedResearch();
  // trang bị: mỗi ô mặc món mạnh nhất cho anh hùng cấp cao nhất
  { const best = Object.keys(s.heroes).sort((a, b) => s.heroes[b].lv - s.heroes[a].lv)[0];
    if (best) for (const sl of ['weapon', 'armor', 'relic']) { const it = (s.items || []).filter(i => i.slot === sl).sort((a, b) => b.buff.v - a.buff.v)[0]; if (it && (s.heroes[best].eq || {})[sl] !== it.id) G.equip(best, it.id); } }
  // anh hùng
  for (const h in D.heroes) if (!G.recruitInfo(h).reason) { G.recruit(h); say(`✨ chiêu mộ ${D.heroes[h].name}`); }
  // luyện quân: ưu tiên loại có quân ít nhất trong số đã mở
  // người chơi lâu năm: giữ quỹ cho Lâu Đài kế tiếp, quân đủ dùng (≈ 3× sức chứa hành quân) thì ngừng
  const nextC = (s.b.castle || 1) < 40 ? F.cost('castle', (s.b.castle || 1) + 1) : {};
  const reserveOk = !LONG || (s.b.castle || 1) < 15 || Object.keys(nextC).every(r => s.res[r] > nextC[r] * 1.5);
  const enough = LONG && (s.b.castle || 1) >= 15 && sum(s.troops) > F.marchCap('morwen') * F.maxMarches() * 1.5;
  if (!s.train && s.b.barracks && reserveOk && !enough) {
    // mỗi binh chủng chỉ luyện bậc cao nhất đã mở
    const bestOf = cls => Object.keys(D.troops).filter(x => D.troops[x].cls === cls && D.troops[x].unlock <= s.b.barracks).sort((a, b) => D.troops[b].tier - D.troops[a].tier)[0];
    const open = ['infantry', 'archer', 'cavalry', 'mage'].map(bestOf).filter(Boolean).sort((a, b) => (s.troops[a] || 0) - (s.troops[b] || 0));
    const qd = G.questDef(); if (qd && qd.goal.type === 'train' && open.includes(qd.goal.id)) open.unshift(qd.goal.id);
    for (const x of open) { const n = G.maxAfford(x); if (n >= 10) { G.train(x, n); break; } }
  }
  if (s.train && F.speedCost((s.train.end - G.now()) / 1000) === 0) G.speedTrain();
  // hành quân
  while (s.marches.length < F.maxMarches()) {
    const hero = bestHero(), army = fullArmy(hero);
    if (sum(army) < 20) break;
    let tg = null;
    for (const h of D.strongholds) {
      if (s.cleared[h.id] || G.holdLocked(h) || s.marches.some(m => m.tid === h.id)) continue;
      const T = G.target('hold', h.id), r = sim(army, hero, T);
      if (r.win) { tg = T; break; }
    }
    if (!tg) {
      const camps = s.world.camps.filter(c => !s.marches.some(m => m.tid === c.id)).sort((a, b) => b.level - a.level);
      for (const c of camps) {
        const T = G.target('camp', c.id), r = sim(army, hero, T);
        const holdQ = G.questDef()?.goal.type === 'stronghold'; if (r.win && sum(r.losses) / sum(army) < (holdQ ? 0.12 : 0.3)) { tg = T; break; }
      }
    }
    if (!tg) {
      const n = s.world.nodes.filter(n => !s.marches.some(m => m.tid === n.id)).sort((a, b) => F.dist(D.world.home, [a.x, a.y]) - F.dist(D.world.home, [b.x, b.y]))[0];
      if (n && (G.questDef()?.goal.type === 'gather' || s.res.food < F.cap() * 0.5)) tg = G.target('node', n.id);
    }
    if (!tg) break;
    const r = G.march(tg, tg.kind === 'node' ? fullArmy(null) : army, tg.kind === 'node' ? null : hero);
    if (!r.ok) break;
    if (tg.kind === 'hold') say(`⚔ công ${tg.name} với ${sum(army)} quân`);
  }
  if (t % 300 === 0) say(`· res ${Object.values(G.s.res).map(v=>Math.round(v)).join("/")} cap ${F.cap()} troops ${sum(G.s.troops)+G.s.marches.reduce((a,m)=>a+sum(m.army),0)} b ${Object.values(G.s.b).join("")} train ${!!G.s.train} q ${G.s.queue.map(x=>x.id+":"+Math.round((x.end-G.now())/60000)).join(",")} cR ${G.upgradeInfo("castle").reason} rq ${G.s.rq?G.s.rq.id:""}`);
  t += STEP; G.warp += STEP * 1000; G.tick();
}
const reps = G.s.reports;
say(`KẾT THÚC: ${G.s.won ? 'THẮNG Hắc Long' : 'CHƯA THẮNG'} · trận ${G.s.stats.wins} thắng / ${reps.length} gần nhất · nhiệm vụ ${G.s.quest}/${D.quests.length}`);
say(`Trang bị: ${(G.s.items||[]).length} món · Thành tựu: ${Object.keys(G.s.ach||{}).length}/${D.achievements.length} · Truy nã hạ: ${G.s.stats.bounties||0}`);
say(`Công trình: ${JSON.stringify(G.s.b)} · Quân: ${JSON.stringify(G.s.troops)} · Anh hùng: ${Object.entries(G.s.heroes).map(([k, v]) => k + ' ' + v.lv).join(', ')}`);
console.log(log.filter(l => /✔|✨|⚔|KẾT|Công trình|Thành tựu|·/.test(l)).join('\n'));
if (LONG) { if ((G.s.b.castle || 0) >= 40) milestones[40] = (t / 60).toFixed(0); console.log('Mốc Lâu Đài (phút):', JSON.stringify(milestones), '· phá đảo lúc', questAt.q20 ? (questAt.q20 / 60).toFixed(0) : '-'); }
const ok = LONG ? true : G.s.won && t <= 60 * 60;
console.log(`\nDoD-09: ${ok ? 'PASS' : 'FAIL'} — ${(t / 60).toFixed(1)} phút chơi (bot, không cheat)`);
if (LIVE) { console.log('Pha (cấp thành · chủ đề · điểm / mốc cuối · điểm gia tộc ngày / mốc):'); EV.forEach(e => console.log(`  L${e.L} ${e.th.padEnd(7)} ×${e.r}  ngày ×${e.d}`)); console.log('Sổ Mùa cấp', G.passLv(), 'xếp hạng', G.rankInfo() && G.rankInfo().me.rank); }
process.exit(ok ? 0 : 1);
