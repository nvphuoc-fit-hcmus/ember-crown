// Ember Crown — lõi hệ thống: state, kinh tế, hàng đợi, hành quân, nhiệm vụ, lưu game.
(function () {
  const D = window.GAME_DATA;
  const SAVE_BASE = 'ember-crown-save-v1';
  let SAVE_KEY = SAVE_BASE;
  try { const u = localStorage.getItem('ember-session'); if (u) SAVE_KEY = SAVE_BASE + ':' + u; } catch (e) { }
  const now = () => Date.now() + (G.warp || 0);
  const fmtN = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : String(n);

  // ---------- tiện ích ----------
  const fmt = n => {
    n = Math.floor(n);
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + 'K';
    return n.toLocaleString('vi-VN');
  };
  const fmtT = s => {
    s = Math.max(0, Math.ceil(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    if (h >= 48) return `${Math.floor(h / 24)} ngày ${h % 24}g`;
    if (h) return `${h}g ${m}p`;
    if (m) return `${m}p ${String(x).padStart(2, '0')}s`;
    return `${x}s`;
  };
  function seeded(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // ---------- công thức ----------
  const F = {
    cost(bid, L) {
      const g = D.growth, b = D.buildings[bid], m = g.cost ** (Math.min(L, g.knee) - 1) * g.cost2 ** Math.max(0, L - g.knee), o = {};
      for (const r in b.base) o[r] = Math.round(b.base[r] * m / 5) * 5;
      return o;
    },
    time(bid, L) { const g = D.growth; return D.buildings[bid].baseTime * g.time ** (Math.min(L, g.knee) - 1) * g.time2 ** Math.max(0, L - g.knee) * Math.max(0.4, 1 - (G.s ? F.eco('build') + F.vipVal('build') + F.live('build') : 0)); },
    // hiệu ứng sự kiện đang mở (cuối tuần, dịp lễ) — live.js ghi đè
    live() { return 0; },
    // hiệu ứng công trình: tuyến tính tới cấp 10, sau đó chậm lại và có trần
    eff(bid, L) { const e = D.buildings[bid].effect; if (L === undefined) L = (G.s && G.s.b[bid]) || 0; const v = e.per * Math.min(L, 10) + (e.per2 || e.per) * Math.max(0, L - 10); return e.cap != null ? Math.min(e.cap, v) : v; },
    vault() { return F.vaultAt((G.s && G.s.b.warehouse) || 0); },
    prodOf(bid, L) {
      const e = D.buildings[bid].effect;
      if (e.type !== 'prod' || L <= 0) return 0;
      const g = D.growth;
      return e.base * L * (1 + g.prodLevelBonus * Math.min(L - 1, g.knee - 1) + g.prodBonus2 * Math.max(0, L - g.knee)) * (1 + (G.s ? F.eco('prod') + F.buff('prod') + F.live('prod') : 0));
    },
    rate(res) { let s = 0; for (const id in D.buildings) if (D.buildings[id].effect.res === res) s += F.prodOf(id, G.s.b[id] || 0); return s; },
    eco(k) { let v = 0; const R = G.s.research || {}; for (const id in R) { const e = D.research[id] && D.research[id].eco; if (e && e[k]) v += e[k] * R[id]; } return v; },
    rCost(id, L) { const c = D.researchCost, k = c.knee || 99, o = {}; for (const r in c.base) o[r] = Math.round(c.base[r] * c.growth ** (Math.min(L, k) - 1) * (c.growth2 || c.growth) ** Math.max(0, L - k) / 10) * 10; return o; },
    rTime(id, L) { const c = D.researchCost, k = c.knee || 99; return c.time * c.timeGrowth ** (Math.min(L, k) - 1) * (c.timeGrowth2 || c.timeGrowth) ** Math.max(0, L - k) * (1 - F.live('research')); },
    cap() { return F.capAt(G.s.b.warehouse || 1); },
    capAt(L) { const e = D.buildings.warehouse.effect, g = D.growth; L = Math.max(1, L); return Math.round(e.base * e.growth ** (Math.min(L, g.knee) - 1) * g.storage2 ** Math.max(0, L - g.knee)); },
    vaultAt(L) { const g = D.growth; return Math.round(F.capAt(L) * Math.min(g.vaultCap, g.vaultPer * L)); },
    marchCap(heroId) {
      const e = D.buildings.castle.effect;
      let c = e.base + e.per * (G.s.b.castle || 1);
      if (heroId && G.s.heroes[heroId]) c += D.heroXp.marchPerLevel * G.s.heroes[heroId].lv;
      return Math.round(c * (1 + F.eco('cap')));
    },
    maxMarches() { const L = G.s.b.castle || 1; return Math.min(3, 1 + Math.floor(L / 4)) + (L >= 20 ? 1 : 0) + (L >= 30 ? 1 : 0) + D.vip.marchAt.filter(x => F.vipLv() >= x).length; },
    batch() { const e = D.buildings.barracks.effect, L = G.s.b.barracks || 0; return L ? e.batchBase + e.batchPer * L : 0; },
    trainTime(tid, n) { const e = D.buildings.barracks.effect, L = G.s.b.barracks || 1; return D.troops[tid].time * n * (1 - e.speedPer * (L - 1)) * (1 - F.vipVal('train')) * (1 - F.live('train')); },
    heroCap() { return G.s.b.tavern || 0; },
    xpNeed(lv) { const h = D.heroXp; return Math.round(h.base * h.growth ** (Math.min(lv, 10) - 1) * h.growth2 ** Math.max(0, lv - 10)); },
    builders() { return D.builders + D.builderUnlocks.filter(x => (G.s.b.castle || 1) >= x).length + D.vip.builderAt.filter(x => F.vipLv() >= x).length + ((G.s.perk && G.s.perk.builder) ? 1 : 0); },
    // ----- VIP (v2.3) -----
    vipLv(pts) { const P = D.vip.pts, v = pts != null ? pts : ((G.s && G.s.vip && G.s.vip.pts) || 0); let L = 0; while (L < D.vip.max && v >= P[L + 1]) L++; return L; },
    vipVal(k) { return G.s ? D.vip.perLevel[k] * F.vipLv() : 0; },
    freeSec() { return D.vip.freeSpeedSecBase + D.vip.freeSpeedSecPer * (G.s ? F.vipLv() : 0); },
    look(L) { let t = D.castleLooks[0]; for (const x of D.castleLooks) if (L >= x.min) t = x; return t; },
    castleReqs(to) { const out = []; for (const r of D.castleReq) if (to >= r.from) for (const b in r.need) out.push({ id: b, lv: Math.max(1, to + r.need[b]) }); return out; },
    castleReward(L) { const c = D.castleReward, o = {}; for (const r in c.base) o[r] = Math.round(c.base[r] * c.growth ** (L - 1) / 10) * 10; return o; },
    speedCost(rem) { return rem <= F.freeSec() ? 0 : Math.ceil(rem * D.speedup.goldPerSec); },
    gemCost(rem) { return rem <= F.freeSec() ? 0 : Math.max(1, Math.ceil((rem - F.freeSec()) / 60 * D.gems.speedPerMin)); },
    power() {
      let p = Combat.power(D, G.s.troops);
      for (const id in G.s.b) p += (G.s.b[id] || 0) * 40;
      for (const h in G.s.heroes) p += G.s.heroes[h].lv * 120;
      for (const m of G.s.marches) p += Combat.power(D, m.army);
      return Math.round(p);
    },
    dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); },
    marchTime(pos) { return Math.max(D.world.minMarch, F.dist(D.world.home, pos) / (D.world.speed * (1 + F.eco('speed') + F.buff('speed')))); },
    // buff vật phẩm đang chạy (theo loại: atk/def/hp/speed/prod)
    buff(type, at) { const s = G.s; if (!s || !s.buffs) return 0; const t = at || now(); let v = 0; for (const id in D.consumables) { const c = D.consumables[id]; if (c.buff === type && (s.buffs[id] || 0) > t) v = Math.max(v, c.v); } return v; },
    itemPrice(id) { const b = D.bag, L = (G.s && G.s.b.castle) || 1; return Math.round(D.consumables[id].price * Math.min(b.priceCap, b.priceGrowth ** (L - 1)) / 10) * 10; },
  };

  // ---------- state ----------
  function freshState() {
    const s = {
      v: 1, t: Date.now(), res: Object.assign({}, D.start.res), b: {}, queue: [], train: null,
      troops: Object.assign({ infantry: 0, archer: 0, cavalry: 0, mage: 0 }, D.start.troops),
      heroes: {}, marches: [], reports: [], unread: 0, quest: 0, questClaim: false,
      stats: { trained: {}, campMax: 0, gathers: 0, wins: 0, kills: 0 }, bag: Object.assign({}, D.bag.start), buffs: {}, gems: D.gems.start,
      world: null, cleared: {}, pending: {}, research: {}, rq: null, items: [], muted: false, won: false, seq: 1, started: Date.now(),
    };
    for (const id in D.buildings) s.b[id] = D.start.buildings[id] || 0;
    return s;
  }

  // mỏ có cấp: càng xa thành càng cao; trữ lượng = tốc độ khai thác × vài phút
  const nodeLv = d => Math.max(1, Math.min(7, 1 + Math.floor(d / D.gather.distLv)));
  function newNode(s, x, y, type, lv, q) { const g = D.gather, a = g.rate[lv - 1] / g.weight[type] * (g.mins[0] + (g.mins[1] - g.mins[0]) * q); return { id: 'n' + s.seq++, x: Math.round(x), y: Math.round(y), type, lv, amount: Math.round(a / 50) * 50 }; }
  function genWorld(s) {
    const W = D.world, rnd = seeded(1234);
    const camps = [], nodes = [];
    const blocked = D.strongholds.map(x => x.pos).concat([W.home]).concat(D.ruins.map(r => r.pos), D.mines.filter(m => !m.land).map(m => m.pos));
    const ok = (x, y, minD) => blocked.every(p => Math.hypot(p[0] - x, p[1] - y) > minD) &&
      camps.concat(nodes).every(c => Math.hypot(c.x - x, c.y - y) > 150);
    // 2 trại cấp 1 cạnh thành cho tutorial
    for (const [dx, dy] of [[420, -170], [360, 280]]) camps.push({ id: 'c' + s.seq++, x: W.home[0] + dx, y: W.home[1] + dy, level: 1 });
    let guard = 0;
    while (camps.length < W.campCount && guard++ < 5000) {
      const x = 200 + rnd() * (W.baseW - 400), y = 150 + rnd() * (W.baseH - 300);
      if (!ok(x, y, 170)) continue;
      const d = Math.hypot(x - W.home[0], y - W.home[1]);
      const level = d >= W.outerFrom ? Math.min(D.camps.length, 10 + Math.round((d - W.outerFrom) / W.outerPerLevel + (rnd() - 0.5) * 2)) : Math.max(1, Math.min(10, Math.round(1 + d / W.levelDist + (rnd() - 0.5) * 1.5)));
      camps.push({ id: 'c' + s.seq++, x, y, level });
    }
    guard = 0;
    while (nodes.length < W.nodeCount && guard++ < 5000) {
      const x = 200 + rnd() * (W.baseW - 400), y = 150 + rnd() * (W.baseH - 300);
      if (!ok(x, y, 170)) continue;
      const type = ['food', 'wood', 'gold'][nodes.length % 3];
      const d = Math.hypot(x - W.home[0], y - W.home[1]);
      nodes.push(newNode(s, x, y, type, nodeLv(d), rnd()));
    }
    // 1 điểm tài nguyên gần nhà
    Object.assign(nodes[0], newNode(s, W.home[0] - 80, W.home[1] - 420, 'food', 1, 0.5));
    return { camps, nodes, respawn: [] };
  }

  function respawnCamp(level) {
    const W = D.world, s = G.s;
    for (let k = 0; k < 400; k++) {
      const ang = Math.random() * Math.PI * 2, d = level > 10 ? W.outerFrom + (level - 10) * W.outerPerLevel + (Math.random() - 0.5) * 200 : Math.max(330, (Math.min(level, 10) - 1) * W.levelDist + (Math.random() - 0.5) * 280);
      const x = W.home[0] + Math.cos(ang) * d, y = W.home[1] + Math.sin(ang) * d * 0.75;
      if (x < 150 || y < 120 || x > W.baseW - 150 || y > W.baseH - 120) continue;
      const all = s.world.camps.concat(s.world.nodes).map(c => [c.x, c.y]).concat(D.strongholds.map(x => x.pos)).concat(D.ruins.map(r => r.pos)).concat([W.home]);
      if (all.some(p => Math.hypot(p[0] - x, p[1] - y) < 160)) continue;
      s.world.camps.push({ id: 'c' + s.seq++, x, y, level, fresh: true });
      return;
    }
  }

  function respawnNode(type) {
    const W = D.world, s = G.s;
    for (let k = 0; k < 400; k++) {
      const x = 200 + Math.random() * (W.baseW - 400), y = 150 + Math.random() * (W.baseH - 300);
      const all = s.world.camps.concat(s.world.nodes).map(c => [c.x, c.y]).concat(D.strongholds.map(x => x.pos)).concat([W.home]);
      if (all.some(p => Math.hypot(p[0] - x, p[1] - y) < 160)) continue;
      const d = Math.hypot(x - W.home[0], y - W.home[1]);
      s.world.nodes.push(Object.assign(newNode(s, x, y, type, nodeLv(d), Math.random()), { fresh: true }));
      return;
    }
  }

  // ---------- G: đối tượng game ----------
  window.F = F;
  const G = window.G = {
    respawnNode: t => respawnNode(t), newNode,
    D, F, fmt, fmtT, now, s: null, warp: 0, listeners: {},
    on(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
    emit(ev, ...a) { (this.listeners[ev] || []).forEach(fn => { try { fn(...a); } catch (e) { console.error(e); } }); },

    load() {
      let s = null;
      const read = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && o.v === 1 && o.b && o.res && Number.isFinite(o.res.food) ? o : null; } catch (e) { return null; } };
      s = read(SAVE_KEY); if (!s) { s = read(SAVE_KEY + ':bak'); if (s) this.restored = true; }   // bản chính hỏng → dùng bản dự phòng gần nhất
      if (!s) s = freshState();
      this.s = s;
      if (!s.world || s.worldV !== D.world.v) {
        // thế giới mở rộng: tạo lại bản đồ, đoàn quân đang đi được kéo theo tỉ lệ mới
        const k = s.world && (s.worldV || 1) < 2 ? D.world.oldW / 3300 : 1;   // v2→v3: toạ độ cũ giữ nguyên, chỉ thêm đất mới
        s.world = genWorld(s); s.worldV = D.world.v;
        for (const m of s.marches) m.pos = [m.pos[0] * k, m.pos[1] * k];
      }
      // điền mặc định cho các trường thêm ở v1.1 (bản lưu cũ không có)
      s.ruins = s.ruins || {}; s.gems = s.gems != null ? s.gems : D.gems.start; s.items = s.items || []; s.bag = s.bag || Object.assign({}, D.bag.start); s.buffs = s.buffs || {}; s.research = s.research || {}; s.pending = s.pending || {};
      s.ach = s.ach || {}; s.chores = s.chores || []; s.cleared = s.cleared || {}; s.reports = s.reports || [];
      for (const h in s.heroes) s.heroes[h].eq = s.heroes[h].eq || {};
      for (const id in D.buildings) if (s.b[id] == null) s.b[id] = 0;
      // tóm tắt thời gian vắng mặt
      const away = (Date.now() - s.t) / 1000;
      const snap = { b: Object.assign({}, s.b), pend: Object.assign({}, s.pending || {}), trained: Object.values(s.stats.trained).reduce((a, b) => a + b, 0),
                     reps: s.reports.length ? s.reports[0].id : null, research: Object.assign({}, s.research || {}), marches: s.marches.length };
      this.offlineCatch();
      if (away > 60) {
        const built = Object.keys(s.b).filter(k => s.b[k] > (snap.b[k] || 0)).map(k => ({ id: k, to: s.b[k] }));
        const res = {}; for (const id in s.pending) { const e = D.buildings[id].effect; if (e.res) res[e.res] = (res[e.res] || 0) + Math.max(0, s.pending[id] - (snap.pend[id] || 0)); }
        const newReps = []; for (const r of s.reports) { if (r.id === snap.reps) break; newReps.push(r); }
        const researched = Object.keys(s.research || {}).filter(k => s.research[k] > (snap.research[k] || 0));
        this.away = { secs: away, built, res, trained: Object.values(s.stats.trained).reduce((a, b) => a + b, 0) - snap.trained, reps: newReps, researched, home: snap.marches - s.marches.length };
      }
      return s;
    },
    exportSave() { this.save(); try { return btoa(unescape(encodeURIComponent(JSON.stringify(this.s)))); } catch (e) { return ''; } },
    importSave(code) {
      let o; try { o = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); } catch (e) { return 'Mã không hợp lệ'; }
      if (!o || o.v !== 1 || !o.b || !o.res) return 'Mã không phải bản lưu Ember Crown';
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(o)); } catch (e) { return 'Trình duyệt không cho lưu'; }
      return null;
    },
    hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } },
    saveKey() { return SAVE_KEY; },
    save() {
      if (this.frozen) return; try { this.s.t = now(); const j = JSON.stringify(this.s); localStorage.setItem(SAVE_KEY, j); if (Date.now() - (this._bak || 0) > 12e4 && Number.isFinite(this.s.res.food)) { this._bak = Date.now(); localStorage.setItem(SAVE_KEY + ':bak', j); } } catch (e) { /* bộ nhớ không khả dụng */ }
    },
    reset() { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY + ':bak'); } catch (e) { } this.s = freshState(); this.s.world = genWorld(this.s); this.warp = 0; this.save(); },

    // ----- tài nguyên -----
    canPay(c) { for (const r in c) if ((this.s.res[r] || 0) < c[r]) return false; return true; },
    pay(c) { for (const r in c) this.s.res[r] -= c[r]; this.emit('res'); },
    gain(c, src) {
      // phần thưởng không bị giới hạn bởi sức chứa kho (kho chỉ chặn sản xuất tự động)
      const got = {};
      for (const r in c) {
        if (!(r in this.s.res) || !c[r]) continue;
        this.s.res[r] += c[r];
        got[r] = Math.round(c[r]);
      }
      this.emit('res'); if (src) this.emit('gain', got, src);
      return got;
    },

    // ----- vòng lặp thời gian -----
    tick(offline) {
      const s = this.s, t = now();
      const dt = Math.max(0, (t - s.t) / 1000);
      s.t = t;
      const cap = F.cap();
      // sản lượng tích trên công trình, người chơi chạm để thu (giới hạn N phút)
      s.pending = s.pending || {};
      for (const id in D.buildings) {
        const p = F.prodOf(id, s.b[id] || 0); if (!p) continue;
        s.pending[id] = Math.min(p * D.harvest.capMinutes, (s.pending[id] || 0) + p / 60 * dt);
      }
      // hàng đợi xây
      const done = s.queue.filter(q => q.end <= t);
      if (done.length) {
        s.queue = s.queue.filter(q => q.end > t);
        for (const q of done) {
          const oldLook = q.id === 'castle' ? F.look(s.b.castle || 1) : null;
          s.b[q.id] = q.to; s.stats.upgrades = (s.stats.upgrades || 0) + 1; s.stats.buildPts = (s.stats.buildPts || 0) + q.to;
          if (q.id === 'castle') {
            const got = this.gain(F.castleReward(q.to));
            let it = null; if (q.to % D.castleReward.itemEvery === 0) { it = this.forceRar(this.rollItem(10), q.to >= 20 ? 'legend' : 'epic'); s.items = s.items || []; s.items.push(it); }
            const nl = F.look(q.to);
            this.emit('castleUp', { to: q.to, got, it, newLook: nl !== oldLook ? nl : null }, offline);
          }
          this.emit('built', q, offline);
        }
      }
      // nghiên cứu
      s.research = s.research || {};
      if (s.rq && s.rq.end <= t) { const q = s.rq; s.rq = null; s.research[q.id] = q.to; s.stats.researchDone = (s.stats.researchDone || 0) + 1; s.stats.researchPts = (s.stats.researchPts || 0) + q.to; this.emit('researched', q, offline); }
      // luyện quân
      if (s.train && s.train.end <= t) {
        const tr = s.train; s.train = null;
        s.troops[tr.id] = (s.troops[tr.id] || 0) + tr.n;
        s.stats.trained[tr.id] = (s.stats.trained[tr.id] || 0) + tr.n; s.stats.trainPts = (s.stats.trainPts || 0) + tr.n * ((D.troops[tr.id] && D.troops[tr.id].tier) || 1);
        this.emit('trained', tr, offline);
      }
      // hành quân
      for (const m of s.marches.slice()) this.stepMarch(m, t, offline);
      this.huntTick(t);
      // hồi sinh trại
      if (s.world.respawn.length) {
        const ready = s.world.respawn.filter(r => r.at <= t);
        if (ready.length) {
          s.world.respawn = s.world.respawn.filter(r => r.at > t);
          ready.forEach(r => respawnCamp(r.level));
          this.emit('world');
        }
      }
      this.bountyTick(t);
      if (s.quest >= 2) this.choresTick();
      if (!offline && !(typeof document !== 'undefined' && document.hidden)) this.raidTick(t);
      this.checkQuest();
      this.eventsTick(t); this.liveTick(t);
      if (!offline && s.autoBuild && (this._autoAt || 0) < t) { this._autoAt = t + 1500; this.autoStep(); }
      this.checkAch(offline);
      this.emit('tick', dt);
    },

    // ----- công trình mở rộng -----
    lv(id) { return this.s.b[id] || 0; },
    wounded() { return Math.min(0.9, D.combat.woundedReturn + F.eff('hospital')); },
    tradeRate() { const e = D.buildings.market.effect; return this.lv('market') ? Math.min(1, e.base + e.per * (this.lv('market') - 1)) : 0; },
    trade(from, to, amt) {
      amt = Math.floor(amt); const r = this.tradeRate();
      if (!r) return { ok: false, msg: 'Cần xây Chợ' };
      if (from === to || amt <= 0) return { ok: false, msg: 'Chọn tài nguyên khác nhau' };
      if (this.s.res[from] < amt) return { ok: false, msg: 'Không đủ tài nguyên' };
      const got = Math.floor(amt * r * (to === 'gold' ? 0.3 : from === 'gold' ? 3 : 1));
      this.s.res[from] -= amt; this.s.res[to] += got; this.s.stats.trades = (this.s.stats.trades || 0) + 1;
      this.emit('res'); this.save(); return { ok: true, got };
    },
    fuseCost(rar) { return Math.round(D.forgeCost[rar] * (1 - F.eff('forge', Math.max(0, this.lv('forge') - 1)))); },
    fusable(rar) { return (this.s.items || []).filter(i => i.rar === rar && !this.equippedBy(i.id)); },
    fuse(rar) {
      if (!this.lv('forge')) return { ok: false, msg: 'Cần xây Lò Rèn' };
      const order = D.gear.rarities.map(r => r.id), next = order[order.indexOf(rar) + 1];
      if (!next) return { ok: false, msg: 'Đã là độ hiếm cao nhất' };
      const pool = this.fusable(rar); if (pool.length < 3) return { ok: false, msg: 'Cần 3 trang bị cùng độ hiếm (chưa mặc)' };
      const c = this.fuseCost(rar); if (this.s.res.gold < c) return { ok: false, msg: 'Không đủ Vàng' };
      this.s.res.gold -= c;
      const used = pool.slice(0, 3).map(i => i.id); this.s.items = this.s.items.filter(i => !used.includes(i.id));
      const it = this.forceRar(this.rollItem(10), next);
      this.s.items.push(it); this.s.stats.fused = (this.s.stats.fused || 0) + 1;
      this.save(); this.emit('item', it); return { ok: true, it };
    },
    forceRar(it, rar) {
      const base = D.gear.slots[it.slot].bases.find(b => it.name.startsWith(b.name)) || D.gear.slots[it.slot].bases[0];
      const rm = D.gear.rarities.find(x => x.id === rar).mult;
      it.rar = rar; it.name = (base.name + ' ' + D.gear.prefix[rar]).trim(); it.buff = { cls: base.cls, stat: base.stat, v: +(base.v * rm * (0.95 + Math.random() * 0.1)).toFixed(3) };
      return it;
    },
    prodIds() { return Object.keys(D.buildings).filter(id => D.buildings[id].effect.type === 'prod'); },

    // ----- thu hoạch -----
    pendingOf(bid) { return (this.s.pending && this.s.pending[bid]) || 0; },
    canHarvest(bid) { const p = F.prodOf(bid, this.s.b[bid] || 0); return p > 0 && this.pendingOf(bid) >= p * D.harvest.capMinutes * D.harvest.showAt; },
    harvest(bid) {
      const e = D.buildings[bid].effect, amt = this.pendingOf(bid); if (!amt || e.type !== 'prod') return null;
      const room = Math.max(0, F.cap() - this.s.res[e.res]);
      const got = Math.floor(Math.min(amt, room));
      if (got <= 0) return { full: true, res: e.res, got: 0 };
      this.s.res[e.res] += got; this.s.pending[bid] = amt - got;
      this.s.stats.harvested = (this.s.stats.harvested || 0) + got; this.s.stats.harvests = (this.s.stats.harvests || 0) + 1; this.s.stats.harvMin = +((this.s.stats.harvMin || 0) + got / Math.max(1, F.prodOf(bid, this.s.b[bid] || 0))).toFixed(3);
      this.emit('res'); this.emit('harvest', bid, e.res, got);
      return { res: e.res, got, full: amt - got > 1 };
    },
    tier(L) { let t = D.tiers[0]; for (const x of D.tiers) if (L >= x.min) t = x; return t; },

    // ----- công trình -----
    upgradeInfo(bid) {
      const L = this.s.b[bid] || 0, to = L + 1, b = D.buildings[bid];
      const inQ = this.s.queue.find(q => q.id === bid);
      const info = { L, to, max: to > b.max, inQ, cost: to <= b.max ? F.cost(bid, to) : null, time: to <= b.max ? F.time(bid, to) : 0, reason: null };
      if (info.max) info.reason = 'Đã đạt cấp tối đa';
      else if (inQ) info.reason = 'Đang thi công';
      else if (bid === 'castle' && F.castleReqs(to).some(r => (this.s.b[r.id] || 0) < r.lv)) { const r = F.castleReqs(to).find(r => (this.s.b[r.id] || 0) < r.lv); info.reason = `Cần ${D.buildings[r.id].name} cấp ${r.lv}`; }
      else if (b.unlock && !L && (this.s.b.castle || 1) < b.unlock) info.reason = `Ô đất mở khi Lâu Đài cấp ${b.unlock}`;
      else if (bid !== 'castle' && to > (this.s.b.castle || 1)) info.reason = `Cần Lâu Đài cấp ${to}`;
      else if (this.s.queue.length >= F.builders()) info.reason = `Cả ${F.builders()} thợ xây đang bận`;
      else if (!this.canPay(info.cost)) info.reason = 'Không đủ tài nguyên';
      return info;
    },
    // ----- thao tác nhanh (v2.2) -----
    harvestAll(silent) {
      const got = {}; let n = 0, full = false;
      for (const id of this.prodIds()) { if (!(this.pendingOf(id) >= 1) || this.s.queue.find(q => q.id === id)) continue; const r = this.harvest(id); if (!r) continue; if (r.got) { got[r.res] = (got[r.res] || 0) + r.got; n++; } if (r.full) full = true; }
      if (!silent && n) this.emit('harvestAll', got, n);
      return { got, n, full };
    },
    // thứ tự ưu tiên: Lâu Đài → (điều kiện của Lâu Đài) → Cổng Thành → Nhà Kho → Doanh Trại → còn lại theo cấp thấp trước
    buildOrder() {
      const s = this.s, head = ['castle'];
      for (const r of F.castleReqs((s.b.castle || 1) + 1)) if ((s.b[r.id] || 0) < r.lv && !head.includes(r.id)) head.push(r.id);
      for (const id of ['gate', 'warehouse', 'barracks']) if (!head.includes(id)) head.push(id);
      const rest = Object.keys(D.buildings).filter(id => !head.includes(id)).sort((a, b) => (s.b[a] || 0) - (s.b[b] || 0) || (D.buildings[a].effect.type === 'prod' ? -1 : 1));
      return head.concat(rest);
    },
    quickUpgrade(silent) {
      const s = this.s, started = []; let harvested = false;
      for (let guard = 0; guard < 8 && s.queue.length < F.builders(); guard++) {
        let picked = null, poor = false;
        for (const id of this.buildOrder()) {
          if (s.queue.find(q => q.id === id)) continue;
          const i = this.upgradeInfo(id);
          if (!i.reason) { picked = id; break; }
          if (i.reason === 'Không đủ tài nguyên') poor = true;
        }
        if (!picked && poor && !harvested) { harvested = true; this.harvestAll(true); continue; }
        if (!picked) break;
        const to = (s.b[picked] || 0) + 1; this.upgrade(picked); started.push({ id: picked, to });
      }
      if (!silent) this.emit('quickUp', started);
      return started;
    },
    setAuto(on) { this.s.autoBuild = !!on; this.save(); if (on) this.quickUpgrade(true); this.emit('queue'); },
    autoStep() { if (this.s.autoBuild && this.s.queue.length < F.builders()) this.quickUpgrade(true); },
    // vắng mặt khi bật Tự động xây: tua từng mốc xây xong để xây nối tiếp
    offlineCatch() {
      const s = this.s, w0 = this.warp || 0, T = Date.now() + w0;
      if (!s.autoBuild) { this.tick(true); return; }
      let vt = s.t;
      for (let k = 0; k < 600; k++) {
        this.warp = w0 + (vt - T); this.tick(true); this.autoStep();
        const nx = Math.min(...s.queue.map(q => q.end));
        if (!isFinite(nx) || nx >= T) break;
        vt = Math.max(nx + 1, vt + 1000);
      }
      this.warp = w0; this.tick(true); this.autoStep();
    },
    upgrade(bid) {
      const i = this.upgradeInfo(bid);
      if (i.reason) return { ok: false, msg: i.reason };
      this.pay(i.cost);
      const t = now();
      this.s.queue.push({ id: bid, to: i.to, start: t, end: t + i.time * 1000 });
      this.save(); this.emit('queue');
      return { ok: true };
    },
    speedBuild(bid) {
      const q = this.s.queue.find(x => x.id === bid); if (!q) return { ok: false };
      const rem = (q.end - now()) / 1000, c = F.speedCost(rem);
      if (c > this.s.res.gold) return { ok: false, msg: 'Không đủ Vàng' };
      this.s.res.gold -= c; q.end = now(); this.tick(); this.save();
      return { ok: true, cost: c };
    },

    // ----- nghiên cứu -----
    researchInfo(id) {
      const t = D.research[id], L = (this.s.research || {})[id] || 0, to = L + 1;
      const info = { L, to, max: to > t.max, cost: to <= t.max ? F.rCost(id, to) : null, time: to <= t.max ? F.rTime(id, to) : 0, reason: null };
      if (info.max) info.reason = 'Đã nghiên cứu tối đa';
      else if ((this.s.b.castle || 1) < t.castle) info.reason = `Cần Lâu Đài cấp ${t.castle}`;
      else if (this.s.rq) info.reason = this.s.rq.id === id ? 'Đang nghiên cứu' : 'Học Viện đang bận';
      else if (!this.canPay(info.cost)) info.reason = 'Không đủ tài nguyên';
      return info;
    },
    research(id) {
      const i = this.researchInfo(id); if (i.reason) return { ok: false, msg: i.reason };
      this.pay(i.cost); const t = now();
      this.s.rq = { id, to: i.to, start: t, end: t + i.time * 1000 };
      this.save(); this.emit('queue'); return { ok: true };
    },
    speedResearch() {
      const q = this.s.rq; if (!q) return { ok: false };
      const c = F.speedCost((q.end - now()) / 1000);
      if (c > this.s.res.gold) return { ok: false, msg: 'Không đủ Vàng' };
      this.s.res.gold -= c; q.end = now(); this.tick(); this.save(); return { ok: true };
    },

    // ----- quân -----
    trainInfo(tid, n) {
      const u = D.troops[tid], L = this.s.b.barracks || 0, c = {};
      for (const r in u.cost) c[r] = u.cost[r] * n;
      let reason = null;
      if (!L) reason = 'Cần xây Doanh Trại';
      else if (L < u.unlock) reason = `Cần Doanh Trại cấp ${u.unlock}`;
      else if (this.s.train) reason = 'Doanh Trại đang luyện quân';
      else if (n <= 0) reason = 'Chọn số lượng';
      else if (n > F.batch()) reason = `Tối đa ${F.batch()} mỗi lượt`;
      else if (!this.canPay(c)) reason = 'Không đủ tài nguyên';
      return { cost: c, time: F.trainTime(tid, n), reason };
    },
    maxAfford(tid) {
      const u = D.troops[tid]; let n = F.batch();
      for (const r in u.cost) n = Math.min(n, Math.floor(this.s.res[r] / u.cost[r]));
      return Math.max(0, n);
    },
    train(tid, n) {
      const i = this.trainInfo(tid, n);
      if (i.reason) return { ok: false, msg: i.reason };
      this.pay(i.cost);
      const t = now();
      this.s.train = { id: tid, n, start: t, end: t + i.time * 1000 };
      this.save(); this.emit('queue');
      return { ok: true };
    },
    speedTrain() {
      const q = this.s.train; if (!q) return { ok: false };
      const rem = (q.end - now()) / 1000, c = F.speedCost(rem);
      if (c > this.s.res.gold) return { ok: false, msg: 'Không đủ Vàng' };
      this.s.res.gold -= c; q.end = now(); this.tick(); this.save();
      return { ok: true, cost: c };
    },

    // ----- anh hùng -----
    recruitInfo(hid) {
      const h = D.heroes[hid];
      let reason = null;
      if (this.s.heroes[hid]) reason = 'Đã chiêu mộ';
      else if ((this.s.b.tavern || 0) < h.unlock) reason = `Cần Sảnh Anh Hùng cấp ${h.unlock}`;
      else if (!this.canPay(h.cost)) reason = 'Không đủ Vàng';
      return { reason };
    },
    recruit(hid) {
      const i = this.recruitInfo(hid);
      if (i.reason) return { ok: false, msg: i.reason };
      this.pay(D.heroes[hid].cost);
      this.s.heroes[hid] = { lv: 1, xp: 0, eq: {} };
      this.save(); this.emit('hero', hid);
      return { ok: true };
    },
    addXp(hid, xp) {
      const h = this.s.heroes[hid]; if (!h) return 0;
      let ups = 0; h.xp += xp;
      while (h.lv < D.heroXp.max && h.xp >= F.xpNeed(h.lv)) {
        if (h.lv >= F.heroCap()) { h.xp = Math.min(h.xp, F.xpNeed(h.lv)); break; }
        h.xp -= F.xpNeed(h.lv); h.lv++; ups++;
      }
      if (ups) this.emit('levelup', hid, h.lv);
      return ups;
    },
    heroBusy(hid) { return this.s.marches.some(m => m.hero === hid); },

    // ----- mục tiêu bản đồ -----
    target(kind, id) {
      const s = this.s;
      if (kind === 'camp') {
        const c = s.world.camps.find(x => x.id === id); if (!c) return null; const cd = D.camps[c.level - 1];
        if (c.bounty) {
          const B = D.bounty, rw = {}; for (const r in cd.reward) rw[r] = Math.round(cd.reward[r] * (r === 'xp' ? B.xpMult : B.rewardMult));
          return { kind, id, pos: [c.x, c.y], level: c.level, name: `Truy nã: ${c.bname}`, army: cd.army, mult: +(cd.statMult * B.armyMult).toFixed(2), reward: rw, bounty: true, expires: c.expires };
        }
        return { kind, id, pos: [c.x, c.y], level: c.level, name: c.land ? `${D.lands.find(l => l.id === c.land).camp} cấp ${c.level}` : cd.name, army: cd.army, mult: cd.statMult, reward: cd.reward, land: c.land };
      }
      if (kind === 'node') { const n = s.world.nodes.find(x => x.id === id); if (!n) return null; return { kind, id, pos: [n.x, n.y], name: D.nodes[n.type].name, type: n.type, amount: n.amount, lv: n.lv || 1 }; }
      if (kind === 'ruin') {
        const r = D.ruins.find(x => x.id === id); if (!r) return null;
        const cd = D.camps[r.level - 1], reward = {}; for (const k in cd.reward) reward[k] = cd.reward[k] * 2;
        return { kind, id, pos: r.pos, level: r.level, name: r.name, reward, explored: !!(s.ruins || {})[id] };
      }
      if (kind === 'trial') {
        if (!s.won) return null;
        const T = D.trial, w = (s.trialWave || 0) + 1, base = D.camps[9].army, boss = w % T.bossEvery === 0, k = (1 + T.grow * (w - 1)) * (boss ? 0.75 : 1), army = {};
        for (const e in base) army[e] = Math.round(base[e] * k);
        if (boss) army[T.bosses[(w / T.bossEvery - 1) % T.bosses.length]] = 1;
        const rm = 1 + T.rewardPer * (w - 1), reward = {}; for (const r in T.reward) reward[r] = Math.round(T.reward[r] * rm);
        const pos = D.strongholds.find(x => x.final).pos;
        return { kind, id: 'trial', pos, level: 10, wave: w, name: `${T.name} · Đợt ${w}`, army, mult: +(T.multBase + T.multPer * (w - 1)).toFixed(2), reward,
                 hold: { id: 'trial', img: 'm_citadel', story: T.story } };
      }
      if (kind === 'beast' || kind === 'lair') return this.huntTarget(kind, id);
      if (kind === 'hold') { const h = D.strongholds.find(x => x.id === id); return { kind, id, pos: h.pos, level: h.level, name: h.name, army: h.army, mult: h.statMult, reward: h.reward, hold: h }; }
      return null;
    },
    holdLocked(h) { return h.requires && !this.s.cleared[h.requires]; },
    marchCheck(tg, army, hero) {
      const total = Object.values(army).reduce((a, b) => a + b, 0);
      if (!tg) return 'Mục tiêu không còn tồn tại';
      if (tg.kind !== 'mine' && this.marchUsed() >= F.maxMarches()) return `Tối đa ${F.maxMarches()} đoàn quân cùng lúc (nâng Lâu Đài để thêm)`;
      if (total <= 0) return 'Chọn quân để xuất chinh';
      if (total > F.marchCap(hero)) return `Vượt sức chứa hành quân (${F.marchCap(hero)})`;
      for (const k in army) if (army[k] > (this.s.troops[k] || 0)) return 'Không đủ quân';
      if (hero && this.heroBusy(hero)) return 'Anh hùng đang xuất chinh';
      if (tg.kind === 'hold' && this.holdLocked(tg.hold)) return 'Thành trì chưa mở khóa';
      if (tg.kind === 'hold' && this.s.cleared[tg.id]) return 'Đã chinh phục';
      if (tg.kind !== 'mine' && this.s.marches.some(m => m.tid === tg.id && (m.phase === 'go' || m.phase === 'gather'))) return 'Đã có đoàn quân đang tới mục tiêu này';
      if (tg.kind === 'beast' || tg.kind === 'lair') { const e = this.huntCheck(tg); if (e) return e; }
      if (tg.kind === 'ruin' && tg.explored) return 'Di tích đã được thám hiểm';
      if (tg.kind === 'mine' || tg.kind === 'pass') { const e = this.landCheck(tg); if (e) return e; }
      return null;
    },
    march(tg, army, hero, opt = {}) {
      const err = this.marchCheck(tg, army, hero);
      if (err) return { ok: false, msg: err };
      for (const k in army) this.s.troops[k] -= army[k];
      const t = now(), dur = F.marchTime(tg.pos) * 1000;
      const m = { id: 'm' + this.s.seq++, kind: tg.kind, tid: tg.id, pos: tg.pos, name: tg.name, army: Object.assign({}, army), hero: hero || null,
                  start: t, arrive: t + dur, phase: 'go', back: null, home: null, loot: null, xp: 0 };
      if (opt.chain > 1 && tg.kind === 'camp' && !tg.bounty) { m.chain = opt.chain - 1; m.chainN = 1; }
      if (tg.kind === 'beast' || tg.kind === 'lair') this.huntDepart(m, tg); if (opt.mins && tg.kind === 'mine') m.mins = opt.mins;
      this.s.marches.push(m);
      this.save(); this.emit('march', m);
      return { ok: true, m };
    },
    recall(mid) {
      const m = this.s.marches.find(x => x.id === mid);
      if (m && (m.phase === 'rally' || m.phase === 'camp' || (m.phase === 'go' && m.from))) return this.goHome(m);
      if (m && m.phase === 'gather' && m.plan) return this.gatherStop(m);
      if (!m || m.phase !== 'go') return;
      const t = now(), gone = t - m.start;
      m.phase = 'back'; m.back = t; m.home = t + gone; m.recalled = true;
      this.save(); this.emit('march', m);
    },
    // về thành từ vị trí hiện tại (dùng cho đoàn quân đã đi nhiều chặng)
    goHome(m) { const p = this.marchPos(m), t = now(); m.phase = 'back'; m.bf = p; m.back = t; m.home = t + F.marchTime(p) * 1000; this.save(); this.emit('march', m); },
    // chuyển sang mục tiêu kế tiếp mà không về thành
    redirect(m, tg, t) {
      m.from = m.pos.slice(); m.pos = tg.pos; m.kind = tg.kind; m.tid = tg.id; m.name = tg.name; m.start = t; m.phase = 'go'; m.back = m.home = null;
      m.arrive = t + Math.max(2.5, F.dist(m.from, tg.pos) / (D.world.speed * (1 + F.eco('speed') + F.buff('speed')))) * 1000;
    },
    keepLoot(m, loot, xp) { m.loot = m.loot || {}; for (const k in loot || {}) if (k !== 'xp') m.loot[k] = (m.loot[k] || 0) + loot[k]; m.xp = (m.xp || 0) + (xp || 0); },
    stepMarch(m, t, offline) {
      const s = this.s;
      if (this.huntStep(m, t, offline)) return;
      if (m.phase === 'go' && m.arrive <= t) {
        const tg = this.target(m.kind, m.tid);
        const dur = m.from ? F.marchTime(m.pos) * 1000 : m.arrive - m.start;
        if (!tg) { m.phase = 'back'; m.back = m.arrive; m.home = m.arrive + dur; m.bf = m.pos; this.emit('toast', `${m.name} đã biến mất, quân quay về.`); return; }
        if (m.kind === 'node' || m.kind === 'ruin' || m.kind === 'mine') {
          m.phase = 'gather'; if (m.kind !== 'ruin') m.plan = this.gatherPlan(tg, m.army, m.hero, m.mins, true);
          m.gatherEnd = m.arrive + (m.kind === 'ruin' ? D.world.exploreSec : m.plan.sec) * 1000;
          this.emit('march', m);
          return;
        }
        // giao chiến
        const hl = m.hero ? s.heroes[m.hero].lv : 1;
        const rs = Object.assign({}, s.research || {}), gx = this.battleBuffs(m.hero, m.arrive);
        const r = Combat.battle(D, { army: m.army, heroId: m.hero, heroLevel: hl, enemyArmy: tg.army, enemyMult: tg.mult, research: rs, extraBuffs: gx, wounded: this.wounded() });
        const rep = { id: 'r' + s.seq++, at: m.arrive, name: tg.name, kind: m.kind, tid: m.tid, level: tg.level, win: r.win, hero: m.hero, heroLv: hl,
                      army: Object.assign({}, m.army), enemy: Object.assign({}, tg.army), mult: tg.mult, research: rs, extra: gx,
                      losses: r.losses, survivors: r.survivors, rounds: r.rounds.length, reward: null, xp: 0, seen: false };
        const killed = r.B.reduce((a, x) => a + (x.start - x.count), 0);
        s.stats.kills += killed;
        if (r.win) {
          s.stats.wins++;
          rep.reward = Object.assign({}, tg.reward); delete rep.reward.xp; if (m.kind === 'camp' && F.live('camp')) for (const k in rep.reward) rep.reward[k] = Math.round(rep.reward[k] * (1 + F.live('camp')));
          rep.xp = tg.reward.xp || 0;
          this.keepLoot(m, rep.reward, rep.xp);
          if (m.kind === 'camp' && tg.bounty) {
            s.stats.bounties = (s.stats.bounties || 0) + 1;
            s.world.camps = s.world.camps.filter(c => c.id !== m.tid);
            s.world.bountyNext = m.arrive + D.bounty.cooldownSec * 1000;
          } else if (m.kind === 'camp' && tg.land) {
            s.stats.campMax = Math.max(s.stats.campMax, tg.level); s.stats.campWins = (s.stats.campWins || 0) + 1; s.stats.campPts = (s.stats.campPts || 0) + tg.level;
            s.world.camps = s.world.camps.filter(c => c.id !== m.tid); this.landNext(tg.land, m.arrive);
          } else if (m.kind === 'camp') {
            s.stats.campMax = Math.max(s.stats.campMax, tg.level); s.stats.campWins = (s.stats.campWins || 0) + 1; s.stats.campPts = (s.stats.campPts || 0) + tg.level;
            s.world.camps = s.world.camps.filter(c => c.id !== m.tid);
            s.world.respawn.push({ at: m.arrive + D.world.campRespawnSec * 1000, level: Math.min(D.camps.length, Math.max(Math.min(tg.level, 10), s.stats.campMax + 1 - Math.floor(Math.random() * 2))) });
          }
          if (m.kind === 'pass') this.landOpen(m.tid);
          if (m.kind === 'hold') { s.cleared[m.tid] = true; if (tg.hold.final) s.won = true; }
          if (m.kind === 'trial') { s.trialWave = tg.wave; s.stats.bestWave = Math.max(s.stats.bestWave || 0, tg.wave); }
          rep.item = this.dropItem(tg.bounty ? 'bounty' : (m.kind === 'hold' || m.kind === 'trial' || m.kind === 'pass') ? 'hold' : 'camp', tg.level);
          rep.bag = this.dropBag(tg.bounty ? 'bounty' : (m.kind === 'hold' || m.kind === 'trial') ? 'hold' : 'camp');
        } else {
          m.xp = (m.xp || 0) + Math.round((tg.reward.xp || 0) * 0.25);
        }
        const at0 = m.arrive;
        m.army = r.survivors; m.phase = 'back'; m.back = m.arrive; m.home = m.arrive + dur; m.bf = m.pos; m.report = rep.id;
        // đánh trại liên hoàn: còn khoẻ thì tự đi tiếp tới trại gần nhất cùng cấp trở xuống
        if (r.win && m.chain > 0) {
          const left = Object.values(m.army).reduce((a, b) => a + b, 0), was = Object.values(rep.army).reduce((a, b) => a + b, 0);
          const nx = left > was * 0.55 && s.world.camps.filter(c => !c.bounty && c.level <= tg.level && c.level >= tg.level - 2 && !s.marches.some(x => x !== m && x.tid === c.id)).sort((a, b) => F.dist(m.pos, [a.x, a.y]) - F.dist(m.pos, [b.x, b.y]))[0];
          if (nx) { m.chain--; m.chainN = (m.chainN || 1) + 1; this.redirect(m, this.target('camp', nx.id), at0); rep.chained = true; this.emit('toast', `⚔️ Liên hoàn ${m.chainN - 1}: thắng ${rep.name}! Quân tiến thẳng tới trại kế tiếp.`); }
        }
        s.reports.unshift(rep); s.reports = s.reports.slice(0, 15); s.unread++;
        this.save();
        this.emit('battle', rep, m, offline || rep.chained);
        this.emit('world');
        return;
      }
      if (m.phase === 'gather' && m.gatherEnd <= t && m.kind === 'ruin') {
        const tg = this.target('ruin', m.tid);
        if (tg && !s.ruins[m.tid]) {
          s.ruins[m.tid] = 1; m.bag = this.dropBag('ruin'); s.stats.ruins = (s.stats.ruins || 0) + 1;
          m.loot = Object.assign({}, tg.reward); delete m.loot.xp; m.xp = tg.reward.xp;
          const it = this.forceRar(this.rollItem(tg.level), tg.level >= 8 ? 'epic' : 'rare');
          s.items = s.items || []; if (s.items.length < D.gear.invMax) { s.items.push(it); this.emit('item', it); }
          this.emit('toast', `🏛️ Thám hiểm xong ${tg.name}! Mang về ${Object.keys(m.loot).map(r => fmt(m.loot[r]) + ' ' + D.resources[r].name).join(', ')}`);
        } else m.loot = {};
        const dur = m.arrive - m.start; m.phase = 'back'; m.back = m.gatherEnd; m.home = m.gatherEnd + dur;
        this.emit('march', m); this.emit('world'); return;
      }
      if (m.phase === 'gather' && m.gatherEnd <= t) {
        this.gatherDone(m, 1);
        const dur = m.arrive - m.start;
        m.phase = 'back'; m.back = m.gatherEnd; m.home = m.gatherEnd + dur;
        this.emit('march', m); this.emit('world');
        return;
      }
      if (m.phase === 'back' && m.home <= t) {
        for (const k in m.army) s.troops[k] = (s.troops[k] || 0) + m.army[k];
        s.marches = s.marches.filter(x => x !== m);
        let got = {};
        if (m.loot) got = this.gain(m.loot); if (m.gems) { s.gems += m.gems; got.gems = m.gems; this.emit('res'); }
        let ups = 0;
        if (m.hero && m.xp) ups = this.addXp(m.hero, m.xp);
        this.save();
        this.emit('home', m, got, ups, offline);
      }
    },
    marchPos(m) {
      const t = now(), H = D.world.home, P = m.pos, mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      if (m.phase === 'rally') return [H[0] + 90, H[1] + 60];
      if (m.phase === 'engage' || m.phase === 'camp') return P;
      if (m.phase === 'back' && m.bf) return mix(m.bf, H, Math.min(1, (t - m.back) / Math.max(1, m.home - m.back)));
      if (m.phase === 'go' && m.from) return mix(m.from, P, Math.min(1, (t - m.start) / (m.arrive - m.start)));
      let f;
      if (m.phase === 'go') f = Math.min(1, (t - m.start) / (m.arrive - m.start));
      else if (m.phase === 'gather') f = 1;
      else {
        const back0 = m.recalled ? (m.back - m.start) / (m.arrive - m.start) : 1;
        f = back0 * (1 - Math.min(1, (t - m.back) / (m.home - m.back)));
      }
      return [H[0] + (P[0] - H[0]) * f, H[1] + (P[1] - H[1]) * f];
    },

    // ----- trang bị -----
    rollItem(level) {
      const GR = D.gear, L = Math.max(1, Math.min(10, level || 1)), r = Math.random();
      const pl = Math.max(0, (L - 6) * 0.03), pe = L * 0.03, pr = 0.25 + L * 0.02;
      const rar = r < pl ? 'legend' : r < pl + pe ? 'epic' : r < pl + pe + pr ? 'rare' : 'common';
      const slots = Object.keys(GR.slots), slot = slots[Math.floor(Math.random() * slots.length)];
      const bases = GR.slots[slot].bases, bi = Math.floor(Math.random() * bases.length), base = bases[bi];
      const rm = GR.rarities.find(x => x.id === rar).mult;
      const v = +(base.v * rm * (0.9 + Math.random() * 0.2)).toFixed(3);
      return { id: 'i' + this.s.seq++, slot, rar, name: (base.name + ' ' + GR.prefix[rar]).trim(), buff: { cls: base.cls, stat: base.stat, v } };
    },
    dropItem(source, level) {
      const GR = D.gear, s = this.s;
      let ch = GR.drop[source] || 0;
      if (source === 'camp') ch = level >= GR.drop.campMinLevel ? GR.drop.camp : 0;
      if (Math.random() >= ch) return null;
      const it = this.rollItem(level);
      s.items = s.items || [];
      if (s.items.length >= GR.invMax) {
        const gold = Math.round(60 * GR.rarities.find(x => x.id === it.rar).mult * level);
        this.gain({ gold }); this.emit('toast', `🎒 Kho trang bị đầy — ${it.name} được đổi thành 🪙 ${gold}`);
        return null;
      }
      s.items.push(it); this.emit('item', it);
      return it;
    },
    itemById(id) { return (this.s.items || []).find(x => x.id === id); },
    equippedBy(itemId) { for (const h in this.s.heroes) { const eq = this.s.heroes[h].eq || {}; for (const k in eq) if (eq[k] === itemId) return h; } return null; },
    equip(hid, itemId) {
      const it = this.itemById(itemId), h = this.s.heroes[hid]; if (!it || !h) return;
      const other = this.equippedBy(itemId); if (other) delete this.s.heroes[other].eq[it.slot];
      h.eq = h.eq || {}; h.eq[it.slot] = itemId; this.save(); this.emit('hero', null);
    },
    unequip(hid, slot) { const h = this.s.heroes[hid]; if (h && h.eq) { delete h.eq[slot]; this.save(); this.emit('hero', null); } },
    salvage(itemId) {
      const it = this.itemById(itemId); if (!it || this.equippedBy(itemId)) return 0;
      const gold = Math.round(80 * D.gear.rarities.find(x => x.id === it.rar).mult);
      this.s.items = this.s.items.filter(x => x !== it); this.gain({ gold }); this.save(); return gold;
    },
    // trang bị + vật phẩm buff đang chạy tại thời điểm giao chiến
    // các móc của Săn Quái Thú (src/hunt.js ghi đè)
    weekGoals(w) { return w.goals.map(g => Math.round(g * (1 + D.events.weeklyScale * ((this.s.b.castle || 1) - 1)))); }, liveTick() { }, passXp() { }, starBuffs() { return []; }, huntTarget() { return null; }, huntCheck() { return null; }, huntDepart() { }, huntStep() { return false; }, huntTick() { }, sealBuffs() { return []; }, addStam() { },
    battleBuffs(hid, at) {
      const out = this.gearBuffs(hid).concat(this.sealBuffs(), this.starBuffs(hid));
      for (const st of ['atk', 'def', 'hp']) { const v = F.buff(st, at); if (v) out.push({ cls: 'all', stat: st, v, src: 'item' }); }
      for (const st of ['atk', 'def', 'hp']) { const v = F.vipVal(st); if (v) out.push({ cls: 'all', stat: st, v, src: 'vip' }); }
      return out;
    },
    // ----- sự kiện ngày / tuần -----
    dayKey(t) { const d = new Date(t || now()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
    weekKey(t) { const d = new Date(t || now()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return this.dayKey(d.getTime()); },
    weekIndex(t) { const wk = new Date(this.weekKey(t) + 'T00:00:00'); return Math.round(wk.getTime() / 6048e5); },
    evScale() { return Math.max(1, (this.s.b.castle || 1)); },
    eventsTick(t) {
      const s = this.s, E = D.events, L = s.b.castle || 1;
      if (s.quest < 2) return;   // mở sau 2 nhiệm vụ đầu (không làm rối tutorial)
      s.ev = s.ev || { login: { idx: 0, last: null } };
      const day = this.dayKey(t);
      s.ev.hi = Math.max(s.ev.hi || 0, t);
      if (t < s.ev.hi - 36e5) {                              // đồng hồ máy bị vặn lùi: không mở ngày cũ để nhận quà lần nữa
        if (t > s.ev.hi - 3 * 864e5) return;
        s.ev.hi = t; s.ev.login.last = day; s.ev.spinDay = day; if (s.vip) s.vip.daily = day;   // lệch hẳn nhiều ngày: coi là chỉnh giờ đúng, chạy lại từ hôm nay
      }
      if (s.ev.day !== day) {
        const pool = E.daily.filter(d => !d.castle || L >= d.castle).sort(() => Math.random() - 0.5).slice(0, E.dailyCount);
        s.ev.day = day; s.ev.act = 0; s.ev.chest = [];
        s.ev.daily = pool.map(d => ({ id: d.id, need: Math.max(1, Math.round(d.base + d.per * (L - 1))), base: this.achStat(d.stat), done: false }));
        this.emit('evNew', 'day');
      }
      const wk = this.weekKey(t);
      if (s.ev.week !== wk) {
        const w = E.weekly[((this.weekIndex(t) % E.weekly.length) + E.weekly.length) % E.weekly.length];
        s.ev.week = wk; s.ev.wk = { id: w.id, base: this.achStat(w.stat), mult: 1 + E.weeklyScale * (L - 1), goals: this.weekGoals(w), claimed: [] };
      }
    },
    evReward(spec, mult = 1) {
      const base = F.castleReward(this.s.b.castle || 1), got = {};
      for (const r in base) got[r] = Math.round(base[r] * spec.res * mult / 10) * 10;
      this.gain(got); got.bag = (spec.bag || []).slice(); got.bag.forEach(b => this.addBag(b));
      if (spec.gear) { this.grantGear('epic', got); }
      return got;
    },
    // trang bị thưởng: kho đầy thì tự phân giải lấy vàng, không để mất quà
    grantGear(rar, got) {
      const it = this.forceRar(this.rollItem(Math.max(5, this.s.b.castle || 1)), rar);
      if (this.s.items.length < D.gear.invMax) { this.s.items.push(it); got.item = it; return; }
      const gold = Math.round(80 * D.gear.rarities.find(x => x.id === it.rar).mult); this.gain({ gold }); got.gold = (got.gold || 0) + gold; got.melted = it;
    },
    dailyInfo() {
      const s = this.s; if (!s.ev || !s.ev.daily) return [];
      return s.ev.daily.map(d => { const def = D.events.daily.find(x => x.id === d.id); const have = Math.min(d.need, this.achStat(def.stat) - d.base);
        return { ...d, def, text: def.text.replace('{n}', fmtN(d.need)), have, ready: !d.done && have >= d.need }; });
    },
    claimDaily(i) {
      const s = this.s, info = this.dailyInfo()[i]; if (!info || !info.ready) return { ok: false };
      s.ev.daily[i].done = true; s.ev.act += info.def.pts; this.passXp(info.def.pts); this.save(); this.emit('evClaim'); return { ok: true, pts: info.def.pts };
    },
    claimActChest(k) {
      const s = this.s, A = D.events.activity[k]; if (!s.ev || s.ev.act < A.pts || s.ev.chest.includes(k)) return { ok: false };
      s.ev.chest.push(k); const got = this.evReward(A.reward); if (A.pts >= 100) got.vip = this.addVip(D.vip.free.activity100, true); this.save(); this.emit('evClaim'); return { ok: true, got };
    },
    loginReady() { const s = this.s; return !!(s.ev && s.ev.day && s.ev.login.last !== s.ev.day); },
    claimLogin() {
      const s = this.s; if (!this.loginReady()) return { ok: false };
      const k = s.ev.login.idx % 7, got = this.evReward(D.events.login[k]);
      s.ev.login.idx++; s.ev.login.last = s.ev.day; this.passXp(D.live.season.login); this.monthLogin(); const V = D.vip.free; got.vip = this.addVip(V.login + Math.min(V.streakMax, V.streakPer * (s.ev.login.idx - 1)), true); this.save(); this.emit('evClaim'); return { ok: true, got, day: k + 1 };
    },
    weekInfo() {
      const s = this.s; if (!s.ev || !s.ev.wk) return null;
      const w = D.events.weekly.find(x => x.id === s.ev.wk.id), pts = this.achStat(w.stat) - s.ev.wk.base;
      const goals = s.ev.wk.goals || w.goals.map(g => Math.round(g * s.ev.wk.mult));
      const end = new Date(this.weekKey() + 'T00:00:00').getTime() + 6048e5;
      return { w, pts, goals, claimed: s.ev.wk.claimed, left: (end - now()) / 1000 };
    },
    claimWeek(k) {
      const s = this.s, wi = this.weekInfo(); if (!wi || wi.pts < wi.goals[k] || wi.claimed.includes(k)) return { ok: false };
      s.ev.wk.claimed.push(k); const got = this.evReward(D.events.weeklyReward[k], 1 + k * 0.2); got.vip = this.addVip(D.vip.free.weekly, true); this.save(); this.emit('evClaim'); return { ok: true, got };
    },
    eventsReady() {
      const s = this.s; if (!s.ev || !s.ev.daily) return 0;
      let n = this.dailyInfo().filter(d => d.ready).length + (this.loginReady() ? 1 : 0) + (this.spinFree() ? 1 : 0);
      n += D.events.activity.filter((a, k) => s.ev.act >= a.pts && !s.ev.chest.includes(k)).length;
      const wi = this.weekInfo(); if (wi) n += wi.goals.filter((g, k) => wi.pts >= g && !wi.claimed.includes(k)).length;
      return n;
    },
    // ----- VIP, kim cương, hồ sơ -----
    vipState() { const s = this.s; s.vip = s.vip || { pts: 0, free: 0, paid: 0, gift: {}, daily: null }; return s.vip; },
    addVip(n, free) {
      const v = this.vipState(), before = F.vipLv();
      if (free) { n = Math.max(0, Math.min(n, D.vip.pts[D.vip.freeMax] - v.free)); v.free += n; } else v.paid += n;
      v.pts += n; const after = F.vipLv();
      if (after > before) this.emit('vipUp', before, after);
      return n;
    },
    vipFreeLeft() { const v = this.vipState(); return Math.max(0, D.vip.pts[D.vip.freeMax] - v.free); },
    vipGift(L) { return { gems: 20 * L, bag: L % 5 === 0 ? ['chest2', 'chest2'] : L % 2 ? ['sp60', 'atk'] : ['chest', 'def'], res: 0.5 + L * 0.3 }; },
    claimVipGift(L) {
      const v = this.vipState(); if (L < 1 || L > F.vipLv() || v.gift[L]) return { ok: false };
      v.gift[L] = 1; const g = this.vipGift(L), got = this.evReward({ res: g.res, bag: g.bag }); this.s.gems += g.gems; got.gems = g.gems;
      this.save(); this.emit('res'); return { ok: true, got };
    },
    vipDailyGems() { const L = F.vipLv(); return L >= D.vip.dailyGemsFrom ? (L - D.vip.dailyGemsFrom + 1) * D.vip.dailyGemsPer : 0; },
    claimVipDaily() {
      const v = this.vipState(), day = this.dayKey(), n = this.vipDailyGems(); if (!n || v.daily === day) return { ok: false };
      v.daily = day; this.s.gems += n; this.save(); this.emit('res'); return { ok: true, gems: n };
    },
    // nạp mô phỏng: không thu tiền thật
    topup(id) {
      const p = D.topup.find(x => x.id === id); if (!p) return { ok: false };
      const s = this.s; s.paid = s.paid || {}; const first = !s.paid[id];
      const gems = p.gems + p.bonus + (first ? p.gems : 0);
      s.gems += gems; s.paid[id] = (s.paid[id] || 0) + 1; s.stats.topups = (s.stats.topups || 0) + 1;
      const vip = this.addVip(p.vip, false); this.save(); this.emit('res'); return { ok: true, gems, vip, first };
    },
    buyGem(id) {
      const o = D.gemShop.find(x => x.id === id); if (!o) return { ok: false };
      if (this.s.gems < o.gems) return { ok: false, msg: 'Không đủ 💎' };
      this.s.gems -= o.gems; this.addBag(o.item); this.save(); this.emit('res'); return { ok: true };
    },
    gemSpeed(kind, id) {
      const s = this.s, q = kind === 'build' ? s.queue.find(x => x.id === id) : kind === 'train' ? s.train : s.rq; if (!q) return { ok: false };
      const c = F.gemCost((q.end - now()) / 1000); if (s.gems < c) return { ok: false, msg: 'Không đủ 💎' };
      s.gems -= c; q.end = now(); this.tick(); this.save(); return { ok: true, cost: c };
    },
    profile() { const s = this.s; s.profile = s.profile || { avatar: 'h_aldric', frame: 'wood', badge: 'newbie', owned: {} }; return s.profile; },
    unlocked(kind, it) {
      const n = it.need; if (!n) return true; const s = this.s;
      if (n.castle) return (s.b.castle || 1) >= n.castle;
      if (n.vip) return F.vipLv() >= n.vip;
      if (n.gems || n.own) return !!(this.profile().owned || {})[it.id];
      if (n.campMax) return (s.stats.campMax || 0) >= n.campMax;
      if (n.won) return !!s.won;
      return false;
    },
    buyFrame(id) { const f = D.frames.find(x => x.id === id), p = this.profile(); if (!f || !f.need || !f.need.gems || p.owned[id]) return { ok: false }; if (this.s.gems < f.need.gems) return { ok: false, msg: 'Không đủ 💎' }; this.s.gems -= f.need.gems; p.owned[id] = 1; p.frame = id; this.save(); return { ok: true }; },
    setProfile(k, v) { const p = this.profile(); const list = k === 'frame' ? D.frames : k === 'badge' ? D.badges : null; if (list && !this.unlocked(k, list.find(x => x.id === v))) return false; p[k] = v; this.save(); this.emit('profile'); return true; },
    // bảng % chiến lực theo binh chủng (nghiên cứu + VIP + vật phẩm + trang bị anh hùng mạnh nhất)
    powerTable(hid) {
      const out = {}, R = this.s.research || {};
      for (const cls of ['infantry', 'archer', 'cavalry', 'mage']) out[cls] = { atk: 0, def: 0, hp: 0, src: {} };
      const add = (cls, st, v, src) => { for (const c of cls === 'all' ? Object.keys(out) : [cls]) { if (!out[c]) continue; out[c][st] += v; out[c].src[src] = (out[c].src[src] || 0) + v; } };
      for (const id in D.research) for (const b of D.research[id].buffs || []) add(b.cls, b.stat, b.per * (R[id] || 0), 'research');
      for (const b of this.battleBuffs(hid)) add(b.cls, b.stat, b.v, b.src || 'gear');
      return out;
    },
    // ----- nhiệm vụ phụ tuyến -----
    sideList() {
      const s = this.s, L = s.b.castle || 1; s.side = s.side || {};
      return D.sidequests.filter(q => L >= q.castle && !s.side[q.id]).map(q => { const [a, b] = this.questProgress(q); return { q, a, b, ready: a >= b }; });
    },
    sideReady() { return this.sideList().filter(x => x.ready).length; },
    claimSide(id) {
      const s = this.s, it = this.sideList().find(x => x.q.id === id); if (!it || !it.ready) return { ok: false };
      s.side[id] = 1; const rw = Object.assign({}, it.q.reward); delete rw.bag; const got = this.gain(rw, 'quest') || {};
      if (it.q.reward.bag) { got.bag = it.q.reward.bag.slice(); it.q.reward.bag.forEach(b => this.addBag(b)); }
      s.stats.sideDone = (s.stats.sideDone || 0) + 1; got.vip = this.addVip(D.vip.free.side, true); this.save(); return { ok: true, got };
    },
    // ----- vòng quay & thương nhân -----
    spinFree() { const s = this.s; return !!(s.ev && s.ev.day && s.ev.spinDay !== s.ev.day); },
    spinPrice() { const b = D.bag, L = this.s.b.castle || 1; return Math.round(D.events.wheel.price * Math.min(b.priceCap, b.priceGrowth ** (L - 1)) / 10) * 10; },
    spin() {
      const s = this.s, W = D.events.wheel; if (!s.ev || !s.ev.day) return { ok: false, msg: 'Chưa mở' };
      const free = this.spinFree(), price = this.spinPrice();
      if (!free && s.res.gold < price) return { ok: false, msg: 'Không đủ Vàng' };
      if (free) s.ev.spinDay = s.ev.day; else s.res.gold -= price;
      const tot = W.segments.reduce((a, x) => a + x.w, 0); let r = Math.random() * tot, idx = 0;
      for (; idx < W.segments.length; idx++) { r -= W.segments[idx].w; if (r < 0) break; }
      idx = Math.min(idx, W.segments.length - 1);
      const seg = W.segments[idx], base = F.castleReward(s.b.castle || 1), got = {};
      if (seg.res) { for (const k in base) got[k] = Math.round(base[k] * seg.res / 10) * 10; this.gain(got); }
      if (seg.gold) { got.gold = Math.round(base.gold * seg.gold * 3 / 10) * 10; this.gain({ gold: got.gold }); }
      if (seg.bag) { got.bag = [seg.bag]; this.addBag(seg.bag); }
      s.stats.spins = (s.stats.spins || 0) + 1; this.save(); this.emit('res');
      return { ok: true, idx, seg, got, free };
    },
    merchant() {
      const s = this.s, M = D.events.merchant, key = Math.floor(now() / (M.hours * 3600e3));
      if (!s.merch || s.merch.key !== key) {
        const pool = M.pool.slice().sort(() => Math.random() - 0.5).slice(0, M.slots);
        s.merch = { key, offers: pool.map(id => ({ id, off: M.discount[0] + Math.random() * (M.discount[1] - M.discount[0]), sold: false })) };
      }
      const left = ((key + 1) * M.hours * 3600e3 - now()) / 1000;
      return { left, offers: s.merch.offers.map(o => { const full = o.id === 'chest2' ? Math.round(M.chest2Price * Math.min(D.bag.priceCap, D.bag.priceGrowth ** ((s.b.castle || 1) - 1)) / 10) * 10 : F.itemPrice(o.id);
        return { ...o, full, price: Math.round(full * (1 - o.off) / 10) * 10 }; }) };
    },
    buyOffer(i) {
      const m = this.merchant(), o = m.offers[i]; if (!o || o.sold) return { ok: false, msg: 'Đã bán' };
      if (this.s.res.gold < o.price) return { ok: false, msg: 'Không đủ Vàng' };
      this.s.res.gold -= o.price; this.s.merch.offers[i].sold = true; this.addBag(o.id); this.s.stats.bought = (this.s.stats.bought || 0) + 1;
      this.emit('res'); this.save(); return { ok: true, id: o.id };
    },
    // ----- túi đồ -----
    addBag(id, n = 1) { const s = this.s; s.bag[id] = (s.bag[id] || 0) + n; this.emit('bag', id, n); },
    rollBag() { const p = D.bag.buffPool; return p[Math.floor(Math.random() * p.length)]; },
    dropBag(source) { const ch = D.bag.drop[source] || 0; if (Math.random() >= ch) return null; const id = source === 'bounty' || source === 'hold' ? (Math.random() < 0.35 ? 'chest2' : 'chest') : this.rollBag(); this.addBag(id); return id; },
    buyItem(id) {
      const c = D.consumables[id]; if (!c || !c.price) return { ok: false, msg: 'Không bán' };
      const p = F.itemPrice(id); if (this.s.res.gold < p) return { ok: false, msg: 'Không đủ Vàng' };
      this.s.res.gold -= p; this.addBag(id); this.s.stats.bought = (this.s.stats.bought || 0) + 1; this.emit('res'); this.save(); return { ok: true, price: p };
    },
    useItem(id) {
      const s = this.s, c = D.consumables[id], t = now();
      if (!c || !(s.bag[id] > 0)) return { ok: false, msg: 'Không có vật phẩm' };
      let got = null;
      if (c.kind === 'buff') {
        s.buffs[id] = Math.min(t + D.bag.maxBuffSec * 1000, Math.max(s.buffs[id] || 0, t) + c.sec * 1000);
      } else if (c.kind === 'speedup') {
        const q = s.queue.slice().sort((a, b) => a.end - b.end)[0] || s.rq || s.train;
        if (!q) return { ok: false, msg: 'Không có công việc nào đang chạy' };
        q.end = Math.max(t, q.end - c.sec * 1000); if (q.start > q.end) q.start = q.end; got = { job: q.id };
      } else if (c.kind === 'stam') { this.addStam(c.v); got = { stam: c.v };
      } else if (c.kind === 'chest') {
        const base = F.castleReward(s.b.castle || 1); got = {};
        for (const r in base) got[r] = base[r] * c.mult;
        this.gain(got);
        if (c.gear) { const it = this.forceRar(this.rollItem(Math.max(5, s.b.castle || 1)), (s.b.castle || 1) >= 20 ? 'legend' : 'epic'); if (s.items.length < D.gear.invMax) { s.items.push(it); got.item = it; } }
        if (c.extra) { got.bag = []; for (let k = 0; k < c.extra; k++) { const b = this.rollBag(); this.addBag(b); got.bag.push(b); } }
      }
      s.bag[id]--; if (!s.bag[id]) delete s.bag[id];
      s.stats.used = (s.stats.used || 0) + 1;
      this.tick(); this.save(); this.emit('used', id, got); return { ok: true, got };
    },
    activeBuffs() { const t = now(), s = this.s; return Object.keys(s.buffs || {}).filter(id => s.buffs[id] > t && D.consumables[id]).map(id => ({ id, left: (s.buffs[id] - t) / 1000 })); },
    gearBuffs(hid) {
      const h = hid && this.s.heroes[hid]; if (!h || !h.eq) return [];
      return Object.values(h.eq).map(id => this.itemById(id)).filter(Boolean).map(it => ({ cls: it.buff.cls, stat: it.buff.stat, v: it.buff.v }));
    },

    // ----- truy nã -----
    bountyTick(t) {
      const s = this.s, B = D.bounty;
      if (s.quest < B.fromQuest) return;
      const cur = s.world.camps.find(c => c.bounty);
      if (cur) {
        if (cur.expires <= t && !s.marches.some(m => m.tid === cur.id && m.phase === 'go')) {
          s.world.camps = s.world.camps.filter(c => c !== cur); s.world.bountyNext = t + B.cooldownSec * 1000;
          this.emit('world'); this.emit('toast', `☠️ ${cur.bname} đã rời đi. Mục tiêu truy nã mới sẽ xuất hiện sớm.`);
        }
        return;
      }
      if ((s.world.bountyNext || 0) > t) return;
      const level = Math.min(10, Math.max(2, (s.stats.campMax || 1) + 1));
      const W = D.world;
      for (let k = 0; k < 300; k++) {
        const ang = Math.random() * Math.PI * 2, d = 420 + Math.random() * 700;
        const x = W.home[0] + Math.cos(ang) * d * 1.3, y = W.home[1] + Math.sin(ang) * d * 0.8;
        if (x < 150 || y < 120 || x > W.baseW - 150 || y > W.baseH - 120) continue;
        const all = s.world.camps.concat(s.world.nodes).map(c => [c.x, c.y]).concat(D.strongholds.map(h => h.pos)).concat([W.home]);
        if (all.some(p => Math.hypot(p[0] - x, p[1] - y) < 170)) continue;
        const bname = B.names[(s.stats.bounties || 0) % B.names.length];
        s.world.camps.push({ id: 'c' + s.seq++, x, y, level, bounty: true, bname, expires: t + B.lifeSec * 1000, fresh: true });
        this.emit('world'); this.emit('toast', `☠️ Truy nã: ${bname} (cấp ${level}) xuất hiện trên bản đồ! Phần thưởng ×${B.rewardMult}.`);
        return;
      }
    },

    // ----- đột kích -----
    raidTick(t) {
      const s = this.s, R = D.raid;
      if (!s.cleared[R.after]) return;
      s.raid = s.raid || { next: t + R.firstSec * 1000, at: null };
      if (!s.raid.at && t >= s.raid.next) {
        const L = Math.min(D.camps.length, Math.max(3, (s.stats.campMax || 3) - 1));
        s.raid.at = t + (R.warnSec + F.eff('watch')) * 1000; s.raid.level = L; s.raid.name = R.names[(s.stats.raids || 0) % R.names.length];
        this.emit('raidWarn', s.raid);
        return;
      }
      if (s.raid.at && t >= s.raid.at) this.resolveRaid(t);
    },
    resolveRaid(t) {
      const s = this.s, R = D.raid, rd = s.raid, cd = D.camps[rd.level - 1];
      const home = {}; for (const k in s.troops) if (s.troops[k] > 0) home[k] = s.troops[k];
      const hero = Object.keys(s.heroes).filter(h => !this.heroBusy(h)).sort((a, b) => s.heroes[b].lv - s.heroes[a].lv)[0] || null;
      const extra = [{ cls: 'all', stat: 'def', v: 0.01 * Math.min(s.b.castle || 1, 20) + F.eff('gate') }].concat(this.battleBuffs(hero, t));
      const mult = +(cd.statMult * R.armyScale).toFixed(2), name = `Đột kích: ${rd.name}`;
      s.stats.raids = (s.stats.raids || 0) + 1;
      s.raid = { next: t + R.intervalSec * 1000, at: null };
      let rep;
      if (!Object.keys(home).length) {
        const loot = {}; for (const r of ['food', 'wood', 'gold']) { loot[r] = Math.floor(Math.max(0, s.res[r] - F.vault()) * R.lootPct); s.res[r] -= loot[r]; }
        rep = { id: 'r' + s.seq++, at: t, name, kind: 'raid', win: false, army: {}, enemy: cd.army, mult, losses: {}, survivors: {}, rounds: 0, loot, empty: true, seen: true };
        s.reports.unshift(rep); s.unread++; this.emit('raidLost', rep); this.save(); return;
      }
      const hl = hero ? s.heroes[hero].lv : 1, rs = Object.assign({}, s.research || {});
      const r = Combat.battle(D, { army: home, heroId: hero, heroLevel: hl, enemyArmy: cd.army, enemyMult: mult, research: rs, extraBuffs: extra, defend: true, wounded: this.wounded() });
      for (const k in home) s.troops[k] = r.survivors[k] || 0;
      rep = { id: 'r' + s.seq++, at: t, name, kind: 'raid', level: rd.level, win: r.win, hero, heroLv: hl, army: home, enemy: Object.assign({}, cd.army), mult,
              research: rs, extra, defend: true, losses: r.losses, survivors: r.survivors, rounds: r.rounds.length, reward: null, xp: 0, seen: false };
      s.stats.kills += r.B.reduce((a, x) => a + (x.start - x.count), 0);
      if (r.win) {
        s.stats.wins++; s.stats.raidWins = (s.stats.raidWins || 0) + 1;
        rep.reward = { food: cd.reward.food, wood: cd.reward.wood, gold: cd.reward.gold }; rep.xp = cd.reward.xp;
        this.gain(rep.reward); if (hero) this.addXp(hero, rep.xp);
        rep.item = this.dropItem('raid', rd.level); rep.bag = this.dropBag('raid');
      } else {
        const loot = {}; for (const x of ['food', 'wood', 'gold']) { loot[x] = Math.floor(Math.max(0, s.res[x] - F.vault()) * R.lootPct); s.res[x] -= loot[x]; }
        rep.loot = loot;
      }
      s.reports.unshift(rep); s.reports = s.reports.slice(0, 15); s.unread++;
      this.save(); this.emit('battle', rep, null, false);
    },

    // ----- việc vặt -----
    newChore() {
      const C = D.chores, s = this.s, L = s.b.castle || 1;
      const pool = C.pool.filter(p => (!p.needs || this.lv(p.needs)) && !(s.chores || []).some(c => c.id === p.id));
      const p = pool[Math.floor(Math.random() * pool.length)] || C.pool[0];
      const n = Math.max(1, Math.round(p.base + p.per * (L - 1)));
      const rm = 1 + C.rewardPer * (L - 1), reward = {}; for (const r in C.reward) reward[r] = Math.round(C.reward[r] * rm / 10) * 10;
      return { id: p.id, text: p.text.replace('{n}', n), stat: p.stat, start: this.achStat(p.stat), need: n, reward };
    },
    choresTick() {
      const s = this.s; s.chores = s.chores || [];
      while (s.chores.length < D.chores.slots) s.chores.push(this.newChore());
    },
    choreProg(c) { return Math.min(c.need, this.achStat(c.stat) - c.start); },
    choresReady() { return (this.s.chores || []).filter(c => this.choreProg(c) >= c.need).length; },
    claimChore(i) {
      const s = this.s, c = s.chores[i]; if (!c || this.choreProg(c) < c.need) return null;
      const got = this.gain(c.reward, 'chore'); s.stats.chores = (s.stats.chores || 0) + 1;
      let it = null; if (Math.random() < D.chores.itemChance) it = this.dropItem('hold', Math.max(2, (s.b.castle || 1)));
      s.chores.splice(i, 1, this.newChore()); this.save(); this.emit('chore', c, got, it);
      return { got, it };
    },

    // ----- thành tựu -----
    achStat(k) {
      const s = this.s;
      switch (k) {
        case 'blevels': return Object.values(s.b).reduce((a, b) => a + b, 0);
        case 'castle': return s.b.castle || 0;
        case 'trainedAll': return Object.values(s.stats.trained).reduce((a, b) => a + b, 0);
        case 'rlevels': return Object.values(s.research || {}).reduce((a, b) => a + b, 0);
        case 'bestWave': return (s.stats.bestWave || 0);
        case 'heroes': return Object.keys(s.heroes).length;
        case 'heroMax': return Math.max(0, ...Object.values(s.heroes).map(h => h.lv));
        case 'won': return s.won ? 1 : 0;
        default: return s.stats[k] || 0;
      }
    },
    checkAch(offline) {
      const s = this.s; s.ach = s.ach || {};
      for (const a of D.achievements) {
        if (s.ach[a.id] || this.achStat(a.stat) < a.need) continue;
        s.ach[a.id] = Date.now();
        this.gain({ gold: a.gold });
        this.emit('ach', a, offline);
      }
    },

    // ----- nhiệm vụ -----
    questDef() { return D.quests[this.s.quest] || null; },
    questProgress(q) {
      const s = this.s, g = q.goal;
      switch (g.type) {
        case 'building': return [Math.min(s.b[g.id] || 0, g.level), g.level];
        case 'train': { const cls = D.troops[g.id].cls; const n = Object.keys(s.stats.trained).filter(k => D.troops[k] && D.troops[k].cls === cls).reduce((a, k) => a + s.stats.trained[k], 0); return [Math.min(n, g.count), g.count]; }
        case 'hero': return [s.heroes[g.id] ? 1 : 0, 1];
        case 'camp': return [s.stats.campMax >= g.level ? 1 : 0, 1];
        case 'gather': return [Math.min(s.stats.gathers, g.count), g.count];
        case 'stronghold': return [s.cleared[g.id] ? 1 : 0, 1];
        case 'trainId': return [Math.min(s.stats.trained[g.id] || 0, g.count), g.count];
        case 'stat': return [Math.min(this.achStat(g.stat), g.count), g.count];
        case 'land': return [(s.lands || {})[g.id] ? 1 : 0, 1];
      }
      return [0, 1];
    },
    checkQuest() {
      const q = this.questDef(); if (!q || this.s.questClaim) return;
      const [a, b] = this.questProgress(q);
      if (a >= b) { this.s.questClaim = true; this.emit('questReady', q); }
    },
    claimQuest() {
      const q = this.questDef(); if (!q || !this.s.questClaim) return null;
      const rw = Object.assign({}, q.reward); delete rw.bag; const got = this.gain(rw, 'quest');
      if (q.reward.bag) { got.bag = q.reward.bag.slice(); q.reward.bag.forEach(b => this.addBag(b)); }
      this.s.quest++; this.s.questClaim = false;
      this.save(); this.emit('quest', q, got);
      this.checkQuest();
      return got;
    },
  };

  // Hook kiểm thử cho QA
  window.__game = {
    G, D,
    warp(sec) { G.warp += sec * 1000; G.tick(); },
    give(res) { G.gain(res); },
    state: () => G.s,
  };
})();
