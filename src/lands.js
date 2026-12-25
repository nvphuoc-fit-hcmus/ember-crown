// Ember Crown — Vùng Đất Mới (v5.0): 8 vùng mở qua cửa ải, mỏ có cấp, đại mỏ khai thác lâu theo trữ lượng thật, bản đồ đại lục.
(function () {
  const { D, F, fmt, fmtT, fmtN } = G, L = D.lands, M = D.mines, A = D.gather, byId = id => L.find(l => l.id === id), mById = id => M.find(m => m.id === id), H = D.hunt, HR = 36e5;
  if (!G.hs) G.hs = () => ({ kills: {}, beasts: [] });   // chạy mô phỏng không có phần săn quái
  const perk = k => { const o = (G.s && G.s.lands) || {}; let v = 0; for (const l of L) if (o[l.id] && l.perk[k]) v += l.perk[k]; return v; };
  const pet = k => { const h = G.s && G.s.hunt; return (h && h.pet && (H.pet.perk[h.pet] || {})[k]) || 0; };
  const eco0 = F.eco; F.eco = k => eco0(k) + perk(k) + pet(k);
  F.gspd = () => 1 + F.eco('gather');
  F.mineSlots = () => A.slots.filter(x => (G.s.b.castle || 1) >= x).length;
  const teamCap = () => F.marchCap(Object.keys(G.s.heroes)[0] || null);
  const load = (army, hero) => { let v = 0; for (const k in army) v += (army[k] || 0) * D.troops[k].load; return v * (hero ? 1.2 : 1); };
  Object.assign(G, {
    marchUsed() { return this.s.marches.filter(m => m.kind !== 'mine').length; },
    mineUsed() { return this.s.marches.filter(m => m.kind === 'mine').length; },
    landOn(id) { return !!((this.s.lands || {})[id]); },
    landCount() { return Object.keys(this.s.lands || {}).length; },
    landReq(l) { if ((this.s.b.castle || 1) < l.castle) return `Lâu Đài cấp ${l.castle}`; if (l.req) { if (l.req.startsWith('hold:')) { const h = l.req.slice(5); if (!this.s.cleared[h]) return `Chinh phục ${D.strongholds.find(x => x.id === h).name}`; } else if (!this.landOn(l.req)) return `Khai phá ${byId(l.req).name}`; } return null; },
    landCheck(tg) {
      if (tg.kind === 'pass') return this.landOn(tg.id) ? 'Đã khai phá' : this.landReq(byId(tg.id));
      const m = tg.mine; if (!this.mineOpen(m)) return m.land ? `Cần khai phá ${byId(m.land).name}` : `Cần Lâu Đài cấp ${m.castle}`;
      if (this.mineUsed() >= F.mineSlots()) return `Đã dùng hết ${F.mineSlots()} đội khai mỏ`; const st = this.mineState(m); if (m.type === 'gem' && this.gemLeft() <= 0) return 'Hôm nay đã đủ kim cương từ mỏ'; if (st.left < this.mineCap(m) * 0.01) return 'Mỏ đang cạn, chờ hồi trữ lượng'; return null;
    },
    // ---- mỏ thường + đại mỏ: thời gian = lượng mang về / tốc độ khai thác ----
    gatherPlan(tg, army, hero, mins, commit) {
      const w = load(army, hero), sp = F.gspd();
      if (tg.kind === 'node') { const W = A.weight[tg.type], rate = A.rate[(tg.lv || 1) - 1] / W * sp, got = Math.max(0, Math.min(tg.amount, Math.floor(w / W))); return { res: tg.type, got, rate, sec: Math.max(A.minSec, got / rate * 60) }; }
      const m = tg.mine, st = this.mineState(m), rate = this.mineRate(m), lim = Math.min(A.hours * 60, mins || A.hours * 60); let got = Math.min(st.left, rate * lim);
      if (m.type === 'gem') got = Math.min(got, this.gemLeft(), rate * 60 * Math.min(1, w / Math.max(1, F.marchCap(hero) * 10 * (hero ? 1.2 : 1)))); else got = Math.min(got, w * A.wagon / A.weight[m.type]); got = Math.max(0, Math.floor(got));
      if (commit) { st.left -= got; if (m.type === 'gem') this.s.gemDay.n += got; } return { res: m.type, got, rate, sec: Math.max(A.minSec, got / rate * 60) };
    },
    // k = phần đã khai thác (1 = xong). Dừng sớm thì phần chưa đào trả lại mỏ
    gatherDone(m, k) {
      const s = this.s, p = m.plan, got = p ? Math.floor(p.got * k) : 0, min = p ? p.sec * k / 60 : 0; m.loot = {};
      if (m.kind === 'mine') {
        const q = mById(m.tid), st = this.mineState(q); if (p) { st.left = Math.min(this.mineCap(q), st.left + p.got - got); if (q.type === 'gem') { this.gemLeft(); s.gemDay.n = Math.max(0, s.gemDay.n - (p.got - got)); } }
        if (q.type === 'gem') m.gems = got; else m.loot = { [q.type]: got }; if (min >= 5) s.stats.mineTrips = (s.stats.mineTrips || 0) + 1; s.stats.gathers += min >= 2 ? 1 + Math.floor(min / 15) : 0; if (q.land) { s.landMine = s.landMine || {}; s.landMine[q.land] = (s.landMine[q.land] || 0) + (q.type === 'gem' ? got / q.rate * byId(q.land).stars.mine / 60 : got * A.weight[q.type]); }
      } else {
        const n = s.world.nodes.find(x => x.id === m.tid), a = p ? got : Math.floor(load(m.army, m.hero) / A.weight[(n || {}).type || 'food']);
        if (n) { const g = Math.min(n.amount, a); n.amount -= g; m.loot = { [n.type]: g }; if (n.amount <= A.rate[(n.lv || 1) - 1] / A.weight[n.type] * 0.05) { s.world.nodes = s.world.nodes.filter(x => x.id !== n.id); if (n.land) this.landNext(n.land, this.now()); else this.respawnNode(n.type); } if (g > 0) s.stats.gathers++; }
      }
      m.plan = null;
    },
    gatherStop(m) { const t = this.now(), k = Math.max(0, Math.min(1, (t - m.arrive) / 1000 / m.plan.sec)); this.gatherDone(m, k); m.phase = 'back'; m.back = t; m.bf = m.pos; m.home = t + F.marchTime(m.pos) * 1000; this.save(); this.emit('march', m); this.emit('world'); },
    gatherSoFar(m) { return m.plan ? Math.floor(m.plan.got * Math.max(0, Math.min(1, (this.now() - m.arrive) / 1000 / m.plan.sec))) : 0; },
    // ---- đại mỏ ----
    mineOpen(m) { return m.land ? this.landOn(m.land) : (this.s.b.castle || 1) >= m.castle; },
    mineLv(m) { const x = (this.s.mines || {})[m.id]; return (x && x.lv) || 1; },
    mineRate(m) { const l = this.mineLv(m) - 1; return m.rate * (1 + A.upRate * l) * F.gspd() / (A.weight[m.type] || 1); },
    mineCap(m) { const l = this.mineLv(m) - 1, h = m.type === 'gem' ? 1 : A.hours; return Math.round(m.rate * 60 * h * (1 + A.upCap * l) / (A.weight[m.type] || 1)); },
    mineState(m) { const s = this.s; s.mines = s.mines || {}; const t = this.now(), cap = this.mineCap(m), x = s.mines[m.id] = s.mines[m.id] || { lv: 1, left: cap, at: t }; if (t > x.at) { x.left = Math.min(cap, x.left + cap * (t - x.at) / (A.refillHours * HR)); x.at = t; } else if (t < x.at - HR) x.at = t; return x; },
    gemLeft() { const s = this.s, d = this.dayKey(); if (!s.gemDay || s.gemDay.d !== d) s.gemDay = { d, n: 0 }; return Math.max(0, A.gemDay - s.gemDay.n); },
    mineCost(m) { const l = this.mineLv(m); if (l >= A.upMax) return null; const b = (m.type === 'gem' ? byId(m.land).stars.mine / 60 : m.rate) * A.upCost[0] * A.upCost[1] ** (l - 1), r = v => Math.round(v / 100) * 100; return { food: r(b), wood: r(b), gold: r(b / 4) }; },
    mineUp(id) { const m = mById(id), c = this.mineCost(m); if (!this.mineOpen(m) || !c) return { ok: false }; if (!this.canPay(c)) return { ok: false, msg: 'Chưa đủ tài nguyên' }; this.pay(c); const st = this.mineState(m), o = this.mineCap(m); st.lv++; st.left += this.mineCap(m) - o; this.save(); this.emit('res'); this.emit('world'); return { ok: true, lv: st.lv }; },
    // gửi nhanh: quân mang khỏe nhất, không cần anh hùng, luôn chừa lại ít nhất 40% quân giữ thành
    mineArmy() { const s = this.s, tot = Object.values(s.troops).reduce((a, b) => a + b, 0); let left = Math.min(F.marchCap(null), Math.floor(tot * 0.6)); const a = {}; for (const k of Object.keys(D.troops).filter(k => s.troops[k] > 0).sort((x, y) => D.troops[y].load - D.troops[x].load)) { const v = Math.min(left, s.troops[k]); if (v > 0) { a[k] = v; left -= v; } } return a; },
    mineQuick(id, mins) { return this.march(this.target('mine', id), this.mineArmy(), null, { mins: mins || 0 }); },
    // ---- mở vùng đất, sinh trại / mỏ / quái trong vùng ----
    landOpen(id) { const s = this.s; s.lands = s.lands || {}; if (s.lands[id]) return; s.lands[id] = { at: this.now(), stars: [], next: 0, kills0: (this.hs().kills || {})[byId(id).beast] || 0 }; s.stats.lands = this.landCount(); this.landFill(id, 99); this.emit('land', id); },
    landNext(id, t) { const x = (this.s.lands || {})[id]; if (x) x.next = Math.max(x.next || 0, t + 25000); },
    landSpot(l) { const s = this.s, used = s.world.camps.concat(s.world.nodes, this.hs().beasts).filter(c => Math.abs(c.x - l.center[0]) < 1900).map(c => [c.x, c.y]), ok = l.spots.filter(p => used.every(u => Math.hypot(u[0] - p[0], (u[1] - p[1]) * 1.2) > 175)); return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null; },
    landFill(id, n) {
      const s = this.s, l = byId(id), W = s.world, cs = W.camps.filter(c => c.land === id).length, ns = W.nodes.filter(c => c.land === id), ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); let add = 0;
      for (let k = cs; k < 5 && add < n; k++) { const p = this.landSpot(l); if (!p) break; W.camps.push({ id: 'c' + s.seq++, x: p[0], y: p[1], level: Math.min(D.camps.length, ri(l.camps[0], l.camps[1])), land: id, fresh: true }); add++; }
      const ty = ['food', 'wood', 'gold']; for (let k = ns.length; k < 6 && add < n; k++) { const p = this.landSpot(l); if (!p) break; const t = ty.slice().sort((a, b) => ns.filter(x => x.type === a).length - ns.filter(x => x.type === b).length)[0], o = Object.assign(this.newNode(s, p[0], p[1], t, ri(l.nodes[0], l.nodes[1]), Math.random()), { land: id, fresh: true }); W.nodes.push(o); ns.push(o); add++; }
      return add;
    },
    landTick(t) { const s = this.s; if (!s.lands || !s.world) return; let ch = 0; for (const id in s.lands) { const x = s.lands[id]; if (t < (x.next || 0)) { if (x.next - t > 6e4) x.next = t; continue; } const n = this.landFill(id, 1); ch += n; x.next = t + (n ? 20000 : 5000); } if (ch) this.emit('worldSoft'); },
    // ---- 3 sao khám phá ----
    landStars(id) { const s = this.s, l = byId(id), x = (s.lands || {})[id]; if (!x) return null; const k = ((this.hs().kills || {})[l.beast] || 0) - (x.kills0 || 0), g = (s.landMine || {})[id] || 0; return [{ ic: '🚩', t: 'Phá cửa ải', have: 1, need: 1 }, { ic: '🐾', t: `Hạ ${H.species[l.beast].name}`, have: Math.min(k, l.stars.hunt), need: l.stars.hunt }, { ic: '⛏️', t: 'Khai thác đại mỏ', have: Math.min(Math.floor(g), l.stars.mine), need: l.stars.mine }]; },
    landReady(id) { const x = (this.s.lands || {})[id], q = x && !x.got && this.landStars(id); return !!q && q.every(o => o.have >= o.need); },
    landClaim(id) { if (!this.landReady(id)) return { ok: false }; this.s.lands[id].got = 1; const got = this.give(byId(id).reward); this.save(); return { ok: true, got }; },
    landsReady() { return L.filter(l => this.landReady(l.id)).length; },
  });
  const t0 = G.target; G.target = function (kind, id) {
    if (kind === 'mine') { const m = mById(id); return m ? { kind, id, pos: m.pos, name: D.mineNames[m.type], mine: m, type: m.type } : null; }
    if (kind === 'pass') { const l = byId(id); if (!l) return null; const c = D.camps[l.pass.level - 1], army = {}, r = {}; for (const e in c.army) army[e] = Math.round(c.army[e] * 1.15); for (const k in c.reward) r[k] = Math.round(c.reward[k] * 3); return { kind, id, pos: l.pass.pos, level: l.pass.level, name: `Cửa Ải ${l.name}`, army, mult: c.statMult, reward: r, land: l, hold: { id, img: 'm_pass', story: l.lore } }; }
    return t0.call(this, kind, id);
  };
  const sb0 = G.sealBuffs; G.sealBuffs = function () { const o = sb0 ? sb0.call(this) : []; for (const k of ['atk', 'def', 'hp']) { const v = perk(k); if (v) o.push({ cls: 'all', stat: k, v, src: 'land' }); const w = pet(k); if (w) o.push({ cls: 'all', stat: k, v: w, src: 'pet' }); } return o; };
  const lt0 = G.liveTick; G.liveTick = function (t) { lt0.call(this, t); this.landTick(t); };
  // quái đặc hữu chỉ sống trong vùng của nó
  const base = Object.keys(H.species).filter(k => !H.species[k].land); G.spAvail = () => base.concat(L.filter(l => G.landOn(l.id)).map(l => l.beast));
  const sp0 = G.spawnBeast; G.spawnBeast = function (sp, lv, near) {
    const h = this.hs(), mine = L.filter(l => this.landOn(l.id)); if (!sp) { const lack = mine.find(l => h.beasts.filter(b => b.sp === l.beast).length < 2); sp = lack ? lack.beast : near ? null : base[Math.floor(Math.random() * base.length)]; if (near && lack) sp = null; }
    if (!sp) sp = base[Math.floor(Math.random() * base.length)]; const l = H.species[sp].land && byId(H.species[sp].land); if (!l) return sp0.call(this, sp, lv, near); if (!this.landOn(l.id)) return null;
    const mx = this.huntMax(), p = this.landSpot(l); if (!p) return null; const b = { id: 'x' + this.s.seq++, sp, lv: lv || Math.max(1, mx - Math.floor(Math.random() * 4)), x: p[0], y: p[1], fresh: true }; h.beasts.push(b); return b;
  };
  if (typeof document === 'undefined' || !window.UI) return;

  // ======================= GIAO DIỆN =======================
  const { IMG, esc, snd } = UI, IC = { food: '🌾', wood: '🪵', gold: '🪙', gem: '💎' }, PK = { prod: ['🌾', 'Sản lượng'], speed: ['🐎', 'Tốc độ hành quân'], gather: ['⛏️', 'Tốc độ khai mỏ'], def: ['🛡️', 'Thủ toàn quân'], cap: ['⚑', 'Sức chứa quân'], atk: ['⚔️', 'Công toàn quân'], hp: ['❤️', 'Máu toàn quân'] };
  const perkHtml = l => Object.keys(l.perk).map(k => `<span class="pkc" title="${PK[k][1]}">${PK[k][0]} <b>+${Math.round(l.perk[k] * 100)}%</b></span>`).join('');
  UI.petPerk = sp => { const o = H.pet.perk[sp] || {}; return Object.keys(o).map(k => `<span class="pkc sm" title="${PK[k][1]}">${PK[k][0]} <b>+${Math.round(o[k] * 100)}%</b></span>`).join(''); };
  const goSee = (x, y, fn) => { UI.close(); const go = () => { if (!Scenes.world) return; Scenes.world.cameras.main.pan(x, y, 600, 'Sine.easeInOut'); if (fn) setTimeout(fn, 680); }; if (UI.mode !== 'world') { Scenes.go('World'); setTimeout(go, 600); } else go(); };
  const ot0 = UI.openTarget; UI.openTarget = function (kind, id) {
    if (kind !== 'mine' && kind !== 'pass' && kind !== 'node') return ot0.call(UI, kind, id); snd('click');
    UI.open(() => {
      const tg = G.target(kind, id); if (!tg) return '<h3>Mỏ đã cạn</h3><div class="sub">Mỏ mới sẽ xuất hiện ở nơi khác.</div>'; const going = G.s.marches.filter(m => m.tid === id && m.phase !== 'back'), way = fmtT(F.marchTime(tg.pos));
      const team = m => `<div class="mtm"><b>${m.phase === 'gather' ? '⛏️' : '🚩'} ${fmtT(((m.phase === 'gather' ? m.gatherEnd : m.arrive) - G.now()) / 1000)}</b><div class="nkb"><i style="width:${m.plan ? G.gatherSoFar(m) / Math.max(1, m.plan.got) * 100 : 0}%"></i><span>${m.plan ? `${IC[m.plan.res]} ${fmt(G.gatherSoFar(m))}/${fmt(m.plan.got)}` : 'Đang tới'}</span></div><button class="btn sm ghost" data-rc="${m.id}">↩ Rút</button></div>`;
      if (kind === 'node') { const lv = tg.lv || 1, rate = A.rate[lv - 1] / A.weight[tg.type] * F.gspd();
        return `<h3>${tg.name} <span class="x2t">Cấp ${lv}</span></h3><div class="row"><div class="art"><img src="${IMG(D.nodes[tg.type].img)}"></div><div style="flex:1;min-width:0"><div class="mst"><div><small>Trữ lượng</small><b>${IC[tg.type]} ${fmt(tg.amount)}</b></div><div><small>Mỗi phút</small><b>${fmt(rate)}</b></div><div><small>Đường đi</small><b>${way}</b></div></div>${going.map(team).join('')}<div class="actions">${going.length ? '' : '<button class="btn green big" id="btn-act">⛏️ Khai thác</button>'}</div></div></div>`; }
      if (kind === 'mine') {
        const m = tg.mine, open = G.mineOpen(m), st = G.mineState(m), cap = G.mineCap(m), c = G.mineCost(m), lv = G.mineLv(m), err = G.landCheck(tg), g = m.type === 'gem';
        return `<h3>${tg.name} <span class="x2t">Cấp ${lv}</span></h3><div class="mhero"><img src="${IMG('m_big_' + m.type)}"><canvas data-fx="firefly"></canvas></div><div class="mres"><div class="nkb big"><i style="width:${st.left / cap * 100}%"></i><span>${IC[m.type]} ${fmt(st.left)} / ${fmt(cap)}</span></div></div>
          <div class="mst"><div><small>Mỗi phút</small><b>${IC[m.type]} ${g ? G.mineRate(m).toFixed(1) : fmt(G.mineRate(m))}</b></div><div><small>Đội khai mỏ</small><b>${G.mineUsed()}/${F.mineSlots()}</b></div><div><small>${g ? 'Hôm nay còn' : 'Đường đi'}</small><b>${g ? '💎 ' + G.gemLeft() : way}</b></div></div>
          ${going.map(team).join('')}<div class="actions" style="justify-content:center">${err ? `<span class="warn">🔒 ${err}</span>` : '<button class="btn green big pulse" id="btn-act">⛏️ Gửi đội khai mỏ</button>'}${open && c ? `<button class="btn blue ${G.canPay(c) ? '' : 'off'}" id="mn-up">⬆ Cấp ${lv + 1}</button>` : ''}</div>${open && c ? `<div class="sub npc">${UI.resHtml(c)} · tốc độ +${Math.round(A.upRate * 100)}%, trữ lượng +${Math.round(A.upCap * 100)}%</div>` : ''}<div class="sub npc">Đội khai mỏ không chiếm lượt hành quân. Đào cả khi bạn tắt game. Trữ lượng hồi đầy sau ${A.refillHours} giờ.</div>`;
      }
      const l = tg.land, done = G.landOn(id), err = G.landReq(l);
      return `<h3>${tg.name}</h3><div class="mhero ps" style="--c1:${l.color}"><img src="${IMG('m_pass')}">${Rig.html(H.species[l.beast].img, 'psb', 2600)}</div><div class="sub" style="text-align:center">${l.lore}</div><div class="pks">${perkHtml(l)}${D.mines.filter(m => m.land === id).map(m => `<span class="pkc"><img src="${IMG('m_big_' + m.type)}"></span>`).join('')}</div>${done ? '' : `<div style="margin:6px 0;text-align:center">${UI.armyHtml(tg.army, D.enemies)}</div>`}
        <div class="actions" style="justify-content:center">${done ? '<span class="tag">✓ Đã khai phá</span>' : err ? `<span class="warn">🔒 ${err}</span>` : going.length ? '<span class="sub">Quân của bạn đang tiến tới</span>' : `<button class="btn red big pulse" id="btn-act">⚔️ Phá ải · ${fmt(Combat.power(D, tg.army, D.enemies, tg.mult))}</button>`}<button class="btn ghost" id="ld-map">🗺️ Đại lục</button></div>`;
    });
    UI.cur.bind = p => {
      const b = p.querySelector('#btn-act'); if (b) b.onclick = () => { snd('click'); UI.openMarch(kind, id); }; const u = p.querySelector('#mn-up'); if (u) u.onclick = () => { const r = G.mineUp(id); if (!r.ok) return UI.toast(r.msg || 'Chưa thể nâng', true); snd('complete'); UI.toast(`⬆ ${D.mineNames[mById(id).type]} lên cấp <b>${r.lv}</b>`); UI.refresh(); UI.rerender(); };
      p.querySelectorAll('[data-rc]').forEach(x => x.onclick = () => { G.recall(x.dataset.rc); snd('march'); UI.rerender(); }); const mp = p.querySelector('#ld-map'); if (mp) mp.onclick = () => UI.openLands(id);
    }; UI.rerender();
  };
  // gợi ý thời gian trong bảng chọn quân
  UI.gatherHint = (kind, id, st) => { const tg = G.target(kind, id), a = {}; for (const k in st.army) if (st.army[k] > 0) a[k] = st.army[k]; const p = G.gatherPlan(tg, a, st.hero, st.mins); return `${kind === 'mine' ? `<div class="tabs lim">${A.limits.map(m => `<button class="tab ${st.mins === m ? 'on' : ''}" data-lim="${m}">${m < 60 ? m + ' phút' : m / 60 + ' giờ'}</button>`).join('')}<button class="tab ${!st.mins ? 'on' : ''}" data-lim="0">Đầy xe</button></div>` : ''}<div class="gplan"><span>${IC[p.res]} <b>+${fmt(p.got)}</b></span><span>⛏️ <b>${fmtT(p.sec)}</b></span><span>🚩 <b>${fmtT(F.marchTime(tg.pos) * 2)}</b></span></div>`; };
  // ---------- bản đồ đại lục ----------
  UI.openLands = (sel, tab) => {
    const st = { tab: tab || 'map', id: sel || (L.find(l => G.landReady(l.id)) || L.find(l => !G.landOn(l.id) && !G.landReq(l)) || L.find(l => !G.landOn(l.id)) || L[0]).id };
    UI.open(() => {
      const W = D.world, l = byId(st.id), on = G.landOn(l.id), err = G.landReq(l), stars = G.landStars(l.id), sp = H.species[l.beast], x = (G.s.lands || {})[l.id];
      const free = F.mineSlots() - G.mineUsed(), open = M.filter(m => G.mineOpen(m)), head = `<h3>Đại Lục Valeria <span class="x2t">${G.landCount()}/${L.length}</span></h3>${UI.tabRow([['map', '🗺️', 'Bản đồ', G.landsReady()], ['mine', '⛏️', 'Đại mỏ', free > 0 && open.length ? free : 0]], st.tab, 'lt')}`;
      if (st.tab === 'mine') return `${head}${F.mineSlots() ? '' : `<div class="sub">Đội khai mỏ đầu tiên có ở Lâu Đài cấp ${A.slots[0]}.</div>`}<div class="tabs lim">${A.limits.map(m => `<button class="tab ${UI._ml === m ? 'on' : ''}" data-ml="${m}">${m < 60 ? m + ' phút' : m / 60 + ' giờ'}</button>`).join('')}<button class="tab ${!UI._ml ? 'on' : ''}" data-ml="0">Đầy xe</button></div>
        <div class="mlist">${open.sort((a, b) => (G.s.marches.some(x => x.tid === b.id) ? 1 : 0) - (G.s.marches.some(x => x.tid === a.id) ? 1 : 0) || b.rate - a.rate).map(m => { const st_ = G.mineState(m), cap = G.mineCap(m), t = G.s.marches.filter(x => x.tid === m.id && x.phase !== 'back')[0], e = G.landCheck(G.target('mine', m.id)); return `<div class="${t ? 'act' : ''}"><img src="${IMG('m_big_' + m.type)}" data-mn="${m.id}"><div class="tx"><b>${D.mineNames[m.type]} <small>${m.land ? byId(m.land).name : 'Emberhold'}</small></b><div class="nkb"><i style="width:${t && t.plan ? G.gatherSoFar(t) / Math.max(1, t.plan.got) * 100 : st_.left / cap * 100}%"></i><span>${t && t.plan ? `${IC[m.type]} ${fmt(G.gatherSoFar(t))}/${fmt(t.plan.got)}` : `${IC[m.type]} ${fmt(st_.left)}`}</span></div></div>${t ? `<span class="tm">${t.phase === 'gather' ? '⛏️' : '🚩'} ${fmtT(((t.phase === 'gather' ? t.gatherEnd : t.arrive) - G.now()) / 1000)}</span>` : `<button class="btn sm ${e ? 'off' : 'green'}" data-mq="${m.id}">Đào</button>`}</div>`; }).join('')}</div><div class="sub npc">Gửi nhanh dùng quân mang khỏe nhất, chừa 40% quân giữ thành.</div>`;
      return `${head}<div class="lmap"><img src="assets/img/w_all.webp"><div class="lz own" style="left:0;top:0;width:${W.baseW / W.w * 100}%;height:${W.baseH / W.h * 100}%"><b>Emberhold</b></div>
        ${L.map(q => { const o = G.landOn(q.id), e = G.landReq(q), r = G.landReady(q.id); return `<button class="lz ${o ? 'on' : e ? 'lk' : 'go'} ${q.id === l.id ? 'sel' : ''}" data-ld="${q.id}" style="left:${q.cell[0] * 100 / 3}%;top:${q.cell[1] * 25}%;width:${100 / 3}%;height:25%"><b>${q.name}</b>${o ? (r ? '<i class="pill">!</i>' : '') : `<i>${e ? '🔒 ' + q.castle : '⚔️'}</i>`}</button>`; }).join('')}<span class="lhome" style="left:${W.home[0] / W.w * 100}%;top:${W.home[1] / W.h * 100}%">🏰</span></div>
        <div class="ldt" style="--c1:${l.color}">${Rig.html(sp.img, 'ldi', 2800)}<div class="ldx"><b>${l.name}</b><small>${l.lore}</small><div class="pks">${perkHtml(l)}${M.filter(m => m.land === l.id).map(m => `<button class="pkc" data-mn="${m.id}" title="${D.mineNames[m.type]}"><img src="${IMG('m_big_' + m.type)}">${on ? `<b>${G.mineLv(m)}</b>` : ''}</button>`).join('')}</div>
        ${on ? `<div class="lst">${stars.map(s => `<div class="${s.have >= s.need ? 'ok' : ''}" title="${s.t}"><i>${s.ic}</i><div class="nkb"><i style="width:${s.have / s.need * 100}%"></i><span>${s.need > 1 ? fmt(s.have) + '/' + fmt(s.need) : '✓'}</span></div></div>`).join('')}</div>` : ''}
        <div class="actions">${on ? (x.got ? '<span class="tag">⭐⭐⭐</span>' : `<button class="btn ${G.landReady(l.id) ? 'green pulse' : 'off'}" id="ld-got">🎁 Quà khám phá</button>`) : err ? `<span class="warn">🔒 ${err}</span>` : ''}<button class="btn ${on || err ? 'ghost' : 'red pulse'}" id="ld-go">${on ? 'Xem vùng này ➜' : err ? 'Xem cửa ải ➜' : '⚔️ Tới cửa ải'}</button></div></div></div>`;
    });
    UI.cur.bind = p => {
      p.querySelectorAll('[data-ld]').forEach(b => b.onclick = () => { snd('click'); st.id = b.dataset.ld; UI.rerender(); }); p.querySelectorAll('[data-mn]').forEach(b => b.onclick = () => { const m = mById(b.dataset.mn); goSee(m.pos[0], m.pos[1], () => UI.openTarget('mine', m.id)); });
      p.querySelectorAll('[data-lt]').forEach(b => b.onclick = () => { snd('click'); st.tab = b.dataset.lt; UI.rerender(); }); p.querySelectorAll('[data-ml]').forEach(b => b.onclick = () => { snd('click'); UI._ml = +b.dataset.ml; UI.rerender(); });
      p.querySelectorAll('[data-mq]').forEach(b => b.onclick = () => { const r = G.mineQuick(b.dataset.mq, UI._ml); if (!r.ok) return UI.toast(r.msg, true); snd('march'); UI.refresh(); UI.rerender(); });
      if (st.tab !== 'map') return; p.querySelector('#ld-go').onclick = () => { const l = byId(st.id); snd('march'); if (G.landOn(l.id)) goSee(l.center[0], l.center[1]); else goSee(l.pass.pos[0], l.pass.pos[1], () => UI.openTarget('pass', l.id)); };
      const g = p.querySelector('#ld-got'); if (g) g.onclick = () => { const r = G.landClaim(st.id); if (!r.ok) return UI.toast(UI.rewIcons(byId(st.id).reward, 1, 26)); snd('victory'); StoreUI.reveal(byId(st.id).name, r.got, () => UI.openLands(st.id)); UI.refresh(); };
    }; UI.rerender();
  };
  G.on('land', id => { const l = byId(id); setTimeout(() => { UI.toast(`🗺️ Khai phá <b>${esc(l.name)}</b>! ${perkHtml(l)}`); }, UI.mode === 'battle' ? 3500 : 400); });
  UI.goSee = goSee;
  // thời tiết theo vùng đang nhìn (null = giữ thời tiết lễ của vùng nhà)
  const LFX = { jungle: 'firefly', coast: 'gull', desert: 'sand', autumn: 'leaf', tundra: 'snow', crystal: 'wisp', swamp: 'wisp', sky: 'petal' };
  UI.landFx = () => { const v = Scenes.world.cameras.main.worldView, x = v.centerX, y = v.centerY; if (!v.width || (x < D.world.baseW && y < D.world.baseH)) return null; const l = L.find(q => x >= q.cell[0] * 3300 && x < (q.cell[0] + 1) * 3300 && y >= q.cell[1] * 1950 && y < (q.cell[1] + 1) * 1950); return l && (localStorage.getItem('ec_gfx') || 'high') !== 'low' && !G.s.lessShake ? LFX[l.id] : null; };

  // ---------- vẽ vùng đất, cửa ải, đại mỏ lên bản đồ thế giới ----------
  const hd0 = G.huntDraw; G.huntDraw = function (sc, add, kit) {
    const { label, clickable } = kit; if (hd0) hd0.call(this, sc, add, kit);
    for (const m of M) {
      const open = this.mineOpen(m); if (m.land && !open) continue; const [x, y] = m.pos; if (sc.near && !sc.near(x, y)) continue; const st = this.mineState(m), k = st.left / this.mineCap(m); const gl = add(sc.add.ellipse(x, y + 6, 330, 130, m.type === 'gem' ? 0x5ac8ff : 0xffd34a, .22).setBlendMode('ADD')); if (open) sc.tweens.add({ targets: gl, alpha: .06, yoyo: true, repeat: -1, duration: 1300 });
      const im = add(sc.add.image(x, y, 'm_big_' + m.type).setOrigin(.5, .62)); im.setScale(290 / im.width); if (!open) im.setTint(0x888888); clickable(sc, im, () => UI.openTarget('mine', m.id));
      add(label(sc, x, y + 100, open ? `${IC[m.type]} ${m.type === 'gem' ? Math.floor(st.left) : fmt(st.left)}` : `🔒 ${m.castle}`, { size: 20, bg: open ? (k > .3 ? '#1d4a1cdd' : '#6a4a10dd') : '#000000aa', stroke: 3 }));
    }
    for (const l of L) {
      const on = this.landOn(l.id), e = this.landReq(l), [x, y] = l.pass.pos; if (sc.near && !sc.near(x, y)) continue; const im = add(sc.add.image(x, y, 'm_pass').setOrigin(.5, .72)); im.setScale((on ? 210 : 280) / im.width); if (on) im.setAlpha(.85); else if (e) im.setTint(0x9a9a9a);
      if (!on && !e) { const g = add(sc.add.ellipse(x, y + 12, 380, 150, 0xffb040, .3).setBlendMode('ADD')); sc.tweens.add({ targets: g, alpha: .08, scaleX: 1.12, scaleY: 1.12, yoyo: true, repeat: -1, duration: 850 }); }
      if (!on) add(label(sc, x, y + 84, `${e ? '🔒' : '⚔️'} ${l.name}${e ? ' · 🏰' + l.castle : ''}`, { size: 24, bg: e ? '#000000b8' : '#8e2414ee', stroke: 3 })); clickable(sc, im, () => UI.openTarget('pass', l.id));
    }
  };
})();
