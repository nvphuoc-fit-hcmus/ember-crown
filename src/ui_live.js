// Ember Crown — giao diện Trung Tâm Sự Kiện, hòm thư, lịch, nút lễ hội trên HUD (v4.0). Ưu tiên hình, ít chữ.
(function () {
  const { D, F, fmt, fmtT } = G, L = D.live, C = LiveCal, { IMG, esc, snd } = UI, $ = s => document.querySelector(s), DAY = 864e5;
  const pct = (a, b) => Math.max(0, Math.min(100, a / Math.max(1, b) * 100));
  const left = s => s >= 86400 ? `${Math.floor(s / 86400)}n ${Math.floor(s % 86400 / 3600)}g` : s >= 3600 ? `${Math.floor(s / 3600)}g ${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}p` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const timer = s => `<span class="tm">⏱ ${left(s)}</span>`;
  // thanh mốc có rương: goals = [{at, ready, got, attr, tip}]
  const track = (pts, max, chests) => `<div class="mtrack"><div class="mfill" style="width:${pct(pts, max)}%"></div>${chests.map((c, k) => `<button class="mch ${c.got ? 'got' : c.ready ? 'ready' : ''}" ${c.attr} style="left:${pct(c.at, max)}%"><img src="${IMG(k === chests.length - 1 ? 'i_chest2' : 'i_chest')}"><small>${fmt(c.at)}</small></button>`).join('')}</div>`;
  const dow = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const banner = (h, inner, cls = '') => `<div class="hban ${cls}" style="--c1:${h.color};--c2:${h.color2}"><img class="hb-bg" src="${IMG(F.look(G.s.b.castle || 1).img)}"><canvas data-fx="${h.fx}"></canvas>${Rig.html(h.img, 'hb-hero', 3200)}<div class="hb-in">${inner}</div></div>`;
  const LiveUI = window.LiveUI = {
    left,
    tabs(base) {
      const r = G.liveReady(), h = G.holInfo(), out = [['hub', '🏠', 'Tổng quan']]; if (h) out.push(['holiday', h.h.icon, 'Lễ hội', r.holiday]);
      out.push(['race', '🔥', 'Đua Lửa', r.race], ['duel', '🛡️', 'Gia Tộc', r.duel], base[2], ['pass', '📖', 'Sổ Mùa', r.pass], base[0], [base[1][0], base[1][1], base[1][2], base[1][3] + r.month], base[3], ['cal', '📅', 'Lịch']); return out;
    },
    body: {
      hub() {
        const h = G.holInfo(), r = G.raceInfo(), d = G.duelInfo(), w = G.weekInfo(), rk = G.rankInfo(), q = G.liveReady(), we = C.weekend(G.now()), p = G.s.live.pass, lv = G.passLv();
        const card = (tab, img, ti, sub, bar, n, tone, tm) => `<button class="evc" data-etab="${tab}" style="--t:${tone}"><img class="ei" src="${IMG(img)}">${n ? `<span class="pill">${n}</span>` : ''}<b>${ti}</b><small>${sub}</small>${bar != null ? `<span class="ebar"><i style="width:${bar}%"></i></span>` : ''}${tm != null ? `<em>⏱ ${left(tm)}</em>` : ''}</button>`;
        const nd = G.dailyInfo(), done = nd.filter(x => x.done).length;
        return `${h ? banner(h.h, `<b>${h.h.name}</b><small>${h.h.desc}</small><div class="hb-row"><span class="tokc"><img src="${IMG(h.h.tok)}">${fmt(h.v.cur)}</span>${timer(h.left)}<button class="btn sm green ${q.holiday ? 'pulse' : ''}" data-etab="holiday">Vào hội ➜</button></div>`) : ''}
          <div class="evgrid">${card('race', r.T.img, 'Đua Lửa', `${r.T.icon} ${r.T.name}${r.dbl ? ' <u>×2</u>' : ''}`, pct(r.pts, r.goals[2]), q.race, '#ff7a2a', r.left)}
          ${card('duel', d.foe.img, 'Đấu Gia Tộc', `${d.score[0]} – ${d.score[1]} · ${d.foe.name.replace('Gia Tộc ', '')}`, pct(d.my, d.my + d.their), q.duel, '#4aa0ff', d.left)}
          ${card('week', { w_hunt: 'm_camp', w_build: 'b_castle4', w_train: 'u_cavalry2', w_beast: 'x_hydra' }[w.w.id], w.w.name, `Hạng <b>${rk.me.rank}</b>/30`, pct(w.pts, w.goals[4]), w.goals.filter((g, k) => w.pts >= g && !w.claimed.includes(k)).length, '#ffc83a', w.left)}
          ${card('pass', 'h_maren', 'Sổ Mùa', `Cấp <b>${lv}</b>/${L.season.levels}`, pct(p.xp % L.season.xpPer, L.season.xpPer), q.pass, '#5ae0b0', (C.season(G.now()).end - G.now()) / 1000)}
          ${card('daily', 'i_chest', 'Hằng ngày', `${done}/${nd.length} việc`, pct(G.s.ev.act, 100), nd.filter(x => x.ready).length, '#c89aff')}
          ${card('login', 'i_chest2', 'Điểm danh', `Tháng này ${G.s.live.month.n}/28`, pct(G.s.live.month.n, 28), (G.loginReady() ? 1 : 0) + q.month, '#ff9ac0')}</div>
          <button class="wkend ${we.on ? 'on' : ''}" data-etab="cal" style="--t:${we.w.color}"><img src="${IMG(we.w.img)}"><span><b>${we.w.icon} ${we.w.name}</b><small>${we.w.desc}</small></span><em>${we.on ? `Đang mở · ${left((we.end - G.now()) / 1000)}` : `Mở sau ${left((we.start - G.now()) / 1000)}`}</em></button>`;
      },
      race() {
        const r = G.raceInfo();
        return `<div class="evhead" style="--t:#ff7a2a">${Rig.html(r.T.img, 'eh-img', 2600)}<div><b>${r.T.icon} Pha ${r.T.name}</b><small>${r.T.how}</small><div class="hb-row">${timer(r.left)}${r.dbl ? '<span class="x2t">×2 điểm hôm nay</span>' : ''}<button class="btn sm" data-lgo="${r.T.go}">Đi ➜</button></div></div></div>
          <div class="bigpts">🔥 ${fmt(r.pts)}</div>${track(r.pts, r.goals[2], r.goals.map((g, k) => ({ at: g, ready: r.pts >= g && !r.got.includes(k), got: r.got.includes(k), attr: `data-race="${k}"` })))}
          <div class="phases">${r.day.map((id, i) => `<div class="ph ${i === r.p ? 'on' : i < r.p ? 'past' : ''}"><i>${L.themes[id].icon}</i><small>${String(i * L.race.hours).padStart(2, '0')}h</small></div>`).join('')}</div>
          <div class="r2-h">Rương ngày · đã mở ${r.dayN} rương pha</div>${track(r.dayN, 9, L.race.day.map((x, k) => ({ at: x.n, ready: r.dayN >= x.n && !r.dayGot.includes(k), got: r.dayGot.includes(k), attr: `data-raced="${k}"` })))}
          <div class="rwrow">${L.race.rewards.map((x, k) => `<div><small>${fmt(r.goals[k])}</small>${UI.rewIcons(x, 1, 30)}</div>`).join('')}</div>`;
      },
      duel() {
        const d = G.duelInfo(), t = d.my + d.their, p = t ? d.my / t * 100 : 50;
        return `<div class="vsd"><div class="vsd-s">${UI.avaHtml(64)}<b>${esc(UI.myName())}</b><span class="sc">${d.score[0]}</span></div><div class="vsd-m"><i>VS</i>${timer(d.left)}</div><div class="vsd-s foe"><span class="ava" style="width:64px;height:64px;background:linear-gradient(135deg,#ff8a7a,#7a1a10)"><img src="${IMG(d.foe.img)}"></span><b>${d.foe.name}</b><span class="sc">${d.score[1]}</span></div></div>
          <div class="tug"><i style="width:${p}%"></i><b class="l">${fmt(d.my)}</b><b class="r">${fmt(d.their)}</b></div>
          <div class="evhead" style="--t:#4aa0ff">${Rig.html(d.T.img, 'eh-img', 2800)}<div><b>${d.T.icon} Hôm nay: ${d.T.name}</b><small>${d.T.how} · thắng ngày +${d.worth}</small><div class="hb-row"><button class="btn sm" data-lgo="${d.T.go}">Đi ➜</button></div></div></div>
          ${track(d.my, d.chest[1], d.chest.map((c, k) => ({ at: c, ready: d.my >= c && !d.got.includes(k), got: d.got.includes(k), attr: `data-duel="${k}"` })))}
          <div class="week7">${L.duel.days.map((id, i) => { const x = d.days.find(q => q.d === i), T = id === 'all' ? { icon: '🔥' } : L.themes[id]; return `<div class="${i === d.d.d ? 'on' : ''} ${x ? x.win ? 'w' : 'l' : ''}"><small>${dow[i]}</small><i>${T.icon}</i><b>${x ? x.win ? '✓' : '✗' : '+' + L.duel.worth[i]}</b></div>`; }).join('')}</div>
          <div class="rwrow"><div><small>🏆 Thắng tuần</small>${UI.rewIcons(L.duel.win, 1, 30)}</div><div><small>🛡️ Thua tuần</small>${UI.rewIcons(L.duel.lose, 1, 30)}</div></div><div class="sub npc">Đối thủ do máy điều khiển. Thắng thì tuần sau gặp gia tộc mạnh hơn.</div>`;
      },
      holiday() {
        const i = G.holInfo(); if (!i) return '<div class="sub">Lễ hội đã khép lại. Quà còn dư nằm trong Hòm thư.</div>'; const h = i.h, v = i.v, st = L.holiday.steps, vis = v.visit === G.dayKey();
        const src = [['beasts', '🐾'], ['campWins', '💀'], ['harvests', '🌾'], ['upgrades', '🏗️'], ['gathers', '⛏️'], ['researchDone', '📜'], ['trainPts', '⚔️']];
        return `${banner(h, `<b>${h.name}</b><div class="hb-row"><span class="tokc big"><img src="${IMG(h.tok)}">${fmt(v.cur)}</span>${timer(i.left)}</div><button class="btn sm ${vis ? 'off' : 'green pulse'}" id="hol-visit">${vis ? '✓ Hôm nay' : `Nhận +${L.holiday.daily}`}</button>`, 'tall')}
          ${track(v.sum, st[4].n, st.map((x, k) => ({ at: x.n, ready: v.sum >= x.n && !v.got.includes(k), got: v.got.includes(k), attr: `data-hstep="${k}"` })))}
          <div class="srcs">${src.map(([k, ic]) => { const [per, cap] = L.holiday.drop[k], u = v.today[k] || 0; return `<span class="${u >= cap ? 'full' : ''}" title="Trần mỗi ngày ${cap}"><i>${ic}</i><b>${u}/${cap}</b></span>`; }).join('')}</div>
          <div class="r2-h">Đổi quà</div><div class="hshop">${L.holiday.shop.map(o => { const n = v.buy[o.id] || 0, own = o.frame && (G.profile().owned || {})[h.frame], out = n >= o.max || own, rw = o.frame ? { frame: h.frame } : o.reward;
            return `<div class="hs-i ${out ? 'sold' : ''}">${UI.rewIcons(rw, 1, 44)}<small>${o.frame ? D.frames.find(f => f.id === h.frame).name : o.name}</small><button class="btn sm ${out || v.cur < o.cost ? 'off' : 'green'}" data-hbuy="${o.id}">${own ? 'Đã có' : out ? 'Hết' : `<img src="${IMG(h.tok)}">${o.cost}`}</button><em>${own ? '' : `${o.max - n}/${o.max}`}</em></div>`; }).join('')}</div>`;
      },
      pass() {
        const p = G.s.live.pass, lv = G.passLv(), X = L.season.xpPer, se = C.season(G.now()), n = G.passReady();
        const cell = (k, ln) => { const R = (ln === 'prem' ? L.season.prem : L.season.free)[k], set = ln === 'prem' ? p.paid : p.free, got = set.includes(k), ok = k < lv && !got && (ln === 'free' || p.prem); return `<button class="pc ${ln} ${got ? 'got' : ok ? 'ready' : ''}" data-pass="${ln}-${k}">${UI.rewIcons(Object.assign({}, R, { res: 0, bag: (R.bag || []).slice(0, R.gems ? 1 : 3), gear: R.gear && !R.gems }), 1, 30)}${ln === 'prem' && !p.prem ? '<i class="lk">🔒</i>' : ''}${got ? '<i class="ok">✓</i>' : ''}</button>`; };
        return `<div class="evhead pass" style="--t:#5ae0b0">${Rig.html('h_maren', 'eh-img')}<div><b>📖 ${se.name}</b><div class="xpb"><i style="width:${lv >= L.season.levels ? 100 : p.xp % X / X * 100}%"></i><span>Cấp ${lv} · ${lv >= L.season.levels ? 'tối đa' : `${p.xp % X}/${X}`}</span></div><div class="hb-row">${timer((se.end - G.now()) / 1000)}${n ? `<button class="btn sm green pulse" id="pass-all">Nhận tất cả ${n}</button>` : ''}${p.prem ? '<span class="x2t gold">👑 Cao cấp</span>' : window.StoreUI && Store.canPay() ? '<button class="btn sm" id="pass-buy">Mở Cao Cấp</button>' : ''}</div></div></div>
          <div class="plane"><div class="plg"><span>Miễn phí</span><span>👑 Cao cấp</span></div><div class="plr" id="plr">${Array.from({ length: L.season.levels }, (_, k) => `<div class="pcol ${k < lv ? 'in' : ''}">${cell(k, 'free')}<span class="pl">${k + 1}</span>${cell(k, 'prem')}</div>`).join('')}</div></div>
          <div class="sub npc">Điểm mùa: 📋 việc ngày, 🔥 rương Đua Lửa, 🛡️ rương Gia Tộc, 🗓️ điểm danh.</div>`;
      },
      cal() {
        const t = G.now(), a = C.weekStart(t), n = 28, b = C.addDays(a, n), S = C.spans(a, b), x = s => (Math.max(a, Math.min(b, s)) - a) / (b - a) * 100, rows = ['Tuần', 'Cuối tuần', 'Lễ hội', 'Mùa'], next = C.holidays(t, C.addDays(t, 130)).slice(0, 4);
        const days = Array.from({ length: n }, (_, i) => { const d = new Date(C.addDays(a, i)); return `<span class="${i % 7 > 4 ? 'we' : ''} ${G.dayKey(d.getTime()) === G.dayKey() ? 'td' : ''}">${d.getDate()}</span>`; }).join('');
        return `<div class="cal"><div class="cdays">${days}</div>${rows.map((r, i) => `<div class="crow">${S.filter(o => o.row === i).map(o => { const l = x(o.start), w = x(o.end) - l; return `<div class="cbar ${o.start <= t && o.end > t ? 'on' : ''}" style="left:${l}%;width:${w}%;--c:${o.color}" title="${esc(o.name)}"><i>${o.icon}</i>${w > 20 ? `<b>${o.name.replace(/^(Tuần|Tháng) /, '')}</b>` : ''}</div>`; }).join('')}</div>`).join('')}<div class="cnow" style="left:${x(t)}%"></div></div>
          <div class="r2-h">Lễ hội sắp tới</div><div class="nexth">${next.map(o => { const on = o.start <= t; return `<div class="nh ${on ? 'on' : ''}" style="--c1:${o.h.color};--c2:${o.h.color2}"><img src="${IMG(o.h.tok)}"><div><b>${o.h.icon} ${o.h.name}</b><small>${new Date(o.start).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} – ${new Date(o.end - 1).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</small></div><em>${on ? 'Đang mở' : left((o.start - t) / 1000)}</em></div>`; }).join('')}</div>`;
      },
    },
    monthBar() { const m = G.s.live.month; return `<div class="r2-h">Chuyên cần tháng · ${m.n} ngày</div>${track(m.n, 28, L.month.map((x, k) => ({ at: x.n, ready: m.n >= x.n && !m.got.includes(k), got: m.got.includes(k), attr: `data-month="${k}"` })))}`; },
    rankHtml() {
      const r = G.rankInfo(); if (!r) return ''; const me = r.me.rank - 1, near = r.rows.slice(Math.max(3, me - 2), Math.max(3, me - 2) + 5), av = i => ['u_infantry3', 'u_archer3', 'u_mage3', 'u_cavalry3', 'e_gorthak', 'h_sylra', 'u_infantry4', 'u_mage4'][(i || 0) % 8];
      return `<div class="r2-h">Bảng xếp hạng tuần</div><div class="podium">${[1, 0, 2].map(i => { const o = r.rows[i]; return `<div class="pd p${i + 1} ${o.me ? 'me' : ''}"><span class="ava" style="width:${i ? 46 : 58}px;height:${i ? 46 : 58}px;background:${['linear-gradient(135deg,#fff2b0,#d4a020)', 'linear-gradient(135deg,#f4f8ff,#8a98b0)', 'linear-gradient(135deg,#e0a060,#7a4a1a)'][i]}"><img src="${IMG(o.me ? G.profile().avatar : av(o.i))}"></span><b>${esc(o.name)}</b><small>${fmt(o.pts)}</small><i>${['🥇', '🥈', '🥉'][i]}</i></div>`; }).join('')}</div>
        <div class="rklist">${near.map(o => `<div class="${o.me ? 'me' : ''}"><i>${o.rank}</i><span>${esc(o.name)}</span><b>${fmt(o.pts)}</b></div>`).join('')}</div><div class="rwrow"><div><small>Hạng ${r.me.rank}: quà cuối tuần</small>${UI.rewIcons(r.tier.reward, 1, 30)}</div></div><div class="sub npc">29 lãnh chúa còn lại do máy điều khiển.</div>`;
    },
    go(k) {
      UI.close(); const city = f => { if (UI.mode !== 'city') { Scenes.go('City'); setTimeout(f, 450); } else f(); };
      if (k === 'castle') city(() => UI.openBuilding('castle')); else if (k === 'tech') city(() => UI.openBuilding('castle', 'research')); else if (k === 'train') city(() => UI.openBuilding('barracks')); else if (k === 'hunt') UI.openHunt('hunt'); else if (k === 'camp') UI.openHunt('camp'); else city(() => { G.harvestAll(); });
    },
    bind(p, st, after) {
      const on = (sel, fn) => p.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b)), tip = (R, m) => b => UI.toast(`${UI.rewIcons(R, m || 1, 26)}`);
      const chest = (r, R) => { if (r.ok) after(r); else UI.toast(UI.rewIcons(R, 1, 28)); };
      on('[data-race]', b => chest(G.claimRace(+b.dataset.race), L.race.rewards[+b.dataset.race])); on('[data-raced]', b => chest(G.claimRaceDay(+b.dataset.raced), L.race.day[+b.dataset.raced].reward)); on('[data-duel]', b => chest(G.claimDuel(+b.dataset.duel), L.duel.chestReward[+b.dataset.duel]));
      on('[data-hstep]', b => chest(G.claimHolStep(+b.dataset.hstep), L.holiday.steps[+b.dataset.hstep].reward)); on('[data-month]', b => chest(G.claimMonth(+b.dataset.month), L.month[+b.dataset.month].reward)); on('[data-lgo]', b => { snd('click'); LiveUI.go(b.dataset.lgo); });
      on('[data-hbuy]', b => { const r = G.buyHol(b.dataset.hbuy); if (r.ok) after(r); else UI.toast(r.msg || 'Chưa thể đổi', true); }); on('#hol-visit', () => { const r = G.claimHolDaily(); if (r.ok) after(r); });
      on('[data-pass]', b => { const [ln, k] = b.dataset.pass.split('-'), r = G.claimPass(+k, ln); if (r.ok) after(r); else { UI.toast(UI.rewIcons((ln === 'prem' ? L.season.prem : L.season.free)[+k], 1, 28)); } }); on('#pass-all', () => after(G.claimPassAll())); on('#pass-buy', () => window.StoreUI && StoreUI.confirm('pass'));
      if (st._sc !== st.tab) { st._sc = st.tab; const a = p.querySelector('.tabs .tab.on'); if (a) a.parentElement.scrollLeft = a.offsetLeft - a.parentElement.clientWidth / 2 + a.clientWidth / 2; const pl = p.querySelector('#plr'); if (pl) pl.scrollLeft = Math.max(0, G.passLv() - 1) * 74; }
    },
    // ---------- hòm thư ----------
    mailHtml() {
      const m = G.s.mail || [], n = m.filter(x => x.items && x.items.length && !x.got).length;
      return `${n > 1 ? `<div class="actions" style="margin:0 0 8px"><button class="btn sm green pulse" data-mail="all">Nhận tất cả ${n}</button></div>` : ''}<div class="list">${m.map(x => `<div class="mailr ${x.got ? 'done' : ''}"><i>${x.ic || '✉️'}</i><div><b>${esc(x.title)}</b><small>${esc(x.text || '')}</small>${x.items && x.items.length ? `<div>${UI.rewIcons(x.items.reduce((a, it) => ({ res: (a.res || 0) + (it.res || 0), gems: (a.gems || 0) + (it.gems || 0), xp: (a.xp || 0) + (it.xp || 0), medal: (a.medal || 0) + (it.medal || 0), gear: a.gear || it.gear, bag: (a.bag || []).concat(it.bag || []) }), {}), 1, 28)}</div>` : ''}</div>${x.items && x.items.length ? x.got ? '<span class="tag">✓</span>' : `<button class="btn sm green" data-mail="${x.id}">Nhận</button>` : ''}</div>`).join('') || '<div class="sub">Hòm thư trống.</div>'}</div>`;
    },
    bindMail(p) { p.querySelectorAll('[data-mail]').forEach(b => b.onclick = () => { const r = G.claimMail(b.dataset.mail); if (r.ok) { snd('coin'); UI.toast(`✉️ ${UI.gotHtml(r.got)}`); } UI.refresh(); UI.rerender(); }); },
    weather() {
      let f = $('#fxcity'); const h = C.holiday(G.now()); let want = h && (UI.mode === 'city' || UI.mode === 'world') && (localStorage.getItem('ec_gfx') || 'high') !== 'low' && !G.s.lessShake ? h.h.fx : null, LW = UI.mode === 'world' && window.Scenes && Scenes.world && UI.landFx ? UI.landFx() : null; if (LW !== null) want = LW; if (!want) { if (f) f.remove(); } else { if (!f) { f = document.createElement('canvas'); f.id = 'fxcity'; $('#ui').prepend(f); } if (f.dataset.fx !== want) f.dataset.fx = want; }
    },
    // ---------- HUD: cột nút lễ hội / cửa hàng + thời tiết trong thành ----------
    hud() {
      let el = $('#lbar'); const show = (UI.mode === 'city' || UI.mode === 'world') && G.s.quest >= 3; LiveUI.weather(); if (!show) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.id = 'lbar'; $('#ui').appendChild(el); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; snd('click'); if (b.dataset.l === 'hol') UI.openEvents('holiday'); else if (b.dataset.l === 'exp') UI.openExp(); else if (b.dataset.l === 'map') UI.openLands(); else if (b.dataset.l === 'nk') UI.openEvents('nk'); else if (window.StoreUI) b.dataset.l === 'boost' ? StoreUI.offer(b.dataset.id) : StoreUI.open(); }); }
      const h = G.liveOn() ? G.holInfo() : null, r = h ? G.liveReady().holiday : 0, b = window.Store && Store.canPay() ? Store.boostNow() : null, sr = window.Store ? Store.ready() : 0;
      const html = `${UI.openLands && (G.s.b.castle || 1) >= 5 ? `<button data-l="map"><img src="${IMG('m_pass')}">${G.landsReady() ? `<u>${G.landsReady()}</u>` : ''}<small>Đại lục</small></button>` : ''}${LiveUI.lbarNk ? LiveUI.lbarNk() : ''}${window.StoreUI ? `<button data-l="shop"><img src="${IMG('i_chest2')}">${sr ? `<u>${sr}</u>` : ''}<small>Cửa hàng</small></button>` : ''}${G.expOpen() ? `<button data-l="exp"><img src="${IMG('m_ruin')}">${G.expReady() || G.arenaLeft() ? `<u>${G.expReady() + G.arenaLeft()}</u>` : ''}<small>Viễn chinh</small></button>` : ''}${b ? `<button data-l="boost" data-id="${b.id}" class="hot"><img src="${IMG(b.img)}"><small>${left((G.s.shop.boost[b.at].end - G.now()) / 1000)}</small></button>` : ''}${h ? `<button data-l="hol" style="--g:${h.h.color2}" class="hol"><img src="${IMG(h.h.tok)}">${r ? `<u>${r}</u>` : ''}<small>${fmt(h.v.cur)}</small></button>` : ''}`;
      if (el._h !== html) { el._h = html; el.innerHTML = html; } const q = $('#quest'), y = q && !q.classList.contains('hidden') ? q.getBoundingClientRect().bottom + 8 : 70; if (el._y !== y) { el._y = y; el.style.top = y + 'px'; }
    },
  };
  G.on('holTok', (n, h) => { const b = document.querySelector('#lbar .hol'); if (!b || UI.mode === 'battle') return; if (n >= 3) snd('token'); const r = b.getBoundingClientRect(), e = document.createElement('div'); e.className = 'plus'; e.textContent = `+${n}`; e.style.left = r.right + 14 + 'px'; e.style.top = r.top + 10 + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 1100); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
  G.on('evNew', (k, o) => { if (k === 'holiday' && o && UI.mode !== 'battle') UI.toast(`${o.h.icon} <b>${o.h.name}</b> khai hội!`); });
  let mq = []; G.on('mail', m => { mq.push(m); if (mq.length === 1) setTimeout(() => { const n = mq.length, t = mq[0].title; mq = []; if (UI.mode !== 'battle') UI.toast(n > 1 ? `✉️ <b>${n}</b> thư mới có quà` : `✉️ ${esc(t)}`); }, 350); });
  G.on('passUp', l => UI.toast(`📖 Sổ Mùa lên cấp <b>${l}</b>`));
})();
