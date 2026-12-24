// Cân bằng Săn Quái Thú: tỉ lệ thắng theo tương quan chiến lực, cho máy tự đánh / người chơi giỏi / không bấm gì.
const fs = require('fs'), path = require('path'), { HuntSim } = require('../src/huntsim.js'), D = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/gamedata.json')));
function trial(sp, L, r, mode, lair) { let w = 0, T = 0, lost = 0, N = 40; for (let s = 1; s <= N; s++) {
  const n = D.hunt.need[L - 1] * r / ((10 + 12) * 60 + (17 + 6) * 46 + (19 + 9) * 80 + (22 + 4) * 38) * 400, army = { infantry: n, archer: n, cavalry: n, mage: n };
  const pw = D.hunt.need[L - 1] * r, S = new HuntSim(D, { army, hero: 'aldric', heroLv: 5, buffs: [], sp, level: L, lair, allies: lair ? [1, 2, 3].map(() => ({ pow: pw * D.hunt.lair.allyPow })) : [], seed: s * 77 + L });
  const old = D.hunt.combat.aiSkill; D.hunt.combat.aiSkill = mode === 'pro' ? 0.97 : old; if (mode === 'idle') { let g = 0; while (!S.over && g++ < 6000) S.step(0.05); } else S.run(); D.hunt.combat.aiSkill = old;
  if (S.over.win) { w++; T += S.over.time; lost += S.over.lost; } } return { w: w / N, T: T / Math.max(1, w), lost: lost / Math.max(1, w) }; }
module.exports = { trial, D };
if (require.main === module) { const sps = Object.keys(D.hunt.species), f = x => `${Math.round(x.w * 100)}%/${x.T.toFixed(0)}s/${Math.round(x.lost * 100)}%`;
  for (const mode of ['idle', 'auto', 'pro']) for (const r of [0.6, 0.8, 1, 1.25, 1.6, 2.2]) console.log(mode.padEnd(5), 'r=' + r, sps.map(s => s + ' ' + f(trial(s, 5, r, mode))).join('  '));
  for (const r of [0.8, 1, 1.25, 1.6]) console.log('LAIR auto r=' + r, f(trial('golem', 10, r, 'auto', true)), 'pro', f(trial('golem', 10, r, 'pro', true)));
  const avg = (mode, r) => sps.reduce((a, s) => a + trial(s, 5, r, mode).w, 0) / sps.length, ok = avg('auto', 1.25) >= 0.7 && avg('pro', 1) >= 0.75 && avg('idle', 1) <= 0.1 && avg('pro', 0.6) <= 0.35;
  console.log('KẾT:', ok ? 'ĐẠT' : 'CHƯA ĐẠT', 'auto@1.25', avg('auto', 1.25).toFixed(2), 'pro@1', avg('pro', 1).toFixed(2), 'idle@1', avg('idle', 1).toFixed(2), 'pro@0.6', avg('pro', 0.6).toFixed(2)); }
