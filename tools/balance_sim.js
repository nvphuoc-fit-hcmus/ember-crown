// GD: mô phỏng cân bằng. node tools/balance_sim.js
const D = require('../data/gamedata.json');
const C = require('../src/combat.js');
const cost = id => { const c = D.troops[id].cost; return (c.food||0) + (c.wood||0) + (c.gold||0) * 3; };
let ok = true;
function check(cond, msg) { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) ok = false; }

// 1) Khắc chế: cùng ngân sách, quân khắc chế phải thắng
const budget = 6000;
for (const [a, b] of Object.entries(D.counter)) {
  const enemyMap = { infantry: 'orc', archer: 'skeleton', cavalry: 'wolf' };
  const na = Math.round(budget / cost(a)), nb = Math.round(budget / cost(b));
  const r = C.battle(D, { army: { [a]: na }, enemyArmy: { [enemyMap[b]]: nb } });
  check(r.win, `${a}(${na}) khắc ${b}(${nb}) → thắng, còn ${r.A[0].count}`);
  const r2 = C.battle(D, { army: { [b]: nb }, enemyArmy: { [enemyMap[a]]: na } });
  console.log(`      ngược lại ${b} vs ${a}: ${r2.win ? 'thắng' : 'thua'}`);
}
// 2) Mỗi quân cùng chi phí vs đội hỗn hợp: không ai áp đảo quá
const mixed = { orc: 40, skeleton: 30, wolf: 20, shaman: 8 };
for (const id in D.troops) {
  const n = Math.round(budget / cost(id));
  const r = C.battle(D, { army: { [id]: n }, enemyArmy: mixed });
  const left = r.A[0].count / n;
  console.log(`      ${id.padEnd(8)} x${n} vs hỗn hợp: ${r.win ? 'THẮNG' : 'thua '} còn ${(left * 100).toFixed(0)}%`);
}
// 3) Đường tiến trình: đội hình kỳ vọng ở cấp Lâu Đài L phải đánh được trại cấp L (có anh hùng phù hợp)
function cap(L, heroLv) { const e = D.buildings.castle.effect; return e.base + e.per * L + D.heroXp.marchPerLevel * heroLv; }
let FILL = 0.75;
function expectedArmy(L) {
  const c = Math.round(cap(L, Math.min(10, L)) * FILL);
  if (L < 2) return { infantry: c };
  if (L < 4) return { infantry: Math.round(c * .55), archer: Math.round(c * .45) };
  if (L < 6) return { infantry: Math.round(c * .4), archer: Math.round(c * .3), cavalry: Math.round(c * .3) };
  return { infantry: Math.round(c * .3), archer: Math.round(c * .25), cavalry: Math.round(c * .25), mage: Math.round(c * .2) };
}
const heroAt = L => (L >= 5 ? 'morwen' : L >= 3 ? 'sylra' : 'aldric');
// v2: trại 11–30 — Lâu Đài kỳ vọng CL = 10 + 1.5×(L−10), quân bậc cao nhất đã mở, nghiên cứu ~CL/3
const castleFor = L => L <= 10 ? L : Math.round(10 + 1.5 * (L - 10));
function lateArmy(CL) {
  const c = Math.round(cap(CL, Math.min(40, CL)) * FILL), tr = CL >= 31 ? 4 : CL >= 21 ? 3 : CL >= 11 ? 2 : 1, id = k => tr > 1 ? k + tr : k;
  return { [id('infantry')]: Math.round(c * .3), [id('archer')]: Math.round(c * .25), [id('cavalry')]: Math.round(c * .25), [id('mage')]: Math.round(c * .2) };
}
for (const camp of D.camps.filter(c => c.level > 10)) {
  const L = camp.level, CL = castleFor(L); FILL = 0.8; const army = lateArmy(CL), rl = Math.round(CL / 3);
  const rs = { blade: rl, yew: rl, saddle: rl, arcana: rl, guard: CL >= 15 ? rl : 0 };
  const r = C.battle(D, { army, heroId: 'morwen', heroLevel: Math.min(40, CL), enemyArmy: camp.army, enemyMult: camp.statMult, research: rs });
  const lost = Object.values(r.losses).reduce((a, b) => a + b, 0), tot = Object.values(army).reduce((a, b) => a + b, 0);
  check(r.win, `Trại cấp ${L}: quân ${tot} (lâu đài ${CL}) → ${r.win ? 'thắng' : 'THUA'}, mất ${lost} (${(lost / tot * 100).toFixed(0)}%)`);
  const CL0 = CL - 4, r0 = C.battle(D, { army: lateArmy(CL0), heroId: 'morwen', heroLevel: CL0, enemyArmy: camp.army, enemyMult: camp.statMult, research: rs });
  console.log(`      (quân lâu đài ${CL0} đánh trại ${L}: ${r0.win ? 'thắng — hơi dễ' : 'thua — đúng kỳ vọng'})`);
}
// v2.2: thành trì cuối game (cần Lâu Đài kỳ vọng + 5, đầy sức chứa)
for (const h of D.strongholds.filter(x => x.late)) {
  const CL = Math.min(40, castleFor(h.level) + 5); FILL = 1; const army = lateArmy(CL), rl = Math.round(CL / 3);
  const rs = { blade: rl, yew: rl, saddle: rl, arcana: rl, guard: rl };
  const r = C.battle(D, { army, heroId: 'morwen', heroLevel: Math.min(40, CL), enemyArmy: h.army, enemyMult: h.statMult, research: rs });
  const lost = Object.values(r.losses).reduce((a, b) => a + b, 0), tot = Object.values(army).reduce((a, b) => a + b, 0);
  check(r.win, `${h.name} (lâu đài ${CL}): quân ${tot} → ${r.win ? 'thắng' : 'THUA'}, mất ${lost} (${(lost / tot * 100).toFixed(0)}%), ${r.rounds.length} hiệp`);
}
FILL = 0.75;
for (const camp of D.camps.filter(c => c.level <= 10)) {
  const L = camp.level;
  const army = expectedArmy(L);
  const r = C.battle(D, { army, heroId: heroAt(L), heroLevel: Math.min(10, L), enemyArmy: camp.army, enemyMult: camp.statMult });
  const lost = Object.values(r.losses).reduce((a, b) => a + b, 0), tot = Object.values(army).reduce((a, b) => a + b, 0);
  check(r.win, `Trại cấp ${L}: quân ${tot} (lâu đài ${L}) → ${r.win ? 'thắng' : 'THUA'}, mất ${lost} (${(lost / tot * 100).toFixed(0)}%)`);
  FILL=0.75; const r0 = C.battle(D, { army: expectedArmy(Math.max(1, L - 2)), heroId: heroAt(L-2), heroLevel: Math.max(1,L-2), enemyArmy: camp.army, enemyMult: camp.statMult });
  if (L >= 3) console.log(`      (quân lâu đài ${L - 2} đánh trại ${L}: ${r0.win ? 'thắng — hơi dễ' : 'thua — đúng kỳ vọng'})`);
}
for (const s of D.strongholds.filter(x => !x.late)) {
  const L = s.level + 1 > 10 ? 10 : s.level + 1;
  FILL = 1; const army = expectedArmy(L);
  const r = C.battle(D, { army, heroId: heroAt(L), heroLevel: 10 > L ? L : 10, enemyArmy: s.army, enemyMult: s.statMult });
  const lost = Object.values(r.losses).reduce((a, b) => a + b, 0), tot = Object.values(army).reduce((a, b) => a + b, 0);
  check(r.win, `${s.name} (cần lâu đài ~${L}): quân ${tot} → ${r.win ? 'thắng' : 'THUA'}, mất ${lost}, ${r.rounds.length} hiệp`);
}
// 4) Thời gian tiến trình ước tính
let t = 0; const g = D.growth;
for (const id in D.buildings) { const b = D.buildings[id]; for (let L = 1; L <= 10; L++) t += b.baseTime * g.time ** (L - 1); }
console.log(`      Tổng thời gian xây mọi công trình tới cấp 10 (1 thợ): ${(t / 60).toFixed(1)} phút, với ${D.builders} thợ: ~${(t / 60 / D.builders).toFixed(1)} phút`);
console.log(ok ? '\nKẾT LUẬN: PASS' : '\nKẾT LUẬN: FAIL');
process.exit(ok ? 0 : 1);
