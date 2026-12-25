// Ember Crown v3.0 — Săn Quái Thú: thể lực, quái thú trên bản đồ, hội quân đánh hang ổ, Sổ Tay, trận đấu người chơi điều khiển.
(function () {
  const { D, F, fmt, fmtT } = G, H = D.hunt, $ = s => document.querySelector(s);
  const IMG = n => `assets/img/${n}.webp`, snd = (k, v) => window.Snd && Snd.play(k, v), SP = Object.keys(H.species);
  const RI = { food: '🌾', wood: '🪵', gold: '🪙' };
  const buzz = k => { if (window.EC_NATIVE && EC_NATIVE.on) return EC_NATIVE.buzz(k); try { navigator.vibrate && navigator.vibrate(k === 'light' ? 12 : 35); } catch (e) { } };
  const resHtml = r => Object.keys(RI).filter(k => r && r[k]).map(k => `${RI[k]} ${fmt(r[k])}`).join(' ');
  const total = a => Object.values(a || {}).reduce((x, y) => x + y, 0);

  // ======================= LOGIC =======================
  Object.assign(G, {
    hs() {   // trạng thái săn, điền mặc định cho bản lưu cũ
      const s = this.s; if (!s.hunt) s.hunt = { stam: H.stam.max, at: this.now(), lv: 0, kills: {}, seals: {}, first: 0, beasts: [], respawn: [], lairs: {}, chain: 0, chainAt: 0 };
      return s.hunt;
    },
    huntOpen() { return (this.s.b.castle || 1) >= H.unlock; },
    stamMax() { return H.stam.max + H.stam.perVip * F.vipLv(); },
    stam() { const h = this.hs(), t = this.now(), mx = this.stamMax(); if (h.stam >= mx) { h.at = t; return Math.floor(h.stam); } const n = Math.floor(Math.max(0, t - h.at) / 1000 / H.stam.regenSec); if (n > 0) { h.stam = Math.min(mx, h.stam + n); h.at += n * H.stam.regenSec * 1000; } return Math.floor(h.stam); },
    addStam(v) { this.stam(); this.hs().stam += v; this.save(); this.emit('hunt'); },
    buyStam() { const s = this.s; if (s.gems < H.stam.gem) return { ok: false, msg: 'Không đủ đá quý' }; s.gems -= H.stam.gem; this.addStam(H.stam.gemStam); return { ok: true }; },
    huntCost(kind) { if (kind === 'lair') return H.stam.lair; const h = this.hs(), on = this.now() - h.chainAt < 600000 ? h.chain : 0; return Math.max(H.stam.min, H.stam.beast - H.stam.chainCut * on); },
    huntMax() { return Math.min(D.camps.length, this.hs().lv + 1); },
    sealRank(sp) { const n = this.hs().seals[sp] || 0; return H.seals.filter(x => n >= x).length; },
    // thú đồng hành: Dấu Ấn đủ bậc thì thuần hoá được; đi theo quân, đánh phụ trong trận săn, +công cho mọi trận
    petOk(sp) { return this.sealRank(sp) >= H.pet.rank; },
    setPet(sp) { const h = this.hs(); if (sp && !this.petOk(sp)) return false; h.pet = h.pet === sp ? null : sp; this.save(); this.emit('world'); return true; },
    sealBuffs() { if (!this.s || !this.s.hunt) return []; const o = []; for (const sp of SP) { const r = this.sealRank(sp), b = H.species[sp].seal; if (r) o.push({ cls: b.cls, stat: b.stat, v: +(b.v * r).toFixed(3), src: 'seal' }); } if (this.s.hunt.pet) o.push({ cls: 'all', stat: 'atk', v: H.pet.atk, src: 'pet' }); return o; },
    huntReward(L, k = 1) { const r = D.camps[L - 1].reward, o = {}; for (const i in r) o[i] = Math.round(r[i] * H.reward.mult * k); return o; },
    huntTarget(kind, id) {
      const h = this.hs();
      if (kind === 'beast') { const b = h.beasts.find(x => x.id === id); if (!b) return null; const sp = H.species[b.sp]; return { kind, id, pos: [b.x, b.y], level: b.lv, name: sp.name, sp: b.sp, need: H.need[b.lv - 1], reward: this.huntReward(b.lv) }; }
      const i = +id, L = H.lair.spots[i]; if (!L) return null; const lv = this.lairLevel(i), SA = this.spAvail(), sp = SA[(i * 2 + (h.lairs[i] ? h.lairs[i].n : 0)) % SA.length];
      return { kind, id, pos: L[1], level: lv, name: L[0], sp, need: Math.round(H.need[lv - 1] * H.lair.power), reward: this.huntReward(lv, H.lair.reward) };
    },
    lairLevel(i) { const h = this.hs(), w = h.lairs[i]; return Math.max(3, Math.min(D.camps.length, (w && w.lv) || h.lv + H.lair.spots[i][2])); },
    lairReady(i) { const w = this.hs().lairs[i]; return !w || !w.until || w.until <= this.now(); },
    huntCheck(tg) {
      if (!this.huntOpen()) return `Săn Quái Thú mở ở Lâu Đài cấp ${H.unlock}`;
      if (tg.kind === 'lair') { if ((this.s.b.castle || 1) < H.lairUnlock) return `Hang ổ mở ở Lâu Đài cấp ${H.lairUnlock}`; if (!this.lairReady(tg.id)) return 'Hang ổ đang trống, quái chưa quay lại'; }
      else if (tg.level > this.huntMax()) return `Cần hạ quái thú cấp ${tg.level - 1} trước`;
      if (this.stam() < this.huntCost(tg.kind)) return 'Không đủ thể lực';
      return null;
    },
    pay1(tg) { const h = this.hs(); this.stam(); h.stam -= this.huntCost(tg.kind); if (tg.kind === 'beast') { h.chain = this.now() - h.chainAt < 600000 ? h.chain + 1 : 1; h.chainAt = this.now(); } },
    huntDepart(m, tg) {
      this.pay1(tg);
      if (tg.kind === 'lair') {
        const t = this.now(), dur = m.arrive - m.start; m.phase = 'rally'; m.rallyEnd = t + H.lair.rallySec * 1000; m.dur = dur;
        const pow = Hunt.armyStat(D, m.army, []).off, L = H.lair.lords.slice().sort(() => Math.random() - 0.5).slice(0, H.lair.allies);
        m.allies = L.map((l, i) => ({ name: l[0], img: l[1], pow: Math.round(pow * H.lair.allyPow * (0.85 + Math.random() * 0.3)), at: t + (0.2 + 0.26 * i) * H.lair.rallySec * 1000 }));
      }
    },
    huntSim(m, auto) {
      const tg = this.target(m.kind, m.tid), hl = m.hero ? this.s.heroes[m.hero].lv : 1;
      const buffs = (m.hero ? Combat.heroBuffs(D, m.hero, hl) : []).concat(Combat.researchBuffs(D, this.s.research || {})).concat(this.battleBuffs(m.hero, this.now()));
      return new Hunt.HuntSim(D, { army: m.army, hero: m.hero, heroLv: hl, buffs, sp: tg.sp, level: tg.level, lair: m.kind === 'lair', allies: m.allies || [], pet: this.hs().pet, seed: (parseInt(String(m.id).slice(1), 10) || 1) * 131 + Math.round(m.arrive % 9973), auto });
    },
    huntStep(m, t, offline) {
      if (m.phase === 'rally') { if (m.rallyEnd <= t) { m.phase = 'go'; m.start = m.rallyEnd; m.arrive = m.start + m.dur; this.emit('march', m); } return true; }
      if (m.phase === 'camp') { if (m.holdUntil <= t) this.goHome(m); return true; }
      if (m.phase === 'engage') { if (this._fight === m.id) return true; if (offline || t - m.arrive > H.engageSec * 1000) this.huntAuto(m, offline); return true; }
      if ((m.kind === 'beast' || m.kind === 'lair') && m.phase === 'go' && m.arrive <= t) {
        if (!this.target(m.kind, m.tid)) { this.keepLoot(m); this.goHome(m); this.emit('toast', `${m.name} đã rời đi, quân quay về.`); return true; }
        m.phase = 'engage'; if (offline) this.huntAuto(m, true); else this.emit('engage', m);
        this.save(); return true;
      }
      return false;
    },
    huntAuto(m, offline) { return this.huntEnd(m, this.huntSim(m, true).run(), offline); },
    // chốt kết quả: tổn thất, thưởng, dấu ấn; quân cắm trại chờ lệnh săn tiếp
    huntEnd(m, r, offline) {
      const s = this.s, h = this.hs(), tg = this.target(m.kind, m.tid), t = this.now(); if (!tg || m.phase !== 'engage') return null;
      const dead = r.lost * (r.win ? H.loss.win : H.loss.lose) * (1 - this.wounded()), losses = {}, sent = Object.assign({}, m.army);
      for (const k in m.army) { losses[k] = Math.min(m.army[k], Math.floor(m.army[k] * dead)); m.army[k] -= losses[k]; }
      const rep = { win: r.win, why: r.why, grade: r.grade, stat: r.stat, time: r.time, lost: r.lost, kind: m.kind, sp: tg.sp, level: tg.level, name: tg.name, army: sent, losses, hero: m.hero, reward: null, first: false, allies: m.allies || null };
      if (r.win) {
        const g = H.reward.grade[r.grade] || 1, rw = {}; for (const k in tg.reward) rw[k] = Math.round(tg.reward[k] * g * (1 + (k === 'xp' ? 0 : F.live('beast'))));
        rep.reward = rw; rep.xp = rw.xp; this.keepLoot(m, rw, rw.xp);
        s.stats.beasts = (s.stats.beasts || 0) + 1; s.stats.beastPts = (s.stats.beastPts || 0) + tg.level * (m.kind === 'lair' ? 3 : 1); s.stats.wins++; h.kills[tg.sp] = (h.kills[tg.sp] || 0) + 1;
        const r0 = this.sealRank(tg.sp); rep.seals = m.kind === 'lair' ? 3 : r.grade === 'S' ? H.sRankSeal : 1; h.seals[tg.sp] = (h.seals[tg.sp] || 0) + rep.seals; if (this.sealRank(tg.sp) > r0) rep.rankUp = this.sealRank(tg.sp);
        if (m.kind === 'beast') {
          h.beasts = h.beasts.filter(b => b.id !== m.tid); h.respawn.push(t + H.respawnSec * 1000);
          if (tg.level > h.lv) { h.lv = tg.level; rep.first = true; rep.gems = H.reward.firstGems + H.reward.firstGemsPer * tg.level; s.gems += rep.gems; }
          if (Math.random() < H.reward.bag) { rep.bag = this.rollBag(); this.addBag(rep.bag); }
          if (Math.random() < H.reward.gear) rep.item = this.dropItem('bounty', tg.level);
        } else {
          s.stats.lairs = (s.stats.lairs || 0) + 1; h.lairs[m.tid] = { until: t + H.lair.cooldownSec * 1000, n: ((h.lairs[m.tid] || {}).n || 0) + 1 };
          rep.gems = H.lair.gems; s.gems += rep.gems; rep.bag = 'chest2'; this.addBag('chest2'); rep.item = this.dropItem('hold', tg.level);
        }
      } else { m.xp = (m.xp || 0) + Math.round((tg.reward.xp || 0) * 0.2); }
      s.reports.unshift({ id: 'r' + s.seq++, at: t, hunt: true, sp: tg.sp, name: `${H.species[tg.sp].name} · cấp ${tg.level}`, kind: m.kind, tid: m.tid, level: tg.level, win: r.win, grade: r.grade, hero: m.hero, army: sent, enemy: {}, losses, reward: rep.reward, xp: rep.xp || 0, seen: !offline }); s.reports = s.reports.slice(0, 15); if (offline) s.unread++;
      m.allies = null; if (r.win && !offline && m.kind === 'beast' && total(m.army) > 0) { m.phase = 'camp'; m.holdUntil = t + H.campSec * 1000; } else this.goHome(m);
      this.save(); this.emit('huntEnd', rep, m, offline); this.emit('world'); return rep;
    },
    huntNext(m) { const mx = this.huntMax(); return this.hs().beasts.filter(b => b.lv <= mx && b.lv >= mx - 3 && !this.s.marches.some(x => x.tid === b.id)).sort((a, b) => F.dist(m.pos, [a.x, a.y]) - F.dist(m.pos, [b.x, b.y]))[0] || null; },
    huntOn(m) { const b = this.huntNext(m); if (!b) return { ok: false, msg: 'Chưa có quái thú phù hợp quanh đây' }; const tg = this.target('beast', b.id), e = this.huntCheck(tg); if (e) return { ok: false, msg: e }; this.pay1(tg); this.redirect(m, tg, this.now()); this.save(); this.emit('march', m); return { ok: true, tg }; },
    freeSpot(near, r0, r1) {
      const W = D.world, s = this.s, h = this.hs(), used = s.world.camps.concat(s.world.nodes, h.beasts).map(c => [c.x, c.y]).concat(D.strongholds.map(x => x.pos), D.ruins.map(r => r.pos), H.lair.spots.map(l => l[1]), D.mines.filter(m => !m.land).map(m => m.pos), [W.home]);
      for (let k = 0; k < 500; k++) { const a = Math.random() * 6.283, d = r0 + Math.random() * (r1 - r0) + k * 2, x = near[0] + Math.cos(a) * d, y = near[1] + Math.sin(a) * d * 0.8; if (x < 170 || y < 170 || x > W.baseW - 170 || y > W.baseH - 150) continue; if (used.every(p => Math.hypot(p[0] - x, p[1] - y) > 185)) return [Math.round(x), Math.round(y)]; }
      return null;
    },
    spawnBeast(sp, lv, near) {
      const h = this.hs(), mx = this.huntMax(); lv = lv || Math.max(1, mx - Math.floor(Math.random() * 4)); sp = sp || SP[Math.floor(Math.random() * SP.length)];
      const p = this.freeSpot(near || D.world.home, near ? 240 : 420, near ? 700 : 1500 + lv * 60); if (!p) return null;
      const b = { id: 'x' + this.s.seq++, sp, lv, x: p[0], y: p[1], fresh: true }; h.beasts.push(b); return b;
    },
    // kính lúp: tìm con gần nhất đúng loài + cấp, không có thì dụ một con tới
    huntFind(sp, lv) { const h = this.hs(); let b = h.beasts.filter(x => x.lv === lv && (!sp || x.sp === sp) && !this.s.marches.some(m => m.tid === x.id)).sort((a, c) => F.dist(D.world.home, [a.x, a.y]) - F.dist(D.world.home, [c.x, c.y]))[0];
      if (!b) { const drop = h.beasts.find(x => x.lv !== lv && !this.s.marches.some(m => m.tid === x.id)); if (drop && h.beasts.length >= H.count + 2 * this.landCount() + 3) h.beasts = h.beasts.filter(x => x !== drop); b = this.spawnBeast(sp, lv); if (b) this.emit('world'); } return b; },
    huntTick(t) {
      if (!this.huntOpen() || !this.s.world) return; const h = this.hs();
      if (h.respawn.length) h.respawn = h.respawn.filter(x => x > t);
      const want = H.count + 2 * this.landCount() - h.respawn.length; let add = false;
      while (h.beasts.length < want) { if (!this.spawnBeast()) break; add = true; }
      // thợ săn lên cấp: thay dần những con quá yếu
      const mx = this.huntMax(), weak = h.beasts.find(b => b.lv < mx - 5 && !this.s.marches.some(m => m.tid === b.id)); if (weak) { h.beasts = h.beasts.filter(b => b !== weak); add = true; }
      if (add) this.emit('worldSoft');
    },
    // vẽ quái thú + hang ổ lên bản đồ thế giới
    huntDraw(sc, add, kit) {
      if (!this.huntOpen()) return; const h = this.hs(), mx = this.huntMax(), { label, clickable } = kit;
      H.lair.spots.forEach((L, i) => {
        const open = (this.s.b.castle || 1) >= H.lairUnlock, rd = this.lairReady(i), [x, y] = L[1];
        if (open && rd) { const g = add(sc.add.ellipse(x, y + 8, 330, 130, 0xff2a10, 0.25).setBlendMode('ADD')); sc.tweens.add({ targets: g, alpha: 0.06, scaleX: 1.1, scaleY: 1.1, yoyo: true, repeat: -1, duration: 900 }); }
        const im = add(sc.add.image(x, y, 'm_lair').setOrigin(0.5, 0.72)); im.setScale(250 / im.width); if (!open || !rd) im.setTint(0x777777);
        add(label(sc, x, y + 78, `${open ? (rd ? '🚩' : '💤') : '🔒'} ${L[0]}${open && rd ? ' · ' + this.lairLevel(i) : ''}`, { size: 20, bg: '#5a0e2ae6', stroke: 3 })); clickable(sc, im, () => UI.openTarget('lair', String(i)));
      });
      for (const b of h.beasts) {
        if (sc.near && !sc.near(b.x, b.y)) continue; const sp = H.species[b.sp], hot = b.lv > mx;
        const sh = add(sc.add.ellipse(b.x, b.y + 4, 150, 46, 0x000000, 0.42)), im = add(sc.add.image(b.x, b.y + 14, sp.img).setOrigin(0.5, 0.97)); const k = 178 / im.height; im.setScale(k); Rig.attach(im, sp.img, { q: 14 });
        sc.tweens.add({ targets: im, scaleY: k * 1.035, scaleX: k * 0.985, yoyo: true, repeat: -1, duration: 1100 + (b.x % 5) * 90, ease: 'Sine.inOut' });
        const bg = add(label(sc, b.x, b.y + 36, `${hot ? '🔒 ' : ''}${b.lv}`, { size: 22, bg: hot ? '#333333e6' : b.lv === mx ? '#b0181ce6' : '#6a2a9ae6', stroke: 3 })); clickable(sc, im, () => UI.openTarget('beast', b.id)); if (hot) im.setTint(0x999999);
        // lảng vảng quanh chỗ ở, quay mặt theo hướng đi (tranh gốc quay trái); đứng lại khi có quân đang tới đánh
        if (!this.s.marches.some(m => m.tid === b.id)) {
          const d = 46 + (b.y % 4) * 9, go = 5200 + (b.x % 7) * 420; [im, sh, bg].forEach(o => { o.x -= d; }); im.flipX = true;
          sc.tweens.add({ targets: [im, sh, bg], x: `+=${d * 2}`, duration: go, hold: 1400, yoyo: true, repeat: -1, repeatDelay: 1400, ease: 'Sine.inOut', onYoyo: (t, o) => { if (o === im) im.flipX = false; }, onRepeat: (t, o) => { if (o === im) im.flipX = true; } });
          sc.tweens.add({ targets: im, angle: { from: -1.6, to: 1.6 }, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        }
        if (b.fresh) { b.fresh = false; [im, bg, sh].forEach(o => { o.alpha = 0; }); sc.tweens.add({ targets: [im, bg], alpha: 1, duration: 700 }); sc.tweens.add({ targets: sh, alpha: 1, duration: 700 }); }
      }
    },
  });

  // ======================= GIAO DIỆN =======================
  const clsVi = { infantry: 'Bộ Binh', archer: 'Cung Thủ', cavalry: 'Kỵ Binh', mage: 'Pháp Sư' }, statVi = { hp: 'Máu', def: 'Thủ', atk: 'Công' };
  const sealTxt = sp => { const b = H.species[sp].seal; return `${b.cls === 'all' ? 'Toàn quân' : clsVi[b.cls]} +${Math.round(b.v * 100)}% ${statVi[b.stat]}`; };
  const stamBar = () => { const v = G.stam(), mx = G.stamMax(), h = G.hs(), nx = v < mx ? H.stam.regenSec - (G.now() - h.at) / 1000 : 0; return `<div class="stam"><img src="${IMG('i_stam')}"><div class="stb"><i style="width:${Math.min(100, v / mx * 100)}%"></i><b>${v}/${mx}</b></div>${nx > 0 ? `<small>+1 sau ${fmtT(nx)}</small>` : '<small>Đầy</small>'}<button class="btn sm" id="st-use">${G.s.bag.stam ? `Bình ×${G.s.bag.stam}` : `💎 ${H.stam.gem}`}</button></div>`; };
  const bindStam = p => { const b = p.querySelector('#st-use'); if (b) b.onclick = () => { const r = G.s.bag.stam ? G.useItem('stam') : G.buyStam(); if (!r.ok) UI.toast(r.msg, true); else snd('levelup'); UI.rerender(); }; };
  const winHint = tg => { const pw = Hunt.armyStat(D, G.s.troops, Combat.researchBuffs(D, G.s.research || {}).concat(G.battleBuffs(null))), r = pw.off / tg.need; return r < 0.6 ? ['v-hard', 'Quá mạnh'] : r < 1 ? ['v-even', 'Cần tay nghề'] : r < 1.4 ? ['v-even', 'Cân sức'] : ['v-easy', 'Dễ hạ']; };
  const goSee = (x, y, fn) => { UI.close(); const go = () => { Scenes.world && Scenes.world.cameras.main.pan(x, y, 600, 'Sine.easeInOut'); setTimeout(fn, 680); }; if (UI.mode !== 'world') { Scenes.go('World'); setTimeout(go, 500); } else go(); };

  const openTarget0 = UI.openTarget;
  UI.openTarget = function (kind, id) {
    if (kind !== 'beast' && kind !== 'lair') return openTarget0.call(UI, kind, id);
    snd('roar', 0.35);
    UI.open(() => {
      const tg = G.target(kind, id); if (!tg) return '<h3>Quái thú đã rời đi</h3>'; const sp = H.species[tg.sp], lair = kind === 'lair', err = G.huntCheck(tg), going = G.s.marches.find(m => m.tid === id && m.phase !== 'back' && m.phase !== 'camp'), v = winHint(tg);
      const w = G.hs().lairs[id], rest = lair && w && w.until > G.now() ? w.until - G.now() : 0;
      return `<div class="hbt"><div class="hbt-art ${lair ? 'lair' : ''}">${lair ? `<img class="bk" src="${IMG('m_lair')}">` : ''}${Rig.html(sp.img, '', 2600)}<span class="hbt-lv">${tg.level}</span></div>
        <div class="hbt-in"><h3>${tg.name}</h3><div class="sub">${lair ? `Hang ổ của ${sp.name} · đánh bằng hội quân` : sp.lore}</div>
        <div class="hbt-row"><span class="chip">⚔️ ${fmt(tg.need)}</span><span class="verdict ${v[0]}">${v[1]}</span><span class="chip" title="Binh chủng nên mang nhiều"><img src="${IMG('u_' + sp.weak)}"> nên mang</span></div>
        <div class="hbt-row mv"><span class="chip red">🛡️ ${sp.moves[0]}</span><span class="chip blue">🐎 ${sp.moves[1]}</span></div>
        <div class="hbt-row">${resHtml(tg.reward)} ⭐ ${fmt(tg.reward.xp)}</div>
        <div class="hbt-row"><span class="chip">🔖 Dấu Ấn ×${lair ? 3 : 1}</span>${!lair && tg.level > G.hs().lv ? `<span class="chip gold">Hạ lần đầu 💎 ${H.reward.firstGems + H.reward.firstGemsPer * tg.level}</span>` : ''}${lair ? `<span class="chip gold">💎 ${H.lair.gems} + Rương Hoàng Gia</span>` : ''}</div>
        ${stamBar()}
        <div class="actions">${rest ? `<span class="warn">Quái quay lại sau ${fmtT(rest / 1000)}</span>` : going ? '<span class="sub">Quân đang tới mục tiêu này</span>' : `<button class="btn red big ${err && !/thể lực/.test(err) ? 'off' : ''}" id="btn-act">${lair ? '🚩 Hội quân' : '⚔️ Săn'} <small>−${G.huntCost(kind)} ⚡</small></button>`}</div>${err && !rest && !going ? `<div class="warn">${err}</div>` : ''}</div></div>`;
    });
    UI.cur.bind = p => { bindStam(p); const b = p.querySelector('#btn-act'); if (b) b.onclick = () => { const e = G.huntCheck(G.target(kind, id)); if (e) return UI.toast(e, true); snd('click'); UI.openMarch(kind, id); }; };
    UI.rerender();
  };

  UI.openHunt = function (tab) {
    if (G.huntOpen()) G.s.huntSeen = 1;
    const st = { tab: tab || 'hunt', lv: G.huntMax(), sp: null, cl: Math.max(1, Math.min(D.camps.length, (G.s.stats.campMax || 0) + 1)) };
    UI.open(() => {
      if (!G.huntOpen()) return `<h3>Săn Quái Thú</h3><div class="sub">Mở khi Lâu Đài đạt cấp ${H.unlock}.</div>`;
      const h = G.hs(), tabs = UI.tabRow([['hunt', '🐾', 'Săn'], ['lair', '🚩', 'Hang ổ'], ['camp', '⛺', 'Trại quái'], ['book', '📖', 'Sổ tay']], st.tab, 'ht');
      const step = (v, mx, k) => `<div class="stepr"><button class="btn sm ghost" data-st="${k}-1">−</button><b>Cấp ${v}</b><button class="btn sm ghost" data-st="${k}+1">+</button><small>tối đa ${mx}</small></div>`;
      let body = '';
      if (st.tab === 'hunt') body = `${stamBar()}<div class="bgrid">${SP.map(k => { const x = H.species[k], lk = x.land && !G.landOn(x.land); if (lk) return `<div class="bcard unk" data-lk="${x.land}"><img src="${IMG(x.img)}"><b>🔒</b><small>${D.lands.find(l => l.id === x.land).name}</small></div>`; return `<div class="bcard ${st.sp === k ? 'sel' : ''}" data-sp="${k}"><img src="${IMG(x.img)}"><b>${x.name}</b><small>${'◆'.repeat(G.sealRank(k))}${'◇'.repeat(H.seals.length - G.sealRank(k))}</small></div>`; }).join('')}</div>
        ${step(st.lv, G.huntMax(), 'lv')}<div class="actions" style="justify-content:center"><button class="btn big" id="h-find">🔍 Tìm ${st.sp ? H.species[st.sp].name : 'quái thú'} cấp ${st.lv}</button></div><div class="sub" style="text-align:center">Săn liên tiếp trong 10 phút: mỗi lần giảm ${H.stam.chainCut} thể lực. Lần tới tốn <b>${G.huntCost('beast')}</b>.</div>`;
      if (st.tab === 'lair') body = (G.s.b.castle || 1) < H.lairUnlock ? `<div class="sub">Mở khi Lâu Đài đạt cấp ${H.lairUnlock}.</div>` : `${stamBar()}<div class="list">${H.lair.spots.map((L, i) => { const t = G.target('lair', String(i)), rd = G.lairReady(i); return `<div class="rep"><img src="${IMG(H.species[t.sp].img)}" style="width:64px;height:64px;object-fit:contain"><div class="rt"><b>${L[0]} · cấp ${t.level}</b><div class="sub" style="margin:0">${H.species[t.sp].name} · ⚔️ ${fmt(t.need)}</div></div>${rd ? `<button class="btn sm" data-lair="${i}">Đến</button>` : `<small>${fmtT((h.lairs[i].until - G.now()) / 1000)}</small>`}</div>`; }).join('')}</div><div class="sub">Phất cờ hội quân, chờ ${H.lair.rallySec} giây, ${H.lair.allies} lãnh chúa đồng minh (máy điều khiển) sẽ mang quân tới đánh cùng bạn.</div>`;
      if (st.tab === 'camp') body = `<div style="text-align:center"><img src="${IMG('m_camp')}" style="height:130px"></div>${step(st.cl, D.camps.length, 'cl')}<div class="actions" style="justify-content:center"><button class="btn big" id="c-find">🔍 Tìm trại cấp ${st.cl}</button></div><div class="sub" style="text-align:center">Trại quái không tốn thể lực. Khi xuất quân có thể chọn <b>Liên hoàn</b> để đánh 3–5 trại liền không về thành.</div>`;
      if (st.tab === 'book') body = `<div class="bgrid book">${SP.map(k => { const x = H.species[k], n = h.seals[k] || 0, r = G.sealRank(k), nx = H.seals[r]; return `<div class="bcard ${n ? '' : 'unk'}"><img src="${IMG(x.img)}"><b>${n ? x.name : '???'}</b><small class="rk">${'◆'.repeat(r)}${'◇'.repeat(H.seals.length - r)}</small><small>${sealTxt(k)} mỗi bậc</small><div class="rc-bar"><i style="width:${nx ? n / nx * 100 : 100}%"></i></div><small>🔖 ${n}${nx ? '/' + nx : ' · tối đa'}</small>${UI.petPerk ? UI.petPerk(k) : ''}${G.petOk(k) ? `<button class="btn sm ${h.pet === k ? 'green' : ''}" data-pet="${k}">${h.pet === k ? '🐾 Đang theo' : 'Thuần hóa'}</button>` : ''}</div>`; }).join('')}</div><div class="sub" style="text-align:center">Hạ quái thú nhận Dấu Ấn (hạng S nhận gấp đôi). Mỗi bậc tăng chỉ số vĩnh viễn. Đủ ${H.pet.rank} bậc thì <b>thuần hóa</b> được: thú theo quân, đánh phụ khi săn, +${H.pet.atk * 100}% công và tài riêng ghi trên thẻ.</div>`;
      return `<h3>Săn Quái Thú</h3>${tabs}${body}`;
    });
    UI.cur.bind = p => {
      bindStam(p); p.querySelectorAll('[data-ht]').forEach(b => b.onclick = () => { snd('click'); st.tab = b.dataset.ht; UI.rerender(); });
      p.querySelectorAll('[data-pet]').forEach(b => b.onclick = () => { G.setPet(b.dataset.pet); snd(G.hs().pet ? 'roar' : 'click', 0.7); if (G.hs().pet) UI.toast(`🐾 ${H.species[G.hs().pet].name} đi theo bạn!`); UI.rerender(); });
      p.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { snd('click'); st.sp = st.sp === b.dataset.sp ? null : b.dataset.sp; UI.rerender(); });
      p.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const k = b.dataset.st.slice(0, 2), d = b.dataset.st.endsWith('+1') ? 1 : -1; st[k] = Math.max(1, Math.min(k === 'lv' ? G.huntMax() : D.camps.length, st[k] + d)); snd('click'); UI.rerender(); });
      const f = p.querySelector('#h-find'); if (f) f.onclick = () => { const b = G.huntFind(st.sp, st.lv); if (!b) return UI.toast('Chưa tìm thấy dấu vết', true); snd('march'); goSee(b.x, b.y, () => UI.openTarget('beast', b.id)); };
      const c = p.querySelector('#c-find'); if (c) c.onclick = () => { const l = G.s.world.camps.filter(x => !x.bounty).sort((a, b) => Math.abs(a.level - st.cl) - Math.abs(b.level - st.cl) || F.dist(D.world.home, [a.x, a.y]) - F.dist(D.world.home, [b.x, b.y]))[0]; if (!l) return; if (l.level !== st.cl) UI.toast(`Không còn trại cấp ${st.cl}, gần nhất là cấp ${l.level}`); goSee(l.x, l.y, () => UI.openTarget('camp', l.id)); };
      p.querySelectorAll('[data-lk]').forEach(b => b.onclick = () => UI.openLands(b.dataset.lk));
      p.querySelectorAll('[data-lair]').forEach(b => b.onclick = () => { const i = b.dataset.lair, q = H.lair.spots[+i][1]; goSee(q[0], q[1], () => UI.openTarget('lair', i)); });
    };
    UI.rerender();
  };

  // menu đoàn quân trên bản đồ
  UI.openMarchMenu = function (mid) {
    snd('click');
    UI.open(() => { const m = G.s.marches.find(x => x.id === mid); if (!m) return '<h3>Đoàn quân đã về thành</h3>'; const t = G.now(), end = { go: m.arrive, back: m.home, gather: m.gatherEnd, rally: m.rallyEnd, camp: m.holdUntil }[m.phase];
      return `<h3>${{ go: 'Đang tới', back: 'Đang về từ', gather: 'Đang làm việc tại', rally: 'Hội quân đánh', camp: 'Cắm trại gần', engage: 'Chạm trán' }[m.phase]} ${m.name}</h3><div class="sub">${m.hero ? D.heroes[m.hero].name + ' dẫn quân · ' : ''}${end ? '⏱ ' + fmtT((end - t) / 1000) : ''}</div><div style="margin:10px 0">${UI.armyHtml(m.army, D.troops)}</div>
        ${m.plan ? `<div class="mst"><div><small>Đã đào</small><b>${{ food: '🌾', wood: '🪵', gold: '🪙', gem: '💎' }[m.plan.res]} ${fmt(G.gatherSoFar(m))}</b></div><div><small>Tổng chuyến</small><b>${fmt(m.plan.got)}</b></div></div>` : ''}${m.phase === 'rally' ? `<div class="list">${m.allies.map(a => `<div class="rep"><img src="${IMG(a.img)}" style="width:48px;height:48px;object-fit:contain"><div class="rt"><b>${a.name}</b><div class="sub" style="margin:0">Đồng minh (máy) · ⚔️ ${fmt(a.pow)}</div></div>${a.at <= t ? '✅' : `<small>tới sau ${fmtT((a.at - t) / 1000)}</small>`}</div>`).join('')}</div>` : ''}${m.loot && total(m.loot) ? `<div class="sub">Đang mang: ${resHtml(m.loot)}</div>` : ''}
        <div class="actions">${m.phase === 'engage' ? '<button class="btn red big" id="mm-f">⚔️ Vào trận</button>' : ''}${m.phase === 'camp' ? `<button class="btn red" id="mm-n">⚔️ Săn tiếp <small>−${G.huntCost('beast')} ⚡</small></button>` : ''}${['go', 'rally', 'camp'].includes(m.phase) || m.plan ? '<button class="btn ghost" id="mm-r">↩ Thu quân</button>' : ''}</div>`; });
    UI.cur.bind = p => { const m = () => G.s.marches.find(x => x.id === mid), on = (q, f) => { const b = p.querySelector(q); if (b) b.onclick = f; };
      on('#mm-r', () => { G.recall(mid); snd('march'); UI.close(); }); on('#mm-f', () => { UI.close(); startFight(m()); }); on('#mm-n', () => { const r = G.huntOn(m()); UI.close(); UI.toast(r.ok ? `🐾 Quân đuổi theo ${r.tg.name} cấp ${r.tg.level}` : r.msg, !r.ok); }); };
    UI.rerender();
  };

  // băng báo "Chạm trán": vào trận hoặc để máy đánh
  function banner() {
    const m = G.s && G.s.marches.find(x => x.phase === 'engage'); let el = $('#engage');
    if (!m || UI.mode === 'battle' || G._fight) { if (el) el.remove(); return; }
    const tg = G.target(m.kind, m.tid); if (!tg) return;
    if (!el) { el = document.createElement('div'); el.id = 'engage'; $('#ui').appendChild(el); }
    const left = Math.max(0, H.engageSec - (G.now() - m.arrive) / 1000), html = `<img src="${IMG(H.species[tg.sp].img)}"><div><b>Chạm trán ${H.species[tg.sp].name}!</b><small>Cấp ${tg.level} · phó tướng tự đánh sau ${fmtT(left)}</small></div><button class="btn red" id="eg-go">⚔️ Vào trận</button><button class="btn ghost sm" id="eg-auto">Tự đánh</button>`;
    if (el._h !== html) { el._h = html; el.innerHTML = html; $('#eg-go').onclick = () => startFight(m); $('#eg-auto').onclick = () => { snd('click'); G.huntAuto(m); }; }
  }
  function startFight(m) { if (!m || m.phase !== 'engage' || G._fight) return; UI.isOpen() && UI.close(); snd('cutin'); G._fight = m.id; banner(); Scenes.go('Hunt', { mid: m.id, back: UI.mode === 'city' ? 'City' : 'World' }); }
  UI.startFight = startFight;
  const lairMarchOld = UI.refresh;
  UI.refresh = function () { const r = lairMarchOld.apply(UI, arguments); huntHud(); banner(); return r; };
  function huntHud() {
    // lần đầu mở khóa: báo và làm nổi nút cho tới khi người chơi mở bảng săn
    const isNew = G.s && G.huntOpen() && G.s.quest >= 2 && !G.s.huntSeen, wb = $('#btn-world'); if (wb) wb.classList.toggle('new', !!isNew && UI.mode === 'city');
    if (isNew && !UI._huntTold && UI.mode !== 'battle' && !UI.isOpen()) { UI._huntTold = 1; snd('roar', 0.6); UI.toast('🐾 <b>Quái thú khổng lồ</b> xuất hiện trên bản đồ! Mở Bản đồ → Săn quái.'); }
    let el = $('#huntbtn'); const show = UI.mode === 'world' && G.s && G.huntOpen(); if (!show) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'huntbtn'; el.onclick = () => { snd('click'); UI.openHunt(); }; $('#ui').appendChild(el); }
    el.classList.toggle('new', !G.s.huntSeen); const v = G.stam(), html = `<span>🔍</span><b>Săn quái</b><i><img src="${IMG('i_stam')}">${v}</i>`; if (el._h !== html) { el._h = html; el.innerHTML = html; }
  }

  function showResult(rep, m, back) {
    const sp = H.species[rep.sp], lost = total(rep.losses), camp = m && m.phase === 'camp';
    snd(rep.win ? 'victory' : 'defeat');
    const rw = (i, b, s) => `<div class="rw">${i}<b>${b}</b><small>${s}</small></div>`, em = e => `<span class="rwi">${e}</span>`;
    const cards = []; if (rep.win) { for (const k in RI) if (rep.reward[k]) cards.push(rw(em(RI[k]), fmt(rep.reward[k]), D.resources[k].name)); if (rep.hero) cards.push(rw(em('⭐'), fmt(rep.xp), 'XP')); cards.push(rw(em('🔖'), '×' + rep.seals, 'Dấu Ấn')); if (rep.gems) cards.push(rw(em('💎'), rep.gems, rep.first ? 'Hạ lần đầu' : 'Hang ổ')); if (rep.bag) cards.push(rw(UI.itemImg(rep.bag, 40), D.consumables[rep.bag].name, 'Túi đồ')); if (rep.item) cards.push(rw(em(D.gear.slots[rep.item.slot].icon), rep.item.name, UI.itemLine(rep.item))); }
    UI.open(() => `<div class="result2 hunt ${rep.win ? 'win' : 'lose'}"><div class="r2-ribbon"><span>${rep.win ? 'HẠ GỤC!' : rep.why === 'time' ? 'QUÁI BỎ ĐI' : rep.why === 'flee' ? 'RÚT LUI' : 'THẤT BẠI'}</span></div>
      <div class="hr"><div class="grade g${rep.grade}">${rep.win ? rep.grade : '✕'}</div><img src="${IMG(sp.img)}" class="${rep.win ? 'dead' : ''}"></div>
      <div class="r2-sum"><span>⏱ ${Math.round(rep.time)}s</span><span>🛡️ ${rep.stat.perfect} đỡ chuẩn</span><span>🐎 ${rep.stat.interrupts} phá chiêu</span><span>💥 ${rep.stat.breaks} phá thế</span><span>💀 −${fmt(lost)}</span></div>
      ${rep.rankUp ? `<div class="sub" style="text-align:center;color:#ffe08a">📖 Dấu Ấn ${sp.name} lên bậc ${rep.rankUp}: ${sealTxt(rep.sp)}</div>` : ''}${cards.length ? `<div class="r2-rw">${cards.join('')}</div>` : ''}
      ${!rep.win ? '<div class="warn">Mẹo: vòng <b style="color:#ff8a6a">đỏ</b> khép kín thì bấm khiên, thanh <b style="color:#7ac4ff">xanh</b> thì cho Kỵ Binh xung phong để phá chiêu.</div>' : ''}
      <div class="actions" style="justify-content:center">${camp ? `<button class="btn red big" id="hr-n">⚔️ Săn tiếp <small>−${G.huntCost('beast')} ⚡</small></button>` : ''}<button class="btn ${camp ? 'ghost' : 'big'}" id="hr-ok">${camp ? 'Về thành' : 'Tiếp tục'}</button></div></div>`, { live: false });
    UI.cur.bind = p => { const out = () => { UI.close(); if (Scenes.pending.length) return Scenes.playBattle(Scenes.pending.shift(), back || Scenes.cur); if (back) Scenes.go(back); };
      p.querySelector('#hr-ok').onclick = () => { snd('click'); if (camp && m.phase === 'camp') G.goHome(m); out(); };
      const n = p.querySelector('#hr-n'); if (n) n.onclick = () => { const r = G.huntOn(m); out(); UI.toast(r.ok ? `🐾 Quân đuổi theo ${r.tg.name} cấp ${r.tg.level}` : r.msg, !r.ok); }; };
    UI.rerender();
  }
  UI.huntInit = function () {
    G.on('tick', () => { banner(); huntHud(); });
    G.on('engage', () => { snd('roar', 0.6); banner(); });
    G.on('hunt', () => UI.refresh());
    G.on('huntEnd', (rep, m, off) => { if (G._fight) return; if (off) return; if (UI.isOpen() || UI.mode === 'battle') UI.toast(`${rep.win ? '🏆 Hạ' : '💀 Thua'} ${H.species[rep.sp].name} cấp ${rep.level}`); else showResult(rep, m, null); });
  };

  // ======================= CẢNH TRẬN =======================
  class HuntScene extends Phaser.Scene {
    constructor() { super('Hunt'); }
    init(d) { this.boss = d.boss || null; this.mid = d.mid; this.back = d.back || 'World'; this.spd = 1; this.trauma = 0; this.stop = 0; this.ended = false; this.weakObj = {}; this.acc = 0; this._last = performance.now(); this.ringT = null; }
    create() {
      Scenes.cur = 'Hunt'; UI.show('battle'); document.body.classList.add('hunting'); $('#bhud').classList.add('hidden'); Snd.music('music_battle'); Snd.ambience(null);
      const m = this.m = this.boss ? this.boss.m : G.s.marches.find(x => x.id === this.mid); if (!m) { G._fight = null; return Scenes.go(this.back); }
      const S = this.sim = this.boss ? G.bossSim(this.boss, G.s.huntAuto) : G.huntSim(m, G.s.huntAuto), sp = S.sp, R = GFX.R, W = this.W = this.scale.width / R, HH = this.HH = this.scale.height / R, port = this.port = HH > W;
      SceneKit.logicCam(this); this.cam0 = [this.cameras.main.scrollX, this.cameras.main.scrollY];
      const bg = this.add.image(W / 2, HH / 2, 'bg_battle'); bg.setScale(Math.max(W / bg.width, HH / bg.height) * 1.06); if (S.o.sp === 'frost') bg.setTint(0xa8c8f0); if (S.o.sp === 'treant' || S.o.sp === 'hydra') bg.setTint(0xb8d8a8); { const c = { panther: 0xa8e0a0, crab: 0xa0dcf0, worm: 0xffe0a0, fox: 0xffc890, mammoth: 0xb0d0ff, stag: 0xd0b8ff, toad: 0xc0d088, phoenix: 0xfff0d0 }[S.o.sp]; if (c) bg.setTint(c); }
      const bh = this.bh = port ? Math.min(HH * 0.36, W * 0.8) : Math.min(HH * 0.68, W * 0.42), bx = this.bx = port ? W * 0.56 : W * 0.7, by = this.by = port ? HH * 0.5 : HH * 0.86;
      this.shadow = this.add.ellipse(bx, by - 4, bh * 0.8, bh * 0.17, 0x000000, 0.45);
      this.beast = this.add.image(bx, by, sp.img).setOrigin(0.5, 0.98).setDepth(by); this.bs = bh / this.beast.height; this.beast.setScale(this.bs); Rig.attach(this.beast, sp.img, { q: 18 });
      this.aura = this.add.ellipse(bx, by - 6, bh * 1.1, bh * 0.3, 0xff3010, 0).setBlendMode('ADD');
      // quân ta: mỗi binh chủng một hàng, anh hùng đứng trước
      this.units = []; const cls = ['infantry', 'cavalry', 'archer', 'mage'].filter(c => S.st.cls[c]);
      cls.forEach((c, ci) => { const best = Object.keys(m.army).filter(k => m.army[k] > 0 && D.troops[k].cls === c).sort((a, b) => (D.troops[b].tier || 1) - (D.troops[a].tier || 1))[0], n = port ? 4 : 5, h = (port ? HH * 0.085 : HH * 0.15) * (c === 'cavalry' ? 1.12 : 1);
        for (let i = 0; i < n; i++) { const x = port ? W * (0.14 + 0.17 * i + (ci % 2) * 0.07) : W * (0.4 - ci * 0.095) - (i % 2) * W * 0.025, y = port ? HH * (0.56 + ci * 0.052) : HH * (0.5 + i * 0.098); const u = this.add.image(x, y, D.troops[best].img).setOrigin(0.5, 1).setDepth(y); u.setScale(h / u.height); u.cls = c; u.x0 = x; u.y0 = y; u.k = u.scaleX; u.ph = Math.random() * 6; this.units.push(u); } });
      (S.o.allies || []).forEach((a, i) => { const y = port ? HH * 0.79 : HH * (0.44 + i * 0.05), x = W * (port ? 0.2 + 0.28 * i : 0.06 + 0.07 * i), u = this.add.image(x, y, a.img).setOrigin(0.5, 1).setDepth(y); u.setScale((port ? HH * 0.09 : HH * 0.15) / u.height); u.cls = 'ally'; u.x0 = x; u.y0 = y; u.k = u.scaleX; u.ph = i; this.units.push(u); });
      if (m.hero) { const x = port ? W * 0.2 : W * 0.46, y = port ? HH * 0.55 : HH * 0.97, u = this.hero = this.add.image(x, y, D.heroes[m.hero].img).setOrigin(0.5, 1).setDepth(y + 1); u.setScale((port ? HH * 0.13 : HH * 0.27) / u.height); u.cls = 'hero'; u.x0 = x; u.y0 = y; u.k = u.scaleX; u.ph = 0; this.units.push(u); }
      const pt = G.hs().pet; if (pt) { const x = port ? W * 0.86 : W * 0.07, y = port ? HH * 0.8 : HH * 0.97, u = this.pet = this.add.image(x, y, H.species[pt].img).setOrigin(0.5, 1).setDepth(y + 2).setFlipX(true); u.setScale((port ? HH * 0.13 : HH * 0.25) / u.height); u.cls = 'pet'; u.x0 = x; u.y0 = y; u.k = u.scaleX; u.ph = 2; this.units.push(u); }
      this.units.forEach((u, i) => { Rig.attach(u, u.texture.key, { q: u.cls === 'hero' || u.cls === 'pet' ? 14 : 8 }); u.x = u.x0 - W * 0.6; this.tweens.add({ targets: u, x: u.x0, duration: 550 + (i % 5) * 50, ease: 'Cubic.out' }); });
      this.beast.x = bx + W * 0.5; this.tweens.add({ targets: this.beast, x: bx, duration: 700, ease: 'Back.out', onComplete: () => { snd('roar', 0.9); this.trauma = 0.6; } });
      this.add.particles(0, 0, 'spark', { x: { min: 0, max: W }, y: HH + 10, lifespan: 5000, speedY: { min: -60, max: -20 }, scale: { start: 0.5, end: 0 }, tint: [0xff7a20, 0xffc060], blendMode: 'ADD', frequency: 140 }).setDepth(5000);
      this.sparks = this.add.particles(0, 0, 'spark', { lifespan: 600, speed: { min: 120, max: 420 }, scale: { start: 1.3, end: 0 }, tint: [0xffe08a, 0xff8a20, 0xffffff], blendMode: 'ADD', emitting: false }).setDepth(9000);
      this.ring = this.add.graphics().setDepth(8800); this.shieldG = this.add.graphics().setDepth(8700);
      this.hud(); const hk = e => { const k = { q: 'infantry', w: 'archer', e: 'cavalry', r: 'mage', ' ': 'ult' }[e.key.toLowerCase()]; if (k) { e.preventDefault(); this.use(k); } }; window.addEventListener('keydown', hk);
      this.events.once('shutdown', () => { window.removeEventListener('keydown', hk); document.body.classList.remove('hunting'); const e = $('#hhud'); if (e) e.remove(); if (G._fight === this.mid) G._fight = null; });
      if (!G.s.huntTut) { G.s.huntTut = 1; this.tut(); }
    }
    hud() {
      const S = this.sim, m = this.m, K = [['infantry', '🛡️', 'Q'], ['archer', '🏹', 'W'], ['cavalry', '🐎', 'E'], ['mage', '🔥', 'R']]; let e = $('#hhud'); if (e) e.remove(); e = document.createElement('div'); e.id = 'hhud';
      const pic = c => { const k = Object.keys(m.army).filter(k => m.army[k] > 0 && D.troops[k].cls === c).sort((a, b) => (D.troops[b].tier || 1) - (D.troops[a].tier || 1))[0]; return IMG(k ? D.troops[k].img : 'u_' + c); };
      e.innerHTML = `<div class="hb"><div class="hb-n"><b>${S.sp.name}</b><span id="hb-c">${this.boss ? '×1' : 'Cấp ' + S.o.level}</span><i id="hb-t"></i></div><div class="hb-b"><i id="hb-h"></i><em id="hb-l"></em></div><div class="hb-p"><i id="hb-p"></i></div></div>
        <div id="htele"></div><div class="ha"><span>⚔ ${fmt(total(m.army))}</span><div class="ha-b"><i id="ha-h"></i></div></div>
        <div class="hs">${K.map(([c, ic, key]) => `<button data-k="${c}" class="${S.has(c) ? '' : 'none'}"><img src="${pic(c)}"><span>${ic}</span><u></u><small>${H.combat.skills[c].name}</small><kbd>${key}</kbd></button>`).join('')}${m.hero ? `<button data-k="ult" class="ult"><img src="${IMG(D.heroes[m.hero].img)}"><u></u><small>${D.heroes[m.hero].active.name}</small><kbd>␣</kbd></button>` : ''}</div>
        <div class="hx"><button id="hx-a" class="${S.auto ? 'on' : ''}">🤖 Tự động</button><button id="hx-s">×1</button><button id="hx-k">⏭ Bỏ qua</button><button id="hx-f">🏳 Rút lui</button></div>`;
      $('#ui').appendChild(e); this.el = e; this.btn = {}; e.querySelectorAll('[data-k]').forEach(b => { this.btn[b.dataset.k] = b; b.addEventListener('pointerdown', ev => { ev.preventDefault(); this.use(b.dataset.k); }); });
      $('#hx-a').onclick = () => { S.auto = !S.auto; G.s.huntAuto = S.auto; $('#hx-a').classList.toggle('on', S.auto); }; $('#hx-s').onclick = () => { this.spd = this.spd === 1 ? 2 : 1; $('#hx-s').textContent = '×' + this.spd; };
      $('#hx-k').onclick = () => { if (!S.over) { S.run(); S.ev.length = 0; } this.finish(300); }; $('#hx-f').onclick = () => { if (!S.over) { S.end(false, 'flee'); S.over.lost *= 0.6; } this.finish(300); };
    }
    tut() { const e = document.createElement('div'); e.className = 'htut'; e.innerHTML = `<div><p><b class="r">◎ Vòng đỏ</b> khép lại thì bấm <b>🛡️</b> để đỡ và phản đòn.</p><p><b class="b">▰ Thanh xanh</b> là quái đang niệm chiêu: bấm <b>🐎</b> để phá.</p><p>Thanh vàng cạn thì quái <b class="y">vỡ thế</b>: chạm vào các <b class="y">điểm yếu</b> trên người nó!</p><button class="btn big">Chiến!</button></div>`; this.paused = true; $('#hhud').appendChild(e); e.querySelector('button').onclick = () => { snd('click'); e.remove(); this.paused = false; this._last = performance.now(); }; }
    use(k) { if (this.paused || this.ended) return; const ok = this.sim.use(k); if (!ok) { const b = this.btn[k]; if (b) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } } else buzz('light'); }
    pop(x, y, txt, o = {}) { const t = this.add.text(x, y, txt, { fontFamily: SceneKit.FONT, fontSize: (o.size || 22) + 'px', fontStyle: 'bold', color: o.color || '#fff2c0', stroke: '#2a0a04', strokeThickness: 5 }).setOrigin(0.5).setResolution(2).setDepth(9400).setScale(0.4); this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.out' }); this.tweens.add({ targets: t, y: y - (o.up || 70), alpha: 0, delay: o.hold || 260, duration: 520, onComplete: () => t.destroy() }); }
    bpos(fx = 0.5, fy = 0.45) { return [this.bx - this.beast.displayWidth / 2 + this.beast.displayWidth * fx, this.by - this.beast.displayHeight * (1 - fy)]; }
    lunge(cls, dx, dur = 160) { this.units.filter(u => u.cls === cls).forEach((u, i) => Rig.attack(u, dur * 2.6) || this.tweens.add({ targets: u, x: u.x0 + dx, y: u.y0 - (this.port ? this.HH * 0.05 : 0), duration: dur, delay: i * 25, yoyo: true, hold: 60, ease: 'Quad.in' })); }
    flash(tint, ms = 90) { this.beast.setTintFill(tint); this.time.delayedCall(ms, () => this.beast.clearTint()); }
    squash(k = 1) { Rig.hit(this.beast); this.tweens.killTweensOf(this.beast); this.beast.x = this.bx; this.beast.setScale(this.bs * (1 + 0.12 * k), this.bs * (1 - 0.12 * k)); this.tweens.add({ targets: this.beast, scaleX: this.bs, scaleY: this.bs, duration: 200, ease: 'Back.out' }); }
    handle(e) {
      const S = this.sim, W = this.W, [cx, cy] = this.bpos();
      if (e.type === 'skill') {
        if (e.k === 'infantry') { snd('shield', 0.7); this.lunge('infantry', this.port ? 0 : 18, 90); }
        if (e.k === 'archer' || e.k === 'mage') this.units.filter(u => u.cls === e.k).forEach((u, i) => this.time.delayedCall(i * 40, () => Rig.attack(u, 520)));
        if (e.k === 'archer') { snd('arrow'); for (let i = 0; i < 16; i++) { const u = Phaser.Utils.Array.GetRandom(this.units.filter(x => x.cls === 'archer')) || this.units[0], a = this.add.image(u.x, u.y - u.displayHeight * 0.6, 'arrowP').setDepth(8900), tx = cx + (Math.random() - 0.5) * this.bh * 0.5, ty = cy + (Math.random() - 0.5) * this.bh * 0.4, c = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(a.x, a.y), new Phaser.Math.Vector2((a.x + tx) / 2, Math.min(a.y, ty) - this.HH * 0.22), new Phaser.Math.Vector2(tx, ty)), o = { t: 0 }; a.setAlpha(0); this.tweens.add({ targets: o, t: 1, duration: 420, delay: i * 70, onUpdate: () => { const p = c.getPoint(o.t), q = c.getTangent(o.t); a.setAlpha(1).setPosition(p.x, p.y).setRotation(Math.atan2(q.y, q.x)); }, onComplete: () => { a.destroy(); this.sparks.explode(3, tx, ty); if (i % 4 === 0) snd('hit', 0.35); } }); } }
        if (e.k === 'cavalry') { snd('march', 0.9); this.lunge('cavalry', this.port ? W * 0.12 : (this.bx - W * 0.42), 230); this.time.delayedCall(230, () => { this.impact(cx - this.bh * 0.2, cy + this.bh * 0.15, 0.35, 24); snd('hit'); this.squash(0.6); this.flash(0xffffff); }); }
        if (e.k === 'mage') { snd('magic'); this.units.filter(u => u.cls === 'mage').forEach((u, i) => { const f = this.add.image(u.x, u.y - u.displayHeight * 0.7, 'spark').setTint(0xff7a20).setBlendMode('ADD').setScale(1.8).setDepth(8900); this.tweens.add({ targets: f, x: cx + (Math.random() - 0.5) * 60, y: cy, scale: 2.8, duration: 380, delay: i * 80, ease: 'Quad.in', onComplete: () => { this.sparks.explode(10, f.x, f.y); f.destroy(); snd('hit', 0.4); } }); }); this.fire = this.fire || this.add.particles(0, 0, 'spark', { x: { min: -this.bh * 0.3, max: this.bh * 0.3 }, y: { min: -this.bh * 0.6, max: 0 }, lifespan: 700, speedY: { min: -120, max: -50 }, scale: { start: 1.3, end: 0 }, tint: [0xff5a10, 0xffb030], blendMode: 'ADD', frequency: 26, emitting: false }).setPosition(this.bx, this.by).setDepth(8500); }
      }
      if (e.type === 'pet' && this.pet) { snd('roar', 0.5); const u = this.pet; Rig.attack(u, 620); this.tweens.add({ targets: u, x: this.port ? W * 0.62 : this.bx - W * 0.2, y: this.port ? this.HH * 0.56 : u.y0, duration: 240, yoyo: true, hold: 90, ease: 'Quad.in' }); this.time.delayedCall(240, () => { this.impact(cx - this.bh * 0.15, cy + this.bh * 0.1, 0.45, 30); snd('hit'); this.squash(0.7); this.flash(0xfff0a0); }); }
      if (e.type === 'ult') { snd('cutin'); this.trauma = Math.max(this.trauma, 0.5); const pic = this.add.image(-W * 0.3, this.HH * 0.58, D.heroes[this.m.hero].img).setDepth(9600), k = this.HH * 0.9 / pic.height; pic.setScale(k); Rig.attach(pic, D.heroes[this.m.hero].img, { q: 16, k: 1.4 }); this.time.delayedCall(240, () => Rig.attack(pic, 620)); const veil = this.add.rectangle(W / 2, this.HH / 2, W, this.HH, 0x000000, 0.5).setDepth(9500); this.tweens.add({ targets: pic, x: W * 0.26, duration: 260, ease: 'Cubic.out', hold: 340, yoyo: true, onComplete: () => { pic.destroy(); veil.destroy(); } }); this.stop = 0.35;
        this.time.delayedCall(420, () => { snd('meteor'); this.impact(cx, cy, 0.9, 70); this.squash(1); this.flash(0xffe0a0, 130); this.cameras.main.flash(140, 255, 220, 150); }); }
      if (e.type === 'dmg') this.pop(cx + (Math.random() - 0.5) * this.bh * 0.4, cy - this.bh * 0.1, fmt(Math.round(e.v)), { size: e.crit ? 34 : e.src === 'ult' ? 40 : 26, color: e.src === 'counter' ? '#8fd8ff' : e.crit ? '#ffd23a' : '#fff2c0' });
      if (e.type === 'wind') { snd('roar', 0.45); this.wind = e; this.tweens.add({ targets: this.beast, scaleY: this.bs * 1.08, duration: e.dur * 500, yoyo: true }); }
      if (e.type === 'land') Rig.attack(this.beast, 620);
      if (e.type === 'land') { this.wind = null; const big = e.v > S.hpMax * 0.06; snd(S.sp.mark === 'burn' && e.kind === 'cast' ? 'breath' : 'hit'); const tx = this.port ? W * 0.45 : W * 0.33, ty = this.port ? this.HH * 0.64 : this.HH * 0.72; this.tweens.add({ targets: this.beast, x: this.bx - (this.port ? 20 : W * 0.14), duration: 110, yoyo: true, hold: 60, ease: 'Quad.in' }); this.time.delayedCall(110, () => { this.impact(tx, ty, big ? 0.85 : 0.35, big ? 40 : 12); if (big) { this.cameras.main.flash(120, 255, 60, 30); this.units.forEach(u => this.tweens.add({ targets: u, x: u.x0 - 24 - Math.random() * 20, angle: -8, duration: 110, yoyo: true, hold: 90 })); this.pop(tx, ty - 60, '−' + Math.round(e.v / S.hpMax * 100) + '%', { size: 36, color: '#ff7a5a' }); } }); }
      if (e.type === 'perfect') { this.wind = null; snd('sword'); this.pop(this.port ? W * 0.5 : W * 0.42, this.HH * (this.port ? 0.55 : 0.45), 'ĐỠ CHUẨN!', { size: 38, color: '#9fe0ff', hold: 420 }); this.impact(this.port ? W * 0.5 : W * 0.48, this.HH * 0.6, 0.5, 34); this.stop = 0.11; buzz('heavy'); }
      if (e.type === 'interrupt') { this.wind = null; this.pop(this.port ? W * 0.5 : cx, this.port ? this.by + 60 : cy - this.bh * 0.3, 'PHÁ CHIÊU!', { size: 40, color: '#7ac4ff', hold: 420 }); this.trauma = Math.max(this.trauma, 0.5); this.stop = 0.09; }
      if (e.type === 'break') { this.wind = null; snd('complete'); snd('hit'); this.pop(this.port ? W * 0.5 : cx, this.port ? this.by + 60 : cy - this.bh * 0.42, 'VỠ THẾ!', { size: 52, color: '#ffd23a', hold: 700 }); this.trauma = 1; this.stop = 0.14; this.tweens.add({ targets: this.beast, angle: 7, duration: 180 });
        S.weak.forEach(w => { const [x, y] = this.bpos(w.x, w.y), c = this.add.container(x, y).setDepth(9200), a = this.add.circle(0, 0, 34, 0xffd23a, 0.28).setStrokeStyle(4, 0xffe88a), b = this.add.star(0, 0, 8, 9, 19, 0xffffff, 0.95); c.add([a, b]); this.tweens.add({ targets: a, scale: 1.35, alpha: 0.6, yoyo: true, repeat: -1, duration: 320 }); this.tweens.add({ targets: b, angle: 360, duration: 1800, repeat: -1 }); a.setInteractive(new Phaser.Geom.Circle(34, 34, 48), Phaser.Geom.Circle.Contains); a.on('pointerdown', () => { S.tap(w.id); }); this.weakObj[w.id] = c; }); }
      if (e.type === 'tap') { const c = this.weakObj[e.id]; if (c) { this.impact(c.x, c.y, 0.45, 26); snd('sword'); c.destroy(); delete this.weakObj[e.id]; } this.squash(0.8); this.flash(0xfff0a0); }
      if (e.type === 'bar') { snd('complete'); const el = $('#hb-c'); if (el) el.textContent = '×' + (e.n + 1); this.pop(this.port ? W * 0.5 : cx, this.port ? this.by + 60 : cy - this.bh * 0.4, `PHÁ LỚP ${e.n}!`, { size: 44, color: '#ffd23a', hold: 520 }); this.trauma = Math.max(this.trauma, 0.7); this.stop = 0.1; this.lag = 1; this.sparks.explode(50, cx, cy); }
      if (e.type === 'recover') { this.clearWeak(); this.tweens.add({ targets: this.beast, angle: 0, duration: 200 }); snd('roar', 0.6); }
      if (e.type === 'end') this.finish(1500);
    }
    clearWeak() { for (const k in this.weakObj) this.weakObj[k].destroy(); this.weakObj = {}; }
    impact(x, y, tr, n) { this.trauma = Math.min(1, this.trauma + tr); this.sparks.explode(n, x, y); const r = this.add.circle(x, y, 20, 0xffffff, 0).setStrokeStyle(6, 0xffe0a0, 0.9).setBlendMode('ADD').setDepth(8950); this.tweens.add({ targets: r, scale: 5 + 5 * tr, alpha: 0, duration: 380, ease: 'Cubic.out', onComplete: () => r.destroy() }); }
    finish(delay) {
      if (this.ended) return; this.ended = true; const r = this.sim.over, m = this.m; this.wind = null; this.clearWeak(); this.ring.clear(); this.shieldG.clear();
      if (this.boss) { buzz('win'); this.trauma = 0.6; if (!r.win) this.units.forEach(u => this.tweens.add({ targets: u, alpha: 0.2, duration: 500 })); }
      else if (r.win) { buzz('win'); this.trauma = 1; this.tweens.killTweensOf(this.beast); this.tweens.add({ targets: this.beast, angle: 82, y: this.by + 10, alpha: 0.15, duration: 1000, ease: 'Quad.in' }); this.sparks.explode(90, this.bx, this.by - this.bh * 0.4); }
      else if (r.why === 'time') this.tweens.add({ targets: this.beast, x: this.W * 1.6, duration: 900, ease: 'Quad.in' });
      const e = $('#hhud'); if (e) e.classList.add('off');
      if (this.boss) { const sm = this.sim; return void setTimeout(() => { G._fight = null; UI.bossResult(G.bossEnd(this.boss, r, sm), this.back); }, delay); }
      const rep = G.huntEnd(m, r, false); setTimeout(() => { G._fight = null; if (rep) showResult(rep, m, this.back); else Scenes.go(this.back); }, delay);   // setTimeout: không kẹt nếu cảnh bị dừng
    }
    update() {
      const now = performance.now(), raw = Math.min(0.1, (now - this._last) / 1000); this._last = now; const S = this.sim; if (!S || this.paused) return;
      if (this.stop > 0) this.stop -= raw;
      else if (!this.ended) { this.acc += raw * this.spd; while (this.acc >= 0.05) { this.acc -= 0.05; S.step(0.05); } }
      if (S.ev.length) { const ev = S.ev.splice(0); for (const e of ev) { if (this.ended) break; try { this.handle(e); } catch (x) { console.error(x); } if (this.ended) break; } }
      // rung theo mức chấn thương (bình phương), tắt được trong Cài đặt
      this.trauma = Math.max(0, this.trauma - 1.4 * raw); const k = (G.s.lessShake ? 0.2 : 1) * this.trauma ** 2, t = now / 1000, c = this.cameras.main; c.setScroll(this.cam0[0] + 12 * k * Math.sin(t * 51), this.cam0[1] + 9 * k * Math.sin(t * 69)); c.setRotation(0.02 * k * Math.sin(t * 33));
      if (this.ended) return;
      for (const u of this.units) if (!u._rig) u.scaleY = u.k * (1 + 0.02 * Math.sin(t * 5 + u.ph));
      const lose = 1 - S.hp / S.hpMax; this.units.forEach((u, i) => { if (u.cls !== 'hero' && u.cls !== 'pet' && !u.dead && (i + 1) / this.units.length > 1 - lose * 0.85) { u.dead = true; this.tweens.add({ targets: u, alpha: 0, angle: -70, duration: 450 }); } });
      this.aura.setAlpha(S.enraged ? 0.35 + 0.15 * Math.sin(t * 9) : 0); if (this.fire) { if (S.burn > 0 && !this.fire.emitting) this.fire.start(); if (S.burn <= 0 && this.fire.emitting) this.fire.stop(); }
      const g = this.ring; g.clear(); const cs = S.cast;
      if (cs) { const p = cs.t / cs.dur, tx = this.port ? this.W * 0.45 : this.W * 0.33, ty = this.port ? this.HH * 0.66 : this.HH * 0.78, r0 = Math.min(this.W, this.HH) * 0.17;
        if (cs.kind === 'smash') { const hot = cs.dur - cs.t < 0.9; g.fillStyle(0xff2a10, 0.16 + 0.2 * p); g.fillEllipse(tx, ty, r0 * 2.7, r0 * 1.25); g.lineStyle(5, 0xff5030, 0.95); g.strokeEllipse(tx, ty, r0 * 2.7, r0 * 1.25); g.lineStyle(hot ? 9 : 5, hot ? 0xffffff : 0xffb090, 1); const q = 1 + 1.3 * (1 - p); g.strokeEllipse(tx, ty, r0 * 2.7 * q, r0 * 1.25 * q); }
        else { const [cx, cy] = this.bpos(0.5, 0.5); g.lineStyle(6, 0x4aa8ff, 0.9); g.beginPath(); g.arc(cx, cy, this.bh * 0.5, -1.57, -1.57 + 6.283 * p); g.strokePath(); g.fillStyle(0x4aa8ff, 0.1 + 0.15 * p); g.fillCircle(cx, cy, this.bh * 0.5 * p); } }
      const sh = this.shieldG; sh.clear(); if (S.shield > 0) { const x = this.port ? this.W * 0.45 : this.W * 0.44, y = this.port ? this.HH * 0.56 : this.HH * 0.72, r = this.port ? this.W * 0.42 : this.HH * 0.26; sh.lineStyle(8, 0x9fe0ff, 0.9); sh.beginPath(); sh.arc(x - (this.port ? 0 : r * 0.7), y + (this.port ? r * 0.55 : 0), r, this.port ? -2.5 : -1, this.port ? -0.64 : 1); sh.strokePath(); sh.fillStyle(0x7ac8ff, 0.1); sh.fillCircle(x - (this.port ? 0 : r * 0.7), y + (this.port ? r * 0.55 : 0), r); }
      // HUD
      if ((this._hf = (this._hf || 0) + 1) % 2) return; const q = (id, w) => { const e = document.getElementById(id); if (e) e.style.width = w * 100 + '%'; };
      q('hb-h', S.b / S.bMax); this.lag = Math.max(S.b / S.bMax, (this.lag ?? 1) - 0.006); q('hb-l', this.lag); q('hb-p', S.broken > 0 ? 0 : S.poise / S.poiseMax); q('ha-h', S.hp / S.hpMax); const tm = $('#hb-t'); if (tm) tm.textContent = '⏱ ' + Math.ceil(S.limit - S.t);
      for (const k in this.btn) { const b = this.btn[k], ov = b.querySelector('u'), fr = k === 'ult' ? 1 - S.rage / 100 : S.cd[k] / (H.combat.skills[k].cd * (S.chill > 0 ? 1.35 : 1)); ov.style.setProperty('--p', Math.max(0, Math.min(1, fr)) * 360 + 'deg'); const rd = fr <= 0; b.classList.toggle('rd', rd); b.classList.toggle('call', rd && !!cs && ((cs.kind === 'smash' && k === 'infantry' && cs.dur - cs.t < 0.9) || (cs.kind === 'cast' && (k === 'cavalry' || k === 'ult')))); }
      const te = $('#htele'), txt = S.broken > 0 ? `<b class="y">💥 Vỡ thế! Chạm điểm yếu</b>` : cs ? `<b class="${cs.kind === 'smash' ? 'r' : 'b'}">${cs.kind === 'smash' ? '🛡️' : '🐎'} ${cs.name}</b>` : ''; if (te && te._h !== txt) { te._h = txt; te.innerHTML = txt; }
    }
  }
  window.ExtraScenes = (window.ExtraScenes || []).concat([HuntScene]);
  UI._huntScene = HuntScene;
})();
