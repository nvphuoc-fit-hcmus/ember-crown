// Ember Crown — LiveOps (v4.0): sự kiện xoay vòng theo pha 4 giờ, ngày, tuần, cuối tuần, tháng, dịp lễ.
// Mọi lịch tính tất định từ ngày giờ của máy, không cần máy chủ. Số liệu: tools/live_data.py.
(function () {
  const { D, F } = G, L = D.live, DAY = 864e5, HOUR = 36e5;
  const mid = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };   // an toàn khi đổi giờ mùa hè
  const pad = n => String(n).padStart(2, '0');
  const at = (y, m, d) => new Date(y, m - 1, d).getTime();
  const iso = s => { const [y, m, d] = s.split('-').map(Number); return at(y, m, d); };
  const rnd = (...a) => { let h = 2166136261; for (const ch of a.join('|')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const theme = id => L.themes[id];
  const SRC = Array.from(new Set(Object.values(L.themes).flatMap(x => Object.keys(x.stats)).concat(Object.keys(L.holiday.drop), D.events.weekly.map(w => w.stat))));

  // ---------- LỊCH (hàm thuần, kiểm thử được cả năm) ----------
  const Cal = window.LiveCal = {
    mid, addDays, rnd,
    dayNo: t => Math.round((mid(t) - new Date(t).getTimezoneOffset() * 6e4) / DAY),
    dow: t => (new Date(t).getDay() + 6) % 7,   // 0 = thứ Hai
    weekStart: t => addDays(mid(t), -Cal.dow(t)),
    phase(t) {
      const n = L.race.order.length, h = L.race.hours, p = Math.floor(new Date(t).getHours() / h), d0 = mid(t), k = Cal.dayNo(t);
      const th = i => L.race.order[(((i + k) % n) + n) % n], s = new Date(d0); s.setHours(p * h);
      const e = new Date(d0); e.setHours((p + 1) * h);
      return { p, theme: th(p), start: s.getTime(), end: e.getTime(), key: G.dayKey(t) + '#' + p, day: Array.from({ length: 24 / h }, (_, i) => th(i)) };
    },
    duelDay(t) { const d = Cal.dow(t); return { d, theme: L.duel.days[d], worth: L.duel.worth[d] }; },
    weekly(t) { const E = D.events.weekly, i = G.weekIndex(t); return E[((i % E.length) + E.length) % E.length]; },
    weekend(t) { const ws = Cal.weekStart(t), i = G.weekIndex(t), W = L.weekend, w = W[((i % W.length) + W.length) % W.length]; return { w, start: addDays(ws, 5), end: addDays(ws, 7), on: Cal.dow(t) >= 5 }; },
    midGame(t) { const M = D.mid.games, i = G.weekIndex(t); return M[((i % M.length) + M.length) % M.length]; },
    // mọi dịp lễ giao với [a,b); lễ ưu tiên cao cắt bớt lễ thấp nên không bao giờ có 2 lễ cùng lúc
    holidays(a, b) {
      const y0 = new Date(a).getFullYear() - 1, y1 = new Date(b).getFullYear() + 1, raw = [];
      for (let y = y0; y <= y1; y++) for (const h of L.holidays) {
        let s, e;
        if (h.lunar) { const k = L.lunar[h.lunar][y]; if (!k) continue; s = addDays(iso(k), -h.before); e = addDays(iso(k), h.after + 1); }
        else { const [[m1, d1], [m2, d2]] = h.win; s = at(y, m1, d1); e = addDays(at(m2 < m1 ? y + 1 : y, m2, d2), 1); }
        raw.push({ h, start: s, end: e, key: h.id + y });
      }
      raw.sort((x, z) => z.h.pri - x.h.pri || x.start - z.start); const out = [];
      for (const r of raw) {
        let { start, end } = r;
        for (const o of out) { if (o.end <= start || o.start >= end) continue; if (o.start <= start && o.end >= end) { start = end; break; } if (o.start <= start) start = o.end; else end = o.start; }
        if (end - start >= 2 * DAY) out.push({ h: r.h, start, end, key: r.key });
      }
      return out.filter(o => o.end > a && o.start < b).sort((x, z) => x.start - z.start);
    },
    holiday(t) { const k = G.dayKey(t); if (Cal._k !== k) { Cal._k = k; Cal._h = Cal.holidays(mid(t), addDays(mid(t), 1))[0] || null; } return Cal._h; },
    season(t) { const d = new Date(t), y = d.getFullYear(), m = d.getMonth(); return { key: `${y}-${pad(m + 1)}`, m, name: L.season.names[m], start: at(y, m + 1, 1), end: at(m === 11 ? y + 1 : y, m === 11 ? 1 : m + 2, 1) }; },
    // các dải sự kiện để vẽ lịch
    spans(a, b) {
      const out = [];
      for (let t = Cal.weekStart(a); t < b; t = addDays(t, 7)) {
        const w = Cal.weekly(t), we = Cal.weekend(t); out.push({ row: 0, kind: 'week', name: w.name, icon: w.icon, start: t, end: addDays(t, 7), color: '#8a5a1a' });
        out.push({ row: 1, kind: 'weekend', name: we.w.name, icon: we.w.icon, start: we.start, end: we.end, color: we.w.color });
        const M = D.mid, g = Cal.midGame(t); out.push({ row: 1, kind: 'mid', name: g.name, icon: g.icon, start: addDays(t, M.from), end: addDays(t, M.from + M.days), color: g.color });
      }
      for (const o of Cal.holidays(a, b)) out.push({ row: 2, kind: 'holiday', name: o.h.name, icon: o.h.icon, start: o.start, end: o.end, color: o.h.color2 });
      for (let t = Cal.season(a).start; t < b;) { const s = Cal.season(t); out.push({ row: 3, kind: 'season', name: s.name, icon: '📖', start: s.start, end: s.end, color: '#3a7ac0' }); t = s.end; }
      return out.filter(o => o.end > a && o.start < b);
    },
  };

  // hiệu ứng sự kiện đang mở
  F.live = k => {
    if (!G.s || !G.s.live) return 0; const t = G.now(), we = Cal.weekend(t), ho = Cal.holiday(t);
    return ((we.on && we.w.buff[k]) || 0) + ((ho && ho.h.buff[k]) || 0);
  };
  // mốc cuối của một pha theo đúng năng lực ở cấp thành hiện tại
  const nice = v => { const p = v >= 1000 ? 50 : v >= 200 ? 10 : 5; return Math.max(p, Math.round(v / p) * p); };
  const goal3 = id => {
    const T = theme(id), c = Math.min(T.cap || 40, G.s.b.castle || 1); let v;
    if (T.train) { const b = G.s.b.barracks || 1; let t = 1; for (const k in D.troops) if (b >= D.troops[k].unlock) t = Math.max(t, D.troops[k].tier || 1); v = T.n * Math.max(20, F.batch()) * t; }
    else if (T.harvest) v = T.n * D.harvest.capMinutes * Math.max(2, G.prodIds().filter(x => G.s.b[x]).length) * 0.8 + 60;
    else v = T.n * T.unit * (T.a + T.b * c);
    return v;
  };
  const snap = () => { const o = {}; for (const k of SRC) o[k] = G.achStat(k); return o; };
  const ptsOf = (th, base) => { const ids = th === 'all' ? Object.keys(L.themes) : [th]; let p = 0; for (const id of ids) { const S = theme(id).stats; for (const k in S) p += Math.max(0, G.achStat(k) - (base[k] || 0)) * S[k]; } return Math.floor(p); };

  Object.assign(G, {
    liveOn() { return !!(this.s && this.s.live && this.s.live.on); },
    // phát thưởng thống nhất: tài nguyên theo cấp thành, túi đồ, trang bị, 💎, vật phẩm lễ, điểm Sổ Mùa, khung
    give(spec, mult = 1) {
      const got = this.evReward({ res: spec.res || 0, bag: spec.bag, gear: spec.gear }, mult);
      if (spec.gems) { this.s.gems += spec.gems; got.gems = spec.gems; }
      if (spec.medal) { this.s.medals = (this.s.medals || 0) + spec.medal; got.medal = spec.medal; }
      if (spec.xp) { this.passXp(spec.xp); got.xp = spec.xp; }
      if (spec.tok && this.s.live && this.s.live.hol) { this.s.live.hol.cur += spec.tok; got.tok = spec.tok; }
      if (spec.frame) { const p = this.profile(); p.owned = p.owned || {}; p.owned[spec.frame] = 1; got.frame = spec.frame; }
      this.emit('res'); return got;
    },
    // ----- hòm thư: quà chưa nhận khi sự kiện đóng không bao giờ mất -----
    mail(m) { const s = this.s; s.mail = s.mail || []; s.mail.unshift(Object.assign({ id: 'm' + s.seq++, at: this.now() }, m)); while (s.mail.length > 40) { const o = s.mail.pop(); if (!o.got && o.items) o.items.forEach(it => this.give(it)); } this.emit('mail', m); },
    mailNew() { return (this.s.mail || []).filter(m => (m.items && m.items.length && !m.got) || (!m.items && !m.read)).length; },
    claimMail(id) {
      const ms = (this.s.mail || []).filter(m => (id === 'all' || m.id === id) && !m.got && m.items && m.items.length); if (!ms.length) return { ok: false };
      const got = []; for (const m of ms) { m.got = 1; for (const it of m.items) got.push(this.give(it, it.mult || 1)); } this.save(); return { ok: true, got: this.sumGot(got) };
    },
    sumGot(list) {
      const o = { bag: [] }; for (const g of list) for (const k in g) { if (k === 'bag') o.bag.push(...(g.bag || [])); else if (typeof g[k] === 'number') o[k] = (o[k] || 0) + g[k]; else o[k] = g[k]; } return o;
    },
    // ----- nhịp chính: đổi pha/ngày/tuần/tháng/lễ -----
    liveTick(t) {
      const s = this.s; if ((s.quest || 0) < L.minQuest) return;
      if (!s.ev || !s.ev.day || (s.ev.hi && t < s.ev.hi - HOUR)) return;
      const v = s.live = s.live || { on: 1, race: {}, day: {}, duel: {}, hol: null, pass: null, month: null }; v.on = 1;
      // Đua Lửa
      const ph = Cal.phase(t), dk = this.dayKey(t);
      if (v.race.key !== ph.key) {
        if (v.race.key) { const i = this.raceInfo(), it = i.goals.map((g, k) => i.pts >= g && !v.race.got.includes(k) ? L.race.rewards[k] : null).filter(Boolean); if (it.length) { v.day.n = (v.day.n || 0) + it.length; this.mail({ ic: theme(v.race.theme).icon, title: `Đua Lửa · ${theme(v.race.theme).name}`, text: 'Rương pha trước chưa nhận.', items: it }); } }
        if (v.day.key !== dk) { if (v.day.key) this.dayChestMail(); v.day = { key: dk, n: 0, got: [] }; }
        v.race = { key: ph.key, theme: ph.theme, base: snap(), got: [], dbl: Cal.duelDay(t).theme === ph.theme, g: L.race.goals.map(x => nice(goal3(ph.theme) * x)) };
        this.emit('evNew', 'race');
      }
      // Đấu Gia Tộc
      const wk = this.weekKey(t), dd = Cal.duelDay(t);
      if (v.duel.week !== wk) {
        if (v.duel.week) this.duelSettle();
        const H = L.duel.houses, lvl = Math.min(H.length - 1, v.duel.next || 0);
        v.duel = { week: wk, foe: lvl, next: lvl, days: [], day: null };
      }
      if (v.duel.day !== dk) { if (v.duel.day) this.duelDayEnd(); Object.assign(v.duel, { day: dk, d: dd.d, theme: dd.theme, base: snap(), got: [], g: nice(dd.theme === 'all' ? Object.keys(L.themes).reduce((a, k) => a + goal3(k), 0) * L.duel.allGoal : goal3(dd.theme) * L.duel.goal) }); this.emit('evNew', 'duel'); }
      // Xếp hạng tuần
      if (s.ev.wk && (!v.rank || v.rank.week !== s.ev.week)) { if (v.rank) this.rankSettle(); v.rank = { week: s.ev.week, id: s.ev.wk.id, base: s.ev.wk.base, top: (s.ev.wk.goals || [0, 0, 0, 0, 300])[4], pts: 0 }; }
      if (v.rank) { const w = D.events.weekly.find(x => x.id === v.rank.id); v.rank.pts = Math.max(v.rank.pts, this.achStat(w.stat) - v.rank.base); }
      // Sổ Mùa + điểm danh tháng
      const se = Cal.season(t);
      if (!v.pass || v.pass.key !== se.key) { if (v.pass) this.passSettle(); v.pass = { key: se.key, name: se.name, xp: 0, prem: 0, free: [], paid: [] }; v.month = { key: se.key, n: 0, got: [] }; }
      // Dịp lễ
      const ho = Cal.holiday(t);
      if (v.hol && (!ho || ho.key !== v.hol.key)) { this.holSettle(); v.hol = null; }
      if (ho && !v.hol) { v.hol = { key: ho.key, id: ho.h.id, cur: 0, sum: 0, got: [], buy: {}, snap: snap(), day: null, today: {} }; this.emit('evNew', 'holiday', ho); }
      if (v.hol) this.holDrop(dk);
    },
    // ----- Đua Lửa -----
    raceInfo() {
      const r = this.s.live && this.s.live.race; if (!r || !r.key) return null; const T = theme(r.theme), ph = Cal.phase(this.now());
      const pts = ptsOf(r.theme, r.base) * (r.dbl ? L.race.double : 1);
      return { T, id: r.theme, pts, dbl: r.dbl, goals: r.g || L.race.goals.map(x => nice(goal3(r.theme) * x)), got: r.got, left: (ph.end - this.now()) / 1000, day: ph.day, p: ph.p, dayN: this.s.live.day.n || 0, dayGot: this.s.live.day.got || [] };
    },
    claimRace(k) { const i = this.raceInfo(); if (!i || i.pts < i.goals[k] || i.got.includes(k) || !(k in i.goals)) return { ok: false }; const v = this.s.live; v.race.got.push(k); v.day.n++; const got = this.give(L.race.rewards[k]); this.save(); return { ok: true, got }; },
    claimRaceDay(k) { const v = this.s.live, d = L.race.day[k]; if (!v || !d || v.day.n < d.n || v.day.got.includes(k)) return { ok: false }; v.day.got.push(k); const got = this.give(d.reward); this.save(); return { ok: true, got }; },
    dayChestMail() { const v = this.s.live, it = L.race.day.filter((d, k) => v.day.n >= d.n && !(v.day.got || []).includes(k)).map(d => d.reward); if (it.length) this.mail({ ic: '🔥', title: 'Đua Lửa · Rương ngày', text: 'Rương ngày hôm trước chưa nhận.', items: it }); },
    // ----- Đấu Gia Tộc: đối thủ là máy, điểm tăng dần theo giờ trong ngày -----
    duelGoal(d) { return d.g || 500; },
    weekGoals(w) { const K = L.weeklyK, th = K.of[w.id], u = theme(th).unit; return K.k.map(k => nice(goal3(th) / u * k)); },
    duelFoePts(d, t) { const H = L.duel.houses[d.foe], day = iso(d.day), x = Math.min(1, Math.max(0, (t - day) / DAY)), c = x < 0.25 ? x * 0.4 : 0.1 + (x - 0.25) * 1.2; return Math.floor(this.duelGoal(d) * H.k * (0.8 + 0.4 * rnd('duel', d.day, d.foe)) * Math.min(1, c)); },
    duelInfo() {
      const d = this.s.live && this.s.live.duel; if (!d || !d.day) return null; const goal = this.duelGoal(d);
      const T = d.theme === 'all' ? { name: 'Tổng Lực', icon: '🔥', img: 'e_dragon', how: 'Mọi hoạt động đều có điểm', go: 'castle' } : theme(d.theme), score = d.days.reduce((a, x) => (a[x.win ? 0 : 1] += x.w, a), [0, 0]);
      return { d, T, foe: L.duel.houses[d.foe], my: ptsOf(d.theme, d.base), their: this.duelFoePts(d, this.now()), goal, worth: L.duel.worth[d.d], score, days: d.days, left: (addDays(iso(d.day), 1) - this.now()) / 1000, chest: L.duel.chests.map(c => Math.round(goal * c / 5) * 5), got: d.got };
    },
    claimDuel(k) { const i = this.duelInfo(); if (!i || !(k in i.chest) || i.my < i.chest[k] || i.got.includes(k)) return { ok: false }; this.s.live.duel.got.push(k); const got = this.give(L.duel.chestReward[k]); this.save(); return { ok: true, got }; },
    duelDayEnd() {
      const d = this.s.live.duel, my = ptsOf(d.theme, d.base), th = this.duelFoePts(d, iso(d.day) + DAY), goal = this.duelGoal(d);
      const it = L.duel.chests.map((c, k) => my >= Math.round(goal * c / 5) * 5 && !d.got.includes(k) ? L.duel.chestReward[k] : null).filter(Boolean); if (it.length) this.mail({ ic: '🛡️', title: 'Đấu Gia Tộc · Rương ngày', text: 'Rương hôm trước chưa nhận.', items: it });
      d.days.push({ d: d.d, theme: d.theme, my, th, win: my >= th, w: L.duel.worth[d.d] });
    },
    duelSettle() {
      const d = this.s.live.duel; this.duelDayEnd(); const sc = d.days.reduce((a, x) => (a[x.win ? 0 : 1] += x.w, a), [0, 0]), played = d.days.some(x => x.my > 0), win = sc[0] > sc[1], H = L.duel.houses[d.foe];
      d.day = null; d.next = Math.max(0, Math.min(L.duel.houses.length - 1, d.foe + (win ? 1 : -1))); this.s.stats.duelWins = (this.s.stats.duelWins || 0) + (win ? 1 : 0);
      if (played) this.mail({ ic: win ? '🏆' : '🛡️', title: win ? `Thắng ${H.name}!` : `${H.name} thắng tuần này`, text: `Tỉ số ${sc[0]} – ${sc[1]}. Tuần tới: ${L.duel.houses[d.next].name}.`, items: [win ? L.duel.win : L.duel.lose] });
    },
    // ----- Xếp hạng tuần: 29 lãnh chúa máy -----
    rankRows(r, x) {
      const w = D.events.weekly.find(q => q.id === r.id), top = (r.top || w.goals[4]) * L.rank.top, n = L.rank.names.length;
      const rows = L.rank.names.map((nm, i) => { const q = rnd('rk', r.week, nm), pw = 0.7 + 0.8 * rnd('rs', r.week, nm), f = L.rank.low + (1 - L.rank.low) * Math.pow(q, 1.9); return { name: nm, pts: Math.floor(top * f * Math.pow(x, pw)), i }; });
      rows.push({ me: 1, name: (window.UI && UI.myName && UI.myName()) || 'Bạn', pts: r.pts }); rows.sort((a, b) => b.pts - a.pts || (a.me ? -1 : 1)); rows.forEach((o, k) => { o.rank = k + 1; }); return rows;
    },
    rankTier(k) { return L.rank.tiers.find(x => k <= x.to); },
    rankInfo() { const r = this.s.live && this.s.live.rank; if (!r) return null; const ws = iso(r.week), x = Math.min(1, Math.max(0.01, (this.now() - ws) / (7 * DAY))), rows = this.rankRows(r, x), me = rows.find(o => o.me); return { rows, me, tier: this.rankTier(me.rank), left: (addDays(ws, 7) - this.now()) / 1000 }; },
    rankSettle() { const r = this.s.live.rank; if (!r.pts) return; const me = this.rankRows(r, 1).find(o => o.me), w = D.events.weekly.find(q => q.id === r.id); this.s.stats.rankBest = Math.min(this.s.stats.rankBest || 99, me.rank); this.mail({ ic: me.rank === 1 ? '🥇' : me.rank <= 3 ? '🥈' : '🎖️', title: `${w.name}: hạng ${me.rank}`, text: `${G.fmt(r.pts)} điểm, bảng 30 lãnh chúa.`, items: [this.rankTier(me.rank).reward] }); },
    // ----- Sổ Mùa -----
    passXp(n) { const p = this.s.live && this.s.live.pass; if (!p || !n) return; const a = this.passLv(); p.xp += n; const b = this.passLv(); if (b > a) this.emit('passUp', b); },
    passLv() { const p = this.s.live && this.s.live.pass; return p ? Math.min(L.season.levels, Math.floor(p.xp / L.season.xpPer)) : 0; },
    claimPass(k, lane) { const p = this.s.live && this.s.live.pass, R = lane === 'prem' ? L.season.prem : L.season.free, set = p && (lane === 'prem' ? p.paid : p.free); if (!p || !(k in R) || k + 1 > this.passLv() || set.includes(k) || (lane === 'prem' && !p.prem)) return { ok: false }; set.push(k); const got = this.give(R[k]); this.save(); return { ok: true, got }; },
    passReady() { const p = this.s.live && this.s.live.pass; if (!p) return 0; const l = this.passLv(); return l - p.free.length + (p.prem ? l - p.paid.length : 0); },
    claimPassAll() { const l = this.passLv(), out = []; for (let k = 0; k < l; k++) for (const ln of ['free', 'prem']) { const r = this.claimPass(k, ln); if (r.ok) out.push(r.got); } return out.length ? { ok: true, got: this.sumGot(out) } : { ok: false }; },
    passSettle() { const p = this.s.live.pass, l = this.passLv(), it = []; for (let k = 0; k < l; k++) { if (!p.free.includes(k)) it.push(L.season.free[k]); if (p.prem && !p.paid.includes(k)) it.push(L.season.prem[k]); } if (it.length) this.mail({ ic: '📖', title: `Sổ Mùa · ${p.name}`, text: `Mùa đã khép lại ở cấp ${l}. Quà chưa nhận gửi về đây.`, items: it }); },
    // ----- điểm danh tháng (cộng dồn, không cần liên tục) -----
    monthLogin() { const m = this.s.live && this.s.live.month; if (m) m.n++; },
    claimMonth(k) { const m = this.s.live && this.s.live.month, r = L.month[k]; if (!m || !r || m.n < r.n || m.got.includes(k)) return { ok: false }; m.got.push(k); const got = this.give(r.reward); this.save(); return { ok: true, got }; },
    // ----- dịp lễ -----
    holInfo() { const v = this.s.live && this.s.live.hol, h = v && L.holidays.find(x => x.id === v.id), o = Cal.holiday(this.now()); return v && o && o.key === v.key ? { v, h, end: o.end, start: o.start, left: (o.end - this.now()) / 1000 } : null; },
    holDrop(dk) {
      const v = this.s.live.hol; if (v.day !== dk) { v.day = dk; v.today = {}; }
      let add = 0; for (const k in L.holiday.drop) { const [per, cap] = L.holiday.drop[k], cur = this.achStat(k), used = v.today[k] || 0, raw = Math.max(0, cur - (v.snap[k] || 0)) * per, n = Math.min(Math.floor(raw), Math.max(0, cap - used)); if (raw >= 1) { v.snap[k] = cur; v.today[k] = used + n; add += n; } }
      if (add) { v.cur += add; v.sum += add; this.emit('holTok', add, L.holidays.find(x => x.id === v.id)); }
    },
    claimHolDaily() { const i = this.holInfo(); if (!i || i.v.visit === this.dayKey()) return { ok: false }; const n = L.holiday.daily; i.v.visit = this.dayKey(); i.v.cur += n; i.v.sum += n; this.save(); return { ok: true, got: { tok: n } }; },
    claimHolStep(k) { const i = this.holInfo(), st = L.holiday.steps[k]; if (!i || !st || i.v.sum < st.n || i.v.got.includes(k)) return { ok: false }; i.v.got.push(k); const got = this.give(st.reward); this.save(); return { ok: true, got }; },
    buyHol(id) {
      const i = this.holInfo(), o = L.holiday.shop.find(x => x.id === id); if (!i || !o) return { ok: false }; const n = i.v.buy[id] || 0;
      if (n >= o.max || (o.frame && (this.profile().owned || {})[i.h.frame])) return { ok: false, msg: 'Đã đổi hết' }; if (i.v.cur < o.cost) return { ok: false, msg: `Cần ${o.cost} ${i.h.tokName}` };
      i.v.cur -= o.cost; i.v.buy[id] = n + 1; const got = this.give(o.frame ? { res: 0, frame: i.h.frame } : o.reward); this.save(); return { ok: true, got };
    },
    holSettle() { const v = this.s.live.hol, h = L.holidays.find(x => x.id === v.id), it = L.holiday.steps.filter((st, k) => v.sum >= st.n && !v.got.includes(k)).map(x => x.reward), left = Math.floor(v.cur / 60) * 10; if (left) it.push({ res: 0, gems: left }); if (it.length) this.mail({ ic: h.icon, title: `${h.name} khép lại`, text: `Quà chưa nhận${left ? ` và ${left}💎 đổi từ ${h.tokName} còn dư` : ''}.`, items: it }); },
    // ----- số việc chờ nhận -----
    liveReady() {
      const o = { race: 0, duel: 0, holiday: 0, pass: 0, month: 0 }; if (!this.liveOn()) return o;
      const r = this.raceInfo(), d = this.duelInfo(), h = this.holInfo(), m = this.s.live.month;
      if (r) o.race = r.goals.filter((g, k) => r.pts >= g && !r.got.includes(k)).length + L.race.day.filter((x, k) => r.dayN >= x.n && !r.dayGot.includes(k)).length;
      if (d) o.duel = d.chest.filter((g, k) => d.my >= g && !d.got.includes(k)).length;
      if (h) o.holiday = L.holiday.steps.filter((x, k) => h.v.sum >= x.n && !h.v.got.includes(k)).length + (h.v.visit === this.dayKey() ? 0 : 1);
      o.pass = this.passReady(); if (m) o.month = L.month.filter((x, k) => m.n >= x.n && !m.got.includes(k)).length;
      return o;
    },
  });
  const er0 = G.eventsReady; G.eventsReady = function () { const r = this.liveReady(); return er0.call(this) + r.race + r.duel + r.holiday + (r.pass ? 1 : 0) + r.month; };
})();
