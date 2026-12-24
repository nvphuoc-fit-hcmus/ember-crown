// Ember Crown — Viễn Chinh (v4.0): 100 ải, đội anh hùng tự hành quân, rương quà đầy dần theo giờ kể cả khi tắt game.
(function () {
  const { D, F, fmt } = G, E = D.expedition, HOUR = 36e5;
  Object.assign(G, {
    expState() { const s = this.s; if (!s.exp) s.exp = { st: 0, at: this.now(), qd: null, qn: 0 }; return s.exp; },
    expOpen() { return (this.s.quest || 0) >= E.minQuest && Object.keys(this.s.heroes).length > 0; },
    expStage(n) {
      const x = 1 + (n - 1) * (D.camps.length - 1) / (E.stages - 1), a = D.camps[Math.floor(x) - 1], b = D.camps[Math.min(D.camps.length, Math.floor(x) + 1) - 1], f = x - Math.floor(x), boss = n % 10 === 0, ch = Math.floor((n - 1) / 10), army = {};
      for (const k in b.army) army[k] = Math.max(1, Math.round(Math.exp(Math.log(a.army[k] || 1) * (1 - f) + Math.log(b.army[k]) * f)));
      return { n, ch, name: E.chapters[ch], boss, army, mult: (a.statMult + (b.statMult - a.statMult) * f) * (boss ? E.boss : 1), img: boss ? E.boss_img[ch] : E.mob_img[(n * 7 + ch) % 4], xp: Math.round(a.reward.xp * Math.pow(b.reward.xp / a.reward.xp, f)) };
    },
    // đội viễn chinh dùng tỉ lệ quân đang có (cả quân đang đi), không hao quân thật
    expTeam() {
      const s = this.s, all = Object.assign({}, s.troops); for (const m of s.marches) for (const k in m.army) all[k] = (all[k] || 0) + m.army[k];
      const hero = Object.keys(s.heroes).sort((a, b) => s.heroes[b].lv - s.heroes[a].lv)[0], cap = F.marchCap(hero), ids = Object.keys(all).filter(k => all[k] > 0).sort((a, b) => (D.troops[b].tier || 1) - (D.troops[a].tier || 1)), tot = ids.reduce((a, k) => a + all[k], 0), army = {};
      if (tot <= cap) ids.forEach(k => { army[k] = all[k]; }); else { let left = cap; for (const k of ids) { const v = Math.min(all[k], Math.ceil(left * 0.4), left); if (v > 0) { army[k] = v; left -= v; } } for (const k of ids) { const v = Math.min(all[k] - (army[k] || 0), left); if (v > 0) { army[k] = (army[k] || 0) + v; left -= v; } } }
      return { hero, army, n: Object.values(army).reduce((a, b) => a + b, 0) };
    },
    expFight() {
      const x = this.expState(); if (!this.expOpen() || x.st >= E.stages) return { ok: false, msg: 'Đã phá đảo Viễn Chinh' }; const t = this.expTeam(); if (!t.n) return { ok: false, msg: 'Cần có quân trong thành' };
      const g = this.expStage(x.st + 1), r = Combat.battle(D, { army: t.army, heroId: t.hero, heroLevel: this.s.heroes[t.hero].lv, enemyArmy: g.army, enemyMult: g.mult, research: this.s.research, extraBuffs: this.battleBuffs(t.hero) });
      const hp = S => S.reduce((a, q) => a + Math.max(0, q.count) * q.hp, 0) / Math.max(1, S.reduce((a, q) => a + q.start * q.hp, 0)), out = { ok: true, win: r.win, stage: g, a: hp(r.A), b: hp(r.B), hero: t.hero };
      if (r.win) { this.expAccrue(); x.st = g.n; const bag = []; if (g.n % 10 === 0) bag.push(E.winBag[10]); else if (g.n % 5 === 0) bag.push(E.winBag[5]); else if (g.n % 3 === 0) bag.push(E.winBag[3]); out.got = this.give({ res: E.win.res, gems: g.boss ? E.bossGems : E.win.gems, medal: g.boss ? E.bossMedal : 0, bag }); this.expXp(g.xp); this.s.stats.expMax = x.st; this.save(); }
      return out;
    },
    expXp(v) { const hs = Object.keys(this.s.heroes); hs.forEach(h => this.addXp(h, Math.round(v / hs.length))); return v; },
    expCap() { return E.maxHours + E.vipHours * F.vipLv(); },
    // giờ đã tích; giữ riêng phần tích theo ải cũ khi vượt ải mới
    expHours() { const x = this.expState(), h = (this.now() - x.at) / HOUR; return Math.max(0, Math.min(this.expCap(), h + (x.bank || 0))); },
    expAccrue() { const x = this.expState(); x.bank = this.expHours(); x.at = this.now(); },
    expLoot(h) {
      const st = Math.max(1, this.expState().st), bag = []; for (const [id, per] of E.itemHours) for (let k = 0; k < Math.floor(h / per + 1e-9); k++) bag.push(id);
      return { res: +(h * (E.res + E.resPer * st)).toFixed(3), gems: Math.floor(h * (E.gems + E.gemsPer * st)), bag, hx: Math.round(h * E.xpCamp * this.expStage(st).xp) };
    },
    expReady() { return this.s && this.expOpen() && this.expHours() >= Math.min(4, this.expCap()) ? 1 : 0; },
    claimExp() { const h = this.expHours(); if (!this.expOpen() || h < 0.05) return { ok: false, msg: 'Rương chưa có gì' }; const l = this.expLoot(h), x = this.expState(); x.at = this.now(); x.bank = 0; const got = this.give(l); if (l.hx) { this.expXp(l.hx); got.hx = l.hx; } this.s.stats.expClaims = (this.s.stats.expClaims || 0) + 1; this.save(); return { ok: true, got, h }; },
    expQuickCost() { const x = this.expState(); return E.quickGems[x.qd === this.dayKey() ? x.qn : 0]; },
    expQuick() { const x = this.expState(), dk = this.dayKey(); if (!this.expOpen() || (x.qd && x.qd > dk)) return { ok: false }; const c = this.expQuickCost(); if (c == null) return { ok: false, msg: 'Hết lượt hôm nay' }; if (this.s.gems < c) return { ok: false, msg: 'Không đủ 💎' }; if (x.qd !== dk) { x.qd = dk; x.qn = 0; } this.s.gems -= c; x.qn++; const l = this.expLoot(E.quickHours), got = this.give(l); this.expXp(l.hx); got.hx = l.hx; this.save(); return { ok: true, got }; },
  });
  if (typeof document === 'undefined' || !window.UI) return;

  // ---------- giao diện ----------
  const { IMG, snd } = UI, $ = s => document.querySelector(s);
  let T = null; const stop = () => { clearTimeout(T); T = null; };
  const heroes = () => Object.keys(G.s.heroes).sort((a, b) => G.s.heroes[b].lv - G.s.heroes[a].lv).slice(0, 3);
  // vòng lặp treo máy: quái chạy vào, bị hạ, rơi vàng
  function idle(el) {
    if (!el || !el.isConnected) return stop(); const foe = el.querySelector('.dfoe'), g = G.expStage(Math.min(D.expedition.stages, G.expState().st + 1)), mob = D.expedition.mob_img[Math.random() * 4 | 0];
    if (!foe) return stop();   // bảng đã đổi sang tab khác nhưng khung còn dùng lại
    if (!el.dataset.busy) { foe.innerHTML = Rig.html(mob, '', 0); foe.className = 'dfoe in'; setTimeout(() => { if (!el.dataset.busy && el.isConnected) { strike(el); foe.classList.add('die'); coin(el, 5); } }, 1700); }
    T = setTimeout(() => idle(el), 3400);
  }
  function strike(el) { el.querySelectorAll('.dh canvas').forEach((c, i) => { if (c._rs) setTimeout(() => { c._rs.a0 = performance.now(); }, i * 110); }); }
  function coin(el, n) { for (let i = 0; i < n; i++) { const c = document.createElement('i'); c.className = 'dcoin'; c.textContent = ['🪙', '🌾', '🪵', '💎'][i % 4]; c.style.setProperty('--x', (Math.random() * 90 - 45) + 'px'); c.style.animationDelay = i * 70 + 'ms'; el.appendChild(c); setTimeout(() => c.remove(), 1500); } }
  UI.openExp = function () {
    if (!G.expOpen()) return UI.toast('Viễn Chinh mở sau nhiệm vụ 8', true); snd('click'); UI.tipDone('exp'); stop(); const st = { auto: false };
    UI.open(() => {
      const x = G.expState(), done = x.st >= D.expedition.stages, g = G.expStage(Math.min(D.expedition.stages, x.st + 1)), h = G.expHours(), cap = G.expCap(), l = G.expLoot(h), qc = G.expQuickCost(), ch0 = g.ch * 10;
      return `<h3>Chinh Chiến</h3>${window.Glory ? Glory.tabs('exp') : ''}<div class="dio" data-keep="dio${g.ch}" style="--h:${g.ch * 36}deg"><div class="dbg"></div><div class="dteam">${heroes().map((k, i) => `<div class="dh d${i}">${Rig.html(D.heroes[k].img)}</div>`).join('')}</div><div class="dfoe"></div><div class="dhp a"><i></i></div><div class="dhp b"><i></i></div><div class="dmsg"></div></div>
        <div class="estg"><b>${g.name}</b>${Array.from({ length: 10 }, (_, i) => { const n = ch0 + i + 1; return `<i class="${n <= x.st ? 'ok' : n === x.st + 1 ? 'cur' : ''} ${n % 10 === 0 ? 'bs' : ''}">${n % 10 === 0 ? '👹' : n <= x.st ? '✓' : n}</i>`; }).join('')}</div>
        <div class="actions" style="justify-content:center;margin:8px 0">${done ? '<span class="tag">🏆 Đã phá đảo 100 ải</span>' : `<button class="btn red big" id="ex-f">⚔️ Ải ${x.st + 1}${g.boss ? ' · TRÙM' : ''}</button><button class="btn ghost" id="ex-a">⏩ Đánh liên tục</button>`}</div>
        <div class="echest"><div class="ring" style="--p:${h / cap * 360}deg"><img src="${IMG(h >= cap ? 'i_chest2' : 'i_chest')}"></div><div style="flex:1;min-width:0"><div class="xpb gold"><i style="width:${h / cap * 100}%"></i><span>${h >= cap ? 'Đầy!' : `${Math.floor(h)}g ${String(Math.floor(h % 1 * 60)).padStart(2, '0')}p / ${Math.round(cap * 10) / 10}g`}</span></div>${UI.rewIcons({ gems: l.gems, bag: l.bag, res: l.res }, 1, 30)}${l.hx ? `<span class="tag" style="margin-left:6px;white-space:nowrap">⭐ ${fmt(l.hx)} XP</span>` : ''}</div><div class="ebtn"><button class="btn green ${h >= 4 ? 'pulse' : ''}" id="ex-c">Nhận</button><button class="btn sm ghost" id="ex-q">⏱ +2g ${qc == null ? '—' : qc ? '💎' + qc : 'miễn phí'}</button></div></div>`;
    });
    const after = r => { if (r.ok) { snd('coin'); StoreUI.burst(r.got); } else UI.toast(r.msg || 'Chưa có gì', true); UI.refresh(); UI.rerender(); };
    const fight = () => {
      const el = $('.dio'); if (!el || el.dataset.busy) return; const r = G.expFight(); if (!r.ok) { st.auto = false; return UI.toast(r.msg, true); } el.dataset.busy = 1; UI.cur.live = false; const foe = el.querySelector('.dfoe'), A = el.querySelector('.dhp.a i'), B = el.querySelector('.dhp.b i'), msg = el.querySelector('.dmsg'), k = st.auto ? 0.6 : 1;
      foe.innerHTML = Rig.html(r.stage.img, '', 0); foe.className = 'dfoe in' + (r.stage.boss ? ' boss' : ''); el.classList.add('fight'); A.style.width = B.style.width = '100%';
      const hits = 4; for (let i = 1; i <= hits; i++) setTimeout(() => { if (!el.isConnected) return; strike(el); const fc = foe.querySelector('canvas'); if (fc && fc._rs && i % 2) setTimeout(() => { fc._rs.a0 = performance.now(); }, 200); snd(i % 2 ? 'sword' : 'hit'); el.classList.remove('jolt'); void el.offsetWidth; el.classList.add('jolt'); A.style.width = (1 - (1 - r.a) * i / hits) * 100 + '%'; B.style.width = (1 - (1 - r.b) * i / hits) * 100 + '%'; }, (700 + i * 520) * k);
      setTimeout(() => { if (!el.isConnected) return; msg.textContent = r.win ? (r.stage.boss ? 'HẠ TRÙM!' : 'THẮNG!') : 'THUA'; msg.className = 'dmsg go ' + (r.win ? 'w' : 'l'); if (r.win) { foe.classList.add('die'); coin(el, 8); snd(r.stage.boss ? 'victory' : 'coin'); StoreUI.burst(r.got); } else { snd('defeat'); st.auto = false; }
        setTimeout(() => { delete el.dataset.busy; if (UI.cur) UI.cur.live = true; el.classList.remove('fight'); msg.className = 'dmsg'; UI.refresh(); if (!UI.cur || !$('.dio')) return; UI.rerender(); if (!r.win) UI.toast('Đội hình chưa đủ mạnh: nâng quân, nghiên cứu, anh hùng rồi quay lại', true); else if (st.auto) setTimeout(fight, 250); }, (r.win ? 900 : 1300) * k); }, (700 + 5 * 520) * k);
    };
    UI.cur.bind = p => {
      if (window.Glory) Glory.bindTabs(p); const f = p.querySelector('#ex-f'), a = p.querySelector('#ex-a'); if (f) f.onclick = () => { st.auto = false; fight(); }; if (a) { a.classList.toggle('on', st.auto); a.onclick = () => { st.auto = !st.auto; a.classList.toggle('on', st.auto); if (st.auto) fight(); }; }
      p.querySelector('#ex-c').onclick = () => { const r = G.claimExp(); if (r.ok && r.h >= 4) { UI.refresh(); UI.rerender(); StoreUI.reveal('Chiến lợi phẩm', r.got); } else after(r); }; p.querySelector('#ex-q').onclick = () => after(G.expQuick()); const d = p.querySelector('.dio'); if (d && !d._go) { d._go = 1; stop(); idle(d); }
    };
    UI.rerender();
  };
})();
