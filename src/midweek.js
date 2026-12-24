// Ember Crown — Trò chơi giữa tuần (v4.3), T3–T5, xoay vòng mỗi tuần: ⛏️ Khai Quật Cổ Vật ↔ 🎲 Cờ Phiêu Lưu.
// Kết quả gieo theo hạt giống của tuần, nên tải lại trang không đổi được kết quả.
(function () {
  const { D, F, fmt } = G, M = D.mid, C = LiveCal, game = id => M.games.find(g => g.id === id);
  Object.assign(G, {
    midWeek(t) { t = t || this.now(); const ws = C.weekStart(t); return { g: C.midGame(t), key: this.weekKey(t), start: C.addDays(ws, M.from), end: C.addDays(ws, M.from + M.days) }; },
    midOpen() { return this.liveOn() && (this.s.quest || 0) >= M.minQuest; },
    midOn() { const w = this.midWeek(), t = this.now(); return t >= w.start && t < w.end; },
    midTick() {
      const s = this.s; if (!this.liveOn()) return; const w = this.midWeek(), on = this.midOn() && this.midOpen(); let v = s.live.mid;
      if (v && (v.key !== w.key || !this.midOn())) { const g = game(v.g), n = Math.floor(v.n); if (n > 0) this.mail({ ic: g.icon, title: `${g.name} khép lại`, text: `${n} ${g.tool.toLowerCase()} còn dư đổi thành 💎.`, items: [{ res: 0, gems: n * M.left }] }); v = s.live.mid = null; }
      if (!on) return; const dk = this.dayKey();
      if (!v) { v = s.live.mid = { key: w.key, g: w.g.id, n: 0, day: null, today: {}, buy: 0, snap: {} }; for (const k in M.drop) v.snap[k] = this.achStat(k); if (v.g === 'dig') Object.assign(v, { floor: 0, open: [], done: [] }); else Object.assign(v, { pos: 0, roll: 0, lap: 0, x2: 0 }); }
      const g = game(v.g), mul = g.mul; if (v.day !== dk) { v.day = dk; v.today = {}; v.buy = 0; v.n += Math.ceil(M.free * mul); }
      for (const k in M.drop) { const [per, cap] = M.drop[k], cur = this.achStat(k), used = v.today[k] || 0, add = Math.min((cur - (v.snap[k] || 0)) * per, cap - used); if (cur > (v.snap[k] || 0)) { v.snap[k] = cur; if (add > 0) { v.today[k] = used + add; const b = Math.floor(v.n); v.n = Math.round((v.n + add * mul) * 100) / 100; if (Math.floor(v.n) > b) this.emit('midTool', Math.floor(v.n) - b, g); } } }
    },
    midInfo() { if (!this.midOpen()) return null; this.midTick(); const w = this.midWeek(), t = this.now(), v = this.s.live.mid, on = !!v; return { w, g: w.g, v, on, n: v ? Math.floor(v.n) : 0, wait: ((t < w.start ? w.start : C.addDays(w.start, 7)) - t) / 1000, close: (w.end - t) / 1000, next: t < w.start ? w.g : C.midGame(C.addDays(w.start, 7)) }; },
    midBuy() { const v = this.s.live && this.s.live.mid; if (!v) return { ok: false }; if (v.buy >= M.buy.max) return { ok: false, msg: 'Hết lượt mua hôm nay' }; if (this.s.gems < M.buy.cost) return { ok: false, msg: `Cần ${M.buy.cost} 💎` }; this.s.gems -= M.buy.cost; v.buy++; v.n++; this.emit('res'); this.save(); return { ok: true }; },
    // ---- ⛏️ Khai quật ----
    digMap(v) {
      const k = v.key + '#' + v.floor; if (this._dm && this._dm.k === k) return this._dm; const g = game('dig'), N = g.size; let sd = 0; const rnd = () => C.rnd('dig', k, sd++), ri = n => Math.floor(rnd() * n);
      const cell = new Array(N * N).fill(null), rel = [];
      for (const id of g.floors[v.floor % g.floors.length].map(i => g.relics.find(r => r.id === i)).sort((a, b) => b.w * b.h - a.w * a.h)) for (let t = 0; t < 400; t++) {
        const x = ri(N - id.w + 1), y = ri(N - id.h + 1), cs = []; for (let j = 0; j < id.h; j++) for (let i = 0; i < id.w; i++) cs.push((y + j) * N + x + i); if (cs.some(c => cell[c])) continue; cs.forEach(c => { cell[c] = { r: rel.length }; }); rel.push({ d: id, x, y, cs }); break;
      }
      const put = (n, o) => { for (let i = 0, t = 0; i < n && t < 300; t++) { const c = ri(N * N); if (!cell[c]) { cell[c] = o(i); i++; } } }; put(g.bomb, () => ({ bomb: 1 })); put(g.loot, i => ({ loot: i % g.lootReward.length }));
      return (this._dm = { k, cell, rel, N });
    },
    dig(c) {
      const v = this.s.live && this.s.live.mid; if (!v || v.g !== 'dig') return { ok: false }; const g = game('dig'), m = this.digMap(v), N = m.N; if (!(c >= 0 && c < N * N) || v.open.includes(c)) return { ok: false }; if (v.n < 1) return { ok: false, msg: 'Hết cuốc. Chơi tiếp để nhặt thêm!' };
      v.n = Math.round((v.n - 1) * 100) / 100; const out = { ok: true, opened: [], got: [], relics: [], bomb: [] }, q = [c];
      while (q.length) { const x = q.shift(); if (v.open.includes(x)) continue; v.open.push(x); out.opened.push(x); const o = m.cell[x]; if (!o) continue; if (o.loot != null) out.got.push(this.give(g.lootReward[o.loot])); if (o.bomb) { out.bomb.push(x); const X = x % N, Y = Math.floor(x / N); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (X + i >= 0 && X + i < N && Y + j >= 0 && Y + j < N) q.push((Y + j) * N + X + i); } }
      m.rel.forEach((r, i) => { if (!v.done.includes(i) && r.cs.every(x => v.open.includes(x))) { v.done.push(i); out.relics.push(i); out.got.push(this.give(g.relicReward)); this.s.stats.relics = (this.s.stats.relics || 0) + 1; } });
      if (v.done.length === m.rel.length) { const f = v.floor; out.floor = f + 1; out.big = this.give(g.floorReward[f] || g.moreReward); v.floor++; v.open = []; v.done = []; }
      out.got = this.sumGot(out.got); this.save(); return out;
    },
    // ---- 🎲 Cờ phiêu lưu ----
    dice() {
      const v = this.s.live && this.s.live.mid; if (!v || v.g !== 'dice') return { ok: false }; if (v.n < 1) return { ok: false, msg: 'Hết xúc xắc. Chơi tiếp để nhặt thêm!' }; const g = game('dice'), N = g.cells.length;
      v.n = Math.round((v.n - 1) * 100) / 100; const d = 1 + Math.floor(C.rnd('dice', v.key, v.roll++) * 6), from = v.pos, steps = [], laps = [], got = []; const go = n => { for (let i = 0; i < n; i++) { v.pos = (v.pos + 1) % N; steps.push(v.pos); if (!v.pos) { v.lap++; const L = g.laps.find(x => x.n === v.lap); laps.push({ n: v.lap, big: L ? this.give(L.reward) : null }); if (!L) got.push(this.give(g.lap)); } } };
      go(d); const land = v.pos; let c = g.cells[v.pos], jump = false; if (c === 'gate') { jump = true; go(g.jump); c = g.cells[v.pos]; }
      const mult = v.x2 ? 2 : 1; if (c === 'x2') v.x2 = 1; else if (g.reward[c]) { const R = g.reward[c]; for (let i = 0; i < mult; i++) got.push(this.give(R)); v.x2 = 0; }
      this.save(); return { ok: true, d, from, steps, land, jump, cell: c, mult, laps, got: this.sumGot(got), foe: c === 'foe' ? g.foes[v.roll % g.foes.length] : null };
    },
  });
  const lr0 = G.liveReady; G.liveReady = function () { const o = lr0.call(this), v = this.liveOn() && this.midOpen() && this.midOn() && this.s.live.mid; o.mid = v ? Math.floor(v.n) : 0; return o; };
  const lt0 = G.liveTick; G.liveTick = function (t) { lt0.call(this, t); if (this.liveOn()) this.midTick(); };
  const er0 = G.eventsReady; G.eventsReady = function () { return er0.call(this) + (this.liveReady().mid ? 1 : 0); };
  if (typeof document === 'undefined' || !window.UI) return;

  const { IMG, snd } = UI, wait = ms => new Promise(r => setTimeout(r, ms)), left = s => LiveUI.left(s); let busy = false;
  const head = (i, extra) => `<div class="mdh" style="--c1:${i.g.color}"><b>${i.g.icon} ${i.g.name}</b><span class="tm">⏱ ${left(i.close)}</span>${extra}</div>`;
  const tool = i => `<div class="mdt"><span class="tokc big">${i.g.icon} <b id="md-n">${i.n}</b></span><button class="btn sm ${i.v.buy >= M.buy.max || G.s.gems < M.buy.cost ? 'off' : 'blue'}" id="md-buy">+1 · 💎${M.buy.cost}</button></div>`;
  const srcs = i => `<div class="srcs">${[['harvests', '🌾'], ['campWins', '💀'], ['beasts', '🐾'], ['upgrades', '🏗️'], ['gathers', '⛏️'], ['researchDone', '📜']].map(([k, ic]) => { const u = (i.v.today[k] || 0) * i.g.mul, c = M.drop[k][1] * i.g.mul; return `<span class="${u >= c ? 'full' : ''}"><i>${ic}</i><b>${Math.floor(u * 10) / 10}/${c}</b></span>`; }).join('')}</div>`;
  const CELL = { start: ['b_castle3', ''], res: ['i_harvest', ''], sp5: ['i_hourglass', ''], sp60: ['i_hourglass', 'gold'], gems: ['', '💎'], stam: ['i_stam', ''], chest: ['i_chest', ''], medal: ['i_medal', ''], foe: ['e_orc', ''], camp: ['m_camp', ''], x2: ['', '×2'], gate: ['', '🌀'] };
  const at = k => k < 7 ? [k, 0] : k < 13 ? [6, k - 6] : k < 19 ? [18 - k, 6] : [0, 24 - k];   // 24 ô quanh viền bàn 7×7
  const pips = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }, ROT = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
  const cube = () => `<div class="cubew"><div class="cube" id="cube" data-keep style="transform:rotateX(${UI._cr ? UI._cr[0] : -18}deg) rotateY(${UI._cr ? UI._cr[1] : 24}deg)">${[1, 2, 3, 4, 5, 6].map(n => `<div class="cf f${n}">${Array.from({ length: 9 }, (_, i) => `<i class="${pips[n].includes(i) ? 'p' : ''}"></i>`).join('')}</div>`).join('')}</div></div>`;
  const view = {
    dig(i) {
      const v = i.v, g = i.g, m = G.digMap(v), N = m.N, fl = v.floor, R = g.floorReward[fl] || g.moreReward;
      const rel = m.rel.map((r, k) => { const any = r.cs.some(c => v.open.includes(c)); return any ? `<img class="rel ${v.done.includes(k) ? 'done' : ''}" data-r="${r.d.id}" src="${IMG(r.d.img)}" style="left:${r.x / N * 100}%;top:${r.y / N * 100}%;width:${r.d.w / N * 100}%;height:${r.d.h / N * 100}%">` : ''; }).join('');
      const cells = m.cell.map((o, c) => { const op = v.open.includes(c); return `<button class="dc ${op ? 'op' : ''} s${(c * 7 + fl) % 4}" data-dig="${c}">${op && o && o.bomb ? '<span>💥</span>' : op && o && o.loot != null ? '<span class="lt">✦</span>' : ''}</button>`; }).join('');
      return `${head(i, `<span class="x2t">Tầng ${fl + 1}</span>`)}<div class="digw"><div class="digb" id="digb" style="--n:${N}"><div class="rels">${rel}</div>${cells}</div>
        <div class="digs">${tool(i)}<div class="want">${m.rel.map((r, k) => `<div class="${v.done.includes(k) ? 'ok' : ''}"><img src="${IMG(r.d.img)}"><small>${r.d.w}×${r.d.h}</small></div>`).join('')}</div><div class="r2-h">Quà tầng ${fl + 1}</div>${UI.rewIcons(R, 1, 34)}</div></div>${srcs(i)}<div class="sub npc">Tìm đủ cổ vật để xuống tầng sâu hơn. 💥 mở luôn 8 ô xung quanh.</div>`;
    },
    dice(i) {
      const v = i.v, g = i.g, cells = g.cells.map((k, n) => { const [x, y] = at(n), [im, tx] = CELL[k]; return `<div class="bc c-${k} ${n === v.pos ? 'on' : ''}" data-c="${n}" style="left:${x / 7 * 100}%;top:${y / 7 * 100}%">${im ? `<img class="${tx}" src="${IMG(im)}">` : `<b>${tx}</b>`}</div>`; }).join(''), [px, py] = at(v.pos), max = g.laps[g.laps.length - 1].n;
      return `${head(i, `<span class="x2t">Vòng ${v.lap}</span>`)}<div class="digw"><div class="board" id="board">${cells}<div class="tokn" id="tokn" style="left:${px / 7 * 100}%;top:${py / 7 * 100}%">${Rig.html('h_aldric', 'tk-i')}</div><div class="bmid">${cube()}<button class="btn ${i.n ? 'pulse' : 'off'}" id="md-roll">Gieo${v.x2 ? ' <u>×2</u>' : ''}</button></div></div>
        <div class="digs">${tool(i)}<div class="laps">${g.laps.map(L => `<div class="${v.lap >= L.n ? 'ok' : ''}"><small>Vòng ${L.n}</small>${UI.rewIcons(Object.assign({}, L.reward, { res: 0, xp: 0 }), 1, 26)}</div>`).join('')}</div></div></div>${srcs(i)}<div class="sub npc">Xúc xắc 6 mặt, mỗi mặt 1/6. 🌀 tiến thêm ${g.jump} ô · ×2 nhân đôi quà ô kế.</div>`;
    },
  };
  LiveUI.body.mid = () => { const i = G.midInfo(); if (!i) return '<div class="sub">Mở sau nhiệm vụ 8.</div>'; if (i.on) return view[i.g.id](i); const g = i.next; return `<div class="hban tall" style="--c1:${g.color};--c2:#ffd98a"><img class="hb-bg" src="${IMG('m_ruin')}">${Rig.html('h_aldric', 'hb-hero')}<div class="hb-in"><b>${g.icon} ${g.name}</b><small>Thứ Ba đến Thứ Năm</small><div class="hb-row"><span class="tm">Mở sau ${left(i.wait)}</span></div></div></div>`; };
  const tb0 = LiveUI.tabs; LiveUI.tabs = b => { const o = tb0(b), i = G.midInfo(); if (i) o.splice(i.on ? 1 : o.length - 1, 0, ['mid', (i.on ? i.g : i.next).icon, (i.on ? i.g : i.next).id === 'dig' ? 'Khai Quật' : 'Cờ', i.on && i.n ? i.n : 0]); return o; };
  const hb0 = LiveUI.body.hub; LiveUI.body.hub = () => { const h = hb0(), i = G.midInfo(); if (!i || !i.on) return h; const at_ = h.includes('<button class="bstrip') ? '<button class="bstrip' : '<div class="evgrid">'; return h.replace(at_, () => `<button class="bstrip on md" data-etab="mid" style="--c1:${i.g.color}">${i.g.id === 'dice' ? Rig.html('h_aldric', 'bst-i') : `<img class="bst-i" src="${IMG('m_ruin')}">`}<span><b>${i.g.name}</b><small>${i.g.icon} ${i.n} · ${i.g.id === 'dig' ? `Tầng ${i.v.floor + 1}` : `Vòng ${i.v.lap}`}</small></span><em>⏱ ${left(i.close)}</em>${i.n ? `<u class="pill">${i.n}</u>` : ''}</button>` + at_); };

  const puff = (box, x, y, n, cls = '') => { for (let k = 0; k < n; k++) { const e = document.createElement('i'), a = Math.random() * 6.28, r = 24 + Math.random() * 46; e.className = 'clod ' + cls; e.style.cssText = `left:${x}%;top:${y}%;--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r - 18}px;--r:${Math.random() * 360}deg;--s:${.5 + Math.random()}`; box.appendChild(e); setTimeout(() => e.remove(), 650); } };
  const show = (r, t) => { if (window.StoreUI && StoreUI.burst) StoreUI.burst(r); else UI.toast(`🎁 ${UI.gotHtml(r)}`); };
  const has = r => Object.keys(r || {}).some(k => k === 'bag' ? r.bag && r.bag.length : r[k]);
  async function doDig(c, p) {
    if (busy) return; const b = p.querySelector('#digb'), v = G.s.live.mid; if (!v || v.open.includes(c)) return; const m = G.digMap(v), r = G.dig(c); if (!r.ok) return UI.toast(r.msg || 'Chưa thể đào', true);
    const N = m.N; busy = true; UI.cur.live = false; try {
      snd(r.bomb.length ? 'meteor' : 'hit'); if (r.bomb.length) { b.classList.add('jolt'); setTimeout(() => b.classList.remove('jolt'), 200); }
      for (const x of r.opened) { const e = b.querySelector(`[data-dig="${x}"]`); if (e) { e.classList.add('op', 'pop'); puff(b, (x % N + .5) / N * 100, (Math.floor(x / N) + .5) / N * 100, r.opened.length > 3 ? 4 : 9); } }
      const n = p.querySelector('#md-n'); if (n) n.textContent = Math.floor(G.s.live.mid.n);
      const R = b.querySelector('.rels'); for (const rl of m.rel) if (rl.cs.some(x => r.opened.includes(x)) && !R.querySelector(`[data-r="${rl.d.id}"]`)) { const e = document.createElement('img'); e.className = 'rel'; e.dataset.r = rl.d.id; e.src = IMG(rl.d.img); e.style.cssText = `left:${rl.x / N * 100}%;top:${rl.y / N * 100}%;width:${rl.d.w / N * 100}%;height:${rl.d.h / N * 100}%`; R.appendChild(e); }
      if (r.relics.length) { await wait(160); snd('star'); for (const k of r.relics) { const q = m.rel[k]; const e = document.createElement('div'); e.className = 'relup'; e.innerHTML = `<img src="${IMG(q.d.img)}"><b>${q.d.name}</b>`; b.appendChild(e); setTimeout(() => e.remove(), 1100); } await wait(620); }
      if (r.floor) { await wait(350); snd('chest'); show(G.sumGot([r.big, r.got])); UI.toast(`⛏️ Xuống tầng <b>${r.floor + 1}</b>`); } else if (has(r.got)) UI.toast(`🎁 ${UI.gotHtml(r.got)}`);
    } finally { busy = false; if (UI.cur) UI.cur.live = true; UI.refresh(); if (UI._evst && UI._evst.tab === 'mid' && document.querySelector('#digb')) UI.rerender(); }
  }
  async function doRoll(p) {
    if (busy) return; const r = G.dice(); if (!r.ok) return UI.toast(r.msg || 'Chưa thể gieo', true); busy = true; UI.cur.live = false;
    try {
      const cb = p.querySelector('#cube'), tk = p.querySelector('#tokn'), n = p.querySelector('#md-n'), bt = p.querySelector('#md-roll'); bt.classList.add('off'); bt.classList.remove('pulse'); if (n) n.textContent = Math.floor(G.s.live.mid.n); snd('train');
      const old = UI._cr || [-18, 24], [a, b] = ROT[r.d], up = (o, t) => { let x = Math.ceil((o + 540 - t) / 360) * 360 + t; return x; }; UI._cr = [up(old[0], a), up(old[1], b)]; cb.style.transform = `rotateX(${UI._cr[0]}deg) rotateY(${UI._cr[1]}deg)`; await wait(780);
      const mv = async k => { const [x, y] = at(k); if (!tk.isConnected) return; tk.style.left = x / 7 * 100 + '%'; tk.style.top = y / 7 * 100 + '%'; tk.classList.remove('hop'); void tk.offsetWidth; tk.classList.add('hop'); snd('click'); p.querySelectorAll('.bc.on').forEach(e => e.classList.remove('on')); const c = p.querySelector(`.bc[data-c="${k}"]`); if (c) c.classList.add('on'); await wait(190); };
      let hop = r.steps.length - r.d; for (let i = 0; i < r.d; i++) await mv(r.steps[i]); if (hop > 0) { snd('magic'); await wait(260); for (let i = r.d; i < r.steps.length; i++) await mv(r.steps[i]); }
      if (r.foe && tk.isConnected) { const e = document.createElement('div'); e.className = 'bfight'; e.innerHTML = `${Rig.html('h_aldric', 'bf-a', 500)}<i>⚔️</i>${Rig.html(r.foe, 'bf-b', 900)}`; p.querySelector('#board').appendChild(e); snd('sword'); await wait(480); snd('hit'); e.classList.add('win'); await wait(420); e.remove(); }
      const big = r.laps.map(x => x.big).filter(Boolean); if (big.length) { snd('chest'); show(G.sumGot(big.concat(r.got))); } else if (has(r.got)) { snd('coin'); UI.toast(`${r.mult > 1 ? '✨ ×2 ' : ''}🎁 ${UI.gotHtml(r.got)}`); } else if (r.cell === 'x2') { snd('star'); UI.toast('✨ Quà ô kế tiếp ×2'); }
    } finally { busy = false; if (UI.cur) UI.cur.live = true; UI.refresh(); if (document.querySelector('#board')) UI.rerender(); }
  }
  const bd0 = LiveUI.bind; LiveUI.bind = (p, st, after) => {
    bd0(p, st, after); p.querySelectorAll('[data-dig]').forEach(b => b.onclick = () => doDig(+b.dataset.dig, p)); const r = p.querySelector('#md-roll'), y = p.querySelector('#md-buy'); if (r) r.onclick = () => doRoll(p);
    if (y) y.onclick = () => { if (busy) return; const o = G.midBuy(); if (!o.ok) return UI.toast(o.msg || '', true); snd('coin'); UI.refresh(); UI.rerender(); };
  };
  G.on('midTool', (n, g) => { if (UI.mode !== 'battle') UI.toast(`${g.icon} +${n} ${g.tool}`); });
})();
