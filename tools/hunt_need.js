// Đo chiến lực (không buff) cần để hạ trại từng cấp → chuẩn độ khó cho quái thú cùng cấp.
const fs = require('fs'), path = require('path'), C = require('../src/combat.js'), D = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/gamedata.json')));
const out = D.camps.map((c, i) => { const L = i + 1, t = L <= 8 ? '' : L <= 15 ? '2' : L <= 23 ? '3' : '4', mk = n => ({ ['infantry' + t]: n, ['archer' + t]: n, ['cavalry' + t]: n, ['mage' + t]: n });
  let a = 1, b = 200000; while (b - a > 1) { const m = (a + b) >> 1; C.battle(D, { army: mk(m), enemyArmy: c.army, enemyMult: c.statMult }).win ? b = m : a = m; } return C.power(D, mk(b)); });
for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], Math.round(out[i - 1] * 1.05));
fs.writeFileSync(path.join(__dirname, '../data/hunt_need.json'), JSON.stringify(out)); console.log(out.join(' '));
