// Ember Crown — giao diện DOM: HUD, bảng công trình, quân, anh hùng, hành quân, báo cáo, tutorial.
(function () {
  const { D, F, fmt, fmtT } = G;
  const $ = s => document.querySelector(s);
  const IMG = k => `assets/img/${k}.webp`;
  const RI = { food: '🌾', wood: '🪵', gold: '🪙' };
  const CLS = { infantry: 'Bộ binh', archer: 'Cung', cavalry: 'Kỵ', mage: 'Phép', boss: 'Trùm' };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const costHtml = (c, mult = 1) => Object.keys(c).filter(r => c[r]).map(r => {
    const v = c[r] * mult, ok = (G.s.res[r] || 0) >= v;
    return `<span class="${ok ? '' : 'no'}">${RI[r]} ${fmt(v)}</span>`;
  }).join('');
  const resHtml = c => Object.keys(c || {}).filter(r => c[r] && RI[r]).map(r => `<span>${RI[r]} ${fmt(c[r])}</span>`).join(' ');
  const snd = n => window.Snd && Snd.play(n);
  const TI = (id, st = '') => { const u = D.troops[id]; return `<img src="${IMG(u.img)}" style="${u.css ? 'filter:' + u.css + ';' : ''}${st}">`; };
  const tierOf = id => (D.troops[id] && D.troops[id].tier) || 1;
  const tierTag = id => tierOf(id) > 1 ? `<span class="ttag t${tierOf(id)}">T${tierOf(id)}</span>` : '';

  // hàng tab chuẩn: biểu tượng trên, nhãn ngắn dưới, chấm đỏ ở góc
  const tabRow = (list, cur, attr) => `<div class="tabs">${list.map(([k, ic, n, dot]) => `<button class="tab ${cur === k ? 'on' : ''}" data-${attr}="${k}"><span class="ti">${ic}</span>${n}${dot ? `<span class="pill">${dot}</span>` : ''}</button>`).join('')}</div>`;
  const fmtK = n => n >= 1e4 ? fmt(n) : String(n);
  const fmtN = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : String(n);
  const UI = window.UI = {
    tabRow, IMG, esc, resHtml, snd,
    mode: 'city', cur: null, dragging: false, tutHidden: {},

    init() {
      $('#nav').innerHTML = `<button class="icbtn" id="btn-chores" title="Nhiệm vụ phụ & Việc vặt (V)">📋<span class="dot hidden" id="chdot"></span></button><button class="icbtn" id="btn-ach" title="Thành tựu">🏆</button><button class="icbtn" id="btn-reports" title="Báo cáo">📜<span class="dot hidden" id="unread"></span></button><button class="icbtn hidden" id="btn-ev" title="Sự kiện (E)">📅<span class="dot hidden" id="evdot"></span></button><button class="icbtn" id="btn-bag" title="Túi đồ & Cửa hàng (B)">🎒<span class="dot hidden" id="bagdot"></span></button>
        <button class="navbtn" id="btn-world"><span>🗺️</span>Bản đồ</button>`;
      $('#btn-world').onclick = () => { snd('click'); if (UI.mode === 'city') Scenes.go('World'); else Scenes.go('City'); };
      $('#btn-reports').onclick = () => { snd('click'); UI.openReports(); };
      $('#btn-ach').onclick = () => { snd('click'); UI.openAch(); };
      $('#btn-chores').onclick = () => { snd('click'); UI.openChores(); };
      $('#btn-bag').onclick = () => { snd('click'); UI.openBag(); };
      $('#btn-ev').onclick = () => { snd('click'); UI.openEvents(); };
      G.on('vipUp', (a, b) => { snd('victory'); UI.toast(`👑 Lên <b>VIP ${b}</b>! Mở quà VIP trong hồ sơ.`); UI.refresh(); });
      G.on('harvestAll', (got, n) => { snd('coin'); UI.toast(`🌾 Thu ${n} công trình: ${resHtml(got)}`); for (const r in got) UI.bump(r, got[r]); UI.refresh(); if (Scenes.city) Scenes.city.updBubbles(); });
      G.on('quickUp', st => { if (!st.length) return UI.toast(G.s.queue.length >= F.builders() ? `Cả ${F.builders()} thợ xây đang bận` : 'Không có công trình nào đủ điều kiện/tài nguyên để nâng', true);
        snd('build'); UI.toast(`⚡ Bắt đầu nâng: ${st.map(x => `${D.buildings[x.id].name} → ${x.to}`).join(', ')}`); UI.refresh(); });
      G.on('bag', (id, n) => { UI._bagNew = true; });
      G.on('used', (id, got) => { const c = D.consumables[id]; snd(c.kind === 'chest' ? 'coin' : 'levelup');
        UI.toast(c.kind === 'chest' ? `🎁 Mở ${c.name}: ${resHtml(got)}${got.item ? ' + trang bị ' + esc(got.item.name) : ''}${got.bag ? ' + ' + got.bag.map(b => D.consumables[b].name).join(', ') : ''}`
          : c.kind === 'stam' ? `⚡ +${c.v} thể lực săn quái` : c.kind === 'speedup' ? `⏳ ${c.name}: đã rút ngắn công việc` : `✨ ${c.name} đã kích hoạt — ${c.desc.replace(/ trong .*$/, '')}`); UI.refresh(); });
      G.on('chore', (c, got, it) => { snd('coin'); UI.toast(`📋 Xong việc "${esc(c.text)}" — ${resHtml(got)}${it ? ' + 🎁' : ''}`); });
      G.on('ach', (a, off) => { if (!off) { snd('quest'); UI.toast(`🏆 Thành tựu: <b>${a.name}</b> — nhận 🪙 ${fmt(a.gold)}`); } });
      $('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') UI.close(); });
      document.addEventListener('pointerup', () => { UI.dragging = false; });
      G.on('toast', m => UI.toast(m));
      G.on('built', (q, off) => { if (!off) { snd('complete'); UI.toast(`🏗️ ${D.buildings[q.id].name} đã lên cấp ${q.to}!`); } UI.soft();
        if (q.to === 1 && !off && UI.cur && UI.cur.bid === q.id && ['tavern', 'barracks', 'market', 'forge'].includes(q.id)) UI.openBuilding(q.id);   // vừa xây xong: chuyển thẳng sang tab dùng được
        const ti = q.id === 'barracks' ? D.troopTier.unlock.indexOf(q.to) : -1; if (ti > 0) setTimeout(() => UI.tierUp(ti + 1), off ? 400 : 900); });
      G.on('trained', (t, off) => { if (!off) { snd('train'); UI.toast(`⚔️ ${t.n} ${D.troops[t.id].name} đã sẵn sàng!`); } UI.soft(); });
      G.on('castleUp', (c, off) => {
        if (off) return;
        if (c.newLook) return setTimeout(() => UI.lookUp(c), 600);
        UI.toast(`🏰 Quà Lâu Đài cấp ${c.to}: ${resHtml(c.got)}${c.it ? ' + 🎁 ' + esc(c.it.name) : ''}`);
      });
      G.on('researched', (q, off) => { if (!off) { snd('levelup'); UI.toast(`📜 Nghiên cứu xong: ${D.research[q.id].name} cấp ${q.to}`); } UI.soft(); });
      G.on('item', it => { snd('levelup'); UI.toast(`🎁 Nhận trang bị <b style="color:${UI.rarColor(it.rar)}">${esc(it.name)}</b> (${D.gear.rarities.find(r => r.id === it.rar).name})`); });
      G.on('hero', h => { if (!h) return UI.soft(); snd('levelup'); UI.toast(`✨ ${D.heroes[h].name} gia nhập Emberhold!`); UI.soft(); });
      G.on('levelup', (h, lv) => { snd('levelup'); UI.toast(`⭐ ${D.heroes[h].name} lên cấp ${lv}!`); });
      G.on('questReady', () => { snd('quest'); UI.renderQuest(); });
      G.on('quest', (q, got) => { snd('coin'); UI.toast(`📜 Hoàn thành "${q.title}" — nhận ${UI.gotHtml(got) || 'phần thưởng'}`); UI.renderQuest(); UI.soft();
        const nx = G.questDef(); if (nx && nx.chapter === 2 && !q.chapter) setTimeout(() => UI.chapterIntro(), 900); });
      G.on('home', (m, got, ups, off) => {
        if (off) return;
        const txt = resHtml(got);
        UI.toast(`🏠 Đoàn quân từ ${m.name} đã về thành${txt ? ' — mang về ' + txt : ''}`);
        if (txt) snd('coin');
      });
      G.on('raidWarn', r => { snd('march'); UI.toast(`⚠️ <b>${r.name}</b> (cấp ${r.level}) đang tiến về Emberhold! Giữ quân trong thành để phòng thủ.`, false); });
      G.on('raidLost', r => { snd('defeat'); UI.toast(`🔥 Emberhold không có quân phòng thủ! Bị cướp ${resHtml(r.loot)}`, true); });
      G.on('march', m => { if (m.phase === 'gather') UI.toast(m.kind === 'ruin' ? `🏛️ Quân bắt đầu thám hiểm ${m.name}` : `⛏️ Quân bắt đầu thu thập tại ${m.name}`); });
      document.addEventListener('keydown', e => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        if (e.key === 'Escape' && UI.isOpen()) UI.close();
        if (UI.mode === 'battle' || UI.isOpen()) return;
        const k = e.key.toLowerCase();
        if (k === 'm') { Scenes.go(UI.mode === 'world' ? 'City' : 'World'); }
        else if (k === 'q') { UI.goQuest(); }
        else if (k === 'r') { UI.openReports(); }
        else if (k === 'a') { UI.openAch(); }
        else if (k === 'v') { UI.openChores(); }
        else if (k === 'b') { UI.openBag(); }
        else if (k === 'e') { UI.openEvents(); }
        else if (k === ' ' && G.s.questClaim) { e.preventDefault(); G.claimQuest(); }
      });
      setInterval(() => UI.refresh(), 250);
      // số tài nguyên chạy dần tới giá trị thật
      UI._shown = {};
      const anim = () => {
        if (G.s) for (const r of ['food', 'wood', 'gold']) {
          const e = document.querySelector('#res-' + r + ' b'); if (!e) continue;
          const tg = G.s.res[r]; let cur = UI._shown[r] ?? tg;
          cur += (tg - cur) * 0.16; if (Math.abs(tg - cur) < 1) cur = tg;
          UI._shown[r] = cur; const t = fmt(cur); if (e.textContent !== t) e.textContent = t;
        }
        requestAnimationFrame(anim);
      };
      requestAnimationFrame(anim);
      G.on('harvest', () => { if (!G.s.tipHarvest) { G.s.tipHarvest = 1; } });
      G.on('gain', (got) => { for (const r in got) UI.bump(r, got[r]); });
      setInterval(() => UI.soft(), 1000);
    },

    show(mode) {
      UI.mode = mode; if (mode !== 'battle' && UI._tq && UI._tq.length) { const q = UI._tq.slice(-4); UI._tq = []; q.forEach((t, i) => setTimeout(() => UI.toast(t), 500 + i * 900)); }
      $('#ui').classList.remove('hidden');
      const battle = mode === 'battle';
      ['#hud', '#quest', '#status', '#nav'].forEach(s => $(s).classList.toggle('hidden', battle));
      $('#bhud').classList.toggle('hidden', !battle);
      $('#toasts').style.top = battle ? 'auto' : ''; $('#toasts').style.bottom = battle ? '24px' : '';
      const w = $('#btn-world');
      if (w) w.innerHTML = mode === 'world' ? '<span>🏰</span>Về thành' : '<span>🗺️</span>Bản đồ';
      UI.renderQuest(); UI.refresh();
    },

    bump(r, v) {
      const e = document.getElementById('res-' + r); if (!e || !v) return;
      e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump');
      const f = document.createElement('div'); f.className = 'plus'; f.textContent = '+' + fmt(v);
      const rc = e.getBoundingClientRect(); f.style.left = rc.left + rc.width / 2 + 'px'; f.style.top = rc.bottom + 'px';
      document.body.appendChild(f); setTimeout(() => f.remove(), 1100);
    },
    flyRes(r, v, sx, sy) {
      const e = document.getElementById('res-' + r); if (!e) return;
      const rc = e.getBoundingClientRect(), tx = rc.left + 16, ty = rc.top + rc.height / 2;
      const n = Math.min(8, 3 + Math.floor(Math.log10(Math.max(10, v))));
      for (let i = 0; i < n; i++) {
        const d = document.createElement('div'); d.className = 'fly'; d.textContent = RI[r];
        const ox = (Math.random() - 0.5) * 70, oy = (Math.random() - 0.5) * 50;
        d.style.left = sx + 'px'; d.style.top = sy + 'px';
        document.body.appendChild(d);
        d.animate([
          { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
          { transform: `translate(calc(-50% + ${ox}px), calc(-50% + ${oy}px)) scale(1.25)`, opacity: 1, offset: 0.3 },
          { transform: `translate(calc(-50% + ${tx - sx}px), calc(-50% + ${ty - sy}px)) scale(.7)`, opacity: 0.9 },
        ], { duration: 750 + i * 60, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).onfinish = () => { d.remove(); if (i === n - 1) UI.bump(r, v); };
      }
    },
    toast(html, err) {
      // đang xem trận: gom thông báo lại, về thành/bản đồ mới hiện để không che quân
      if (UI.mode === 'battle' && !err) { (UI._tq = UI._tq || []).push(html); return; }
      const d = document.createElement('div');
      d.className = 'toast' + (err ? ' err' : ''); d.innerHTML = html;
      $('#toasts').appendChild(d);
      while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
      setTimeout(() => d.remove(), 3300);
      if (err) snd('error');
    },

    // ---------- HUD ----------
    refresh() {
      if (!G.s) return;
      const s = G.s, cap = F.cap();
      if (!$('#btn-mute')) {
        $('#hud').innerHTML = `<div id="me-chip"></div>` + ['food', 'wood', 'gold'].map(r =>
          `<div class="res" id="res-${r}"><span class="ic">${RI[r]}</span><b></b><small></small></div>`).join('') + `<div class="res gem" id="res-gem" title="Kim cương"><span class="ic">💎</span><b></b></div>` +
          `<div id="power"></div><button class="icbtn" id="btn-mute" title="Âm thanh"></button><button class="icbtn" id="btn-menu" title="Tùy chọn">⚙️</button>`;
        $('#btn-mute').onclick = () => { G.s.muted = !G.s.muted; Snd.mute(G.s.muted); G.save(); UI.refresh(); };
        $('#btn-menu').onclick = () => { snd('click'); UI.openMenu(); };
      }
      for (const r of ['food', 'wood', 'gold']) {
        const e = $('#res-' + r);
        e.classList.toggle('full', s.res[r] >= cap);
        e.title = `${D.resources[r].name}: +${fmt(F.rate(r))}/phút · kho chứa ${fmt(cap)}`;
        e.querySelector('small').textContent = '/' + fmt(cap);
      }
      $('#power').textContent = '⚔️ ' + fmt(F.power());
      $('#res-gem b').textContent = fmt(s.gems || 0);
      const mc = $('#me-chip'), mh = UI.avaHtml(36) + `<div class="nm"><b>${esc(UI.myName())}</b><small>${(D.badges.find(b => b.id === G.profile().badge) || {}).icon || ''} VIP ${F.vipLv()}</small></div>`;
      if (mc._h !== mh) { mc._h = mh; mc.innerHTML = mh; mc.onclick = () => { snd('click'); UI.openProfile(); }; }
      $('#res-gem').onclick = () => { snd('click'); StoreUI.open('gem'); };
      UI.renderBuffs(); UI.renderQuickBar();
      const evb = $('#btn-ev'); if (evb) { evb.classList.toggle('hidden', !(s.ev && s.ev.daily)); const n = G.eventsReady(), ed = $('#evdot'); ed.textContent = n; ed.classList.toggle('hidden', !n); }
      const bd = $('#bagdot'); if (bd) { const n = Object.values(s.bag || {}).reduce((a, b) => a + b, 0); bd.textContent = n; bd.classList.toggle('hidden', !UI._bagNew || !n); }
      $('#btn-mute').textContent = s.muted ? '🔇' : '🔊';
      const chd = $('#chdot'), nr = G.choresReady() + G.sideReady(); if (chd) { chd.textContent = nr; chd.classList.toggle('hidden', !nr); }
      const chb = $('#btn-chores'); if (chb) chb.classList.toggle('hidden', !(G.s.chores && G.s.chores.length) && (G.s.b.castle || 1) < 2);
      const ur = $('#unread'); if (ur) { const n = s.unread + G.mailNew(); ur.textContent = n; ur.classList.toggle('hidden', !n); }
      if (window.LiveUI) LiveUI.hud();
      UI.renderStatus();
      let rb = document.getElementById('raidbar');
      if (s.raid && s.raid.at && UI.mode !== 'battle') {
        if (!rb) { rb = document.createElement('div'); rb.id = 'raidbar'; document.getElementById('ui').appendChild(rb); }
        const home = Object.values(s.troops).reduce((a, b) => a + b, 0);
        const sc = G.lv('watch') ? ' · 🗼 trinh sát: ' + Object.entries(D.camps[s.raid.level - 1].army).map(([k, n]) => `${fmt(n)} ${D.enemies[k].name}`).join(', ') : '';
        rb.innerHTML = `⚠️ Đột kích <b>${fmtT((s.raid.at - G.now()) / 1000)}</b> · 🛡️ ${fmt(home)}`; rb.title = `${s.raid.name}${sc.replace(/<[^>]+>/g, '')}`;
      } else if (rb) rb.remove(); { UI._qc = G.s.questClaim; UI.renderQuest(); }
      UI.updateTut();
    },

    renderQuest() {
      const q = G.questDef(), el = $('#quest');
      if (!q) {
        const w = (G.s.trialWave || 0) + 1, html = `<div class="qh">Hậu kết</div><div class="qt">Thử Thách Tro Tàn · Đợt ${w}</div><div class="qd">${G.s.won ? `Kỷ lục: đợt ${G.s.stats.bestWave || 0}. Mỗi đợt thắng rơi trang bị cấp 10.` : 'Hạ Hắc Long để mở thử thách.'}</div>
          ${G.s.won ? '<div class="qr"><button class="btn sm" id="btn-qgo">Đi ➜</button></div>' : ''}`;
        el.classList.remove('ready'); if (html === UI._qh) return; UI._qh = html; el.innerHTML = html;
        const gq = $('#btn-qgo'); if (gq) gq.onclick = () => { snd('click'); UI.goQuest(); };
        return;
      }
      const [a, b] = G.questProgress(q), ready = G.s.questClaim;
      el.classList.toggle('ready', ready);
      const ch2 = q.chapter === 2, c1 = D.quests.filter(x => !x.chapter).length;
      const html = `<div class="qh">${ch2 ? `Chương 2 · ${G.s.quest + 1 - c1}/${D.quests.length - c1}` : `Chương 1 · ${G.s.quest + 1}/${c1}`}</div>
        <div class="qt">${esc(q.title)}</div><div class="qd">${esc(q.text)}</div>
        <div class="qp"><i style="width:${Math.round(a / b * 100)}%"></i></div>
        <div class="qr">${ready ? `<button class="btn sm green pulse" id="btn-claim">Nhận thưởng</button>` : `<button class="btn sm" id="btn-qgo">Đi ➜</button><span>${a}/${b}</span>`}<span>${resHtml(q.reward)}${(q.reward.bag || []).map(x => UI.itemImg(x, 18)).join('')}</span></div>`;
      if (html === UI._qh) return; UI._qh = html; el.innerHTML = html;
      const c = $('#btn-claim'); if (c) c.onclick = () => { G.claimQuest(); };
      const gq = $('#btn-qgo'); if (gq) gq.onclick = () => { snd('click'); UI.goQuest(); };
    },

    renderStatus() {
      const s = G.s, t = G.now(), rows = []; let idle = 0;
      for (let i = 0; i < F.builders(); i++) {
        const q = s.queue[i];
        if (q) {
          const rem = (q.end - t) / 1000, p = (t - q.start) / (q.end - q.start), free = F.speedCost(rem) === 0;
          const bi = q.id === 'castle' ? F.look(q.to).img : D.buildings[q.id].img;
          rows.push(`<div class="job ${free ? 'free' : ''}" title="${D.buildings[q.id].name} → cấp ${q.to}"><img class="jimg" src="${IMG(bi)}"><div class="jt"><div><b class="jlv">${q.to}</b> ${fmtT(rem)}</div><div class="jb"><i style="width:${p * 100}%"></i></div></div>
            ${free ? `<button class="btn sm green" data-sb="${q.id}">Miễn phí</button>` : `<button class="btn sm ghost gemb" data-gb="${q.id}" title="Xong ngay bằng kim cương">💎${F.gemCost(rem)}</button>`}</div>`);
        } else idle++;
      }
      if (idle) rows.push(`<div class="job idle" title="${idle} thợ xây đang rảnh — bấm để nâng nhanh" data-idle="1"><span class="ji">🔨</span>💤<b>×${idle}</b></div>`);
      if (s.train) {
        const q = s.train, rem = (q.end - t) / 1000, p = (t - q.start) / (q.end - q.start), free = F.speedCost(rem) === 0;
        rows.push(`<div class="job ${free ? 'free' : ''}" title="${q.n} ${D.troops[q.id].name}"><img class="jimg" src="${IMG(D.troops[q.id].img)}"><div class="jt"><div><b class="jlv">×${fmt(q.n)}</b> ${fmtT(rem)}</div><div class="jb"><i style="width:${p * 100}%"></i></div></div>
          ${free ? `<button class="btn sm green" data-st="1">Miễn phí</button>` : ''}</div>`);
      }
      if (s.rq) {
        const q = s.rq, rem = (q.end - t) / 1000, p = (t - q.start) / (q.end - q.start), free = F.speedCost(rem) === 0;
        rows.push(`<div class="job ${free ? 'free' : ''}" title="${D.research[q.id].name}"><span class="ji">${D.research[q.id].icon}</span><div class="jt"><div><b class="jlv">${q.to}</b> ${fmtT(rem)}</div><div class="jb"><i style="width:${p * 100}%"></i></div></div>
          ${free ? `<button class="btn sm green" data-sr="1">Miễn phí</button>` : ''}</div>`);
      }
      for (const m of s.marches) {
        const lbl = m.phase === 'go' ? `⚔ ${fmtT((m.arrive - t) / 1000)}` : m.phase === 'gather' ? `⛏️ ${fmtT((m.gatherEnd - t) / 1000)}` : m.phase === 'rally' ? `🚩 ${fmtT((m.rallyEnd - t) / 1000)}` : m.phase === 'engage' ? '⚔️ Chạm trán' : m.phase === 'camp' ? `⛺ ${fmtT((m.holdUntil - t) / 1000)}` : `↩ ${fmtT((m.home - t) / 1000)}`;
        rows.push(`<div class="job" data-mm="${m.id}" title="${esc(m.name)}"><img class="jimg" src="${IMG(m.hero ? D.heroes[m.hero].img : 'u_cavalry')}"><div class="jt"><div>${lbl}</div></div></div>`);
      }
      const html = rows.join('');
      if (html !== UI._st) {
        UI._st = html; $('#status').innerHTML = html;
        $('#status').querySelectorAll('[data-sb]').forEach(b => b.onclick = () => { const r = G.speedBuild(b.dataset.sb); if (r.ok) snd('complete'); });
        $('#status').querySelectorAll('[data-idle]').forEach(b => b.onclick = () => { snd('click'); if (G.s.quest >= 2) G.quickUpgrade(); });
        $('#status').querySelectorAll('[data-st]').forEach(b => b.onclick = () => { G.speedTrain(); });
        $('#status').querySelectorAll('[data-gb]').forEach(b => b.onclick = () => { const r = G.gemSpeed('build', b.dataset.gb); if (r.ok) snd('complete'); else UI.toast(r.msg || 'Không thể', true); });
        $('#status').querySelectorAll('[data-mm]').forEach(b => b.onclick = () => UI.openMarchMenu(b.dataset.mm));
        $('#status').querySelectorAll('[data-sr]').forEach(b => b.onclick = () => { G.speedResearch(); });
      }
    },

    // ---------- modal ----------
    open(render, opts = {}) {
      UI.cur = { render, live: opts.live !== false };
      $('#modal').classList.remove('hidden');
      UI.rerender();
      const c = UI.cur; queueMicrotask(() => { if (UI.cur === c) UI.rerender(); });   // gắn sự kiện ngay khi caller vừa đặt bind
    },
    rerender() {
      if (!UI.cur) return;
      const box = $('#modal'), html = UI.cur.render();
      let p = box.querySelector('.panel');
      if (p && p._html === html && p._bind === UI.cur.bind) return;   // không đổi gì → không đụng DOM
      if (!p) {                                      // lần đầu: tạo khung (có hiệu ứng bật lên)
        box.innerHTML = '<div class="panel"></div>'; p = box.querySelector('.panel');
        p.innerHTML = html;
      } else {                                       // các lần sau: vá tại chỗ, giữ khung, ảnh, cuộn
        const tmp = document.createElement('div'); tmp.innerHTML = html;
        UI.morph(p, tmp);
      }
      p._html = html;
      if (!p.querySelector(':scope > button.x')) { const x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.onclick = () => { snd('click'); UI.close(); }; p.appendChild(x); }
      if (UI.cur.bind) UI.cur.bind(p); p._bind = UI.cur.bind;
      p.querySelectorAll('input[type=range]').forEach(r => { if (!r._dg) { r._dg = 1; r.addEventListener('pointerdown', () => { UI.dragging = true; }); } });
    },
    // vá DOM tối giản: chỉ đổi node/thuộc tính/chữ thực sự khác
    morph(a, b) {
      // nút ✕ của bảng đứng ngoài việc vá: không bao giờ bị gỡ giữa lúc người chơi đang bấm
      const xb = a.classList && a.classList.contains('panel') ? a.querySelector(':scope > button.x') : null, an = Array.from(a.childNodes).filter(n => n !== xb), bn = Array.from(b.childNodes);
      for (let i = 0; i < bn.length; i++) {
        const x = an[i], y = bn[i];
        if (!x) { a.insertBefore(y.cloneNode(true), xb); continue; }
        if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { a.replaceChild(y.cloneNode(true), x); continue; }
        if (x.nodeType === 3) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
        if (x.nodeType !== 1) continue;
        if (x.dataset.keep && x.dataset.keep === y.dataset.keep) continue;   // khối tự điều khiển (sân khấu viễn chinh)
        if (x.tagName === 'CANVAS') { if (x.dataset.rig !== y.dataset.rig || x.dataset.fx !== y.dataset.fx || x.className !== y.className) a.replaceChild(y.cloneNode(true), x); continue; }   // canvas tự vẽ: không đụng kích thước
        for (const at of Array.from(x.attributes)) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
        for (const at of Array.from(y.attributes)) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
        if (x.tagName === 'INPUT') { if (document.activeElement !== x && x.value !== y.getAttribute('value')) x.value = y.getAttribute('value') || ''; continue; }
        UI.morph(x, y);
      }
      for (let i = an.length - 1; i >= bn.length; i--) a.removeChild(an[i]);
    },
    soft() { if (G.s) UI.renderQuest(); if (UI.cur && UI.cur.live && !UI.dragging) UI.rerender(); },
    close() { UI.cur = null; UI._bindAgain = 0; $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; if (window.Scenes) Scenes.onPanelClose(); },
    isOpen() { return !!UI.cur; },

    // ---------- công trình ----------
    openBuilding(bid, tab, extra) {
      snd('click');
      const st = Object.assign({ tab: tab || (bid === 'barracks' && G.s.b.barracks ? 'train' : bid === 'tavern' && G.s.b.tavern ? 'heroes' : bid === 'market' && G.s.b.market ? 'trade' : bid === 'forge' && G.s.b.forge ? 'fuse' : 'up'), troop: 'infantry', n: 0, hero: 'aldric', from: 'wood', to: 'food', amt: 0 }, extra || {});
      UI.open(() => UI.buildingHtml(bid, st));
      UI.cur.bind = p => UI.bindBuilding(p, bid, st); UI.cur.bid = bid;
      UI.rerender();
    },
    effectLine(bid, L, to) {
      const b = D.buildings[bid], e = b.effect;
      const nx = to <= b.max, mm = l => Math.min(3, 1 + Math.floor(l / 4)) + (l >= 20 ? 1 : 0) + (l >= 30 ? 1 : 0);
      if (e.type === 'prod') return `<span>Sản lượng</span><span>${RI[e.res]} ${fmt(F.prodOf(bid, L))}/phút${nx ? ` → <b>${fmt(F.prodOf(bid, to))}/phút</b>` : ''}</span>`;
      if (e.type === 'march') return `<span>Sức chứa hành quân</span><span>${e.base + e.per * L}${nx ? ` → <b>${e.base + e.per * to}</b>` : ''}</span><span>Cấp công trình tối đa</span><span>${L}${nx ? ` → <b>${to}</b>` : ''}</span><span>Số đoàn quân</span><span>${mm(L)}${nx && mm(to) > mm(L) ? ` → <b>${mm(to)}</b>` : ''}</span>`;
      if (e.type === 'train') {
        const un = Object.values(D.troops).find(u => u.unlock === to);
        return `<span>Mỗi lượt luyện</span><span>${L ? e.batchBase + e.batchPer * L : 0}${nx ? ` → <b>${e.batchBase + e.batchPer * to}</b>` : ''}</span><span>Tốc độ luyện</span><span>+${Math.round(e.speedPer * Math.max(0, L - 1) * 100)}%${nx ? ` → <b>+${Math.round(e.speedPer * (to - 1) * 100)}%</b>` : ''}</span>${un && nx ? `<span>Mở khóa</span><span><b>${un.name}</b></span>` : ''}`;
      }
      if (e.type === 'heroCap') {
        const un = Object.values(D.heroes).find(h => h.unlock === to);
        return `<span>Cấp anh hùng tối đa</span><span>${L}${nx ? ` → <b>${to}</b>` : ''}</span>${un && nx ? `<span>Mở khóa</span><span><b>${un.name}</b></span>` : ''}`;
      }
      const pc = v => Math.round(v * 100);
      if (e.type === 'trade') return `<span>Tỉ giá</span><span>${L ? pc(Math.min(1, e.base + e.per * (L - 1))) : 0}%${nx ? ` → <b>${pc(Math.min(1, e.base + e.per * (to - 1)))}%</b>` : ''}</span>`;
      const ef = l => F.eff(bid, l), capN = v => v >= e.cap - 1e-9 ? ' <span class="tag">trần</span>' : '';
      if (e.type === 'heal') return `<span>Thương binh cứu về</span><span>${pc(D.combat.woundedReturn + ef(L))}%${nx ? ` → <b>${pc(D.combat.woundedReturn + ef(to))}%</b>` : ''}${capN(ef(to))}</span>`;
      if (e.type === 'watch') return `<span>Báo đột kích trước</span><span>${D.raid.warnSec + ef(L)}s${nx ? ` → <b>${D.raid.warnSec + ef(to)}s</b>` : ''}${capN(ef(to))}</span><span>Trinh sát</span><span>${L ? 'Thấy quân số địch khi đột kích' : 'Cần cấp 1'}</span>`;
      if (e.type === 'forge') return `<span>Giảm phí rèn</span><span>${pc(ef(Math.max(0, L - 1)))}%${nx ? ` → <b>${pc(ef(to - 1))}%</b>` : ''}${capN(ef(to - 1))}</span>`;
      if (e.type === 'wall') return `<span>Phòng thủ khi bị đột kích</span><span>+${pc(ef(L))}%${nx ? ` → <b>+${pc(ef(to))}%</b>` : ''}${capN(ef(to))}</span>`;
      if (e.type === 'storage') return `<span>Sức chứa kho</span><span>${fmt(F.capAt(L))}${nx ? ` → <b>${fmt(F.capAt(to))}</b>` : ''}</span><span>🔐 Kho Ngầm</span><span>${fmt(F.vaultAt(L))}${nx ? ` → <b>${fmt(F.vaultAt(to))}</b>` : ''} <span style="color:var(--mute);font-size:12px">mỗi loại, không bị cướp khi đột kích</span></span>`;
      return '';
    },
    castleExtra(to) {
      const reqs = F.castleReqs(to), nl = D.castleLooks.find(x => x.min > (G.s.b.castle || 1));
      const rq = reqs.length ? `<div class="kv"><span>Điều kiện</span><span>${reqs.map(r => { const ok = (G.s.b[r.id] || 0) >= r.lv; return `<span style="color:${ok ? '#9fd88a' : '#ff9a7a'}">${ok ? '✓' : '✗'} ${D.buildings[r.id].name} ${r.lv}</span>`; }).join(' · ')}</span></div>` : '';
      return `${rq}<div class="kv"><span>Quà cấp ${to}</span><span class="cost">${resHtml(F.castleReward(to))}${to % D.castleReward.itemEvery === 0 ? ` + 🎁 trang bị ${to >= 20 ? 'Huyền thoại' : 'Sử thi'}` : ''}</span></div>
        ${nl ? `<div class="nextlook"><img src="${IMG(nl.img)}"><div><div class="sub" style="margin:0">Diện mạo kế tiếp ở cấp ${nl.min}</div><b style="color:#ffe08a">${nl.name}</b></div></div>` : ''}`;
    },
    upgradeHtml(bid) {
      const b = D.buildings[bid], i = G.upgradeInfo(bid), t = G.now();
      let act;
      if (i.inQ) {
        const rem = (i.inQ.end - t) / 1000, c = F.speedCost(rem), p = (t - i.inQ.start) / (i.inQ.end - i.inQ.start);
        act = `<div style="flex:1"><div class="sub" style="margin:0">Đang thi công cấp ${i.inQ.to} · còn ${fmtT(rem)}</div><div class="xp"><i style="width:${p * 100}%;background:linear-gradient(90deg,#f6a53a,#ffe08a)"></i></div></div>
          <button class="btn ${c ? 'blue' : 'green pulse'}" id="btn-speed">${c ? `Tăng tốc 🪙${fmt(c)}` : 'Hoàn thành miễn phí'}</button>`;
      } else if (i.max) act = `<div class="sub">Đã đạt cấp tối đa.</div>`;
      else act = `<button class="btn ${i.reason ? 'off' : ''}" id="btn-upgrade">${i.L ? 'Nâng cấp' : 'Xây dựng'}</button>${i.reason ? `<span class="warn">${i.reason}</span>` : ''}`;
      const im = bid === 'castle' ? F.look(Math.max(1, i.L)).img : b.img;
      return `<div class="row"><div class="art">${i.L || i.inQ ? `<img src="${IMG(im)}">` : `<img src="${IMG(im)}" style="opacity:.45;filter:grayscale(.6)">`}</div>
        <div style="flex:1;min-width:0"><div class="sub" style="font-size:14px;color:#e8dcc0">${b.desc}</div>
          <div class="kv">${UI.effectLine(bid, i.L, i.to)}</div>
          ${i.max || i.inQ ? '' : `<div class="kv"><span>Chi phí</span><span class="cost">${costHtml(i.cost)}</span><span>Thời gian</span><span>⏱ ${fmtT(i.time)}</span></div>`}
          ${bid === 'castle' && !i.max ? UI.castleExtra(i.to) : ''}
          <div class="actions">${act}</div></div></div>`;
    },
    buildingHtml(bid, st) {
      const b = D.buildings[bid], L = G.s.b[bid] || 0;
      const tabs = (bid === 'barracks' && L) ? [['train', 'Luyện quân'], ['up', 'Nâng cấp']] : (bid === 'tavern' && L) ? [['heroes', 'Anh hùng'], ['up', 'Nâng cấp']] : bid === 'castle' ? [['up', 'Nâng cấp'], ['research', 'Học Viện']] : (bid === 'market' && L) ? [['trade', 'Giao thương'], ['up', 'Nâng cấp']] : (bid === 'forge' && L) ? [['fuse', 'Rèn trang bị'], ['up', 'Nâng cấp']] : null;
      let body = '';
      if (!tabs || st.tab === 'up') body = UI.upgradeHtml(bid);
      else if (st.tab === 'train') body = UI.trainHtml(st);
      else if (st.tab === 'heroes') body = UI.heroesHtml(st);
      else if (st.tab === 'research') body = UI.researchHtml();
      else if (st.tab === 'trade') body = UI.tradeHtml(st);
      else if (st.tab === 'fuse') body = UI.fuseHtml();
      const tr = L ? G.tier(L) : null, nx = D.tiers.find(t => t.min > L);
      return `<h3>${b.name} ${L ? `<span class="tag">Cấp ${L}</span> <span class="tag tier t${D.tiers.indexOf(tr)}">Bậc ${tr.name}</span>` : '<span class="tag">Chưa xây</span>'}</h3>
        ${L && nx ? `<div class="sub">Lên cấp ${nx.min} để công trình đổi sang diện mạo Bậc ${nx.name}.</div>` : ''}
        ${tabs ? `<div class="tabs">${tabs.map(([k, n]) => `<button data-tab="${k}" class="${st.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>` : '<div style="height:8px"></div>'}
        ${body}`;
    },
    bindBuilding(p, bid, st) {
      p.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => { snd('click'); st.tab = t.dataset.tab; UI.rerender(); });
      const up = p.querySelector('#btn-upgrade');
      if (up) up.onclick = () => {
        const r = G.upgrade(bid);
        if (r.ok) { snd('build'); UI.rerender(); Scenes.city && Scenes.city.onUpgradeStart(bid); } else UI.toast(r.msg, true);
      };
      const sp = p.querySelector('#btn-speed');
      if (sp) sp.onclick = () => { const r = G.speedBuild(bid); if (!r.ok) UI.toast(r.msg, true); else UI.rerender(); };
      // luyện quân
      p.querySelectorAll('[data-troop]').forEach(c => c.onclick = () => { snd('click'); st.troop = c.dataset.troop; st.n = 0; UI.rerender(); });
      const rg = p.querySelector('#train-n');
      if (rg) rg.oninput = () => { st.n = +rg.value; const lab = p.querySelector('#train-lab'); UI.dragging = true; lab.innerHTML = UI.trainLabel(st); };
      const tb = p.querySelector('#btn-train');
      if (tb) tb.onclick = () => {
        const n = st.n || Math.min(G.maxAfford(st.troop), F.batch());
        const r = G.train(st.troop, n);
        if (r.ok) { snd('march'); st.n = 0; UI.rerender(); } else UI.toast(r.msg, true);
      };
      const ts = p.querySelector('#btn-tspeed');
      if (ts) ts.onclick = () => { const r = G.speedTrain(); if (!r.ok) UI.toast(r.msg, true); else UI.rerender(); };
      // chợ & lò rèn
      p.querySelectorAll('[data-from]').forEach(b => b.onclick = () => { st.from = b.dataset.from; st.amt = 0; UI.rerender(); });
      p.querySelectorAll('[data-to]').forEach(b => b.onclick = () => { st.to = b.dataset.to; UI.rerender(); });
      const ta = p.querySelector('#tr-amt');
      if (ta) ta.oninput = () => { st.amt = +ta.value; const k = st.to === 'gold' ? 0.3 : st.from === 'gold' ? 3 : 1; p.querySelector('#tr-n').textContent = fmt(st.amt); p.querySelector('#tr-got').textContent = `${RI[st.to]} ${fmt(Math.floor(st.amt * G.tradeRate() * k))}`; };
      const tb2 = p.querySelector('#btn-trade');
      if (tb2) tb2.onclick = () => { const r = G.trade(st.from, st.to, st.amt); if (r.ok) { snd('coin'); UI.toast(`🏪 Nhận ${RI[st.to]} ${fmt(r.got)}`); st.amt = 0; UI.rerender(); } else UI.toast(r.msg, true); };
      p.querySelectorAll('[data-fuse]').forEach(b => b.onclick = () => { const r = G.fuse(b.dataset.fuse); if (!r.ok) UI.toast(r.msg, true); else { snd('levelup'); UI.rerender(); } });
      // nghiên cứu
      p.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => { const r = G.research(b.dataset.rs); if (r.ok) { snd('build'); UI.rerender(); } else UI.toast(r.msg, true); });
      const rsp = p.querySelector('#btn-rspeed'); if (rsp) rsp.onclick = () => { const r = G.speedResearch(); if (!r.ok) UI.toast(r.msg, true); else UI.rerender(); };
      // anh hùng
      p.querySelectorAll('[data-hero]').forEach(c => c.onclick = () => { snd('click'); st.hero = c.dataset.hero; UI.rerender(); });
      { const su = p.querySelector('#star-up'); if (su) su.onclick = () => { const r = G.starUp(st.hero); if (!r.ok) UI.toast(r.msg, true); }; }
      p.querySelectorAll('[data-equip]').forEach(c => c.onclick = e => { if (e.target.dataset.salv) return; snd('click'); G.equip(st.hero, c.dataset.equip); UI.rerender(); });
      p.querySelectorAll('[data-unequip]').forEach(c => c.onclick = () => { if (!c.dataset.unequip) return; snd('click'); G.unequip(st.hero, c.dataset.unequip); UI.rerender(); });
      p.querySelectorAll('[data-salv]').forEach(b => b.onclick = e => { e.stopPropagation(); const g = G.salvage(b.dataset.salv); if (g) { snd('coin'); UI.toast(`Phân giải được 🪙 ${fmt(g)}`); } UI.rerender(); });
      const rc = p.querySelector('#btn-recruit');
      if (rc) rc.onclick = () => { const r = G.recruit(st.hero); if (!r.ok) UI.toast(r.msg, true); else UI.rerender(); };
    },

    tradeHtml(st) {
      const r = G.tradeRate(), have = Math.floor(G.s.res[st.from]);
      if (!st.amt || st.amt > have) st.amt = Math.floor(have / 2);
      const k = st.to === 'gold' ? 0.3 : st.from === 'gold' ? 3 : 1, got = Math.floor(st.amt * r * k);
      const pick = (name, cur) => ['food', 'wood', 'gold'].map(x => `<button class="btn sm ${cur === x ? '' : 'ghost'}" data-${name}="${x}">${RI[x]} ${D.resources[x].name}</button>`).join(' ');
      return `<div class="sub">Tỉ giá hiện tại ${Math.round(r * 100)}%. Vàng quý gấp 3 lần Lương thực/Gỗ.</div>
        <div class="kv"><span>Đưa ra</span><span>${pick('from', st.from)}</span><span>Nhận về</span><span>${pick('to', st.to)}</span></div>
        <div class="slider"><span style="font-size:22px">${RI[st.from]}</span><input id="tr-amt" type="range" min="0" max="${have}" step="10" value="${st.amt}"><span class="n" id="tr-n">${fmt(st.amt)}</span></div>
        <div class="actions"><button class="btn ${st.from === st.to || !st.amt ? 'off' : ''}" id="btn-trade">Đổi lấy <span id="tr-got">${RI[st.to]} ${fmt(got)}</span></button></div>`;
    },
    fuseHtml() {
      const rows = D.gear.rarities.slice(0, -1).map((r, i) => {
        const nx = D.gear.rarities[i + 1], n = G.fusable(r.id).length, c = G.fuseCost(r.id);
        return `<div class="rs"><span class="ri">⚒️</span><div class="rt"><b style="color:${r.color}">3 × ${r.name}</b> → <b style="color:${nx.color}">1 × ${nx.name}</b>
          <div class="sub" style="margin:2px 0">Có ${n} món ${r.name} chưa mặc · phí 🪙 ${fmt(c)}</div></div>
          <button class="btn sm ${n < 3 || G.s.res.gold < c ? 'off' : ''}" data-fuse="${r.id}">Rèn</button></div>`;
      }).join('');
      return `<div class="sub">Lò Rèn nung chảy 3 trang bị chưa mặc cùng độ hiếm, rèn ra 1 trang bị ngẫu nhiên độ hiếm cao hơn.</div><div class="list">${rows}</div>`;
    },
    researchHtml() {
      const s = G.s, t = G.now();
      let job = '';
      if (s.rq) {
        const q = s.rq, rem = (q.end - t) / 1000, c = F.speedCost(rem), p = (t - q.start) / (q.end - q.start);
        job = `<div class="job" style="margin-bottom:10px"><span class="ji">📜</span><div class="jt"><div>Đang nghiên cứu ${D.research[q.id].name} → cấp ${q.to} · ${fmtT(rem)}</div><div class="jb"><i style="width:${p * 100}%"></i></div></div>
          <button class="btn sm ${c ? 'blue' : 'green pulse'}" id="btn-rspeed">${c ? `🪙${fmt(c)}` : 'Miễn phí'}</button></div>`;
      }
      const rows = Object.entries(D.research).map(([id, r]) => {
        const i = G.researchInfo(id), lock = (s.b.castle || 1) < r.castle;
        const pips = `<span class="rlv">${i.L}/${r.max}</span><span class="rbar"><i style="width:${i.L / r.max * 100}%"></i></span>`;
        return `<div class="rs ${lock ? 'lock' : ''}"><span class="ri">${r.icon}</span><div class="rt"><b>${r.name}</b> <span class="pips">${pips}</span><div class="sub" style="margin:2px 0">${r.desc}</div>
          ${i.max ? '<span class="tag">Tối đa</span>' : lock ? `<span class="warn">🔒 Cần Lâu Đài cấp ${r.castle}</span>` : `<span class="cost" style="font-size:13px">${costHtml(i.cost)} <span style="color:var(--mute)">⏱ ${fmtT(i.time)}</span></span>`}</div>
          ${i.max || lock ? '' : `<button class="btn sm ${i.reason ? 'off' : ''}" data-rs="${id}">Nghiên cứu</button>`}</div>`;
      }).join('');
      return `<div class="sub">Học Viện của Lâu Đài: mỗi lần chỉ nghiên cứu một hạng mục. Hiệu quả áp ngay cho mọi trận và sản lượng.</div>${job}<div class="list">${rows}</div>`;
    },
    zoneBuildings(zid) {
      const z = D.cityZones.find(x => x.id === zid);
      return Object.keys(D.buildings).filter(id => { const p = D.buildings[id].pos; return p && p[0] >= z.x && p[0] <= z.x + z.w && p[1] >= z.y && p[1] <= z.y + z.h; });
    },
    openZone(zid) {
      const z = D.cityZones.find(x => x.id === zid);
      UI.open(() => {
        const s = G.s, ids = UI.zoneBuildings(zid);
        const rows = ids.map(id => { const b = D.buildings[id], L = s.b[id] || 0, i = G.upgradeInfo(id), q = s.queue.find(x => x.id === id);
          return `<div class="bitem"><div class="bic" data-open="${id}" style="cursor:pointer"><img src="${IMG(id === 'castle' ? F.look(Math.max(1, L)).img : b.img)}" style="width:46px;height:46px;object-fit:contain"></div>
            <div class="bt"><b>${b.name} <span class="tag">${L ? 'Cấp ' + L : 'Chưa xây'}</span></b><small>${q ? `🔨 Đang nâng lên ${q.to} · ${fmtT((q.end - G.now()) / 1000)}` : i.max ? 'Đã tối đa' : i.reason ? i.reason : `${costHtml(i.cost)} · ⏱ ${fmtT(i.time)}`}</small></div>
            ${q || i.max ? '' : `<button class="btn sm ${i.reason ? 'off' : ''}" data-zup="${id}">${L ? 'Nâng' : 'Xây'}</button>`}</div>`; }).join('');
        const tot = ids.reduce((a, id) => a + (s.b[id] || 0), 0);
        return `<h3>${z.icon} ${z.name}</h3><div class="sub">${ids.length} công trình · tổng cấp ${tot} · thợ rảnh ${F.builders() - s.queue.length}/${F.builders()}</div>
          <div class="actions" style="margin:6px 0"><button class="btn blue sm" id="zq-all">⚡ Nâng cả khu (cấp thấp trước)</button></div><div class="bag">${rows}</div>`;
      });
      UI.cur.bind = p => {
        p.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { UI.close(); UI.openBuilding(b.dataset.open); });
        p.querySelectorAll('[data-zup]').forEach(b => b.onclick = () => { const r = G.upgrade(b.dataset.zup); if (!r.ok) UI.toast(r.msg, true); else snd('build'); UI.rerender(); });
        p.querySelector('#zq-all').onclick = () => {
          const ids = UI.zoneBuildings(zid).sort((a, b) => (G.s.b[a] || 0) - (G.s.b[b] || 0)), st = [];
          for (const id of ids) { if (G.s.queue.length >= F.builders()) break; if (!G.upgradeInfo(id).reason) { G.upgrade(id); st.push(D.buildings[id].name); } }
          if (st.length) { snd('build'); UI.toast(`⚡ ${z.name}: nâng ${st.join(', ')}`); } else UI.toast(G.s.queue.length >= F.builders() ? 'Thợ xây đang bận hết' : 'Không công trình nào trong khu đủ điều kiện', true);
          UI.rerender();
        };
      };
    },
    // ---------- hồ sơ, VIP, nạp (v2.3) ----------
    myName() { return (window.Acct && Acct.display()) || 'Lãnh chúa'; },
    avaHtml(sz, p) {
      p = p || G.profile(); const f = D.frames.find(x => x.id === p.frame) || D.frames[0];
      return `<span class="ava" style="width:${sz}px;height:${sz}px;background:${f.css}"><img src="${IMG(p.avatar)}">${sz >= 36 ? `<span class="vipb">V${F.vipLv()}</span>` : ''}</span>`;
    },
    openProfile(tab) {
      const st = { tab: tab || 'me' };
      UI.open(() => {
        const s = G.s, p = G.profile(), V = D.vip, L = F.vipLv(), vs = G.vipState();
        const T = [['me', '👤', 'Hồ sơ'], ['power', '⚔️', 'Chiến lực'], ['vip', '👑', 'VIP']].concat(window.EC_STORE ? [] : [['topup', '💎', 'Nạp']]);
        const tabs = tabRow(T, st.tab, 'pt');
        let body = '';
        if (st.tab === 'me') {
          const bd = D.badges.find(b => b.id === p.badge) || D.badges[0];
          body = `<div style="display:flex;align-items:center;gap:14px;margin:6px 0 10px">${UI.avaHtml(92)}<div><div style="font-size:20px;font-weight:800;color:#ffe3a3">${esc(UI.myName())}</div>
              <div>${bd.icon} ${bd.name}</div><div class="sub" style="margin:2px 0">⚔️ ${fmt(F.power())} · 🏯 Lâu Đài ${s.b.castle} · 👑 VIP ${L}</div>
              ${window.Acct && Acct.current() ? '<button class="btn ghost sm" id="pf-logout">Đăng xuất</button>' : '<span class="tag">Đang chơi khách — đăng ký ở màn hình đầu để giữ tiến trình</span>'}</div></div>
            <div class="r2-h">Ảnh đại diện</div><div class="grid-pick">${D.avatars.map(a => `<button class="${p.avatar === a ? 'on' : ''}" data-av="${a}"><img src="${IMG(a)}"></button>`).join('')}</div>
            <div class="r2-h">Khung</div><div class="grid-pick">${D.frames.map(f => { const ok = G.unlocked('frame', f), buy = f.need && f.need.gems && !ok;
              return `<button class="${p.frame === f.id ? 'on' : ''} ${ok ? '' : 'lk'}" data-fr="${f.id}" title="${f.name}"><div class="fr-sw" style="background:${f.css}"></div>${ok ? f.name.replace('Khung ', '') : buy ? '💎' + f.need.gems : f.need.vip ? 'VIP ' + f.need.vip : f.need.own ? '🔒 ' + f.name.replace('Khung ', '') : '🏯 ' + f.need.castle}</button>`; }).join('')}</div>
            <div class="r2-h">Huy hiệu</div><div class="grid-pick">${D.badges.map(b => { const ok = G.unlocked('badge', b);
              return `<button class="${p.badge === b.id ? 'on' : ''} ${ok ? '' : 'lk'}" data-bd="${b.id}" title="${b.name}"><span class="bd-ic">${b.icon}</span>${b.name}</button>`; }).join('')}</div>`;
        } else if (st.tab === 'power') {
          const hid = Object.keys(s.heroes).sort((a, b) => s.heroes[b].lv - s.heroes[a].lv)[0], tb = G.powerTable(hid), pc = v => v ? `<span class="up">+${Math.round(v * 100)}%</span>` : '—';
          const icon = { infantry: 'u_infantry', archer: 'u_archer', cavalry: 'u_cavalry', mage: 'u_mage' };
          body = `<div class="sub">Phần trăm cộng thêm cho từng binh chủng khi ra trận${hid ? ` (anh hùng ${D.heroes[hid].name})` : ''}: nghiên cứu, VIP, vật phẩm buff đang chạy, trang bị.</div>
            <table class="ptab"><tr><th></th><th>⚔️ Công</th><th>🛡 Thủ</th><th>❤ Máu</th><th>Nguồn</th></tr>${Object.entries(tb).map(([c, v]) => `<tr><td><img src="${IMG(icon[c])}" style="width:30px;height:30px;object-fit:contain;vertical-align:middle"> ${D.troops[c].name}</td><td>${pc(v.atk)}</td><td>${pc(v.def)}</td><td>${pc(v.hp)}</td>
              <td style="font-size:11px">${Object.entries(v.src).filter(([k, x]) => Math.abs(x) > 0.0005).map(([k, x]) => `${{ research: '📜', seal: '🔖', pet: '🐾', vip: '👑', item: '🎒', gear: '🛡' }[k] || k}${Math.round(x * 100)}%`).join(' ')}</td></tr>`).join('')}</table>
            <div class="sub">Bậc quân còn cộng nội tại riêng (giáp, xuyên giáp, tuyệt kỹ T4).</div>`;
        } else if (st.tab === 'vip') {
          const nx = Math.min(V.max, L + 1), need = V.pts[nx] - vs.pts, freeLeft = G.vipFreeLeft();
          const perks = l => [`⚔️+${(V.perLevel.atk * l * 100).toFixed(1)}% công`, `🛡+${(V.perLevel.def * l * 100).toFixed(1)}% thủ`, `🏗️−${Math.round(V.perLevel.build * l * 100)}% thời gian xây`, `⏱ miễn phí tăng tốc ${Math.round((V.freeSpeedSecBase + V.freeSpeedSecPer * l) / 60)}p`]
            .concat(V.builderAt.filter(x => x <= l).length ? [`🔨 +${V.builderAt.filter(x => x <= l).length} thợ xây`] : []).concat(V.marchAt.filter(x => x <= l).length ? [`🚩 +${V.marchAt.filter(x => x <= l).length} đoàn quân`] : []);
          const daily = G.vipDailyGems();
          body = `<div class="vipcard"><div class="vipnum">VIP ${L}</div><div style="flex:1"><div class="jb" style="height:10px"><i style="width:${L >= V.max ? 100 : Math.min(100, (vs.pts - V.pts[L]) / (V.pts[nx] - V.pts[L]) * 100)}%"></i></div>
              <small>${fmt(vs.pts)} điểm${L < V.max ? ` · còn ${fmt(need)} tới VIP ${nx}` : ' · tối đa'}</small><br><small>Điểm miễn phí (điểm danh, nhiệm vụ ngày, sự kiện tuần, phụ tuyến) chỉ tới VIP ${V.freeMax} · còn ${fmt(freeLeft)}. Từ VIP ${V.freeMax + 1}: cần điểm nạp.</small></div></div>
            <div class="actions" style="margin:8px 0">${daily ? `<button class="btn sm ${vs.daily === G.dayKey() ? 'off' : 'green pulse'}" id="vip-daily">Nhận 💎${daily} hôm nay</button>` : `<span class="tag">VIP ${V.dailyGemsFrom}+ nhận kim cương mỗi ngày</span>`}</div>
            <div class="r2-h">Đặc quyền hiện tại</div><div class="traits">${L ? perks(L).map(x => `<span class="trait">${x}</span>`).join('') : '<span class="trait mute">Chưa có — điểm danh mỗi ngày để tích điểm VIP</span>'}</div>
            <div class="r2-h">Quà các cấp VIP</div><div class="vrow">${Array.from({ length: V.max }, (_, k) => k + 1).map(l => { const g = G.vipGift(l), got = vs.gift[l], ok = l <= L;
              return `<div class="vlv ${l === L ? 'cur' : ''} ${ok ? '' : 'lk'}"><b>VIP ${l}</b>${fmt(V.pts[l])} điểm${l > V.freeMax ? ' · nạp' : ''}<div>💎${g.gems} ${g.bag.map(x => UI.itemImg(x, 20)).join('')}</div>${ok ? (got ? '<span class="tag">✓</span>' : `<button class="btn sm green" data-vg="${l}">Nhận</button>`) : ''}</div>`; }).join('')}</div>`;
        } else {
          body = `<div class="demo">⚠️ Chế độ mô phỏng: game chạy trên trang tĩnh, chưa nối cổng thanh toán — bấm gói là nhận ngay, <b>không trừ tiền thật</b>.</div>
            <div class="packs">${D.topup.map(pk => { const first = !(s.paid || {})[pk.id];
              return `<button class="pack" data-tp="${pk.id}">${first ? '<span class="x2">×2 lần đầu</span>' : ''}<span class="gm">💎</span><b>${fmt(pk.gems)}${pk.bonus ? ` +${fmt(pk.bonus)}` : ''}</b><small>+${fmt(pk.vip)} điểm VIP</small><span class="btn sm blue" style="margin-top:5px">${pk.price}</span></button>`; }).join('')}</div>
            <div class="r2-h">Đổi kim cương</div><div class="bag">${D.gemShop.map(o => { const c = D.consumables[o.item];
              return `<div class="bitem"><div class="bic">${UI.itemImg(o.item)}</div><div class="bt"><b>${c.name}</b><small>${c.desc}</small></div><button class="btn sm ${s.gems < o.gems ? 'off' : 'blue'}" data-gs="${o.id}">💎 ${o.gems}</button></div>`; }).join('')}</div>`;
        }
        return `<h3>${UI.avaHtml(30)} ${esc(UI.myName())} <span class="tag">💎 ${fmt(s.gems || 0)}</span></h3>${tabs}${body}`;
      });
      UI.cur.bind = p => {
        p.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => { snd('click'); st.tab = b.dataset.pt; UI.rerender(); });
        p.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { G.setProfile('avatar', b.dataset.av); snd('click'); UI.refresh(); UI.rerender(); });
        p.querySelectorAll('[data-fr]').forEach(b => b.onclick = () => { const f = D.frames.find(x => x.id === b.dataset.fr);
          if (G.unlocked('frame', f)) G.setProfile('frame', f.id); else if (f.need.gems) { const r = G.buyFrame(f.id); if (!r.ok) UI.toast(r.msg || 'Chưa mở', true); else snd('coin'); } else UI.toast(`🔒 ${f.name}: cần ${f.need.vip ? 'VIP ' + f.need.vip : f.need.own ? 'có từ ' + f.need.own : 'Lâu Đài ' + f.need.castle}`, true);
          UI.refresh(); UI.rerender(); });
        p.querySelectorAll('[data-bd]').forEach(b => b.onclick = () => { if (!G.setProfile('badge', b.dataset.bd)) UI.toast('🔒 Chưa đạt huy hiệu này', true); UI.refresh(); UI.rerender(); });
        p.querySelectorAll('[data-vg]').forEach(b => b.onclick = () => { const r = G.claimVipGift(+b.dataset.vg); if (r.ok) { snd('coin'); UI.toast(`👑 Quà VIP: 💎${r.got.gems} + ${UI.gotHtml(r.got)}`); } UI.refresh(); UI.rerender(); });
        p.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { const r = G.topup(b.dataset.tp); if (r.ok) { snd('victory'); UI.toast(`💎 +${fmt(r.gems)} kim cương${r.first ? ' (×2 lần đầu)' : ''} · +${fmt(r.vip)} điểm VIP (mô phỏng)`); } UI.refresh(); UI.rerender(); });
        p.querySelectorAll('[data-gs]').forEach(b => b.onclick = () => { const r = G.buyGem(b.dataset.gs); if (!r.ok) UI.toast(r.msg, true); else snd('coin'); UI.refresh(); UI.rerender(); });
        const vd = p.querySelector('#vip-daily'); if (vd) vd.onclick = () => { const r = G.claimVipDaily(); if (r.ok) { snd('coin'); UI.toast(`💎 +${r.gems}`); } UI.refresh(); UI.rerender(); };
        const lo = p.querySelector('#pf-logout'); if (lo) lo.onclick = () => { Acct.logout(); location.reload(); };
      };
    },
    // ---------- thanh thao tác nhanh (thành) ----------
    renderQuickBar() {
      let el = $('#quickbar'); const show = UI.mode === 'city' && G.s && G.s.quest >= 2;
      if (!show) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.id = 'quickbar'; $('#ui').appendChild(el);
        el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; snd('click');
          if (b.id === 'qk-harv') { const r = G.harvestAll(); if (!r.n) UI.toast(r.full ? '📦 Kho đã đầy!' : 'Chưa có gì để thu', true); }
          if (b.id === 'qk-up') G.quickUpgrade();
          if (b.id === 'qk-auto') { G.setAuto(!G.s.autoBuild); UI.toast(G.s.autoBuild ? '🤖 Tự động xây: BẬT — thợ rảnh sẽ tự nâng theo thứ tự ưu tiên, kể cả khi bạn rời game' : '🤖 Tự động xây: TẮT'); }
          UI.refresh(); }); }
      const pend = G.prodIds().reduce((a, id) => a + (G.pendingOf(id) >= 1 && !G.s.queue.find(q => q.id === id) ? 1 : 0), 0), free = F.builders() - G.s.queue.length;
      const html = `<button id="qk-harv" class="${pend ? 'hot' : ''}"><span>🌾</span>Thu tất cả${pend ? `<i>${pend}</i>` : ''}</button>
        <button id="qk-up" class="${free > 0 ? 'hot' : ''}"><span>⚡</span>Nâng cấp nhanh${free > 0 ? `<i>${free}</i>` : ''}</button>
        <button id="qk-auto" class="${G.s.autoBuild ? 'on' : ''}"><span>🤖</span>Tự động ${G.s.autoBuild ? 'BẬT' : 'TẮT'}</button>`;
      if (el._h !== html) { el._h = html; el.innerHTML = html; }
    },
    // ---------- sự kiện ngày / tuần ----------
    gotHtml(got) { const p = [resHtml(got)]; if (got.tok) { const h = G.holInfo && G.holInfo(); p.push(`${h ? h.h.icon : '🎁'} +${got.tok}`); } if (got.medal) p.push(`🎖️ +${got.medal}`); if (got.frame) p.push('🖼️ ' + (D.frames.find(f => f.id === got.frame) || {}).name); if (got.perk === 'builder') p.push('🔨 +1 thợ xây'); if (got.bag && got.bag.length) { const c = {}; got.bag.forEach(b => { c[b] = (c[b] || 0) + 1; }); p.push(Object.keys(c).map(b => UI.itemImg(b, 22) + (c[b] > 1 ? '×' + c[b] : '')).join(' ')); } if (got.item) p.push('🎁 ' + esc(got.item.name)); if (got.vip) p.push(`👑 +${got.vip} VIP`); if (got.gems) p.push(`💎 ${got.gems}`); return p.filter(Boolean).join(' + '); },
    // thưởng dạng hình: ô vật phẩm + số lượng, dùng cho mọi sự kiện và gói
    rewIcons(spec, mult = 1, sz = 40) {
      const o = [], c = {}; if (spec.gems) o.push(`<span class="ric gem"><i style="font-size:${sz * .62}px">💎</i><b>${fmt(spec.gems)}</b></span>`);
      if (spec.medal) o.push(`<span class="ric med" title="Huân Chương"><img src="${IMG('i_medal')}" style="width:${sz}px;height:${sz}px"><b>${spec.medal}</b></span>`);
      (spec.bag || []).forEach(b => { c[b] = (c[b] || 0) + 1; }); for (const b in c) o.push(`<span class="ric" title="${esc(D.consumables[b].name)}">${UI.itemImg(b, sz)}<b>×${c[b]}</b></span>`);
      if (spec.gear) o.push(`<span class="ric epic"><i style="font-size:${sz * .62}px">🗡️</i><b>Sử thi</b></span>`); if (spec.frame) { const f = D.frames.find(x => x.id === spec.frame); o.push(`<span class="ric"><i class="fr-sw" style="width:${sz * .7}px;height:${sz * .7}px;background:${f.css}"></i><b>Khung</b></span>`); }
      if (spec.tok) { const h = G.holInfo(); if (h) o.push(`<span class="ric"><img src="${IMG(h.h.tok)}" style="width:${sz}px;height:${sz}px"><b>${spec.tok}</b></span>`); }
      if (spec.res) { const b = F.castleReward(G.s.b.castle || 1); let n = 0; for (const k in b) n += b[k]; o.push(`<span class="ric"><img src="${IMG('i_chest')}" style="width:${sz}px;height:${sz}px;object-fit:contain"><b>${fmt(Math.round(n * spec.res * mult / 10) * 10)}</b></span>`); }
      if (spec.xp) o.push(`<span class="ric sxp"><i style="font-size:${sz * .55}px">📖</i><b>+${spec.xp}</b></span>`); return `<span class="rics">${o.join('')}</span>`;
    },
    rewardChips(spec, mult = 1) {
      const base = F.castleReward(G.s.b.castle || 1), r = {}; for (const k in base) r[k] = Math.round(base[k] * spec.res * mult / 10) * 10;
      return `<span class="cost" style="font-size:12px">${resHtml(r)}</span>${(spec.bag || []).map(b => UI.itemImg(b, 24)).join('')}${spec.gear ? ' 🎁' : ''}`;
    },
    openEvents(tab) {
      UI.tipDone(tab === 'holiday' ? 'hol' : tab === 'nk' ? 'nk' : 'ev');
      const st = { tab: tab || (window.LiveUI && G.liveOn() ? 'hub' : G.loginReady() ? 'login' : 'daily') }; UI._evst = st;
      UI.open(() => {
        const s = G.s; if (!s.ev || !s.ev.daily) return '<h3>Sự kiện</h3><div class="sub">Mở sau khi hoàn thành 2 nhiệm vụ đầu.</div>';
        const E = D.events, nd = G.dailyInfo().filter(d => d.ready).length, wi = G.weekInfo();
        const nw = wi ? wi.goals.filter((g, k) => wi.pts >= g && !wi.claimed.includes(k)).length : 0;
        const base = [['daily', '📋', 'Hằng ngày', nd + E.activity.filter((a, k) => s.ev.act >= a.pts && !s.ev.chest.includes(k)).length], ['login', '🗓️', 'Điểm danh', G.loginReady() ? 1 : 0], ['week', wi ? wi.w.icon : '🏆', 'Tuần', nw], ['wheel', '🎡', 'Vòng quay', G.spinFree() ? 1 : 0]], L_ = window.LiveUI && G.liveOn() ? LiveUI : null, tabs = tabRow(L_ ? L_.tabs(base) : base, st.tab, 'etab');
        const now = new Date(G.now()), midnight = new Date(now); midnight.setHours(24, 0, 0, 0);
        let body = '';
        if (L_ && L_.body[st.tab]) body = L_.body[st.tab](st);
        else if (st.tab === 'daily') {
          const act = s.ev.act, maxP = E.activity[E.activity.length - 1].pts;
          const chests = E.activity.map((a, k) => { const got = s.ev.chest.includes(k), ok = act >= a.pts && !got;
            return `<button class="achest ${got ? 'got' : ok ? 'ready' : ''}" data-ach="${k}" style="left:${a.pts / maxP * 100}%" title="${a.pts} điểm"><img src="${IMG(k === E.activity.length - 1 ? 'i_chest2' : 'i_chest')}"><small>${a.pts}</small></button>`; }).join('');
          body = `<div class="sub">Làm mới sau ${fmtT((midnight - now) / 1000)}. Hoàn thành nhiệm vụ ngày để tích điểm hoạt động.</div>
            <div class="actbar"><div class="actfill" style="width:${Math.min(100, act / maxP * 100)}%"></div>${chests}</div><div class="sub" style="text-align:center;margin-top:24px">Điểm hoạt động: <b style="color:#ffd06a">${act}</b> / ${maxP}</div>
            <div class="list">${G.dailyInfo().map((d, i) => `<div class="dq ${d.done ? 'done' : ''}"><div class="dqt"><b>${esc(d.text)}</b><div class="jb"><i style="width:${d.have / d.need * 100}%"></i></div><small>${fmtN(Math.max(0, d.have))}/${fmtN(d.need)} · +${d.def.pts} điểm</small></div>
              ${d.done ? '<span class="tag">✓ Đã nhận</span>' : `<button class="btn sm ${d.ready ? 'green pulse' : 'off'}" data-dq="${i}">Nhận</button>`}</div>`).join('')}</div>`;
        } else if (st.tab === 'login') {
          const idx = s.ev.login.idx % 7, ready = G.loginReady();
          body = `<div class="sub">Mỗi ngày nhận một phần quà. Ngày 7 là Rương Hoàng Gia kèm trang bị Sử thi. Đã điểm danh ${s.ev.login.idx} ngày.</div>
            <div class="login">${E.login.map((l, k) => { const past = k < idx || (k === idx - 0 && false), today = k === idx && ready, got = k < idx;
              return `<div class="lday ${got ? 'got' : ''} ${today ? 'today' : ''} ${k === 6 ? 'big' : ''}"><b>Ngày ${k + 1}</b>${l.bag.map(b => UI.itemImg(b, k === 6 ? 54 : 36)).join('')}<small>${UI.rewardChips({ res: l.res })}</small>${got ? '<span class="ok">✓</span>' : ''}</div>`; }).join('')}</div>
            <div class="actions" style="justify-content:center">${ready ? `<button class="btn green pulse" id="btn-login">Điểm danh ngày ${idx + 1}</button>` : `<span class="tag">Hôm nay đã điểm danh · quay lại sau ${fmtT((midnight - now) / 1000)}</span>`}</div>${L_ ? L_.monthBar() : ''}`;
        } else if (st.tab === 'wheel') {
          const W = E.wheel, n = W.segments.length, step = 360 / n, free = G.spinFree();
          const cols = ['#7a2a14', '#3a2a14', '#6a4a10', '#2a3a5a', '#7a2a14', '#3a2a14', '#6a4a10', '#4a1a6a'];
          const grad = W.segments.map((x, k) => `${cols[k % cols.length]} ${k * step}deg ${(k + 1) * step}deg`).join(',');
          const icons = W.segments.map((x, k) => { const a = (k + 0.5) * step;
            return `<div class="wseg" style="transform:rotate(${a}deg) translateY(-104px) rotate(${-a}deg)">${x.icon === 'gold' ? '<span style="font-size:30px">🪙</span>' : `<img src="${IMG(x.icon)}">`}<small>${x.label}</small></div>`; }).join('');
          body = `<div class="sub" style="text-align:center">Mỗi ngày quay miễn phí 1 lần. Lượt thêm: 🪙 ${fmt(G.spinPrice())}. Phần thưởng tăng theo cấp Lâu Đài.</div>
            <details class="sub" style="text-align:center"><summary>Tỉ lệ trúng</summary>${W.segments.map(x => `${x.label} ${(x.w / W.segments.reduce((a, y) => a + y.w, 0) * 100).toFixed(1)}%`).join(' · ')}</details>
            <div class="wheelwrap"><div class="wptr">▼</div><div class="wheel" id="wheel" style="background:conic-gradient(${grad});transform:rotate(${UI._wrot || 0}deg)">${icons}<div class="whub">🔥</div></div></div>
            <div class="actions" style="justify-content:center"><button class="btn ${free ? 'green pulse' : 'blue'} big" id="btn-spin">${free ? 'Quay miễn phí' : `Quay · 🪙 ${fmt(G.spinPrice())}`}</button></div>`;
        } else if (wi) {
          const maxG = wi.goals[wi.goals.length - 1];
          body = `<div class="wkhead"><span class="wki">${wi.w.icon}</span><div><b>${wi.w.name}</b><div class="sub" style="margin:0">${wi.w.desc}</div><small>Kết thúc sau ${fmtT(wi.left)}</small></div></div>
            <div class="sub">Điểm tuần: <b style="color:#ffd06a">${fmt(wi.pts)}</b> ${wi.w.unit}</div>
            <div class="list">${wi.goals.map((g, k) => { const got = wi.claimed.includes(k), ok = wi.pts >= g && !got;
              return `<div class="dq ${got ? 'done' : ''}"><div class="dqt"><b>Mốc ${k + 1} · ${fmt(g)} điểm</b><div class="jb"><i style="width:${Math.min(100, wi.pts / g * 100)}%"></i></div><small>${UI.rewardChips(D.events.weeklyReward[k], 1 + k * 0.2)}</small></div>
                ${got ? '<span class="tag">✓ Đã nhận</span>' : `<button class="btn sm ${ok ? 'green pulse' : 'off'}" data-wk="${k}">Nhận</button>`}</div>`; }).join('')}</div>${L_ ? L_.rankHtml() : ''}`;
        }
        return `<h3>${L_ ? 'Trung Tâm Sự Kiện' : '📅 Sự kiện'}</h3>${tabs}${body}`;
      });
      const after = r => { if (r && r.ok) { snd('coin'); if (r.got) window.StoreUI ? StoreUI.burst(r.got) : UI.toast(`🎁 ${UI.gotHtml(r.got)}`); else if (r.pts) UI.toast(`📋 +${r.pts} điểm hoạt động`); } UI.refresh(); UI.rerender(); };
      UI.cur.bind = p => {
        p.querySelectorAll('[data-etab]').forEach(b => b.onclick = () => { snd('click'); st.tab = b.dataset.etab; p.scrollTop = 0; UI.rerender(); });
        if (window.LiveUI && G.liveOn()) LiveUI.bind(p, st, after);
        p.querySelectorAll('[data-dq]').forEach(b => b.onclick = () => after(G.claimDaily(+b.dataset.dq)));
        p.querySelectorAll('[data-ach]').forEach(b => b.onclick = () => after(G.claimActChest(+b.dataset.ach)));
        p.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => after(G.claimWeek(+b.dataset.wk)));
        const lg = p.querySelector('#btn-login'); if (lg) lg.onclick = () => after(G.claimLogin());
        const sp = p.querySelector('#btn-spin'); if (sp) sp.onclick = () => {
          if (UI._spinning) return; const r = G.spin(); if (!r.ok) return UI.toast(r.msg, true);
          UI._spinning = true; snd('click'); UI.cur.live = false;
          const n = D.events.wheel.segments.length, step = 360 / n, cur = UI._wrot || 0;
          const target = cur - (cur % 360) + 360 * 5 + (360 - (r.idx + 0.5) * step) + (Math.random() - 0.5) * step * 0.6;
          const wh = p.querySelector('#wheel'); wh.style.transition = 'transform 3.2s cubic-bezier(.12,.8,.2,1)'; wh.style.transform = `rotate(${target}deg)`; UI._wrot = target;
          setTimeout(() => { UI._spinning = false; snd(r.seg.bag === 'chest2' ? 'victory' : 'coin'); UI.toast(`🎡 ${r.seg.label}: ${UI.gotHtml(r.got)}`); if (UI.cur) { UI.cur.live = true; wh.style.transition = ''; UI.refresh(); UI.rerender(); } }, 3300);
        };
      };
    },
    // ---------- túi đồ & cửa hàng ----------
    itemImg(id, sz = 44) { const c = D.consumables[id]; return `<img src="${IMG(c.icon)}" style="width:${sz}px;height:${sz}px;object-fit:contain;${c.hue ? 'filter:' + c.hue : ''}">`; },
    quickBuffs(ids) {
      const s = G.s, t = G.now();
      const cells = ids.map(id => { const n = s.bag[id] || 0, on = (s.buffs[id] || 0) > t;
        return `<button class="qb ${on ? 'on' : ''} ${n ? '' : 'none'}" data-qb="${id}" ${n ? '' : 'disabled'} title="${esc(D.consumables[id].desc)}">${UI.itemImg(id, 30)}<small>${on ? fmtT((s.buffs[id] - t) / 1000) : '×' + n}</small></button>`; }).join('');
      return `<div class="qbs"><span class="sub" style="margin:0">Buff trước trận:</span>${cells}<button class="btn ghost sm" data-goshop="1" onclick="UI.openBag('shop')">🛒</button></div>`;
    },
    renderBuffs() {
      let el = $('#buffbar'); const list = G.activeBuffs();
      if (!list.length || UI.mode === 'battle') { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.id = 'buffbar'; $('#ui').appendChild(el); el.onclick = () => UI.openBag(); }
      const html = list.map(b => `<span class="bf" title="${esc(D.consumables[b.id].name)}">${UI.itemImg(b.id, 26)}<small>${fmtT(b.left)}</small></span>`).join('');
      if (el._h !== html) { el._h = html; el.innerHTML = html; }
    },
    openBag(tab) {
      UI._bagNew = false;
      const st = { tab: tab || 'bag' };
      UI.open(() => {
        const s = G.s, act = G.activeBuffs();
        const tabs = tabRow([['bag', '🎒', 'Túi đồ'], ['shop', '🛒', 'Cửa hàng']], st.tab, 'btab');
        const buffs = act.length ? `<div class="kv" style="margin:6px 0"><span>Đang hiệu lực</span><span>${act.map(b => `<span class="trait">${D.consumables[b.id].name} · ${fmtT(b.left)}</span>`).join(' ')}</span></div>` : '';
        let body;
        if (st.tab === 'bag') {
          const ids = Object.keys(D.consumables).filter(id => s.bag[id] > 0);
          body = ids.length ? `<div class="bag">${ids.map(id => { const c = D.consumables[id];
            return `<div class="bitem"><div class="bic">${UI.itemImg(id)}<span class="cnt">×${s.bag[id]}</span></div><div class="bt"><b>${c.name}</b><small>${c.desc}</small></div><button class="btn sm" data-use="${id}">Dùng</button></div>`; }).join('')}</div>`
            : '<div class="sub">Túi trống. Vật phẩm rơi từ trại quái, truy nã, đột kích, di tích, sự kiện — hoặc mua ở Cửa hàng.</div>';
        } else {
          const M = G.merchant();
          const merch = `<div class="merch"><div class="mh"><span>🐫 Thương Nhân Lữ Hành</span><small>Hàng mới sau ${fmtT(M.left)}</small></div><div class="mo">${M.offers.map((o, i) => { const c = D.consumables[o.id];
            return `<div class="moi ${o.sold ? 'sold' : ''}"><span class="off">−${Math.round(o.off * 100)}%</span>${UI.itemImg(o.id, 46)}<b>${c.name}</b><small><s>🪙 ${fmt(o.full)}</s></small>${o.sold ? '<span class="tag">Đã mua</span>' : `<button class="btn sm ${s.res.gold < o.price ? 'off' : 'green'}" data-offer="${i}">🪙 ${fmt(o.price)}</button>`}</div>`; }).join('')}</div></div>`;
          body = `${merch}<div class="sub">Giá tăng theo cấp Lâu Đài. Vàng hiện có: 🪙 ${fmt(s.res.gold)}</div><div class="bag">${Object.keys(D.consumables).filter(id => D.consumables[id].price).map(id => { const c = D.consumables[id], p = F.itemPrice(id);
            return `<div class="bitem"><div class="bic">${UI.itemImg(id)}<span class="cnt">${s.bag[id] ? '×' + s.bag[id] : ''}</span></div><div class="bt"><b>${c.name}</b><small>${c.desc}</small></div><button class="btn sm ${s.res.gold < p ? 'off' : 'blue'}" data-buy="${id}">🪙 ${fmt(p)}</button></div>`; }).join('')}</div>`;
        }
        return `<h3>Túi đồ & Cửa hàng</h3>${tabs}${buffs}${body}`;
      });
      UI.cur.bind = p => {
        p.querySelectorAll('[data-btab]').forEach(b => b.onclick = () => { snd('click'); st.tab = b.dataset.btab; UI.rerender(); });
        p.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { const r = G.useItem(b.dataset.use); if (!r.ok) UI.toast(r.msg, true); UI.rerender(); });
        p.querySelectorAll('[data-offer]').forEach(b => b.onclick = () => { const r = G.buyOffer(+b.dataset.offer); if (!r.ok) UI.toast(r.msg, true); else { snd('coin'); UI.toast(`🐫 Đã mua ${D.consumables[r.id].name} giá hời!`); } UI.rerender(); });
        p.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const r = G.buyItem(b.dataset.buy); if (!r.ok) UI.toast(r.msg, true); else { snd('coin'); UI.toast(`🛒 Đã mua ${D.consumables[b.dataset.buy].name}`); } UI.rerender(); });
      };
    },
    traitHtml(u) {
      const t = u.traits || {}, out = [];
      if (t.guard) out.push(`🛡 Giảm ${Math.round(t.guard * 100)}% sát thương nhận`);
      if (t.pierce) out.push(`🗡 Xuyên ${Math.round(t.pierce * 100)}% giáp`);
      if (t.charge) out.push('🐉 Xung phong hiệp mở màn');
      if (t.volley) out.push(`🏹 Loạt tên mở màn ×${t.volley}`);
      if (!out.length) return '<div class="traits"><span class="trait mute">Quân thường: chưa có nội tại</span></div>';
      return `<div class="traits">${out.map(x => `<span class="trait">${x}</span>`).join('')}${t.sig ? `<div class="sig">✦ ${t.sig}</div>` : ''}</div>`;
    },
    // mở khóa bậc quân mới khi Doanh Trại lên cấp
    tierUp(tier) {
      const ids = ['infantry', 'archer', 'cavalry', 'mage'].map(c => c + tier);
      UI.open(() => `<div class="tierwrap"><h3 style="text-align:center;margin:0;letter-spacing:2px;color:#ffd06a">MỞ KHÓA QUÂN BẬC T${tier}</h3>
        <div class="tierup">${ids.map(id => `<div>${Rig.html(D.troops[id].img, '', 2200)}<b>${D.troops[id].name}</b><small>⚔ ${D.troops[id].atk} · ❤ ${D.troops[id].hp}</small></div>`).join('')}</div>
        <div class="sub" style="text-align:center">Chỉ số ×${D.troopTier.stat} so với bậc trước, kèm nội tại mới. ${D.troops[ids[0]].traits.sig ? 'Mỗi binh chủng T4 có tuyệt kỹ riêng.' : ''}</div>
        <div class="actions" style="justify-content:center"><button class="btn" id="btn-ok">Tới Doanh Trại</button></div></div>`, { live: false });
      UI.cur.bind = p => p.querySelector('#btn-ok').onclick = () => { UI.close(); UI.openBuilding('barracks', 'train', { troop: 'infantry' + tier }); };
      snd('levelup');
    },
    trainLabel(st) {
      const i = G.trainInfo(st.troop, st.n);
      return `<div class="kv"><span>Chi phí</span><span class="cost">${costHtml(i.cost)}</span><span>Thời gian</span><span>⏱ ${fmtT(i.time)}</span></div>`;
    },
    trainHtml(st) {
      const s = G.s, L = s.b.barracks || 0, t = G.now();
      const classes = ['infantry', 'archer', 'cavalry', 'mage'];
      const idOf = (cls, tr) => tr > 1 ? cls + tr : cls;
      const curCls = D.troops[st.troop].cls;
      const cards = classes.map(cls => {
        const base = D.troops[cls], lock = L < base.unlock;
        let best = 1; for (let tr = 4; tr >= 1; tr--) if (L >= D.troops[idOf(cls, tr)].unlock) { best = tr; break; }
        const have = [1, 2, 3, 4].reduce((a, tr) => a + (s.troops[idOf(cls, tr)] || 0), 0);
        return `<div class="card ${curCls === cls ? 'sel' : ''} ${lock ? 'lock' : ''}" data-troop="${idOf(cls, best)}">
          <span class="badge">${lock ? '🔒 DT ' + base.unlock : '× ' + fmt(have)}</span>
          ${TI(idOf(cls, best))}<div class="nm">${D.troops[idOf(cls, best)].name}</div><div class="st">${base.name.split(' ')[0]} · bậc cao nhất T${best}</div></div>`;
      }).join('');
      const u = D.troops[st.troop], lock = L < u.unlock;
      const chips = [1, 2, 3, 4].map(tr => { const id = idOf(curCls, tr), uu = D.troops[id], lk = L < uu.unlock;
        return `<button class="tchip t${tr} ${st.troop === id ? 'sel' : ''} ${lk ? 'lk' : ''}" data-troop="${id}"><img src="${IMG(uu.img)}"><b>T${tr}</b><small>${lk ? '🔒 DT ' + uu.unlock : uu.name}</small></button>`; }).join('');
      const maxN = Math.max(0, Math.min(F.batch(), G.maxAfford(st.troop)));
      if (!st.n) st.n = maxN;
      st.n = Math.min(st.n, F.batch());
      let job = '';
      if (s.train) {
        const q = s.train, rem = (q.end - t) / 1000, c = F.speedCost(rem), p = (t - q.start) / (q.end - q.start);
        job = `<div class="job" style="margin-top:10px"><span class="ji">⚔️</span><div class="jt"><div>Đang luyện ${q.n} ${D.troops[q.id].name} · ${fmtT(rem)}</div><div class="jb"><i style="width:${p * 100}%"></i></div></div>
          <button class="btn sm ${c ? 'blue' : 'green pulse'}" id="btn-tspeed">${c ? `🪙${fmt(c)}` : 'Miễn phí'}</button></div>`;
      }
      const vs = D.counter[u.cls] ? D.troops[D.counter[u.cls]].name : 'mọi đội hình (đánh lan)';
      return `<div class="cards troops">${cards}</div>
        <div class="tchips">${chips}</div>
        <div class="trow"><div class="stg sm">${Rig.html(u.img, '', 2600)}</div><div style="flex:1;min-width:0"><b>${u.name}</b> ${tierTag(st.troop)} <span class="counter">· Khắc chế: ${vs}</span>
          <div class="sub" style="margin:2px 0 0">⚔ ${u.atk} · 🛡 ${u.def} · ❤ ${u.hp} · Sức mang ${u.load}/lính. ${u.tier > 1 ? `Mạnh gấp ${(u.atk / D.troops[curCls].atk).toFixed(1)}× bậc T1.` : ''}</div>${UI.traitHtml(u)}</div></div>
        ${lock ? `<div class="warn">Cần Doanh Trại cấp ${u.unlock} để luyện ${u.name}.</div>` : `
        <div class="slider">${TI(st.troop)}<input id="train-n" type="range" min="0" max="${F.batch()}" value="${st.n}"><span class="n" id="train-n-v">${st.n}</span></div>
        <div id="train-lab">${UI.trainLabel(st)}</div>
        <div class="actions"><button class="btn ${s.train ? 'off' : ''}" id="btn-train">Luyện quân</button><span class="sub" style="margin:0">Tối đa ${F.batch()}/lượt · đủ tiền cho ${maxN}</span></div>`}
        ${job}`;
    },
    heroesHtml(st) {
      const s = G.s; if (!D.heroes[st.hero]) st.hero = Object.keys(s.heroes)[0] || Object.keys(D.heroes)[0];
      const cards = Object.entries(D.heroes).map(([id, h]) => {
        const own = s.heroes[id];
        return `<div class="card ${st.hero === id ? 'sel' : ''} ${!own && (s.b.tavern || 0) < h.unlock ? 'lock' : ''}" data-hero="${id}">
          <span class="badge">${own ? 'Cấp ' + own.lv : (s.b.tavern || 0) < h.unlock ? '🔒 Sảnh ' + h.unlock : '🪙 ' + fmt(h.cost.gold)}</span>
          <img src="${IMG(h.img)}" style="height:120px"><div class="nm">${h.name}</div><div class="st">${h.title}</div></div>`;
      }).join('');
      const h = D.heroes[st.hero], own = s.heroes[st.hero], lv = own ? own.lv : 1;
      const bf = h.skill.buffs, a = Math.round(Math.abs(bf[0].base + bf[0].per * (lv - 1)) * 100), b2 = bf[bf.length - 1], bb = Math.round(Math.abs(b2.base + b2.per * (lv - 1)) * 100);
      const ri = G.recruitInfo(st.hero);
      const busy = own && G.heroBusy(st.hero);
      return `<div class="cards heroes">${cards}</div>
        <div class="row stage" style="margin-top:12px"><div class="stg ${own ? '' : 'dim'}"><div class="rays"></div>${Rig.html(h.img, '', 3000)}<span class="hbt-lv">${own ? lv : '🔒'}</span>${own && G.starOf(st.hero) ? `<span class="stg-st">${'★'.repeat(G.starOf(st.hero))}</span>` : ''}${own ? '' : `<div class="stg-b"><button class="btn ${ri.reason ? 'off' : 'pulse'}" id="btn-recruit">Chiêu mộ 🪙 ${fmt(h.cost.gold)}</button>${ri.reason ? `<span class="warn">${ri.reason}</span>` : ''}</div>`}</div><div style="flex:1;min-width:0">
          <b style="font-size:17px">${h.name}</b> <span class="tag">${h.title}</span>${own ? Glory.starHtml(st.hero) : ''}
          <div class="sub" style="margin:4px 0">${h.lore}</div>
          <div class="kv"><span>Kỹ năng</span><span><b>${h.skill.name}</b>: ${h.skill.desc.replace('{a}', a).replace('{b}', bb)}</span>
          ${h.active ? `<span>Tuyệt kỹ</span><span><b style="color:#ffb35a">${h.active.name}</b>: ${h.active.desc.replace('{v}', h.active.type === 'shield' ? Math.round(Math.min(D.combat.shieldCap, h.active.base + h.active.per * (lv - 1)) * 100) : fmt(h.active.base + h.active.per * (lv - 1)))}</span>` : ''}
          <span>Sức chứa</span><span>+${D.heroXp.marchPerLevel * lv} quân khi dẫn đầu</span>
          ${own ? `<span>Kinh nghiệm</span><span>${lv >= D.heroXp.max ? 'Tối đa' : `${fmt(own.xp)} / ${fmt(F.xpNeed(lv))}`}${lv >= F.heroCap() && lv < D.heroXp.max ? ' · <span class="warn">nâng Sảnh để lên cấp</span>' : ''}<div class="xp"><i style="width:${lv >= D.heroXp.max ? 100 : Math.min(100, own.xp / F.xpNeed(lv) * 100)}%"></i></div></span>
          <span>Trạng thái</span><span>${busy ? '🚩 Đang xuất chinh' : '🏰 Trong thành'}</span>` : ''}</div>
        </div></div>${own ? UI.gearHtml(st.hero) : ''}`;
    },

    rarColor(r) { return D.gear.rarities.find(x => x.id === r).color; },
    itemLine(it) {
      const st = { atk: 'công', def: 'thủ', hp: 'máu' }[it.buff.stat];
      const who = it.buff.cls === 'all' ? 'Toàn quân' : D.troops[it.buff.cls] ? D.troops[it.buff.cls].name : it.buff.cls;
      return `${who} +${Math.round(it.buff.v * 1000) / 10}% ${st}`;
    },
    gearHtml(hid) {
      const s = G.s, h = s.heroes[hid]; if (!h) return '';
      const eq = h.eq || {};
      const slots = Object.entries(D.gear.slots).map(([k, sl]) => {
        const it = eq[k] && G.itemById(eq[k]);
        return `<div class="gslot" data-unequip="${it ? k : ''}" style="border-color:${it ? UI.rarColor(it.rar) : 'var(--line)'}">
          <span class="gi">${sl.icon}</span><div><b style="color:${it ? UI.rarColor(it.rar) : 'var(--mute)'}">${it ? esc(it.name) : sl.name + ' — trống'}</b><div class="sub" style="margin:0">${it ? UI.itemLine(it) + ' · chạm để tháo' : 'Chọn trong kho bên dưới'}</div></div></div>`;
      }).join('');
      const inv = (s.items || []).slice().sort((a, b) => D.gear.rarities.findIndex(r => r.id === b.rar) - D.gear.rarities.findIndex(r => r.id === a.rar));
      const cards = inv.map(it => {
        const by = G.equippedBy(it.id);
        return `<div class="gitem" data-equip="${it.id}" style="border-color:${UI.rarColor(it.rar)}">
          <span class="gi">${D.gear.slots[it.slot].icon}</span><b style="color:${UI.rarColor(it.rar)}">${esc(it.name)}</b><span class="sub" style="margin:0">${UI.itemLine(it)}</span>
          ${by ? `<span class="tag">✓ ${by[0].toUpperCase() + by.slice(1)}</span>` : `<button class="btn ghost sm" data-salv="${it.id}">Phân giải</button>`}</div>`;
      }).join('');
      return `<div class="sub" style="margin:14px 0 6px"><b style="color:var(--ink)">Trang bị</b> — rơi từ Truy nã, thành trì, đột kích và trại cấp 5+</div>
        <div class="gslots">${slots}</div>
        <div class="sub" style="margin:10px 0 6px">Kho trang bị ${inv.length}/${D.gear.invMax} — chạm để trang bị cho ${D.heroes[hid].name}</div>
        <div class="ginv">${cards || '<span class="sub">Chưa có trang bị.</span>'}</div>`;
    },
    // ---------- bản đồ ----------
    armyHtml(army, src) {
      return Object.entries(army).map(([k, n]) => `<span style="display:inline-flex;align-items:center;gap:3px;margin-right:10px"><img src="${IMG(src[k].img)}" style="width:34px;height:34px;object-fit:contain">${fmt(n)}</span>`).join('');
    },
    openTarget(kind, id) {
      snd('click');
      if (kind === 'home') { UI.open(() => `<h3>Emberhold</h3><div class="sub">Pháo đài của bạn · Lâu Đài cấp ${G.s.b.castle} · ${F.look(G.s.b.castle).name}</div><div class="art" style="width:100%;height:220px;margin:8px 0"><img src="${IMG(F.look(G.s.b.castle).img)}"></div><div class="actions"><button class="btn" id="btn-enter">Vào thành</button></div>`); UI.cur.bind = p => { p.querySelector('#btn-enter').onclick = () => { UI.close(); Scenes.go('City'); }; }; UI.rerender(); return; }
      const render = () => {
        const tg = G.target(kind, id);
        if (!tg) return `<h3>Mục tiêu đã biến mất</h3>`;
        const going = G.s.marches.find(m => m.tid === id && m.phase !== 'back');
        if (kind === 'ruin') {
          return `<h3>🏛️ ${tg.name}</h3><div class="sub">Di tích cổ · cấp ${tg.level}${tg.explored ? ' · ✅ Đã thám hiểm' : ''}</div>
            <div class="row"><div class="art"><img src="${IMG('m_ruin')}"></div><div style="flex:1"><div class="sub" style="color:#e8dcc0">Phế tích từ thời Lửa Mẹ còn rực cháy. Một đoàn quân bất kỳ có thể thám hiểm một lần duy nhất.</div><div class="kv">
            <span>Phần thưởng</span><span>${resHtml(tg.reward)} · ⭐ ${fmt(tg.reward.xp)} XP</span><span>Trang bị</span><span>Chắc chắn ${tg.level >= 8 ? 'Sử thi' : 'Hiếm'}</span>
            <span>Thời gian</span><span>⏱ ${D.world.exploreSec}s + đường đi ${fmtT(F.marchTime(tg.pos))} × 2</span></div>
            <div class="actions">${tg.explored ? '' : going ? '<span class="sub">Đang có quân tại đây</span>' : '<button class="btn green" id="btn-act">Thám hiểm</button>'}</div></div></div>`;
        }
        if (kind === 'node') {
          return `<h3>${tg.name}</h3><div class="sub">Điểm tài nguyên</div>
            <div class="row"><div class="art"><img src="${IMG(D.nodes[tg.type].img)}"></div><div style="flex:1"><div class="kv">
            <span>Trữ lượng</span><span>${RI[tg.type]} ${fmt(tg.amount)}</span><span>Thời gian thu</span><span>⏱ ${D.world.gatherSec}s + đường đi ${fmtT(F.marchTime(tg.pos))} × 2</span>
            <span>Lượng mang về</span><span>Theo sức mang của quân (Kỵ Binh mang nhiều nhất)</span></div>
            <div class="actions">${going ? '<span class="sub">Đang có quân tại đây</span>' : '<button class="btn green" id="btn-act">Thu thập</button>'}</div></div></div>`;
        }
        const h = tg.hold, locked = kind === 'hold' && G.holdLocked(h), cleared = kind === 'hold' && G.s.cleared[h.id];
        const img = kind === 'camp' ? (tg.land ? 'm_camp_' + tg.land : 'm_camp') : h.img;
        return `<h3>${tg.name}</h3><div class="sub">${kind === 'trial' ? `🔥 Thử Thách Tro Tàn · kỷ lục: đợt ${G.s.stats.bestWave || 0}${tg.wave % D.trial.bossEvery === 0 ? ' · <b style="color:#ff9a7a">Đợt trùm!</b>' : ''}` : tg.bounty ? `<span style="color:#ff9a7a">☠️ Mục tiêu truy nã cấp ${tg.level} · rời đi sau ${fmtT((tg.expires - G.now()) / 1000)} · thưởng ×${D.bounty.rewardMult}</span>` : kind === 'camp' ? `Trại quái cấp ${tg.level}` : `Thành trì · cấp ${tg.level}`}${cleared ? ' · ✅ Đã chinh phục' : ''}</div>
          <div class="row"><div class="art">${Rig.html(img, '', 3000)}</div><div style="flex:1;min-width:0">
          ${h ? `<div class="sub" style="color:#e8dcc0">${h.story}</div>` : ''}
          <div style="margin:6px 0"><span class="sub">Quân địch (trinh sát):</span><br>${UI.armyHtml(tg.army, D.enemies)}</div>
          <div class="kv"><span>Sức mạnh</span><span>⚔️ ${fmt(Combat.power(D, tg.army, D.enemies, tg.mult))}</span>
          <span>Đường đi</span><span>⏱ ${fmtT(F.marchTime(tg.pos))}</span>
          ${tg.reward && (tg.reward.food || tg.reward.gold) ? `<span>Chiến lợi phẩm</span><span>${resHtml(tg.reward)} · ⭐ ${tg.reward.xp} XP</span>` : ''}</div>
          <div class="actions">${locked ? `<span class="warn">🔒 Cần chinh phục ${D.strongholds.find(x => x.id === h.requires).name} trước</span>` : cleared ? '' : going ? '<span class="sub">Quân của bạn đang tiến tới</span>' : `<button class="btn red" id="btn-act">${kind === 'trial' ? 'Khiêu chiến đợt ' + tg.wave : h ? 'Công thành' : 'Tấn công'}</button>`}</div></div></div>`;
      };
      UI.open(render);
      UI.cur.bind = p => { const b = p.querySelector('#btn-act'); if (b) b.onclick = () => { snd('click'); UI.openMarch(kind, id); }; };
      UI.rerender();
    },

    openMarch(kind, id) {
      const s = G.s;
      const heroes = Object.keys(s.heroes).filter(h => !G.heroBusy(h));
      const st = { hero: heroes.sort((a, b) => s.heroes[b].lv - s.heroes[a].lv)[0] || null, army: {} };
      const fill = () => {
        const cap = F.marchCap(st.hero), tot = Object.values(s.troops).reduce((a, b) => a + b, 0);
        const k = Math.min(1, cap / Math.max(1, tot));
        st.army = {}; let used = 0;
        for (const t in D.troops) { st.army[t] = Math.floor((s.troops[t] || 0) * k); used += st.army[t]; }
        for (const t in D.troops) { const add = Math.min((s.troops[t] || 0) - st.army[t], cap - used); if (add > 0) { st.army[t] += add; used += add; } }
      };
      fill();
      const simArmy = (army) => {
        const tg = G.target(kind, id);
        return Combat.battle(D, { army, heroId: st.hero, heroLevel: st.hero ? s.heroes[st.hero].lv : 1, enemyArmy: tg.army, enemyMult: tg.mult, research: s.research, extraBuffs: G.battleBuffs(st.hero) });
      };
      const isH = kind === 'beast' || kind === 'lair', isW = kind === 'node' || kind === 'ruin' || kind === 'mine', isG = kind === 'node' || kind === 'mine';
      st.chain = 1;
      const suggest = () => {
        const tg = G.target(kind, id); if (!tg || isW) return;
        if (isH) {   // săn quái: đủ 4 binh chủng để có đủ kỹ năng, ưu tiên binh chủng khắc chế và quân bậc cao
          const cap = F.marchCap(st.hero), cls = {}, wk = D.hunt.species[tg.sp].weak; for (const t in D.troops) if (s.troops[t] > 0) (cls[D.troops[t].cls] = cls[D.troops[t].cls] || []).push(t);
          const ks = Object.keys(cls), w = k => k === wk ? 1.8 : 1, tw = ks.reduce((a, k) => a + w(k), 0), a = {}; let left = cap;
          const put = (k, n) => { for (const t of cls[k].sort((x, y) => (D.troops[y].tier || 1) - (D.troops[x].tier || 1))) { const v = Math.min(n, left, s.troops[t] - (a[t] || 0)); if (v > 0) { a[t] = (a[t] || 0) + v; n -= v; left -= v; } } };
          ks.forEach(k => put(k, Math.floor(cap * w(k) / tw))); ks.sort((x, y) => w(y) - w(x)).forEach(k => put(k, left)); st.army = a; st.suggested = true; return;
        }
        const cap = F.marchCap(st.hero), have = Object.keys(D.troops).filter(t => (s.troops[t] || 0) > 0);
        if (!have.length) return;
        // trọng số khắc chế theo thành phần địch
        const ecls = {}; let etot = 0;
        for (const e in tg.army) { const c = D.enemies[e].cls; ecls[c] = (ecls[c] || 0) + tg.army[e]; etot += tg.army[e]; }
        const wCounter = t => 1 + 2 * ((ecls[D.counter[t]] || 0) / etot) - 1.2 * (Object.keys(D.counter).filter(k => D.counter[k] === t).reduce((a, k) => a + (ecls[k] || 0), 0) / etot);
        const build = w => { const a = {}; let left = cap; const tw = have.reduce((x, t) => x + Math.max(0.05, w(t)) * s.troops[t], 0);
          for (const t of have) { a[t] = Math.min(s.troops[t], Math.floor(cap * Math.max(0.05, w(t)) * s.troops[t] / tw)); left -= a[t]; }
          for (const t of have.slice().sort((x, y) => w(y) - w(x))) { const add = Math.min(left, s.troops[t] - a[t]); if (add > 0) { a[t] += add; left -= add; } }
          return a; };
        const cands = [build(() => 1), build(wCounter), build(t => wCounter(t) ** 2), build(t => t === 'infantry' ? 2 : 1), build(t => t === 'mage' || t === 'archer' ? 2 : 1)];
        for (const t of have) cands.push(build(x => x === t ? 4 : 1));
        let best = null, bs = -1e9;
        for (const a of cands) {
          const r = simArmy(a), tot = Object.values(a).reduce((x, y) => x + y, 0), lost = Object.values(r.losses).reduce((x, y) => x + y, 0);
          const killed = r.B.reduce((x, b) => x + (b.start - b.count) * b.hp, 0) / r.B.reduce((x, b) => x + b.start * b.hp, 0);
          const sc = (r.win ? 1000 : 0) + killed * 200 - lost / Math.max(1, tot) * 300;
          if (sc > bs) { bs = sc; best = a; }
        }
        st.army = best; st.suggested = true;
      };
      const preview = () => {
        const tg = G.target(kind, id); if (!tg || isW) return '';
        const army = {}; for (const k in st.army) if (st.army[k] > 0) army[k] = st.army[k];
        if (!Object.keys(army).length) return '';
        if (isH) {   // thử 9 trận máy tự đánh
          const hl = st.hero ? s.heroes[st.hero].lv : 1, buffs = (st.hero ? Combat.heroBuffs(D, st.hero, hl) : []).concat(Combat.researchBuffs(D, s.research || {}), G.battleBuffs(st.hero)), pw = Hunt.armyStat(D, army, []).off; let w = 0;
          for (let i = 1; i <= 9; i++) if (new Hunt.HuntSim(D, { army, hero: st.hero, heroLv: hl, buffs, pet: G.hs().pet, sp: tg.sp, level: tg.level, lair: kind === 'lair', allies: kind === 'lair' ? [0, 1, 2].map(() => ({ pow: pw * D.hunt.lair.allyPow })) : [], seed: i * 997 }).run().win) w++;
          const v = w >= 8 ? ['v-easy', 'Dễ hạ'] : w >= 4 ? ['v-even', 'Cân sức'] : w >= 1 ? ['v-even', 'Cần tự tay đánh'] : ['v-hard', 'Rất khó']; return `<span class="verdict ${v[0]}">${v[1]}</span>`;
        }
        const r = Combat.battle(D, { army, heroId: st.hero, heroLevel: st.hero ? s.heroes[st.hero].lv : 1, enemyArmy: tg.army, enemyMult: tg.mult, research: s.research, extraBuffs: G.battleBuffs(st.hero) });
        const tot = Object.values(army).reduce((a, b) => a + b, 0), lost = Object.values(r.losses).reduce((a, b) => a + b, 0);
        const v = !r.win ? ['v-hard', 'Nguy hiểm — khó thắng'] : lost / tot < 0.15 ? ['v-easy', 'Thắng dễ'] : ['v-even', 'Cân sức — sẽ hao quân'];
        return `<span class="verdict ${v[0]}">${v[1]}</span>`;
      };
      const render = () => {
        const tg = G.target(kind, id);
        if (!tg) return '<h3>Mục tiêu đã biến mất</h3>';
        const cap = F.marchCap(st.hero), tot = Object.values(st.army).reduce((a, b) => a + b, 0);
        const err = G.marchCheck(tg, st.army, st.hero);
        const sl = Object.entries(D.troops).filter(([k]) => (s.troops[k] || 0) > 0).map(([k, u]) =>
          `<div class="slider">${TI(k)}<span class="tn">${tierTag(k)} ${u.name}</span><input type="range" data-t="${k}" min="0" max="${s.troops[k]}" value="${st.army[k] || 0}"><span class="n" data-v="${k}">${fmtK(st.army[k] || 0)}/${fmtK(s.troops[k])}</span></div>`).join('')
          || '<div class="warn">Bạn chưa có quân. Hãy luyện quân ở Doanh Trại.</div>';
        const hs = [null].concat(Object.keys(s.heroes)).map(h => {
          const busy = h && G.heroBusy(h);
          return `<div class="card ${st.hero === h ? 'sel' : ''} ${busy ? 'lock' : ''}" data-h="${h || ''}" style="padding:6px">${h ? `<img src="${IMG(D.heroes[h].img)}" style="height:70px"><div class="nm" style="font-size:12.5px">${D.heroes[h].name}</div><div class="st">Cấp ${s.heroes[h].lv}${busy ? ' · bận' : ''}</div>` : `<div style="height:70px;display:grid;place-items:center;font-size:30px;opacity:.6">—</div><div class="nm" style="font-size:12.5px">Không anh hùng</div>`}</div>`;
        }).join('');
        return `<h3>${isG ? 'Khai thác' : kind === 'ruin' ? 'Thám hiểm' : 'Xuất chinh'} → ${tg.name}</h3><div class="sub">Đường đi ${fmtT(F.marchTime(tg.pos))} · ${kind === 'mine' ? `Đội khai mỏ ${G.mineUsed()}/${F.mineSlots()}` : `Đoàn quân ${G.marchUsed()}/${F.maxMarches()}`}</div>${isG ? UI.gatherHint(kind, id, st) : ''}
          <div class="sub" style="margin:8px 0 4px">Chọn anh hùng dẫn đầu</div><div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">${hs}</div>
          <div class="sub" style="margin:12px 0 0">Chọn quân · <b id="tot">${tot}/${cap}</b></div>${sl}
          <div class="actions">${!isW ? `<button class="btn blue sm" id="btn-suggest">⚡ Đề xuất đội hình</button>` : ''}${[25, 50].map(q => `<button class="btn ghost sm" data-pct="${q}">${q}%</button>`).join('')}<button class="btn ghost sm" id="btn-fill">Tối đa</button><button class="btn ghost sm" id="btn-clear">Bỏ chọn</button><span id="pv">${preview()}</span></div>
          <div class="fslots">${[0, 1, 2].map(i => { const f = (s.forms || [])[i]; return `<button class="fslot ${f ? '' : 'empty'}" data-fm="${i}" title="${f ? 'Dùng đội hình ' + (i + 1) : 'Lưu đội hình đang chọn'}">${f ? (f.hero ? `<img src="${IMG(D.heroes[f.hero].img)}">` : '⚔️') + `<b>${i + 1}</b><small>${fmt(Object.values(f.army).reduce((a, b) => a + b, 0))}</small>` : '＋ Lưu'}</button>${f ? `<button class="fdel" data-fd="${i}" title="Xóa">✕</button>` : ''}`; }).join('')}</div>
          ${UI.quickBuffs(!isW ? ['atk', 'def', 'hp', 'speed'] : ['speed'])}
          ${kind === 'camp' && !tg.bounty ? `<div class="tabs" style="margin-top:8px"><span class="sub" style="margin:0 6px 0 0">Liên hoàn</span>${D.hunt.chain.map(n => `<button class="tab ${st.chain === n ? 'on' : ''}" data-ch="${n}">${n === 1 ? '1 trại' : '×' + n}</button>`).join('')}</div>` : ''}
          ${!isW && !isH ? `<div class="sub" style="margin-top:6px">${UI.counterHint(tg)}${st.suggested ? ' · <b style="color:#9fd88a">Đã chọn đội hình tối ưu theo mô phỏng</b>' : ''}</div>` : ''}
          ${err ? `<div class="warn">${err}</div>` : ''}
          <div class="actions"><button class="btn ${isW ? 'green' : 'red'} big ${err ? 'off' : ''}" id="btn-go">${isG ? '⛏️ Đi khai thác' : kind === 'ruin' ? 'Đi thám hiểm' : kind === 'lair' ? '🚩 Phất cờ hội quân' : isH ? '🐾 Đi săn' : 'Hành quân!'}</button></div>`;
      };
      UI.open(render, { live: false });
      UI.cur.bind = p => {
        p.querySelectorAll('[data-h]').forEach(c => c.onclick = () => { const h = c.dataset.h || null; if (h && G.heroBusy(h)) return; snd('click'); st.hero = h; fill(); UI.rerender(); });
        p.querySelectorAll('input[data-t]').forEach(r => {
          r.oninput = () => {
            st.army[r.dataset.t] = +r.value;
            p.querySelector(`[data-v="${r.dataset.t}"]`).textContent = `${fmtK(+r.value)}/${fmtK(s.troops[r.dataset.t])}`;
            const tot = Object.values(st.army).reduce((a, b) => a + b, 0), cap = F.marchCap(st.hero);
            const el = p.querySelector('#tot'); el.textContent = `${tot}/${cap}`; el.style.color = tot > cap ? '#ff7c62' : '';
          };
          r.onchange = () => UI.rerender();
        });
        p.querySelectorAll('[data-lim]').forEach(b => b.onclick = () => { snd('click'); st.mins = +b.dataset.lim || 0; UI.rerender(); });
        p.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { snd('click'); st.chain = +b.dataset.ch; UI.rerender(); });
        p.querySelectorAll('[data-pct]').forEach(b => b.onclick = () => { snd('click'); fill(); for (const t in st.army) st.army[t] = Math.floor(st.army[t] * b.dataset.pct / 100); st.suggested = false; UI.rerender(); });
        p.querySelectorAll('[data-fd]').forEach(b => b.onclick = () => { snd('click'); s.forms[+b.dataset.fd] = null; G.save(); UI.rerender(); });
        p.querySelectorAll('[data-fm]').forEach(b => b.onclick = () => { const i = +b.dataset.fm; s.forms = s.forms || [null, null, null]; const f = s.forms[i]; snd('click');
          if (!f) { const a = {}; for (const k in st.army) if (st.army[k] > 0) a[k] = st.army[k]; if (!Object.keys(a).length) return UI.toast('Chọn quân trước khi lưu', true); s.forms[i] = { hero: st.hero, army: a }; G.save(); UI.toast(`💾 Đã lưu đội hình ${i + 1}`); return UI.rerender(); }
          st.hero = f.hero && s.heroes[f.hero] && !G.heroBusy(f.hero) ? f.hero : st.hero; let left = F.marchCap(st.hero), miss = false; st.army = {}; for (const k in f.army) { const v = Math.min(f.army[k], s.troops[k] || 0, left); if (v < f.army[k]) miss = true; st.army[k] = v; left -= v; }
          st.suggested = false; if (miss) UI.toast('Không đủ quân như đội hình đã lưu, đã xếp tối đa có thể'); UI.rerender(); });
        p.querySelector('#btn-fill').onclick = () => { fill(); st.suggested = false; UI.rerender(); };
        const sg = p.querySelector('#btn-suggest'); if (sg) sg.onclick = () => { snd('click'); suggest(); UI.rerender(); };
        p.querySelectorAll('[data-qb]').forEach(b => b.onclick = () => { const r = G.useItem(b.dataset.qb); if (!r.ok) UI.toast(r.msg, true); UI.rerender(); });
        p.querySelector('#btn-clear').onclick = () => { st.army = {}; UI.rerender(); };
        p.querySelector('#btn-go').onclick = () => {
          const army = {}; for (const k in st.army) if (st.army[k] > 0) army[k] = st.army[k];
          const r = G.march(G.target(kind, id), army, st.hero, { chain: st.chain, mins: st.mins });
          if (!r.ok) return UI.toast(r.msg, true);
          snd('march'); UI.close(); UI.toast(kind === 'lair' ? `🚩 Phất cờ hội quân! Đồng minh đang kéo tới…` : `🚩 Đoàn quân lên đường tới ${r.m.name}`);
        };
      };
      UI.rerender();
    },

    counterHint(tg) {
      const ecls = {}; for (const e in tg.army) { const c = D.enemies[e].cls; ecls[c] = (ecls[c] || 0) + tg.army[e]; }
      const main = Object.entries(ecls).filter(([c]) => c !== 'boss').sort((a, b) => b[1] - a[1])[0];
      if (!main) return '';
      const ctr = Object.keys(D.counter).find(t => D.counter[t] === main[0]);
      const nm = { infantry: 'bộ binh', archer: 'cung thủ', cavalry: 'kỵ binh', mage: 'pháp sư' }[main[0]];
      return `🔎 Trinh sát: địch đông nhất là ${nm}${ctr ? ` → mang nhiều <b>${D.troops[ctr].name}</b> để khắc chế` : ' → dùng Pháp Sư đánh lan'}`;
    },
    // ---------- báo cáo ----------
    openReports(tab) {
      const st = { tab: tab || (G.mailNew() ? 'mail' : 'rep') }; if (st.tab === 'rep') { G.s.unread = 0; G.save(); }
      UI.open(() => {
        const r = G.s.reports, tabs = tabRow([['rep', '⚔️', 'Chiến báo', G.s.unread], ['mail', '✉️', 'Hòm thư', G.mailNew()]], st.tab, 'rt');
        if (st.tab === 'mail') return `<h3>Hòm thư</h3>${tabs}${LiveUI.mailHtml()}`;
        return `<h3>Chiến báo</h3>${tabs}<div class="sub">${r.length ? 'Chạm "Xem lại" để xem lại trận đánh' : 'Chưa có trận nào.'}</div>
          <div class="list">${r.map(x => `<div class="rep ${x.win ? 'win' : 'lose'}"><span class="ri">${x.win ? '🏆' : '💀'}</span>
          <div class="rt"><b>${x.name}</b><div class="sub" style="margin:0">${x.win ? 'Chiến thắng' : 'Thất bại'} · mất ${fmt(Object.values(x.losses).reduce((a, b) => a + b, 0))} quân${x.reward ? ' · ' + resHtml(x.reward) : ''}</div></div>
          ${x.hunt ? `<img src="${IMG(D.hunt.species[x.sp].img)}" style="width:52px;height:52px;object-fit:contain">` : `<button class="btn sm" data-rep="${x.id}">Xem lại</button>`}</div>`).join('')}</div>`;
      });
      UI.cur.bind = p => { p.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { snd('click'); st.tab = b.dataset.rt; if (st.tab === 'rep') G.s.unread = 0; UI.rerender(); }); LiveUI.bindMail(p);
        p.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => { const rep = G.s.reports.find(x => x.id === b.dataset.rep); UI.close(); Scenes.playBattle(rep, UI.mode === 'world' ? 'World' : 'City'); }); };
      UI.rerender();
    },

    goQuest() {
      const q = G.questDef();
      if (!q) { if (!G.s.won) return; const p = D.strongholds.find(x => x.final).pos;
        const go = () => { Scenes.world && Scenes.world.cameras.main.pan(p[0], p[1], 600, 'Sine.easeInOut'); setTimeout(() => UI.openTarget('trial', 'trial'), 650); };
        if (UI.mode !== 'world') { Scenes.go('World'); setTimeout(go, 450); } else go(); return; }
      const g = q.goal, s = G.s;
      const inCity = fn => { if (UI.mode !== 'city') { Scenes.go('City'); setTimeout(fn, 450); } else fn(); };
      const inWorld = fn => { if (UI.mode !== 'world') { Scenes.go('World'); setTimeout(fn, 450); } else fn(); };
      const toWorldT = (x, y, kind, id) => inWorld(() => { Scenes.world && Scenes.world.cameras.main.pan(x, y, 600, 'Sine.easeInOut'); if (kind) setTimeout(() => UI.openTarget(kind, id), 650); });
      const openB = (bid, tab, extra) => inCity(() => { Scenes.city && Scenes.city.focus(bid); setTimeout(() => UI.openBuilding(bid, tab, extra), 350); });
      if (g.type === 'building') {
        // nếu bị chặn bởi cấp Lâu Đài thì dẫn tới Lâu Đài
        const L = s.b[g.id] || 0;
        return openB(g.id !== 'castle' && L + 1 > (s.b.castle || 1) ? 'castle' : g.id);
      }
      if (g.type === 'train') return openB('barracks', (s.b.barracks || 0) >= D.troops[g.id].unlock ? 'train' : 'up', { troop: g.id });
      if (g.type === 'trainId') return openB('barracks', (s.b.barracks || 0) >= D.troops[g.id].unlock ? 'train' : 'up', { troop: g.id });
      if (g.type === 'stat') {
        if (g.go === 'research') return openB('castle', 'research');
        if (g.go === 'trial' && s.won) { const p = D.strongholds.find(x => x.final).pos; return toWorldT(p[0], p[1]); }
        if (g.go === 'ruin') { const r = D.ruins.find(x => !(s.ruins || {})[x.id]); if (r) return toWorldT(r.pos[0], r.pos[1], 'ruin', r.id); }
        return UI.toast('Mục tiêu nằm trên bản đồ thế giới.');
      }
      if (g.type === 'hero') return openB('tavern', (s.b.tavern || 0) >= D.heroes[g.id].unlock ? 'heroes' : 'up', { hero: g.id });
      const toWorld = (x, y, kind, id) => inWorld(() => { Scenes.world && Scenes.world.cameras.main.pan(x, y, 600, 'Sine.easeInOut'); setTimeout(() => UI.openTarget(kind, id), 650); });
      const H = D.world.home;
      if (g.type === 'camp') {
        const cs = s.world.camps.filter(c => !c.bounty && c.level >= g.level).sort((a, b) => (a.level - b.level) || (Math.hypot(a.x - H[0], a.y - H[1]) - Math.hypot(b.x - H[0], b.y - H[1])));
        if (cs[0]) return toWorld(cs[0].x, cs[0].y, 'camp', cs[0].id);
        return UI.toast('Chưa có trại phù hợp — trại mới sẽ sớm xuất hiện.', true);
      }
      if (g.type === 'gather') {
        const n = s.world.nodes.slice().sort((a, b) => Math.hypot(a.x - H[0], a.y - H[1]) - Math.hypot(b.x - H[0], b.y - H[1]))[0];
        if (n) return toWorld(n.x, n.y, 'node', n.id);
      }
      if (g.type === 'stronghold') { const h = D.strongholds.find(x => x.id === g.id); return toWorld(h.pos[0], h.pos[1], 'hold', h.id); }
    },
    lookUp(c) {
      snd('victory');
      const prev = D.castleLooks[D.castleLooks.indexOf(c.newLook) - 1];
      UI.open(() => `<div class="result win" style="text-align:center"><h3>THĂNG BẬC THÀNH TRÌ</h3>
        <div class="sub">Emberhold đạt Lâu Đài cấp ${c.to}</div>
        <div class="lookup">${prev ? `<img src="${IMG(prev.img)}" class="old">` : ''}<span class="arrowr">➜</span><img src="${IMG(c.newLook.img)}" class="new"></div>
        <div style="font-family:"Playfair Display SC",serif;font-size:26px;color:#ffe08a;margin:4px 0">${c.newLook.name}</div>
        <div class="sub">Diện mạo mới hiển thị ở trong thành và trên bản đồ thế giới.</div>
        <div class="kv" style="justify-content:center"><span>Quà thăng cấp</span><span class="cost">${resHtml(c.got)}</span>${c.it ? `<span>Trang bị</span><span style="color:${UI.rarColor(c.it.rar)}"><b>🎁 ${esc(c.it.name)}</b></span>` : ''}</div>
        <div class="actions" style="justify-content:center"><button class="btn big" id="btn-ok">Tuyệt vời!</button></div></div>`, { live: false });
      UI.cur.bind = p => p.querySelector('#btn-ok').onclick = () => { snd('click'); UI.close(); };
      UI.rerender();
      if (Scenes.city) { const sl = Scenes.city.slots.castle; Scenes.city.cameras.main.flash(500, 255, 220, 150); Scenes.city.cameras.main.shake(300, 0.006); Scenes.city.celebrate('castle', c.newLook.name); }
    },
    openChores(tab) {
      const st = { tab: tab || (G.sideReady() ? 'side' : (G.s.chores && G.s.chores.length ? 'chores' : 'side')), cat: 'all' };
      UI.open(() => {
        const cs = G.s.chores || [], nS = G.sideReady(), nC = G.choresReady();
        const dot = n => n ? ` <span class="pill">${n}</span>` : '';
        const tabs = tabRow([['side', '🗺️', 'Phụ tuyến', nS], ['chores', '📋', 'Việc vặt', nC]], st.tab, 'qtab');
        if (st.tab === 'chores') return `<h3>Nhiệm vụ</h3>${tabs}<div class="sub">Việc nhỏ quanh Emberhold. Xong việc nào nhận rương việc đó (30% có trang bị), việc mới sẽ thay vào ngay.</div>
          <div class="list">${cs.length ? cs.map((c, i) => { const p = G.choreProg(c), ok = p >= c.need;
            return `<div class="rs ${ok ? 'done' : ''}"><span class="ri">${ok ? '🎁' : '📋'}</span><div class="rt"><b>${esc(c.text)}</b>
              <div class="xp"><i style="width:${p / c.need * 100}%;background:linear-gradient(90deg,#f6a53a,#ffe08a)"></i></div><span class="sub">${fmt(p)} / ${fmt(c.need)} · ${resHtml(c.reward)}</span></div>
              ${ok ? `<button class="btn sm green pulse" data-chore="${i}">Nhận</button>` : ''}</div>`; }).join('') : '<div class="sub">Việc vặt mở từ nhiệm vụ 3.</div>'}</div>`;
        const CAT = { eco: ['💰', 'Kinh tế'], war: ['⚔️', 'Quân sự'], exp: ['🧭', 'Khám phá'] };
        const all = G.sideList(), list = all.filter(x => st.cat === 'all' || x.q.cat === st.cat).sort((a, b) => (b.ready - a.ready) || (b.a / b.b - a.a / a.b));
        const done = Object.keys(G.s.side || {}).length, locked = D.sidequests.filter(q => (G.s.b.castle || 1) < q.castle).length;
        const cats = `<div class="cats">${[['all', '✦', 'Tất cả']].concat(Object.entries(CAT).map(([k, v]) => [k, v[0], v[1]])).map(([k, ic, nm]) => `<button class="cat ${st.cat === k ? 'on' : ''}" data-cat="${k}">${ic} ${nm}</button>`).join('')}</div>`;
        return `<h3>Nhiệm vụ</h3>${tabs}<div class="sub">Nhiệm vụ phụ chạy song song với cốt truyện. Đã xong ${done}/${D.sidequests.length}${locked ? ` · ${locked} nhiệm vụ mở thêm khi Lâu Đài lên cấp` : ''}.</div>${cats}
          <div class="list">${list.length ? list.map(({ q, a, b, ready }) => `<div class="dq"><span class="sqi">${CAT[q.cat][0]}</span><div class="dqt"><b>${esc(q.title)}</b><small style="color:var(--ink)">${esc(q.text)}</small>
            <div class="jb"><i style="width:${Math.min(100, a / b * 100)}%"></i></div><small>${fmt(a)}/${fmt(b)} · ${resHtml(q.reward)}${(q.reward.bag || []).map(x => UI.itemImg(x, 20)).join('')}</small></div>
            ${ready ? `<button class="btn sm green pulse" data-side="${q.id}">Nhận</button>` : q.goal.type === 'land' ? `<button class="btn sm" data-sland="${q.goal.id}">Đi ➜</button>` : ''}</div>`).join('') : '<div class="sub">Không còn nhiệm vụ nào ở mục này — nâng Lâu Đài để mở thêm.</div>'}</div>`;
      });
      UI.cur.bind = p => {
        p.querySelectorAll('[data-qtab]').forEach(b => b.onclick = () => { snd('click'); st.tab = b.dataset.qtab; UI.rerender(); });
        p.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { snd('click'); st.cat = b.dataset.cat; UI.rerender(); });
        p.querySelectorAll('[data-chore]').forEach(b => b.onclick = () => { G.claimChore(+b.dataset.chore); UI.rerender(); });
        p.querySelectorAll('[data-sland]').forEach(b => b.onclick = () => { snd('click'); UI.openLands(b.dataset.sland); });
        p.querySelectorAll('[data-side]').forEach(b => b.onclick = () => { const r = G.claimSide(b.dataset.side); if (r.ok) { snd('quest'); UI.toast(`🗺️ Hoàn thành nhiệm vụ phụ — ${UI.gotHtml(r.got)}`); UI.refresh(); } UI.rerender(); });
      };
      UI.rerender();
    },
    openAch() {
      UI.open(() => {
        const s = G.s, got = Object.keys(s.ach || {}).length, mins = Math.round((G.now() - s.started) / 60000);
        const stats = [['Thời gian chơi', mins + ' phút'], ['Trận thắng', s.stats.wins], ['Kẻ địch bị hạ', fmt(s.stats.kills)], ['Quân đã luyện', fmt(G.achStat('trainedAll'))],
          ['Trại cao nhất', s.stats.campMax ? 'Cấp ' + s.stats.campMax : '—'], ['Truy nã đã hạ', s.stats.bounties || 0], ['Thu hoạch tay', fmt(s.stats.harvested || 0)], ['Sức mạnh', fmt(F.power())]];
        const rows = D.achievements.map(a => {
          const v = Math.min(a.need, G.achStat(a.stat)), done = !!(s.ach || {})[a.id];
          return `<div class="rs ${done ? 'done' : ''}"><span class="ri">${a.icon}</span><div class="rt"><b>${a.name}</b> ${done ? '<span class="tag tier t3">Đã đạt</span>' : ''}<div class="sub" style="margin:2px 0">${a.desc}</div>
            ${done ? '' : `<div class="xp"><i style="width:${v / a.need * 100}%;background:linear-gradient(90deg,#f6a53a,#ffe08a)"></i></div><span class="sub">${fmt(v)} / ${fmt(a.need)}</span>`}</div><span class="cost" style="font-size:13px">🪙 ${fmt(a.gold)}</span></div>`;
        }).join('');
        return `<h3>Thành tựu <span class="tag">${got}/${D.achievements.length}</span></h3><div class="sub">Phần thưởng tự động vào kho khi đạt.</div>
          <div class="kv" style="grid-template-columns:repeat(4,auto 1fr);font-size:13px">${stats.map(([k, v]) => `<span>${k}</span><span><b>${v}</b></span>`).join('')}</div>
          <div class="list">${rows}</div>`;
      });
    },
    chapterIntro() {
      snd('victory');
      UI.open(() => `<div class="result win" style="text-align:center"><div class="sub" style="letter-spacing:3px">CHƯƠNG 2</div><h3>ĐẾ CHẾ TRỖI DẬY</h3>
        <div style="margin:10px auto;max-width:460px;line-height:1.5">Hắc Long đã gục, nhưng tro tàn của Binh đoàn vẫn âm ỉ khắp các vùng đất. Hãy đưa Emberhold từ một pháo đài trở thành đế chế: nâng Lâu Đài tới cấp 40, rèn quân tinh nhuệ T2–T4 và quét sạch những Thành Lũy Hắc Hỏa cuối cùng.</div>
        <div class="tierup" style="grid-template-columns:repeat(4,1fr)">${['b_castle4', 'b_castle5', 'b_castle7', 'b_castle9'].map((im, k) => `<div><img src="${IMG(im)}"><small>Lâu Đài ${[15, 20, 30, 40][k]}</small></div>`).join('')}</div>
        <div class="actions" style="justify-content:center"><button class="btn big" id="btn-ok">Tiến lên!</button></div></div>`, { live: false });
      UI.cur.bind = p => p.querySelector('#btn-ok').onclick = () => { snd('click'); UI.close(); };
    },
    // ---------- giao chiến ----------
    clashBanner(rep) {
      const el = document.createElement('div'); el.className = 'clash ' + (rep.kind === 'raid' ? 'raid' : '');
      el.innerHTML = `<div class="cl-in"><span class="cl-sw">⚔️</span><div><b>${rep.kind === 'raid' ? 'THÀNH BỊ TẤN CÔNG!' : 'GIAO CHIẾN!'}</b><small>${esc(rep.name)}</small></div><span class="cl-sw r">⚔️</span></div>`;
      $('#ui').appendChild(el); setTimeout(() => el.classList.add('out'), 1100); setTimeout(() => el.remove(), 1600);
    },
    sideInfo(rep, side) {
      if (side === 'A') {
        const h = rep.hero && D.heroes[rep.hero];
        return { name: rep.kind === 'raid' ? 'Quân thủ thành' : 'Emberhold', sub: h ? `${h.name} · Cấp ${rep.heroLv}` : 'Không anh hùng', img: h ? h.img : D.troops[Object.keys(rep.army)[0]]?.img };
      }
      const ids = Object.keys(rep.enemy), boss = ids.find(k => D.enemies[k].cls === 'boss'), top = boss || ids.sort((a, b) => rep.enemy[b] - rep.enemy[a])[0];
      return { name: rep.name.replace('Đột kích: ', ''), sub: rep.level ? `Cấp ${rep.level}` : (boss ? D.enemies[boss].name : ''), img: D.enemies[top].img };
    },
    vsBar(rep, res) {
      UI._vs = { rep, res }; let el = $('#vsbar'); if (!el) { el = document.createElement('div'); el.id = 'vsbar'; $('#ui').appendChild(el); }
      const A = UI.sideInfo(rep, 'A'), B = UI.sideInfo(rep, 'B');
      const buffs = (rep.extra || []).filter(b => b.src === 'item').map(b => `<img src="${IMG({ atk: 'i_atk', def: 'i_def', hp: 'i_hp' }[b.stat])}" title="+${Math.round(b.v * 100)}% ${b.stat}">`).join('');
      const gear = (rep.extra || []).filter(b => !b.src && rep.kind !== 'raid').length;
      el.innerHTML = `<div class="vs-side a"><img class="vs-por" src="${IMG(A.img)}"><div class="vs-txt"><b>${esc(A.name)}</b><small>${esc(A.sub)}</small><div class="vs-bar"><i id="vs-a"></i></div><span class="vs-n" id="vs-na"></span>
          <div class="vs-buffs">${buffs}${gear ? `<span title="Trang bị anh hùng">🛡×${gear}</span>` : ''}</div></div></div>
        <div class="vs-mid"><div class="vs-logo">VS</div><div class="vs-dots" id="vs-dots">${Array.from({ length: D.combat.rounds }, () => '<i></i>').join('')}</div><small id="vs-round">Chuẩn bị</small></div>
        <div class="vs-side b"><div class="vs-txt"><b>${esc(B.name)}</b><small>${esc(B.sub)}</small><div class="vs-bar"><i id="vs-b"></i></div><span class="vs-n" id="vs-nb"></span></div><img class="vs-por" src="${IMG(B.img)}"></div>`;
      UI.vsUpdate(res);
    },
    vsUpdate(res) {
      const f = side => { const st = res[side]; let c = 0, s0 = 0, p = 0, p0 = 0; st.forEach(x => { c += Math.max(0, x.count); s0 += x.start; p += x.pool; p0 += x.start * x.hp; }); return { c, s0, r: p0 ? p / p0 : 0 }; };
      const a = f('A'), b = f('B'), ea = $('#vs-a'), eb = $('#vs-b'); if (!ea) return;
      ea.style.width = a.r * 100 + '%'; eb.style.width = b.r * 100 + '%';
      $('#vs-na').textContent = `${fmt(a.c)} / ${fmt(a.s0)} quân`; $('#vs-nb').textContent = `${fmt(b.c)} / ${fmt(b.s0)} quân`;
    },
    vsRound(i, n) {
      const d = $('#vs-dots'); if (!d) return;
      [...d.children].forEach((x, k) => { x.className = k < i ? 'done' : k === i ? 'on' : ''; if (k >= n && k > i) x.className = 'skip'; });
      $('#vs-round').textContent = i === 0 ? 'Hiệp 1 · Loạt bắn mở màn' : `Hiệp ${i + 1}`;
    },
    vsClear() { const el = $('#vsbar'); if (el) el.remove(); },
    battleStats(rep) {
      const res = UI._vs && UI._vs.rep === rep ? UI._vs.res : null, by = {};
      if (res) for (const ev of res.rounds) for (const e of ev) if (e.side === 'A' && !e.skill) { const id = res.A[e.from].id; by[id] = by[id] || { dmg: 0, kill: 0 }; by[id].dmg += e.dmg; by[id].kill += e.killed || 0; }
      const mvp = Object.keys(by).sort((a, b) => by[b].dmg - by[a].dmg)[0];
      return { by, mvp };
    },
    battleResult(rep, onClose) {
      snd(rep.win ? 'victory' : 'defeat');
      const sent = Object.values(rep.army).reduce((a, b) => a + b, 0), lost = Object.values(rep.losses).reduce((a, b) => a + b, 0);
      const ratio = sent ? lost / sent : 1, stars = !rep.win ? 0 : ratio < 0.1 ? 3 : ratio < 0.3 ? 2 : 1;
      const kills = Object.keys(rep.enemy).reduce((a, k) => a + rep.enemy[k], 0);
      const { by, mvp } = UI.battleStats(rep);
      const cards = Object.keys(rep.army).map(k => { const u = D.troops[k], l = rep.losses[k] || 0, sv = rep.survivors[k] || 0;
        return `<div class="rc ${k === mvp && rep.win ? 'mvp' : ''}">${k === mvp && rep.win ? '<span class="mvp-t">MVP</span>' : ''}${TI(k)}<b>${tierTag(k)} ${u.name}</b>
          <div class="rc-bar"><i style="width:${(sv / rep.army[k]) * 100}%"></i></div><small>${fmt(sv)}/${fmt(rep.army[k])} · <span style="color:#ff9a7a">−${fmt(l)}</span></small>${by[k] ? `<small class="dm">⚔ ${fmt(Math.round(by[k].dmg))} sát thương</small>` : ''}</div>`; }).join('');
      const rewards = [];
      if (rep.win && rep.reward) for (const r of ['food', 'wood', 'gold']) if (rep.reward[r]) rewards.push(`<div class="rw"><span class="rwi">${RI[r]}</span><b>${fmt(rep.reward[r])}</b><small>${D.resources[r].name}</small></div>`);
      if (rep.win && rep.hero && rep.xp) rewards.push(`<div class="rw"><span class="rwi">⭐</span><b>${fmt(rep.xp)}</b><small>XP ${D.heroes[rep.hero].name}</small></div>`);
      if (rep.item) rewards.push(`<div class="rw gear" style="border-color:${UI.rarColor(rep.item.rar)}"><span class="rwi">${D.gear.slots[rep.item.slot].icon}</span><b style="color:${UI.rarColor(rep.item.rar)}">${esc(rep.item.name)}</b><small>${UI.itemLine(rep.item)}</small></div>`);
      if (rep.bag) rewards.push(`<div class="rw bagi">${UI.itemImg(rep.bag, 40)}<b>${D.consumables[rep.bag].name}</b><small>vào Túi đồ</small></div>`);
      const A = UI.sideInfo(rep, 'A'), B = UI.sideInfo(rep, 'B');
      UI.open(() => `<div class="result2 ${rep.win ? 'win' : 'lose'}">
        <div class="r2-ribbon"><span>${rep.win ? 'CHIẾN THẮNG' : 'THẤT BẠI'}</span></div>
        <div class="r2-stars">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}">★</i>`).join('')}</div>
        <div class="r2-vs"><div><img src="${IMG(A.img)}"><b>${esc(A.name)}</b><small>${esc(A.sub)}</small></div><span>VS</span><div><img src="${IMG(B.img)}"><b>${esc(B.name)}</b><small>${esc(B.sub)}</small></div></div>
        <div class="r2-sum"><span>⏱ ${rep.rounds} hiệp</span><span>⚔ Hạ ${fmt(rep.win ? kills : Object.values(rep.enemy).reduce((a, b) => a + b, 0) - 0)} địch</span><span>💀 Tổn thất ${Math.round(ratio * 100)}%</span><span>⛑ Cứu ${Math.round(G.wounded() * 100)}% thương binh</span></div>
        <div class="r2-h">Quân ta</div><div class="r2-cards">${cards}</div>
        ${rewards.length ? `<div class="r2-h">Phần thưởng</div><div class="r2-rw">${rewards.join('')}</div><div class="sub" style="text-align:center">${rep.kind === 'raid' ? 'Emberhold đứng vững! Chiến lợi phẩm đã vào kho.' : 'Tài nguyên về kho khi quân trở về thành.'}</div>` : ''}
        ${rep.kind === 'raid' && !rep.win && rep.loot ? `<div class="warn">Binh đoàn Tro đã cướp ${resHtml(rep.loot)}. Nâng Nhà Kho (Kho Ngầm) và Cổng Thành để giữ của.</div>` : ''}
        ${!rep.win && rep.kind !== 'raid' ? `<div class="warn">Gợi ý: dùng ⚡ Đề xuất đội hình, buff 🎒 Lệnh Công Kích/Khiên Thép trước trận, nâng bậc quân ở Doanh Trại.</div>` : ''}
        <div class="actions" style="justify-content:center"><button class="btn big" id="btn-ok">Tiếp tục</button></div></div>`, { live: false });
      UI.cur.bind = p => p.querySelector('#btn-ok').onclick = () => { snd('click'); UI.close(); onClose && onClose(); };
      UI.rerender();
    },

    victoryEnd() {
      const s = G.s, mins = Math.round((G.now() - s.started) / 60000);
      UI.open(() => `<div class="result win"><h3>VALERIA HỒI SINH</h3>
        <p style="line-height:1.6;color:#eedfbf">Hắc Long Vyrmax gục ngã trên tàn tích Lửa Mẹ. Morwen thắp lại ngọn lửa bằng tàn lửa cuối cùng trong tay nàng, và ánh sáng lan ra từ Thành Tro tới tận Emberhold.
        Dân Valeria trở về, và họ gọi bạn là <b>Người Mang Vương Miện Tro Tàn</b>.</p>
        <div class="kv"><span>Thời gian chơi</span><span>${mins} phút</span><span>Trận thắng</span><span>${s.stats.wins}</span><span>Kẻ địch bị hạ</span><span>${fmt(s.stats.kills)}</span><span>Sức mạnh</span><span>${fmt(F.power())}</span></div>
        <div class="actions" style="justify-content:center"><button class="btn big" id="btn-ok">Tiếp tục cai trị</button></div></div>`, { live: false });
      UI.cur.bind = p => p.querySelector('#btn-ok').onclick = () => UI.close();
      UI.rerender();
    },

    showAway() {
      const a = G.away; if (!a) return; G.away = null;
      const items = [];
      const resTxt = Object.keys(a.res).filter(r => a.res[r] >= 1).map(r => `${RI[r]} ${fmt(a.res[r])}`).join(' ');
      if (resTxt) items.push(['🌾', 'Tài nguyên tích trên công trình', resTxt + ' — chạm bong bóng để thu']);
      for (const b of a.built) items.push(['🏗️', `${D.buildings[b.id].name} lên cấp ${b.to}`, '']);
      for (const r of a.researched) items.push(['📜', `Nghiên cứu xong ${D.research[r].name}`, '']);
      if (a.trained > 0) items.push(['⚔️', `${fmt(a.trained)} binh sĩ đã luyện xong`, '']);
      for (const r of a.reps) items.push([r.win ? '🏆' : '💀', `${r.win ? 'Thắng' : 'Thua'} tại ${r.name}`, r.reward ? resHtml(r.reward) : '']);
      if (a.home > 0) items.push(['🏠', `${a.home} đoàn quân đã về thành`, '']);
      if (!items.length) return;
      UI.open(() => `<h3>Chào mừng trở lại, Điện hạ!</h3><div class="sub">Bạn đã vắng mặt ${fmtT(a.secs)}. Trong lúc đó tại Emberhold:</div>
        <div class="list">${items.map(([i, t, d]) => `<div class="rs"><span class="ri">${i}</span><div class="rt"><b>${t}</b>${d ? `<div class="sub" style="margin:2px 0">${d}</div>` : ''}</div></div>`).join('')}</div>
        <div class="actions" style="justify-content:center"><button class="btn big" id="btn-ok">Tiếp tục</button></div>`, { live: false });
      UI.cur.bind = p => p.querySelector('#btn-ok').onclick = () => { snd('click'); UI.close(); };
      UI.rerender();
    },
    openMenu() {
      UI.open(() => `<h3>Tùy chọn</h3><div class="sub">Tiến trình được tự động lưu trên trình duyệt này.</div>
        <div class="kv"><span>Âm thanh</span><span><button class="btn sm" id="m-mute">${G.s.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}</button></span>
        <span>Nhạc nền</span><span class="slider" style="margin:0"><input id="v-music" type="range" min="0" max="100" value="${Math.round(Snd.vol().music * 100)}"><span class="n" id="v-music-n">${Math.round(Snd.vol().music * 100)}%</span></span>
        <span>Hiệu ứng</span><span class="slider" style="margin:0"><input id="v-sfx" type="range" min="0" max="100" value="${Math.round(Snd.vol().sfx * 100)}"><span class="n" id="v-sfx-n">${Math.round(Snd.vol().sfx * 100)}%</span></span>
        <span>Hình ảnh</span><span class="tabs" style="margin:0">${[['high', 'Nét nhất'], ['mid', 'Vừa'], ['low', 'Tiết kiệm']].map(([k, n]) => `<button class="tab ${(localStorage.getItem('ec_gfx') || 'high') === k ? 'on' : ''}" data-gfx="${k}">${n}</button>`).join('')}</span>
        <span>Rung màn hình</span><span><button class="btn sm ghost" id="m-shake">${G.s.lessShake ? 'Nhẹ' : 'Đầy đủ'}</button></span>
        ${window.EC_NATIVE && EC_NATIVE.on ? `<span>Nhắc việc xong</span><span><button class="btn sm ghost" id="m-noti">${G.s.notify ? 'Bật' : 'Tắt'}</button></span>` : ''}
        ${Acct.current() ? `<span>Tài khoản</span><span><button class="btn sm red" id="m-del">Xóa tài khoản ${esc(Acct.display())}</button></span>` : ''}
        <span>Quyền riêng tư</span><span>Game không thu thập dữ liệu; mọi thứ nằm trên máy của bạn.</span>
        <span>Phím tắt</span><span>M bản đồ/thành · Q đi tới nhiệm vụ · R báo cáo · A thành tựu · V việc vặt · Space nhận thưởng · Esc đóng</span>
        <span>Hướng dẫn</span><span>Nhiệm vụ chính ở góc trái dẫn đường. Khắc chế: Kiếm Sĩ ▶ Kỵ Binh ▶ Cung Thủ ▶ Kiếm Sĩ. Pháp Sư đánh lan.</span></div>
        <div class="sub" style="margin-top:12px"><b style="color:var(--ink)">Sao lưu tiến trình</b> — tiến trình chỉ nằm trên trình duyệt này. Sao chép mã để mang sang máy khác.</div>
        <div class="actions"><button class="btn blue sm" id="m-export">📋 Sao chép mã sao lưu</button><button class="btn ghost sm" id="m-show">Hiện mã</button></div>
        <textarea id="m-code" placeholder="Dán mã sao lưu vào đây để khôi phục" style="width:100%;height:64px;margin-top:8px;background:#0008;color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:8px;font-size:12px;font-family:monospace"></textarea>
        <div class="actions"><button class="btn sm" id="m-import">Khôi phục từ mã</button><span class="warn" id="m-msg"></span></div>
        <div class="actions"><button class="btn red sm" id="m-reset">Xóa tiến trình & chơi lại</button></div>`, { live: false });
      UI.cur.bind = p => {
        p.querySelector('#m-mute').onclick = () => { G.s.muted = !G.s.muted; Snd.mute(G.s.muted); G.save(); UI.rerender(); };
        p.querySelectorAll('[data-gfx]').forEach(b => b.onclick = () => { try { localStorage.setItem('ec_gfx', b.dataset.gfx); } catch (e) { } G.save(); location.reload(); });
        p.querySelector('#m-shake').onclick = () => { G.s.lessShake = !G.s.lessShake; G.save(); UI.rerender(); };
        const nt = p.querySelector('#m-noti'); if (nt) nt.onclick = async () => { G.s.notify = G.s.notify ? false : await EC_NATIVE.askNotify(); G.save(); UI.rerender(); };
        const dl = p.querySelector('#m-del'); if (dl) dl.onclick = () => { if (dl.dataset.c) { Acct.remove(); location.reload(); } else { dl.dataset.c = 1; dl.textContent = 'Chạm lần nữa: xóa hẳn tài khoản và tiến trình'; } };
        for (const k of ['music', 'sfx']) {
          const r = p.querySelector('#v-' + k);
          r.oninput = () => { G.s.vol = Object.assign(Snd.vol(), { [k]: r.value / 100 }); p.querySelector('#v-' + k + '-n').textContent = r.value + '%'; Snd.applyVol(); };
          r.onchange = () => { G.save(); if (k === 'sfx') snd('coin'); };
        }
        p.querySelector('#m-export').onclick = async () => {
          const code = G.exportSave(); p.querySelector('#m-code').value = code;
          try { await navigator.clipboard.writeText(code); UI.toast('📋 Đã sao chép mã sao lưu'); } catch (e) { p.querySelector('#m-code').select(); UI.toast('Mã đã hiện trong ô — hãy tự sao chép'); }
        };
        p.querySelector('#m-show').onclick = () => { p.querySelector('#m-code').value = G.exportSave(); p.querySelector('#m-code').select(); };
        p.querySelector('#m-import').onclick = () => {
          const code = p.querySelector('#m-code').value; if (!code.trim()) return;
          const err = G.importSave(code);
          if (err) { p.querySelector('#m-msg').textContent = err; snd('error'); return; }
          p.querySelector('#m-msg').textContent = 'Đã khôi phục — đang tải lại…'; setTimeout(() => location.reload(), 600);
        };
        p.querySelector('#m-reset').onclick = () => { if (p.querySelector('#m-reset').dataset.c) { G.reset(); location.reload(); } else { p.querySelector('#m-reset').dataset.c = 1; p.querySelector('#m-reset').textContent = 'Chạm lần nữa để xác nhận'; } };
      };
      UI.rerender();
    },

    // ---------- tutorial ----------
    targetRect(tg) {
      if (tg.startsWith('btn:')) {
        const el = document.getElementById('btn-' + tg.slice(4));
        if (!el || !el.offsetParent) return null;
        const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height };
      }
      if (UI.isOpen()) return null;
      if (tg.startsWith('plot:') && UI.mode === 'city' && Scenes.city) return Scenes.city.screenRectOf(tg.slice(5));
      if (tg.startsWith('map:') && UI.mode === 'world' && Scenes.world) return Scenes.world.screenRectOfCamp1();
      return null;
    },
    // mẹo hiện một lần khi tính năng vừa mở; mở đúng bảng hoặc bấm "ẩn" là xong
    TIPS: [
      { id: 'land', el: '#lbar [data-l="map"]', say: 'Trinh sát báo về: ngoài kia còn tám vùng đất. Phá cửa ải để có mỏ lớn, sinh vật lạ và sức mạnh vĩnh viễn.', when: () => (G.s.b.castle || 1) >= 7 },
      { id: 'nk', el: '#lbar [data-l="nk"]', say: 'Bảy ngày Tân Vương bắt đầu! Mỗi ngày năm việc nhỏ, quà cuối là khung vàng độc quyền.', when: () => G.nkOn && G.nkOn() },
      { id: 'ev', el: '#btn-ev', say: 'Trung Tâm Sự Kiện đã mở! Cứ 4 giờ có một cuộc đua mới, làm việc thường ngày cũng có rương.', when: () => G.liveOn && G.liveOn() },
      { id: 'exp', el: '#lbar [data-l="exp"]', say: 'Đội anh hùng có thể tự viễn chinh. Rương quà đầy dần cả khi Điện hạ nghỉ ngơi.', when: () => G.expOpen && G.expOpen() },
      { id: 'hol', el: '#lbar [data-l="hol"]', say: 'Lễ hội đang diễn ra! Đổi vật phẩm lễ lấy quà và khung độc quyền trước khi khép lại.', when: () => G.liveOn && G.liveOn() && G.holInfo() && G.s.live.hol.cur >= 40 },
    ],
    tipDone(id) { G.s.tips = G.s.tips || {}; if (!G.s.tips[id]) { G.s.tips[id] = 1; G.save(); } },
    updateTut() {
      const el = $('#tut'), q = G.questDef();
      let say, rect = null, tip = null;
      // mẹo thu hoạch (một lần)
      const hv = !G.s.tipHarvest && UI.mode === 'city' && !UI.isOpen() && Scenes.city && G.prodIds().find(b => Scenes.city.bubbleRect(b));
      if (hv) { say = 'Tài nguyên đã tích trên công trình! Chạm vào bong bóng để thu hoạch về kho.'; rect = Scenes.city.bubbleRect(hv); }
      else if (!q || !q.tutorial || UI.mode === 'battle' || UI.tutHidden[q.id]) {
        const tp = UI.mode !== 'battle' && !UI.isOpen() && !document.querySelector('#reveal') && UI.TIPS.find(t => !(G.s.tips || {})[t.id] && t.when()), e = tp && document.querySelector(tp.el);
        if (!e || !e.offsetParent) { el.classList.add('hidden'); UI._tk = null; return; }
        tip = tp; say = tp.say; const z = e.getBoundingClientRect(); rect = { x: z.left, y: z.top, w: z.width, h: z.height };
      }
      else if (G.s.questClaim) { say = 'Làm tốt lắm, thưa Điện hạ! Hãy nhận thưởng nhiệm vụ ở góc trái.'; rect = UI.targetRect('btn:claim');
        if (UI.isOpen()) { const x = $('#modal .panel > .x'), z = x && x.getBoundingClientRect(); if (z) { say = 'Làm tốt lắm! Đóng bảng này rồi nhận thưởng nhiệm vụ.'; rect = { x: z.left, y: z.top, w: z.width, h: z.height }; } } }
      else {
        const steps = q.tutorial.slice();
        if (q.goal.type === 'hero' && !G.s.b.tavern) steps.push({ target: 'btn:upgrade', say: 'Nhấn Xây dựng.' });
        if (q.goal.type === 'hero') steps.push({ target: 'btn:recruit', say: 'Chọn Hiệp Sĩ Aldric rồi nhấn Chiêu mộ.' });
        if (q.goal.type === 'building' || q.goal.type === 'hero') steps.push({ target: 'btn:speed', say: 'Còn dưới 15 giây, Điện hạ được hoàn thành ngay miễn phí!' });
        if (q.goal.type === 'camp') steps.push({ target: 'btn:act', say: 'Nhấn Tấn công.' }, { target: 'btn:go', say: 'Chọn quân và anh hùng rồi nhấn Hành quân!' });
        let pick = steps[0];
        for (const st of steps) { const r = UI.targetRect(st.target); if (r) { pick = st; rect = r; } }
        if (q.goal.type === 'camp' && G.s.marches.some(m => m.kind === 'camp')) { pick = { say: 'Quân ta đang hành quân. Trận đánh sẽ tự bắt đầu khi tới nơi!' }; rect = null; }
        if (q.goal.type === 'building' && G.s.queue.some(x => x.id === q.goal.id) && !rect) { pick = { say: 'Thợ đang thi công. Khi còn dưới 15 giây, nút "Miễn phí" sẽ hiện ở góc dưới bên trái.' }; }
        if (q.goal.type === 'train' && G.s.train) {   // đang luyện: chỉ vào nút hoàn thành miễn phí nếu có, không thì bảo chờ
          const f = [...document.querySelectorAll('#btn-tspeed.green,#status [data-st]')].find(e => e.offsetParent && (!UI.isOpen() || e.closest('#modal'))), z = f && f.getBoundingClientRect();
          pick = { say: z ? 'Còn dưới 15 giây, Điện hạ được hoàn thành ngay miễn phí!' : 'Binh sĩ đang được huấn luyện. Chờ một chút nhé!' }; rect = z ? { x: z.left, y: z.top, w: z.width, h: z.height } : null;
        }
        say = pick.say;
      }
      // mục tiêu nằm dưới mép bảng → cuộn bảng tới
      if (rect && UI.isOpen()) { const p = $('#modal .panel'), z = p && p.getBoundingClientRect(); if (z && p.scrollHeight > p.clientHeight) { const d = rect.y + rect.h + 14 - z.bottom, up = z.top + 60 - rect.y; const s0 = p.scrollTop; if (d > 0) p.scrollTop += d; else if (up > 0 && p.scrollTop > 0) p.scrollTop -= up; rect = Object.assign({}, rect, { y: rect.y - (p.scrollTop - s0) }); } }
      // mục tiêu nằm ngoài màn hình -> đưa camera tới
      // bị nút HUD che (màn nhỏ): bấm vào sẽ trúng nút khác → cũng lia lại
      const cv_ = rect && !UI.isOpen() && document.elementFromPoint(rect.x + rect.w / 2, rect.y + rect.h / 2), under = cv_ && cv_.closest && cv_.closest('#nav,#quickbar,#lbar,#quest,#status') && !(G.s.questClaim || hv);
      if (rect && !UI.isOpen() && (under || rect.x < 0 || rect.y < 60 || rect.x + rect.w > innerWidth || rect.y + rect.h > innerHeight - 150)) {
        const fk = (q ? q.id : '') + (G.s.questClaim ? 'c' : '') + say;
        if (UI._focusKey !== fk || Date.now() - UI._focusAt > 2200) {   // chưa vào tầm nhìn thì lia lại
          UI._focusKey = fk; UI._focusAt = Date.now();
          const st = ((q && q.tutorial) || []).find(x => x.say === say);
          if (st && st.target.startsWith('plot:') && Scenes.city) Scenes.city.focus(st.target.slice(5));
          if (st && st.target.startsWith('map:') && Scenes.world) Scenes.world.focusCamp1();
        }
      }
      // mục tiêu còn ngoài màn hoặc nằm dưới thanh trên cùng: chưa vẽ khung, tránh chỉ nhầm chỗ
      if (rect && !UI.isOpen() && !(G.s.questClaim && !hv)) { const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2; if (cx < 8 || cx > innerWidth - 8 || cy < 52 || cy > innerHeight - 8) rect = null; }
      const key = say + (rect ? Math.round(rect.x) + ',' + Math.round(rect.y) + ',' + Math.round(rect.w) : '');
      el.classList.remove('hidden');
      if (UI._tk === key) return; UI._tk = key;
      el.innerHTML = `<div class="bubble">${Rig.html('h_maren', 'mrn')}<div class="say"><button class="skip" id="tut-skip">ẩn</button><b>Cố vấn Maren</b>${esc(say)}</div></div>
        ${rect ? `<div class="ring" style="left:${rect.x - 6}px;top:${rect.y - 6}px;width:${rect.w + 12}px;height:${rect.h + 12}px"></div>
        <svg class="arrow" viewBox="0 0 54 54" style="left:${rect.x + rect.w / 2}px;top:${rect.y - 4}px"><path d="M27 52 L6 26 H18 V3 H36 V26 H48 Z" fill="#ffd06a" stroke="#7a3e0a" stroke-width="3" stroke-linejoin="round"/></svg>` : ''}`;
      const sk = $('#tut-skip'); if (sk) sk.onclick = () => { if (hv) G.s.tipHarvest = 1; else if (tip) UI.tipDone(tip.id); else UI.tutHidden[q.id] = true; UI.updateTut(); };
      // khi modal mở, bong bóng thoại không che nút ở cuối bảng
      const b = el.querySelector('.bubble'); if (b && UI.isOpen()) { b.style.bottom = 'auto'; b.style.top = 'calc(env(safe-area-inset-top) + 8px)'; b.style.opacity = '.96'; }
      else if (b && rect) {   // lời thoại đè lên chỗ cần bấm → dời lên trên hoặc xuống dưới khung sáng
        const z = b.getBoundingClientRect(), hit = z.left < rect.x + rect.w + 6 && z.right > rect.x - 6 && z.top < rect.y + rect.h + 6 && z.bottom > rect.y - 62;
        if (hit) { const up = rect.y - 66 - z.height; if (up > 60) { b.style.bottom = 'auto'; b.style.top = up + 'px'; } else { b.style.bottom = 'auto'; b.style.top = Math.min(innerHeight - z.height - 6, rect.y + rect.h + 14) + 'px'; } }
      }
    },
  };
})();
