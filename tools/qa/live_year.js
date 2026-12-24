// QA · tua lịch sự kiện 3 năm: đúng một lễ mỗi lúc, không trống sự kiện, nhận quà không trùng, quà không mất khi đổi mùa.
global.window = global; global.GAME_DATA = require('../../data/gamedata.json'); const store = {}; global.localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
global.Combat = require('../../src/combat.js'); require('../../src/core.js'); require('../../src/live.js'); require('../../src/store.js');
const G = global.G, D = G.D, C = global.LiveCal; let bad = 0; const ok = (n, c, x) => { console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x ? ' — ' + x : ''}`); if (!c) bad++; };
process.env.TZ = process.env.TZ || 'Asia/Ho_Chi_Minh'; const T0 = new Date(2026, 11, 1).getTime(), N = 365 * 3;
const seq = [], hol = {}, wk = {}, we = {}, th = {}; let gap = 0, maxGap = 0, badPh = 0;
for (let i = 0; i < N; i++) { const t = C.addDays(T0, i) + 12 * 36e5, h = C.holidays(C.mid(t), C.addDays(C.mid(t), 1)); if (h.length > 1) bad++; if (h[0]) { hol[h[0].key] = (hol[h[0].key] || 0) + 1; gap = 0; } else maxGap = Math.max(maxGap, ++gap);
  wk[C.weekly(t).id] = (wk[C.weekly(t).id] || 0) + 1; const e = C.weekend(t); if (e.on) we[e.w.id] = (we[e.w.id] || 0) + 1; const p = C.phase(t); if (new Set(p.day).size !== 6 || t < p.start || t >= p.end) badPh++; th[p.theme] = (th[p.theme] || 0) + 1; }
ok('không bao giờ 2 lễ cùng ngày', bad === 0); ok('mỗi năm ≥12 dịp lễ', Object.keys(hol).length >= 36, Object.keys(hol).length + ' dịp / 3 năm'); ok('khoảng trống giữa 2 lễ ≤ 60 ngày', maxGap <= 60, maxGap + ' ngày');
ok('4 sự kiện tuần chia đều', Math.max(...Object.values(wk)) - Math.min(...Object.values(wk)) <= 7, JSON.stringify(wk)); ok('4 sự kiện cuối tuần chia đều', Object.keys(we).length === 4, JSON.stringify(we)); ok('mỗi ngày đủ 6 chủ đề', badPh === 0); ok('pha trưa đổi chủ đề theo ngày', Object.keys(th).length >= 3, JSON.stringify(th));
ok('Tết 2027 = 06/02', D.live.lunar.tet['2027'] === '2027-02-06'); ok('Hôm nay (24/12/2026) là lễ Giáng Sinh', C.holidays(new Date(2026, 11, 24).getTime(), new Date(2026, 11, 25).getTime())[0].h.id === 'xmas');
// chơi giả 400 ngày
Date.now = () => T0; G.load(); const s = G.s; s.quest = 10; s.b.castle = 12; let warpTo = t => { G.warp = t - T0; G.tick(); };
let mails = 0, dup = 0, neg = 0, claims = { race: 0, duel: 0, pass: 0, month: 0, hol: 0 }; G.on('mail', () => mails++); const seen = {}; const g0 = s.gems;
for (let d = 0; d < 400; d++) for (let h = 0; h < 24; h += 4) {
  const t = C.addDays(T0, d) + h * 36e5 + 6e5; warpTo(t); const a = d % 9 < 7 ? 1 : 0;   // thỉnh thoảng nghỉ 2 ngày
  if (a) { const S = s.stats, add = (k, n) => { S[k] = (S[k] || 0) + n; }; add('buildPts', 60); add('campPts', 60); add('campWins', 6); add('beastPts', 50); add('beasts', 5); add('trainPts', 900); add('harvests', 30); add('harvMin', 320); add('gathers', 1); add('researchPts', 9); add('upgrades', 5); }
  G.tick(); if (a && G.loginReady()) G.claimLogin();
  if (a && d % 5) { for (let k = 0; k < 5; k++) { for (const [n, f] of [['race', () => G.claimRace(k)], ['race', () => G.claimRaceDay(k)], ['duel', () => G.claimDuel(k)], ['month', () => G.claimMonth(k)], ['hol', () => G.claimHolStep(k)]]) if (f().ok) { claims[n]++; if (f().ok) dup++; } } if (G.claimHolDaily().ok && G.claimHolDaily().ok) dup++; if (G.claimPassAll().ok) { claims.pass++; if (G.claimPassAll().ok) dup++; } }
  if (s.gems < 0 || Object.values(s.res).some(x => !(x >= 0))) neg++;
}
ok('không nhận được quà 2 lần', dup === 0); ok('không số âm/NaN', neg === 0); ok('mọi loại quà đều nhận được', Object.values(claims).every(x => x > 0), JSON.stringify(claims)); ok('quà bỏ quên gửi hòm thư', mails > 20, mails + ' thư');
ok('hòm thư ≤ 40, nhận được', (s.mail || []).length <= 40 && G.claimMail('all').ok && !G.claimMail('all').ok); ok('Đấu Gia Tộc có thắng', (s.stats.duelWins || 0) > 5, s.stats.duelWins + '/57 tuần'); ok('xếp hạng tuần cao nhất', s.stats.rankBest <= 30, 'hạng ' + s.stats.rankBest);
console.log('kim cương nhận/ngày ≈', ((s.gems - g0) / 400).toFixed(0), '· Sổ Mùa cấp', G.passLv(), '· bản lưu', (JSON.stringify(s).length / 1024).toFixed(0) + 'KB');
// vặn đồng hồ lùi
const li = s.ev.login.idx; warpTo(G.now() + 864e5); G.claimLogin(); const l2 = s.ev.login.idx; for (let k = 0; k < 6; k++) { G.warp -= (k % 2 ? -1 : 1) * 864e5; G.tick(); G.claimLogin(); } ok('vặn đồng hồ tới lui không điểm danh lặp', s.ev.login.idx <= l2, `${li}→${l2}→${s.ev.login.idx}`);
const l3 = s.ev.login.idx; G.warp -= 40 * 864e5; G.tick(); ok('lùi 40 ngày: vẫn chơi tiếp, không tặng quà ngay', !G.loginReady() && s.ev.day === G.dayKey()); G.warp += 864e5; G.tick(); ok('hôm sau điểm danh lại bình thường', G.loginReady());
// cửa hàng
(async () => {
  const St = global.Store, v0 = s.gems; let r = await St.buy('first'); ok('mua gói khởi đầu', r.ok && s.gems > v0); r = await St.buy('first'); ok('gói một lần không mua lại được', !r.ok, r.msg); const o = s.shop.log[0].o; ok('một mã giao dịch chỉ phát 1 lần', !St.grant('d1', o, 1).ok);
  const b0 = G.F.builders(); await St.buy('builder'); ok('thợ cả: +1 thợ vĩnh viễn', G.F.builders() === b0 + 1); await St.buy('month'); let n = 0; for (let k = 0; k < 40; k++) { if (St.claimCard('month').ok) n++; if (St.claimCard('month').ok) n += 100; G.warp += 864e5; G.tick(); } ok('thẻ tháng nhận đúng 30 ngày', n === 30, n + ' lần');
  await St.buy('pass'); const pr = s.live.pass.prem; ok('Sổ Mùa cao cấp mở', pr === 1); St.st(); let c = 0; for (let k = 0; k < 20; k++) { const a = St.claimChain(); const b = a.ok ? a : await St.buy('chain'); if (b.ok) c++; } ok('chuỗi ưu đãi đi hết 9 bước rồi dừng', c === 9, c); s.b.castle = 40; await St.buy('fund'); let f = 0; for (let k = 0; k < 12; k++) for (let j = 0; j < 2; j++) if (St.claimFund(k).ok) f++; ok('quỹ trưởng thành 9 mốc, mỗi mốc 1 lần', f === 9);
  s.shop.limit = 200000; s.shop.spent = {}; await St.buy('d1'); r = await St.buy('hol2'); const r2 = await St.buy('founder'); ok('giới hạn chi tiêu chặn được', !r2.ok && /giới hạn/.test(r2.msg), r2.msg); ok('gói đột phá mở khi chạm mốc', !!St.onCastle(10) && !St.onCastle(10)); const bw = G.warp; G.warp += 25 * 36e5; ok('gói đột phá hết hạn sau 24 giờ', !(await St.buy('boost10')).ok); console.log(bad ? `KẾT: ${bad} LỖI` : 'KẾT: ĐẠT'); process.exit(bad ? 1 : 0);
})();
