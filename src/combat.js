// Ember Crown — hệ thống chiến đấu (dùng chung cho game và script mô phỏng cân bằng)
(function (root) {
  function heroBuffs(D, heroId, heroLevel) {
    const out = [];
    if (!heroId) return out;
    const h = D.heroes[heroId];
    for (const b of h.skill.buffs) out.push({ cls: b.cls, stat: b.stat, v: b.base + b.per * (heroLevel - 1) });
    return out;
  }

  // army: {unitId: count}; src: D.troops hoặc D.enemies
  function buildSide(D, army, src, statMult, myBuffs, foeBuffs) {
    const stacks = [];
    for (const id in army) {
      const n = army[id];
      if (!n || n <= 0) continue;
      const u = src[id];
      let atk = u.atk * statMult, def = u.def * statMult, hp = u.hp * statMult;
      let ma = 0, md = 0, mh = 0;
      for (const b of myBuffs) {
        if (b.cls === 'all' || b.cls === u.cls) {
          if (b.stat === 'atk') ma += b.v; if (b.stat === 'def') md += b.v; if (b.stat === 'hp') mh += b.v;
        }
      }
      for (const b of foeBuffs) if (b.cls === 'enemy' && b.stat === 'def') md += b.v;
      atk *= 1 + ma; def *= Math.max(0.1, 1 + md); hp *= 1 + mh;
      stacks.push({ id, cls: u.cls, name: u.name, img: u.img, start: n, count: n, atk, def, hp, pool: n * hp,
                    aoe: u.cls === 'mage' || !!u.aoe, boss: u.cls === 'boss', tr: u.traits || {} });
    }
    return stacks;
  }

  function alive(s) { return s.filter(x => x.count > 0); }

  function attackPlan(D, att, foes) {
    const C = D.combat;
    const live = alive(foes);
    if (!live.length) return [];
    const total = (att.boss ? att.atk : att.count * att.atk) * (att._volley && !att.tr.charge ? (C.volleyMult || 1) * (att.tr.volley || 1) : 1);
    const res = [];
    if (att.aoe) {
      const sum = live.reduce((a, f) => a + f.count, 0);
      for (const f of live) res.push({ t: f, share: total * f.count / sum, pierce: att.cls === 'mage' ? C.mageDefPierce : 0.3 });
    } else {
      const want = D.counter[att.cls];
      const w = live.map(f => (f.boss ? 4 : f.count) * (C.frontBias[f.cls] || 1) * (f.cls === want ? 2.5 : 1));
      const sw = w.reduce((a, b) => a + b, 0);
      live.forEach((f, i) => res.push({ t: f, share: total * w[i] / sw, pierce: 0 }));
    }
    return res;
  }

  function applySkill(D, act, r, mine, foes, side, ev) {
    const live = alive(foes); if (!live.length || !alive(mine).length) return;
    if (act.type === 'shield') { mine._shield = { until: r + act.dur - 1, mult: 1 - act.v }; ev.push({ side, from: -1, to: -1, dmg: 0, killed: 0, skill: act.type, name: act.name, hero: act.hero }); return; }
    let total = act.v;
    if (act.type === 'volley') total += act.archerMult * mine.filter(x => x.cls === 'archer' && x.count > 0).reduce((a, x) => a + x.count * x.atk, 0);
    const pierce = act.pierce || 0, sum = live.reduce((a, f) => a + f.count, 0);
    for (const f of live) {
      const share = total * f.count / sum;
      const dmg = share * D.combat.defK / (D.combat.defK + f.def * (1 - pierce)) * (f._shieldMult || 1);
      const before = f.count; f.pool = Math.max(0, f.pool - dmg); f.count = Math.ceil(f.pool / f.hp - 1e-9);
      ev.push({ side, from: -1, to: foes.indexOf(f), dmg: Math.round(dmg), killed: before - f.count, skill: act.type, name: act.name, hero: act.hero });
    }
  }

  function resolve(D, A, B, actA, actB) {
    // A = tấn công, B = phòng thủ. Trả về {win, rounds:[[ev..]..], A, B}
    const C = D.combat;
    const rounds = [];
    for (let r = 0; r < C.rounds; r++) {
      if (!alive(A).length || !alive(B).length) break;
      const hits = [], ev = [];
      // khiên đang hiệu lực
      for (const [mine] of [[A], [B]]) { const sh = mine._shield; mine.forEach(x => { x._shieldMult = sh && r <= sh.until ? sh.mult : 1; }); }
      // kỹ năng chủ động ở đầu hiệp
      for (const a of actA || []) if (a.round === r) applySkill(D, a, r, A, B, 'A', ev);
      for (const a of actB || []) if (a.round === r && B.some(x => x.id === a.owner && x.count > 0)) applySkill(D, a, r, B, A, 'B', ev);
      for (const [mine] of [[A], [B]]) { const sh = mine._shield; mine.forEach(x => { x._shieldMult = sh && r <= sh.until ? sh.mult : 1; }); }
      if (!alive(A).length || !alive(B).length) { rounds.push(ev); break; }
      for (const [side, mine, foes] of [['A', A, B], ['B', B, A]]) {
        mine.forEach((s, si) => {
          if (s.count <= 0) return;
          // Hiệp 1: chỉ quân tầm xa bắn loạt mở màn
          if (r === 0 && !(C.ranged || []).includes(s.cls) && !(s.tr && s.tr.charge)) return;
          s._volley = r === 0;
          for (const p of attackPlan(D, s, foes)) {
            const mult = D.counter[s.cls] === p.t.cls ? C.counterMult : 1;
            const def = p.t.def * (1 - Math.min(0.9, p.pierce + ((s.tr && s.tr.pierce) || 0)));
            const dmg = p.share * mult * C.defK / (C.defK + def) * (p.t._shieldMult || 1) * (1 - ((p.t.tr && p.t.tr.guard) || 0));
            hits.push({ side, from: si, to: (side === 'A' ? B : A).indexOf(p.t), dmg, cls: s.cls, counter: mult > 1, aoe: s.aoe });
          }
        });
      }
      for (const h of hits) {
        const tgt = (h.side === 'A' ? B : A)[h.to];
        const before = tgt.count;
        tgt.pool = Math.max(0, tgt.pool - h.dmg);
        tgt.count = Math.ceil(tgt.pool / tgt.hp - 1e-9);
        ev.push(Object.assign({}, h, { killed: before - tgt.count, dmg: Math.round(h.dmg) }));
      }
      rounds.push(ev);
    }
    const aAlive = alive(A).length > 0, bAlive = alive(B).length > 0;
    return { win: aAlive && !bAlive, rounds, A, B };
  }

  function heroActive(D, heroId, lv) {
    if (!heroId) return [];
    const a = D.heroes[heroId].active; if (!a) return [];
    return [Object.assign({}, a, { v: a.type === 'shield' ? Math.min(D.combat.shieldCap || 0.75, a.base + a.per * (lv - 1)) : a.base + a.per * (lv - 1), hero: heroId })];
  }
  function bossActives(D, army, mult) {
    const out = [];
    for (const id in army) { const a = D.enemies[id] && D.enemies[id].active; if (a) out.push(Object.assign({}, a, { v: a.base * (mult || 1), owner: id })); }
    return out;
  }
  function researchBuffs(D, research) {
    const out = [];
    for (const id in research || {}) { const t = D.research[id], L = research[id]; if (!t || !L || !t.buffs) continue; for (const b of t.buffs) out.push({ cls: b.cls, stat: b.stat, v: b.per * L }); }
    return out;
  }

  function battle(D, opts) {
    // opts: {army, heroId, heroLevel, enemyArmy, enemyMult, research}
    const hb = heroBuffs(D, opts.heroId, opts.heroLevel || 1).concat(researchBuffs(D, opts.research)).concat(opts.extraBuffs || []);
    const A = buildSide(D, opts.army, D.troops, 1, hb, []);
    const B = buildSide(D, opts.enemyArmy, D.enemies, opts.enemyMult || 1, [], hb);
    const r = resolve(D, A, B, heroActive(D, opts.heroId, opts.heroLevel || 1), bossActives(D, opts.enemyArmy, opts.enemyMult));
    if (opts.defend) r.win = A.some(x => x.count > 0);   // phòng thủ: cầm chân đủ số hiệp là thắng
    const losses = {}, survivors = {};
    for (const s of r.A) {
      const dead = s.start - s.count;
      const back = Math.floor(dead * (opts.wounded ?? D.combat.woundedReturn));
      losses[s.id] = dead - back;
      survivors[s.id] = s.count + back;
    }
    r.losses = losses; r.survivors = survivors;
    return r;
  }

  function power(D, army, src, mult) {
    src = src || D.troops; mult = mult || 1;
    let p = 0;
    for (const id in army) { const u = src[id]; if (u) p += army[id] * (u.atk + u.def) * (u.hp / 40) * mult; }
    return Math.round(p / 10);
  }

  const api = { battle, power, heroBuffs, researchBuffs, heroActive };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Combat = api;
})(typeof window !== 'undefined' ? window : globalThis);
