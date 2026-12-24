// Ember Crown — Thăng Sao anh hùng và Đấu Trường (v4.1). Đối thủ đấu trường là lãnh chúa do máy điều khiển.
(function () {
  const { D, F, fmt } = G, A = D.arena, S = D.star;
  // quân của lãnh chúa khác: cùng binh chủng loài người, đứng bên phải
  for (const k in D.troops) { const u = D.troops[k]; D.enemies['r_' + k] = { name: u.name, cls: u.cls, img: u.img, atk: u.atk, def: u.def, hp: u.hp, traits: u.traits, tier: u.tier, css: u.css, rival: true }; }
  Object.assign(G, {
    // ----- sao -----
    starOf(h) { return (h && this.s.heroes[h] && this.s.heroes[h].star) || 0; },
    starBuffs(h) { const n = this.starOf(h); if (!n) return []; return Combat.heroBuffs(D, h, this.s.heroes[h].lv).map(b => ({ cls: b.cls, stat: b.stat, v: b.v * S.skill * n, src: 'star' })).concat([{ cls: 'all', stat: 'atk', v: S.atk * n, src: 'star' }]); },
    starCost(h) { return S.cost[this.starOf(h)] || null; },
    starUp(h) { const c = this.starCost(h); if (!this.s.heroes[h] || !c) return { ok: false, msg: 'Đã đủ 5 sao' }; if ((this.s.medals || 0) < c) return { ok: false, msg: `Cần ${c} Huân Chương` }; this.s.medals -= c; this.s.heroes[h].star = this.starOf(h) + 1; this.save(); this.emit('starUp', h); return { ok: true, star: this.s.heroes[h].star }; },
    // ----- đấu trường -----
    arenaOpen() { return (this.s.quest || 0) >= A.minQuest && Object.keys(this.s.heroes).length > 0; },
    arenaTier(p) { let t = A.tiers[0]; for (const x of A.tiers) if (p >= x.at) t = x; return t; },
    arenaState() {
      const s = this.s, wk = this.weekKey(), dk = this.dayKey(); let a = s.arena;
      if (!a) a = s.arena = { wk, p: A.start, best: A.start, day: dk, n: 0, buy: 0, w: 0, seed: 1 };
      if (a.wk < wk) { if (a.w > 0) { const t = this.arenaTier(a.p); this.mail({ ic: '⚔️', title: `Đấu Trường: hạng ${t.name}`, text: `${a.p} điểm, ${a.w} trận thắng trong tuần.`, items: [t.reward] }); } a.wk = wk; a.p = Math.round(A.start + (a.p - A.start) * A.decay); a.w = 0; a.seed++; }
      if (a.day < dk) { a.day = dk; a.n = 0; a.buy = 0; a.seed++; } return a;
    },
    arenaLeft() { return this.s && this.arenaOpen() ? Math.max(0, A.fights + (this.arenaState().buy || 0) - this.arenaState().n) : 0; },
    arenaFoes() {
      const a = this.arenaState(), t = this.expTeam(), R = LiveCal.rnd, N = D.live.rank.names, F_ = D.frames.filter(f => !f.need || !f.need.own), av = ['h_aldric', 'h_sylra', 'h_morwen', 'u_infantry4', 'u_archer4', 'u_cavalry4', 'u_mage4', 'u_infantry3', 'u_mage3', 'u_cavalry3'];
      const tier = Math.max(1, ...Object.keys(t.army).map(k => D.troops[k].tier || 1)), used = new Set();
      return A.spread.map((d, i) => {
        const key = [a.wk, a.seed, i], p = Math.max(A.floor, Math.round(a.p + d + (R('p', ...key) - 0.5) * 40)); let q = Math.floor(R('n', ...key) * N.length); while (used.has(q)) q = (q + 1) % N.length; used.add(q);
        const w = ['infantry', 'archer', 'cavalry', 'mage'].map((c, k) => 0.12 + R('w', ...key, k)), sum = w.reduce((x, y) => x + y, 0), n = Math.max(20, t.n * (0.92 + 0.16 * R('z', ...key))), army = {}; ['infantry', 'archer', 'cavalry', 'mage'].forEach((c, k) => { army['r_' + c + (tier > 1 ? tier : '')] = Math.max(1, Math.round(n * w[k] / sum)); });
        const mult = A.mult[0] + A.mult[1] * (p - A.floor); return { i, p, name: N[q], av: av[Math.floor(R('a', ...key) * av.length)], fr: F_[Math.floor(R('f', ...key) * F_.length)], army, mult, pow: Combat.power(D, army, D.enemies, mult), win: A.win[i] };
      });
    },
    arenaRep(f) {
      const t = this.expTeam(), h = this.s.heroes[t.hero], ex = this.battleBuffs(t.hero), rs = Object.assign({}, this.s.research || {}), r = Combat.battle(D, { army: t.army, heroId: t.hero, heroLevel: h.lv, enemyArmy: f.army, enemyMult: f.mult, research: rs, extraBuffs: ex });
      return { id: 'a' + this.s.seq, at: this.now(), name: f.name, kind: 'arena', tid: null, level: 0, win: r.win, hero: t.hero, heroLv: h.lv, army: t.army, enemy: f.army, mult: f.mult, research: rs, extra: ex, losses: r.losses, survivors: r.survivors, rounds: r.rounds.length, reward: null, xp: 0, seen: true, foe: { av: f.av, p: f.p } };
    },
    arenaFight(i) {
      if (!this.arenaOpen() || !this.expTeam().n) return { ok: false, msg: 'Cần có quân' }; if (this.arenaLeft() <= 0) return { ok: false, msg: 'Hết lượt hôm nay' }; const a = this.arenaState(), f = this.arenaFoes()[i]; if (!f) return { ok: false };
      const rep = this.arenaRep(f), t0 = this.arenaTier(a.p); this.s.seq++; a.n++; a.seed++; const dp = rep.win ? f.win : -A.lose; a.p = Math.max(A.floor, a.p + dp); a.best = Math.max(a.best, a.p); if (rep.win) { a.w++; this.s.stats.arenaWins = (this.s.stats.arenaWins || 0) + 1; rep.got = this.give(A.daily.win); }
      rep.dp = dp; rep.p = a.p; const t1 = this.arenaTier(a.p); rep.up = t1.at > t0.at ? t1 : null; this.save(); return { ok: true, rep };
    },
    arenaBuy() { const a = this.arenaState(), c = A.buy[a.buy]; if (c == null) return { ok: false, msg: 'Đã mua hết lượt hôm nay' }; if (this.s.gems < c) return { ok: false, msg: 'Không đủ 💎' }; this.s.gems -= c; a.buy++; this.save(); return { ok: true }; },
  });
  if (typeof document === 'undefined' || !window.UI) return;

  const { IMG, esc, snd } = UI;
  const badge = (t, z = 88) => { const i = A.tiers.indexOf(t); return `<svg class="abadge" viewBox="0 0 100 110" width="${z}" height="${z * 1.1}"><defs><linearGradient id="ab${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="${t.c}"/><stop offset="1" stop-color="#2a1408"/></linearGradient></defs>${i > 2 ? `<path d="M50 30Q14 6 2 34Q14 40 10 56Q26 62 34 78ZM50 30Q86 6 98 34Q86 40 90 56Q74 62 66 78Z" fill="url(#ab${i})" stroke="#1a0c04" stroke-width="2"/>` : ''}<path d="M50 8L86 22V56Q84 88 50 104Q16 88 14 56V22Z" fill="url(#ab${i})" stroke="#1a0c04" stroke-width="4"/><path d="M50 20L76 30V56Q74 80 50 92Q26 80 24 56V30Z" fill="#1d130c" opacity=".78"/><path d="M34 40l32 34M66 40L34 74" stroke="${t.c}" stroke-width="7" stroke-linecap="round"/><path d="M30 68l10 10M70 68L60 78" stroke="${t.c}" stroke-width="5" stroke-linecap="round"/>${Array.from({ length: i + 1 }, (_, k) => `<circle cx="${50 + (k - i / 2) * 9}" cy="86" r="3" fill="#ffe9a0"/>`).join('')}</svg>`; };
  const Glory = window.Glory = {
    badge,
    starHtml(h) { const n = G.starOf(h), c = G.starCost(h), have = G.s.medals || 0; return `<div class="stars">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}${c ? `<button class="btn sm ${have >= c ? 'green pulse' : 'off'}" id="star-up"><img src="${IMG('i_medal')}">${fmt(have)}/${c}</button>` : '<span class="tag">Tối đa</span>'}</div><div class="sub" style="margin:0 0 4px">Mỗi sao: kỹ năng +${Math.round(S.skill * 100)}%, toàn quân +${Math.round(S.atk * 100)}% công</div>`; },
    starFx(h, n) { const e = document.createElement('div'); e.id = 'reveal'; e.className = 'go starfx'; e.innerHTML = `<div class="rays"></div><canvas data-fx="firework"></canvas>${Rig.html(D.heroes[h].img, 'sfx-h', 1500)}<div class="sfx-s">${[1, 2, 3, 4, 5].map(i => `<i class="${i < n ? 'on' : i === n ? 'on new' : ''}">★</i>`).join('')}</div><div class="rv-t">${D.heroes[h].name}</div><small>Kỹ năng +${Math.round(S.skill * n * 100)}% · toàn quân +${Math.round(S.atk * n * 100)}% công</small>`; document.body.appendChild(e); snd('victory'); const t = Date.now(); e.onclick = () => { if (Date.now() - t > 450) e.remove(); }; },
    tabs(cur) { return UI.tabRow([['exp', '🏔️', 'Viễn Chinh', G.expReady()], ['arena', '⚔️', 'Đấu Trường', G.arenaLeft()]], cur, 'gl'); },
    bindTabs(p) { p.querySelectorAll('[data-gl]').forEach(b => b.onclick = () => { snd('click'); b.dataset.gl === 'arena' ? UI.openArena() : UI.openExp(); }); },
  };
  UI.openArena = function () {
    if (!G.arenaOpen()) return UI.toast('Đấu Trường mở sau nhiệm vụ 10', true); snd('click');
    UI.open(() => {
      const a = G.arenaState(), t = G.arenaTier(a.p), nx = A.tiers[A.tiers.indexOf(t) + 1], left = G.arenaLeft(), c = A.buy[a.buy], tm = G.expTeam(), my = Combat.power(D, tm.army, D.troops, 1), wk = (LiveCal.addDays(LiveCal.weekStart(G.now()), 7) - G.now()) / 1000;
      return `<h3>Chinh Chiến</h3>${Glory.tabs('arena')}<div class="ahead" style="--t:${t.c}">${badge(t)}<div style="flex:1;min-width:0"><b>${t.name}</b> <span class="tm">⏱ ${LiveUI.left(wk)}</span><div class="xpb gold"><i style="width:${nx ? (a.p - t.at) / (nx.at - t.at) * 100 : 100}%"></i><span>${a.p}${nx ? ' / ' + nx.at : ''}</span></div>${UI.rewIcons(t.reward, 1, 28)}</div></div>
        <div class="foes">${G.arenaFoes().map(f => { const r = G.arenaRep(f), l = Object.values(r.losses).reduce((x, y) => x + y, 0) / Math.max(1, tm.n), v = r.win ? l < 0.3 ? ['v-easy', 'Dễ'] : ['v-even', 'Cân sức'] : ['v-hard', 'Khó']; return `<div class="foe"><span class="ava" style="width:62px;height:62px;background:${f.fr.css}"><img src="${IMG(f.av)}"></span><b>${esc(f.name)}</b><small>${f.p} điểm</small><div class="fa">${Object.keys(f.army).sort((x, y) => f.army[y] - f.army[x]).slice(0, 3).map(k => `<img src="${IMG(D.enemies[k].img)}">`).join('')}</div><span class="verdict ${v[0]}">${v[1]}</span><button class="btn sm ${left ? 'red' : 'off'}" data-foe="${f.i}">⚔️ +${f.win}</button></div>`; }).join('')}</div>
        <div class="actions" style="justify-content:space-between"><span class="tag" style="font-size:13px">Lượt: <b>${left}</b></span><span class="tag" style="font-size:13px">⚔️ ${fmt(my)}</span>${c != null ? `<button class="btn sm ghost" id="ar-buy">+1 lượt 💎${c}</button>` : ''}</div>
        <div class="tiers">${A.tiers.map(x => `<div class="${x === t ? 'on' : ''}">${badge(x, 38)}<small>${x.at}</small></div>`).join('')}</div><div class="sub npc">Đối thủ do máy điều khiển. Quân không hao. Quà hạng gửi hòm thư mỗi thứ Hai.</div>`;
    });
    UI.cur.bind = p => {
      Glory.bindTabs(p); const b = p.querySelector('#ar-buy'); if (b) b.onclick = () => { const r = G.arenaBuy(); if (!r.ok) UI.toast(r.msg, true); else snd('coin'); UI.rerender(); };
      p.querySelectorAll('[data-foe]').forEach(b => b.onclick = () => { const r = G.arenaFight(+b.dataset.foe); if (!r.ok) return UI.toast(r.msg, true); Scenes.playBattle(r.rep, UI.mode === 'world' ? 'World' : 'City'); });
    };
    UI.rerender();
  };
  // kết quả đấu trường
  const br0 = UI.battleResult; UI.battleResult = function (rep, onClose) {
    if (rep.kind !== 'arena') return br0.call(this, rep, onClose); snd(rep.win ? 'victory' : 'defeat'); const t = G.arenaTier(rep.p);
    UI.open(() => `<div class="result2 ${rep.win ? 'win' : 'lose'}"><div class="r2-ribbon"><span>${rep.win ? 'CHIẾN THẮNG' : 'THẤT BẠI'}</span></div><div class="ares">${badge(t, 120)}<div class="adp ${rep.dp > 0 ? 'u' : 'd'}">${rep.dp > 0 ? '+' : ''}${rep.dp}</div><b>${rep.p} điểm</b>${rep.up ? `<div class="aup">Thăng hạng ${rep.up.name}!</div>` : ''}${rep.got ? UI.rewIcons(Object.assign({}, A.daily.win), 1, 40) : ''}</div><div class="actions" style="justify-content:center"><button class="btn big" id="btn-ok">Tiếp tục</button></div></div>`, { live: false });
    UI.cur.bind = p => p.querySelector('#btn-ok').onclick = () => { snd('click'); UI.close(); onClose && onClose(); setTimeout(() => { if (!UI.isOpen()) UI.openArena(); }, 500); }; UI.rerender();
  };
  G.on('starUp', h => { UI.rerender(); Glory.starFx(h, G.starOf(h)); });
})();
