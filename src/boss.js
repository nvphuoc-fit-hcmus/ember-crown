// Ember Crown — Trùm Thế Giới cuối tuần (v4.2): 3 lượt mỗi ngày T7–CN, đánh thời gian thực, tính tổng sát thương, xếp hạng với 29 lãnh chúa máy.
(function () {
  const { D, F, fmt } = G, B = D.boss, L = D.live, C = LiveCal, DAY = 864e5;
  Object.assign(G, {
    bossWeek(t) { const i = this.weekIndex(t), n = B.list.length, ws = C.weekStart(t || this.now()); return { b: B.list[((i % n) + n) % n], key: this.weekKey(t), start: C.addDays(ws, 5), end: C.addDays(ws, 7) }; },
    bossOpen() { return this.liveOn() && (this.s.quest || 0) >= B.minQuest; },
    bossOn() { const w = this.bossWeek(), t = this.now(); return t >= w.start && t < w.end; },
    bossOff() { const t = this.expTeam(), h = this.s.heroes[t.hero], bf = Combat.heroBuffs(D, t.hero, h.lv).concat(Combat.researchBuffs(D, this.s.research || {}), this.battleBuffs(t.hero)); return { t, h, bf, st: Hunt.armyStat(D, t.army, bf) }; },
    bossTick() {
      const s = this.s; if (!this.liveOn()) return; const w = this.bossWeek(); let v = s.live.boss;
      if (v && v.key !== w.key) { if (v.sum > 0) { const me = this.bossRows(v, 1).find(o => o.me), b = B.list.find(x => x.sp === v.sp) || B.list[0]; this.mail({ ic: '🐉', title: `${b.name}: hạng ${me.rank}`, text: `Tổng sát thương ${fmt(v.sum)}.`, items: [B.rank.find(x => me.rank <= x.to).reward] }); } v = null; }
      if (!v) v = s.live.boss = { key: w.key, sp: w.b.sp, sum: 0, best: 0, day: null, n: 0, ref: 0 }; const dk = this.dayKey(); if (v.day !== dk) { v.day = dk; v.n = 0; }
    },
    bossLeft() { if (!this.s || !this.bossOpen() || !this.bossOn()) return 0; this.bossTick(); return Math.max(0, B.tries - this.s.live.boss.n); },
    bossRows(v, x) {
      const ref = v.ref || 1, N = L.rank.names, rows = N.map((nm, i) => { const q = C.rnd('bs', v.key, nm), f = 0.12 + 1.45 * Math.pow(q, 1.3); return { name: nm, i, pts: Math.floor(ref * B.tries * 2 * f * Math.pow(x, 0.7 + 0.7 * C.rnd('bt', v.key, nm))) }; });
      rows.push({ me: 1, name: UI_name(), pts: Math.floor(v.sum) }); rows.sort((a, b) => b.pts - a.pts || (a.me ? -1 : 1)); rows.forEach((o, k) => { o.rank = k + 1; }); return rows;
    },
    // mốc so sánh cho bảng xếp hạng: máy tự đánh thử một trận bằng chính đoàn quân của người chơi
    bossRef(z) { const v = this.s.live.boss; if (v.ref || !Object.keys(this.s.heroes).length) return; z = z || this.bossOff(); if (!z.t.n) return; const q = this.bossSim({ m: { army: z.t.army, hero: z.t.hero }, b: this.bossWeek().b, lv: z.h.lv, bf: z.bf, off: z.st.off, seed: 7 }, true); q.run(); v.ref = Math.round(q.dealt); },
    bossInfo() { this.bossTick(); if (this.bossOn()) this.bossRef(); const w = this.bossWeek(), t = this.now(), v = this.s.live.boss, x = Math.min(1, Math.max(0.04, (t - w.start) / (w.end - w.start))), rows = this.bossRows(v, x), me = rows.find(o => o.me); return { w, v, rows, me, on: t >= w.start && t < w.end, left: this.bossLeft(), tier: B.rank.find(q => me.rank <= q.to), wait: (w.start - t) / 1000, close: (w.end - t) / 1000 }; },
    bossSim(o, auto) { return new Hunt.HuntSim(D, { army: o.m.army, hero: o.m.hero, heroLv: o.lv, buffs: o.bf, sp: o.b.sp, spd: o.b, level: 1, P: o.off * B.power, barHp: B.barHp, limit: B.limit, pet: this.s.hunt && this.s.hunt.pet, seed: o.seed, auto }); },
    bossStart() {
      if (this.bossLeft() <= 0) return { ok: false, msg: this.bossOn() ? 'Hết lượt hôm nay' : 'Trùm chỉ xuất hiện Thứ Bảy và Chủ Nhật' }; const z = this.bossOff(); if (!z.t.n) return { ok: false, msg: 'Cần có quân' }; const v = this.s.live.boss, w = this.bossWeek();
      const o = { m: { id: 'boss', army: z.t.army, hero: z.t.hero, name: w.b.name }, b: w.b, lv: z.h.lv, bf: z.bf, off: z.st.off, seed: Math.floor(C.rnd('sd', v.key, v.day, v.n) * 1e6) };
      this.bossRef(z);
      v.n++; this.save(); return { ok: true, o };   // trừ lượt ngay khi vào trận: thoát giữa chừng không được đánh lại
    },
    bossEnd(o, r, sim) {
      this.bossTick(); const v = this.s.live.boss, dmg = Math.floor(sim.dealt), A = B.attempt, bars = sim.bars, r0 = this.bossInfo().me.rank; v.sum += dmg; const best = dmg > v.best; v.best = Math.max(v.best, dmg); this.s.stats.bossBest = Math.max(this.s.stats.bossBest || 0, dmg);
      const got = this.give({ res: A.res + A.resBar * bars, gems: Math.min(A.gemsMax, A.gems * (1 + bars)), medal: Math.min(A.medalMax, A.medal * (1 + bars)), xp: 10 }); this.save(); return { b: o.b, dmg, bars, got, best, r0, rank: this.bossInfo().me.rank, stat: r.stat, hero: o.m.hero, left: this.bossLeft() };
    },
  });
  const UI_name = () => (window.UI && UI.myName && UI.myName()) || 'Bạn';
  const lr0 = G.liveReady; G.liveReady = function () { const o = lr0.call(this); o.boss = this.bossLeft(); return o; };
  const lt0 = G.liveTick; G.liveTick = function (t) { lt0.call(this, t); if (this.liveOn()) this.bossTick(); };
  const er0 = G.eventsReady; G.eventsReady = function () { return er0.call(this) + (this.bossLeft() ? 1 : 0); };
  if (typeof document === 'undefined' || !window.UI) return;

  const { IMG, esc, snd } = UI, av = i => ['u_infantry3', 'u_archer3', 'u_mage3', 'u_cavalry3', 'e_gorthak', 'h_sylra', 'u_infantry4', 'u_mage4'][(i || 0) % 8];
  LiveUI.body.boss = () => {
    if (!G.bossOpen()) return '<div class="sub">Trùm Thế Giới mở sau nhiệm vụ 12.</div>'; const i = G.bossInfo(), b = i.w.b, me = i.me.rank - 1, near = i.rows.slice(Math.max(3, me - 2), Math.max(3, me - 2) + 5);
    return `<div class="bsa" style="--c1:${b.color}"><img class="hb-bg" src="${IMG('bg_battle')}"><canvas data-fx="${b.fx}"></canvas>${Rig.html(b.img, 'bsa-i', i.on ? 2400 : 0)}<div class="bsa-t"><b>${b.name}</b><small>${b.lore}</small></div><div class="bsa-b">${i.on ? `<span class="tm">⏱ ${LiveUI.left(i.close)}</span><button class="btn red big ${i.left ? 'pulse' : 'off'}" id="bs-go">⚔️ Khiêu chiến · ${i.left}</button>` : `<span class="tm big">Thức giấc sau ${LiveUI.left(i.wait)}</span>`}</div></div>
      <div class="bss"><div><small>Tổng sát thương</small><b>${fmt(i.v.sum)}</b></div><div><small>Lượt cao nhất</small><b>${fmt(i.v.best)}</b></div><div><small>Hạng</small><b>${i.v.sum ? i.me.rank : '–'}</b></div><div><small>Khắc chế</small><img src="${IMG('u_' + b.weak)}"></div></div>
      ${i.on || i.v.sum ? `<div class="podium">${[1, 0, 2].map(k => { const o = i.rows[k]; return `<div class="pd p${k + 1} ${o.me ? 'me' : ''}"><span class="ava" style="width:${k ? 46 : 58}px;height:${k ? 46 : 58}px;background:${['linear-gradient(135deg,#fff2b0,#d4a020)', 'linear-gradient(135deg,#f4f8ff,#8a98b0)', 'linear-gradient(135deg,#e0a060,#7a4a1a)'][k]}"><img src="${IMG(o.me ? G.profile().avatar : av(o.i))}"></span><b>${esc(o.name)}</b><small>${fmt(o.pts)}</small><i>${['🥇', '🥈', '🥉'][k]}</i></div>`; }).join('')}</div><div class="rklist">${near.map(o => `<div class="${o.me ? 'me' : ''}"><i>${o.rank}</i><span>${esc(o.name)}</span><b>${fmt(o.pts)}</b></div>`).join('')}</div>` : ''}
      <div class="rwrow"><div><small>🥇 Hạng 1</small>${UI.rewIcons(B.rank[0].reward, 1, 28)}</div><div><small>${i.v.sum ? `Hạng ${i.me.rank}` : 'Hạng 4–10'}</small>${UI.rewIcons((i.v.sum ? i.tier : B.rank[2]).reward, 1, 28)}</div></div><div class="sub npc">Quân không hao. Càng phá nhiều lớp máu, quà mỗi lượt càng lớn. 29 lãnh chúa còn lại do máy điều khiển.</div>`;
  };
  const tb0 = LiveUI.tabs; LiveUI.tabs = b => { const o = tb0(b), at = o.findIndex(x => x[0] === 'race'); if (G.bossOpen()) o.splice(at, 0, ['boss', '🐉', 'Trùm', G.bossLeft()]); return o; };
  const hb0 = LiveUI.body.hub; LiveUI.body.hub = () => { const h = hb0(); if (!G.bossOpen()) return h; const i = G.bossInfo(), b = i.w.b; return h.replace('<div class="evgrid">', `<button class="bstrip ${i.on ? 'on' : ''}" data-etab="boss" style="--c1:${b.color}">${Rig.html(b.img, 'bst-i', i.on ? 2600 : 0)}<span><b>${b.name}</b><small>${i.on ? `Trùm Thế Giới · còn ${i.left} lượt` : 'Trùm Thế Giới cuối tuần'}</small></span><em>${i.on ? `⏱ ${LiveUI.left(i.close)}` : `Sau ${LiveUI.left(i.wait)}`}</em>${i.left ? `<u class="pill">${i.left}</u>` : ''}</button><div class="evgrid">`); };
  const bd0 = LiveUI.bind; LiveUI.bind = (p, st, after) => { bd0(p, st, after); const b = p.querySelector('#bs-go'); if (b) b.onclick = () => { const r = G.bossStart(); if (!r.ok) return UI.toast(r.msg, true); const back = UI.mode === 'world' ? 'World' : 'City'; UI.close(); snd('march'); G._fight = 'boss'; Scenes.go('Hunt', { boss: r.o, mid: 'boss', back }); }; };
  UI.bossResult = (r, back) => {
    snd('victory'); Scenes.go(back); setTimeout(() => {
      UI.open(() => `<div class="result2 win"><div class="r2-ribbon"><span>${r.best ? 'KỶ LỤC MỚI!' : 'RÚT QUÂN'}</span></div><div class="ares">${Rig.html(r.b.img, 'bsr-i')}<div class="bdmg">${fmt(r.dmg)}</div><small>sát thương · phá ${r.bars} lớp máu</small><b>Hạng ${r.rank}${r.rank < r.r0 ? ` <span class="up">▲${r.r0 - r.rank}</span>` : ''}</b>${UI.rewIcons(Object.assign({}, r.got, { res: 0, bag: [] }), 1, 44)}</div><div class="actions" style="justify-content:center">${r.left ? `<button class="btn red big" id="br-again">Đánh tiếp · ${r.left}</button>` : ''}<button class="btn ${r.left ? 'ghost' : 'big'}" id="btn-ok">Xong</button></div></div>`, { live: false });
      UI.cur.bind = p => { p.querySelector('#btn-ok').onclick = () => UI.close(); const a = p.querySelector('#br-again'); if (a) a.onclick = () => UI.openEvents('boss'); }; UI.rerender();
    }, 500);
  };
})();
