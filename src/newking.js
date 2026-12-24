// Ember Crown — Tân Vương 7 Ngày (v4.4): sự kiện một lần cho người chơi mới. Mỗi ngày mở 5 việc, gom ấn mở 5 rương, rương cuối có khung độc quyền.
(function () {
  const { D, F, fmt } = G, K = D.newking, C = LiveCal;
  const val = k => k === 'exp' ? (G.s.exp ? G.s.exp.st || 0 : 0) : G.achStat(k);
  Object.assign(G, {
    nkOn() { const v = this.s && this.s.nk; return !!(this.liveOn() && v && !v.end); },
    nkDay() { return Math.max(0, C.dayNo(this.now()) - C.dayNo(this.s.nk.at)); },   // 0..6 mở việc, 7 = ngày nhận nốt
    nkTick() {
      const s = this.s; if (!this.liveOn()) return; if (!s.nk) { s.nk = (s.b.castle || 1) > K.maxCastle ? { end: 1 } : { at: this.now(), got: [], ms: [] }; if (!s.nk.end) this.emit('nkNew'); }
      if (s.nk.end || this.nkDay() < K.days) return;
      const i = this.nkInfo(), it = [], tasks = i.days.flatMap(d => d.tasks).filter(t => t.ready), n = s.nk.got.length + tasks.length; tasks.forEach(t => it.push(t.reward)); K.steps.forEach((x, k) => { if (n >= x.n && !s.nk.ms.includes(k)) it.push(x.reward); });
      s.nk = { end: 1, n }; if (it.length) this.mail({ ic: '👑', title: 'Tân Vương 7 Ngày khép lại', text: `Điện hạ gom được ${n}/35 ấn. Quà chưa nhận gửi về đây.`, items: it });
    },
    nkInfo() {
      const v = this.s.nk, day = this.nkDay(), days = K.list.map((d, i) => ({ d, i, open: i <= day, tasks: d.tasks.map(([k, need], j) => { const id = i * 10 + j, have = Math.min(need, val(k)), got = v.got.includes(id); return { id, k, need, have, got, ready: i <= day && !got && have >= need, reward: { res: +(K.task.res[0] + K.task.res[1] * i).toFixed(2), gems: K.task.gems[0] + K.task.gems[1] * i, bag: [K.task.bag[i]] } }; }) }));
      const n = v.got.length; return { v, day, days, n, end: C.addDays(C.mid(v.at), K.days), left: (C.addDays(C.mid(v.at), K.days) - this.now()) / 1000, steps: K.steps.map((x, k) => ({ x, k, got: v.ms.includes(k), ready: n >= x.n && !v.ms.includes(k) })) };
    },
    nkClaim(id) { if (!this.nkOn()) return { ok: false }; const t = this.nkInfo().days.flatMap(d => d.tasks).find(x => x.id === id); if (!t || !t.ready) return { ok: false }; this.s.nk.got.push(id); const got = this.give(t.reward); this.save(); return { ok: true, got }; },
    nkStep(k) { if (!this.nkOn()) return { ok: false }; const x = this.nkInfo().steps[k]; if (!x || !x.ready) return { ok: false }; this.s.nk.ms.push(k); const got = this.give(x.x.reward); this.save(); return { ok: true, got }; },
    nkReady() { if (!this.nkOn()) return 0; const i = this.nkInfo(); return i.days.reduce((a, d) => a + d.tasks.filter(t => t.ready).length, 0) + i.steps.filter(x => x.ready).length; },
  });
  const lt0 = G.liveTick; G.liveTick = function (t) { lt0.call(this, t); this.nkTick(); };
  const lr0 = G.liveReady; G.liveReady = function () { const o = lr0.call(this); o.nk = this.nkReady(); return o; };
  const er0 = G.eventsReady; G.eventsReady = function () { return er0.call(this) + this.nkReady(); };
  if (typeof document === 'undefined' || !window.UI) return;

  const { IMG, snd } = UI, T = { castle: ['🏰', n => `Lâu Đài cấp ${n}`, 'castle'], upgrades: ['🏗️', n => `Xây ${n} lần`, 'castle'], blevels: ['🧱', n => `Tổng cấp nhà ${n}`, 'castle'], harvests: ['🌾', n => `Thu hoạch ${n} lần`, 'gather'], trainedAll: ['🛡️', n => `Luyện ${fmt(n)} quân`, 'train'], campWins: ['💀', n => `Phá ${n} trại`, 'camp'], campMax: ['🔥', n => `Phá trại cấp ${n}`, 'camp'], wins: ['⚔️', n => `Thắng ${n} trận`, 'camp'], beasts: ['🐾', n => `Săn ${n} quái thú`, 'hunt'], researchDone: ['📜', n => `Nghiên cứu ${n} lần`, 'tech'], gathers: ['⛏️', n => `Khai mỏ ${n} chuyến`, 'world'], heroes: ['🦸', n => `Có ${n} anh hùng`, 'tavern'], heroMax: ['⭐', n => `Anh hùng cấp ${n}`, 'tavern'], exp: ['🗻', n => `Viễn chinh ải ${n}`, 'exp'] };
  const go = k => { if (k === 'exp') { UI.close(); return UI.openExp(); } if (k === 'world') { UI.close(); if (UI.mode !== 'world') Scenes.go('World'); return; } if (k === 'tavern') { UI.close(); const f = () => UI.openBuilding('tavern'); if (UI.mode !== 'city') { Scenes.go('City'); setTimeout(f, 450); } else f(); return; } LiveUI.go(k); };
  LiveUI.body.nk = st => {
    if (!G.nkOn()) return '<div class="sub">Sự kiện đã khép lại. Quà còn dư nằm trong Hòm thư.</div>'; const i = G.nkInfo(), max = K.steps[K.steps.length - 1].n, cur = st.nk == null ? Math.min(6, i.day) : st.nk, d = i.days[cur];
    return `<div class="hban" style="--c1:#7a3a0a;--c2:#ffd98a"><img class="hb-bg" src="${IMG(F.look(Math.min(40, (G.s.b.castle || 1) + 10)).img)}"><canvas data-fx="firefly"></canvas>${Rig.html('h_aldric', 'hb-hero', 3000)}<div class="hb-in"><b>Tân Vương 7 Ngày</b><div class="hb-row"><span class="tokc big">👑 ${i.n}<small>/35</small></span><span class="tm">⏱ ${LiveUI.left(i.left)}</span></div><div class="hb-row">${UI.rewIcons({ frame: 'f_king', gems: 300, gear: true }, 1, 30)}</div></div></div>
      <div class="mtrack"><div class="mfill" style="width:${Math.min(100, i.n / max * 100)}%"></div>${i.steps.map(s => `<button class="mch ${s.got ? 'got' : s.ready ? 'ready' : ''}" data-nks="${s.k}" style="left:${s.x.n / max * 100}%"><img src="${IMG(s.k === 4 ? 'i_chest2' : 'i_chest')}"><small>${s.x.n}</small></button>`).join('')}</div>
      <div class="nkd">${i.days.map(x => { const r = x.tasks.filter(t => t.ready).length, all = x.tasks.every(t => t.got); return `<button class="${x.i === cur ? 'on' : ''} ${x.open ? '' : 'lock'} ${all ? 'all' : ''}" data-nkd="${x.i}"><img src="${IMG(x.d.img)}">${all ? '✓' : x.open ? 'Ngày ' + (x.i + 1) : '🔒 ' + (x.i + 1)}${r ? `<span class="pill">${r}</span>` : ''}</button>`; }).join('')}</div>
      <div class="nkt">${d.tasks.map(t => { const m = T[t.k]; return `<div class="${t.got ? 'ok' : t.ready ? 'rdy' : ''}"><span class="ic">${m[0]}</span><div class="tx"><b>${m[1](t.need)}</b><div class="nkb"><i style="width:${t.have / t.need * 100}%"></i><span>${fmt(t.have)}/${fmt(t.need)}</span></div></div>${UI.rewIcons({ gems: t.reward.gems, bag: t.reward.bag }, 1, 26)}${t.got ? '<span class="tag">✓</span>' : !d.open ? '<span class="tag">🔒</span>' : t.ready ? `<button class="btn sm green pulse" data-nkc="${t.id}">Nhận</button>` : `<button class="btn sm" data-nkg="${m[2]}">Đi ➜</button>`}</div>`; }).join('')}</div>${d.open ? '' : `<div class="sub npc">Mở sau ${LiveUI.left((C.addDays(C.mid(i.v.at), cur) - G.now()) / 1000)}</div>`}`;
  };
  const tb0 = LiveUI.tabs; LiveUI.tabs = b => { const o = tb0(b); if (G.nkOn()) o.splice(1, 0, ['nk', '👑', 'Tân Vương', G.nkReady()]); return o; };
  LiveUI.lbarNk = () => { if (!G.nkOn()) return ''; const n = G.nkReady(); return `<button data-l="nk" class="hot"><img src="${IMG('h_aldric')}">${n ? `<u>${n}</u>` : ''}<small>Ngày ${Math.min(7, G.nkDay() + 1)}/7</small></button>`; };
  const bd0 = LiveUI.bind; LiveUI.bind = (p, st, after) => {
    bd0(p, st, after); const on = (s, f) => p.querySelectorAll(s).forEach(b => b.onclick = () => f(b));
    on('[data-nkd]', b => { snd('click'); st.nk = +b.dataset.nkd; UI.rerender(); }); on('[data-nkc]', b => { const r = G.nkClaim(+b.dataset.nkc); if (r.ok) after(r); }); on('[data-nkg]', b => { snd('click'); go(b.dataset.nkg); });
    on('[data-nks]', b => { const k = +b.dataset.nks, r = G.nkStep(k); if (r.ok) { if (k === 4 && window.StoreUI && StoreUI.reveal) { snd('victory'); StoreUI.reveal('Đăng quang Tân Vương!', r.got, () => UI.openEvents('nk')); UI.refresh(); } else after(r); } else UI.toast(UI.rewIcons(K.steps[k].reward, 1, 28)); });
  };
})();
