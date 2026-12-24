// Ember Crown — mô phỏng trận Săn Quái Thú (thuần logic, chạy được cả trong game lẫn Node).
// Mọi con số quy về "chiến lực": P = chiến lực chuẩn của cấp quái, off/def = chiến lực công/thủ của đoàn quân.
(function (root) {
  const CLS = ['infantry', 'archer', 'cavalry', 'mage'];
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // chiến lực công/thủ theo binh chủng, đã tính anh hùng + nghiên cứu + trang bị + vật phẩm
  function armyStat(D, army, buffs) {
    const o = { off: 0, def: 0, cls: {} };
    for (const id in army) {
      const u = D.troops[id], n = army[id]; if (!u || !(n > 0)) continue;
      const p = n * (u.atk + u.def) * u.hp / 400; let a = 0, d = 0;
      for (const b of buffs) if (b.cls === 'all' || b.cls === u.cls) { if (b.stat === 'atk') a += b.v; else if (b.stat === 'def') d += b.v * 0.7; else if (b.stat === 'hp') d += b.v; }
      else if (b.cls === 'enemy' && b.stat === 'def') a += -b.v * 0.5;
      const c = o.cls[u.cls] = o.cls[u.cls] || { off: 0, n: 0 };
      c.off += p * (1 + a); c.n += n; o.off += p * (1 + a); o.def += p * (1 + d);
    }
    return o;
  }
  const H_ = s => s.H;
  class HuntSim {
    // o: {army, hero, heroLv, buffs, sp, level, lair, allies:[{pow}], seed, auto}
    constructor(D, o) {
      const H = D.hunt; this.D = D; this.o = o; this.H = H; this.C = H.combat; this.rnd = mulberry(o.seed || 1);
      this.sp = o.spd || H.species[o.sp]; this.P = o.P || H.need[o.level - 1] * (o.lair ? H.lair.power : 1); this.dealt = 0; this.bars = 0;
      this.st = armyStat(D, o.army, o.buffs || []);
      const wk = this.st.cls[this.sp.weak]; if (wk) this.st.off += wk.off * 0.25;   // binh chủng khắc chế loài này
      this.ally = (o.allies || []).reduce((a, x) => a + x.pow, 0);
      const C = this.C;
      this.hpMax = this.hp = (this.st.def + this.ally) * C.armyHp;
      this.bMax = this.b = o.barHp ? this.st.off * C.armyDps * o.barHp : this.P * C.beastHp * this.sp.hp;
      this.poiseMax = C.poise; this.poise = this.poiseMax; this.t = 0; this.limit = o.limit || (o.lair ? C.limitLair : C.limit);
      this.rage = 0; this.cd = {}; CLS.concat('ult').forEach(k => { this.cd[k] = 0; });
      this.shield = 0; this.burn = 0; this.volley = 0; this.slow = 0; this.buff = 0; this.broken = 0; this.weak = []; this.recover = 0; this.chill = 0;
      this.nextSp = 3.2; this.cast = null; this.over = null; this.ev = []; this.stat = { perfect: 0, breaks: 0, interrupts: 0, taps: 0, hits: 0 }; this.auto = !!o.auto; this.ai = {}; this.petCd = o.pet ? 6 : 0;
    }
    has(k) { return k === 'ult' ? !!this.o.hero : !!(this.st.cls[k] && this.st.cls[k].n > 0); }
    eff(k) { const c = this.st.cls[k]; return c ? this.st.off * (0.45 + 1.1 * Math.min(1, c.off / Math.max(1, this.st.off) * 1.6)) : 0; }
    get enraged() { return this.o.barHp ? this.t > this.limit * 0.6 : this.b < this.bMax * this.C.enrageAt; }
    emit(type, d) { this.ev.push(Object.assign({ type, t: this.t }, d)); }
    hit(dmg, src) { const v = dmg * (this.broken > 0 ? this.C.breakMult : 1) * (this.buff > 0 ? 1.35 : 1); this.dealt += v; this.b = Math.max(0, this.b - v); if (src) this.emit('dmg', { v, src, crit: this.broken > 0 }); return v; }
    hurtPoise(v) { if (this.over || this.broken > 0) return; this.poise -= v; if (this.poise <= 0) { this.poiseMax *= 1.2; this.poise = this.poiseMax; this.broken = this.C.breakSec; this.cast = null; this.nextSp = this.C.breakSec + 2.4; this.stat.breaks++; this.weak = [0, 1, 2].map(i => ({ id: i, x: 0.34 + 0.32 * this.rnd(), y: 0.18 + 0.2 * i + 0.1 * this.rnd() })); this.emit('break'); } }
    // người chơi bấm kỹ năng
    use(k) {
      if (this.over || !this.has(k)) return false;
      const C = this.C, S = C.skills;
      if (k === 'ult') {
        if (this.rage < 100) return false; this.rage = 0; const hl = 1 + 0.03 * ((this.o.heroLv || 1) - 1), kind = this.H.ult[this.o.hero] || 'smite';
        if (this.cast && this.cast.kind === 'cast') this.interrupt();
        if (kind === 'guard') { this.shield = 4; this.shieldBig = true; this.buff = 6; this.hit(this.st.off * 4 * hl, 'ult'); this.hurtPoise(35); }
        else if (kind === 'storm') { this.hit(this.st.off * 9 * hl, 'ult'); this.hurtPoise(30); }
        else { this.hit(this.st.off * 7 * hl, 'ult'); this.burn = 7; this.hurtPoise(40); }
        this.emit('ult', { kind }); return true;
      }
      if (this.cd[k] > 0) return false; this.cd[k] = S[k].cd * (this.chill > 0 ? 1.35 : 1);
      if (k === 'infantry') { this.shield = S.infantry.dur; this.shieldBig = false; }
      if (k === 'archer') { this.volley = 2; }
      if (k === 'cavalry') { const rec = this.recover > 0; this.hit(this.eff(k) * S.cavalry.dmg * (rec ? 1.5 : 1), 'cavalry'); if (this.cast && this.cast.kind === 'cast') this.interrupt(); else this.hurtPoise(rec ? 46 : 24); }
      if (k === 'mage') { this.burn = 6; this.slow = 5; }
      this.emit('skill', { k }); this.rage = Math.min(100, this.rage + 6); return true;
    }
    interrupt() { this.cast = null; this.stat.interrupts++; this.recover = 2; this.nextSp = this.gap(); this.rage = Math.min(100, this.rage + 18); this.emit('interrupt'); this.hurtPoise(45); }
    tap(id) { const w = this.weak.find(x => x.id === id && !x.hit); if (!w || this.over || this.broken <= 0) return false; w.hit = true; this.stat.taps++; this.hit(this.st.off * this.C.tapDmg, 'tap'); this.emit('tap', { id }); return true; }
    gap() { return (5.4 + this.rnd() * 1.6) * (this.enraged ? 0.8 : 1) * (this.slow > 0 ? 1.15 : 1); }
    land() {
      const C = this.C, c = this.cast; this.cast = null; this.recover = 2.2; this.nextSp = this.gap();
      let v = this.P * C.armyHp * (c.kind === 'cast' ? C.castDmg : C.smashDmg) * this.sp.atk * (this.enraged ? 1.15 : 1);
      if (this.shield > 0 && c.kind === 'smash') { this.stat.perfect++; v *= 0.08; this.shield = 0; this.rage = Math.min(100, this.rage + 22); this.hit(this.st.off * C.counter, 'counter'); this.emit('perfect'); this.hurtPoise(34); }
      else { if (this.shield > 0) v *= this.shieldBig ? 0.35 : 0.65; this.stat.hits++; if (c.kind === 'cast') { const m = this.sp.mark; if (m === 'heal') this.b = Math.min(this.bMax, this.b + this.bMax * 0.06); if (m === 'chill') this.chill = 7; if (m === 'burn') this.dot = 5; } }
      this.rage = Math.min(100, this.rage + 8); this.hurt(v); this.emit('land', { kind: c.kind, v });
    }
    hurt(v) { this.hp = Math.max(0, this.hp - v); if (this.hp <= 0) this.end(false); }
    end(win, why) { if (this.over) return; const lost = 1 - this.hp / this.hpMax, s = this.stat; this.over = { win, why: why || '', time: this.t, lost, grade: !win ? 'D' : lost < 0.3 && s.breaks ? 'S' : lost < 0.6 ? 'A' : 'B', stat: s }; this.emit('end', this.over); }
    step(dt) {
      if (this.over) return; const C = this.C; this.t += dt;
      for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
      ['shield', 'slow', 'buff', 'recover', 'chill'].forEach(k => { this[k] = Math.max(0, this[k] - dt); });
      const total = this.st.off + this.ally;
      this.hit(total * C.armyDps * dt);
      if (this.o.pet && (this.petCd -= dt) <= 0) { this.petCd = H_(this).pet.cd; this.emit('pet', { sp: this.o.pet }); this.hit(this.st.off * H_(this).pet.dmg, 'pet'); this.hurtPoise(H_(this).pet.poise); }
      if (this.volley > 0) { this.volley -= dt; this.hit(this.eff('archer') * C.skills.archer.dmg / 2 * dt); this.hurtPoise(5 * dt); }
      if (this.burn > 0) { this.burn -= dt; this.hit(this.eff('mage') * C.skills.mage.dmg / 6 * dt); }
      this.rage = Math.min(100, this.rage + C.rage * dt);
      if (this.b <= 0) { if (!this.o.barHp) return this.end(true); this.bars++; this.b = this.bMax; this.emit('bar', { n: this.bars }); }   // trùm thế giới: hết lớp máu này tới lớp khác
      if (this.broken > 0) { this.broken -= dt; if (this.broken <= 0) { this.weak = []; this.emit('recover'); } }
      else {
        this.hurt(this.P * C.beastDps * this.sp.atk * (this.enraged ? 1.3 : 1) * (this.slow > 0 ? 0.7 : 1) * (this.shield > 0 ? 0.5 : 1) * dt); if (this.over) return;
        if (this.dot > 0) { this.dot -= dt; this.hurt(this.P * C.beastDps * 0.5 * dt); if (this.over) return; }
        if (this.cast) { this.cast.t += dt; if (this.cast.t >= this.cast.dur) this.land(); }
        else if ((this.nextSp -= dt) <= 0) { const kind = this.rnd() < this.sp.cast ? 'cast' : 'smash'; this.cast = { kind, t: 0, dur: (kind === 'cast' ? C.castWind : C.smashWind) * (this.enraged ? 0.85 : 1), name: this.sp.moves[kind === 'cast' ? 1 : 0] }; this.ai = { ok: this.rnd() < C.aiSkill }; this.emit('wind', { kind, dur: this.cast.dur, name: this.cast.name }); }
      }
      if (this.t >= this.limit) return this.end(!!this.o.barHp, 'time');
      if (this.auto) this.think(dt);
    }
    think(dt) {
      const c = this.cast;
      if (c) { const left = c.dur - c.t; if (this.ai.ok && c.kind === 'smash' && left < 0.55 && this.cd.infantry <= 0) this.use('infantry'); if (this.ai.ok && c.kind === 'cast' && c.t > 0.7) { if (this.cd.cavalry <= 0 && this.has('cavalry')) this.use('cavalry'); else if (this.rage >= 100) this.use('ult'); } }
      if (this.cd.archer <= 0) this.use('archer'); if (this.cd.mage <= 0) this.use('mage'); if (!c && this.cd.cavalry <= 0 && this.recover > 0) this.use('cavalry'); if (this.rage >= 100) this.use('ult');
      if (this.broken > 0) { this.aiTap = (this.aiTap || 0) + dt; if (this.aiTap > 1.7) { this.aiTap = 0; const w = this.weak.find(x => !x.hit); if (w) this.tap(w.id); } }
    }
    run() { this.auto = true; let g = 0; while (!this.over && g++ < 6000) this.step(0.05); return this.over; }
  }
  const api = { HuntSim, armyStat };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Hunt = api;
})(typeof window !== 'undefined' ? window : globalThis);
