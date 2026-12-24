// Ember Crown — cửa hàng & gói ưu đãi (v4.0). Mọi giao dịch đi qua Store.buy → provider.purchase → grant (chống nhận 2 lần).
// Bản web: provider 'sim' — MÔ PHỎNG, không thu tiền. Bản app (EC_STORE): ẩn gói trả tiền tới khi nối Google Play Billing / StoreKit.
(function () {
  const { D, F } = G, S = D.shop, DAY = 864e5;
  const providers = {
    sim: { id: 'sim', label: 'MÔ PHỎNG', async purchase(sku) { return { ok: true, order: 'SIM-' + sku + '-' + G.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) }; } },
    // khung nối thanh toán thật: vỏ app gọi Store.setProvider({id:'play', purchase:async sku=>({ok,order,token})}); máy chủ phải xác minh token trước khi grant
  };
  const St = window.Store = {
    p: providers.sim, busy: false,
    setProvider(p) { St.p = p; }, real() { return St.p.id !== 'sim'; },
    canPay() { return !window.EC_STORE || St.real(); },
    st() { const s = G.s, t = G.now(), dk = G.dayKey(t), wk = G.weekKey(t), v = s.shop = s.shop || { once: {}, day: null, dayN: {}, card: {}, chain: { wk: null, i: 0 }, boost: {}, fund: [], log: [], hol: {}, limit: 0, spent: {} };
      if (v.day !== dk && !(v.day > dk)) { v.day = dk; v.dayN = {}; v.freeGot = false; } if (v.chain.wk !== wk && !(v.chain.wk > wk)) v.chain = { wk, i: 0 }; s.perk = s.perk || {}; return v; },
    pack(id) { return S.packs.find(x => x.id === id) || Object.values(S.boost).find(x => x.id === id) || null; },
    price(p) { return p.vnd.toLocaleString('vi-VN') + '₫'; },
    // còn mua được không + lý do
    state(p) {
      const v = St.st(), t = G.now();
      if (p.limit === 'once') { if (v.once[p.id]) return { ok: false, why: 'Đã có' }; if (p.at) { const b = v.boost[p.at]; if (!b || b.end <= t) return { ok: false, why: 'Hết hạn' }; return { ok: true, left: (b.end - t) / 1000 }; } return { ok: true }; }
      if (p.limit === 'day') { const d = new Date(t); d.setHours(24, 0, 0, 0); return v.dayN[p.id] ? { ok: false, why: 'Mai có lại', left: (d - t) / 1000 } : { ok: true, left: (d - t) / 1000 }; }
      if (p.limit === 'timed') { const c = v.card[p.id]; return c && c.end > t ? { ok: false, why: 'Đang chạy', left: (c.end - t) / 1000, active: true } : { ok: true }; }
      if (p.limit === 'season') { const q = G.s.live && G.s.live.pass; return !q ? { ok: false, why: 'Chưa mở' } : q.prem ? { ok: false, why: 'Đã mở' } : { ok: true, left: (LiveCal.season(t).end - t) / 1000 }; }
      if (p.limit === 'holiday') { const h = G.holInfo(); if (!h) return { ok: false, why: 'Chưa tới lễ' }; return v.hol[h.v.key + p.id] ? { ok: false, why: 'Đã có' } : { ok: true, left: h.left }; }
      return { ok: true };
    },
    monthKey: () => G.dayKey().slice(0, 7),
    async buy(id) {   // id gói, 'chain' hoặc mã gói 💎 (p1–p6)
      if (St.busy) return { ok: false, msg: 'Đang xử lý…' }; if (!St.canPay()) return { ok: false, msg: 'Chưa mở bán trong bản này' };
      const v = St.st(), gem = D.topup.find(x => x.id === id), step = id === 'chain' ? S.chain[v.chain.i] : null, p = gem || step || St.pack(id); if (!p || (step && step.free)) return { ok: false };
      if (!gem && !step) { const st = St.state(p); if (!st.ok) return { ok: false, msg: st.why }; }
      const vnd = gem ? +gem.price.replace(/\D/g, '') : p.vnd, mk = St.monthKey(); if (v.limit && (v.spent[mk] || 0) + vnd > v.limit) return { ok: false, msg: `Vượt giới hạn chi tiêu tháng (${v.limit.toLocaleString('vi-VN')}₫)` };
      St.busy = true; let r; try { r = await St.p.purchase(id); } catch (e) { r = { ok: false, msg: 'Giao dịch lỗi' }; } finally { St.busy = false; }
      if (!r || !r.ok) return { ok: false, msg: (r && r.msg) || 'Đã huỷ' };
      return St.grant(id, r.order, vnd);
    },
    grant(id, order, vnd) {
      const v = St.st(), s = G.s; if (!order || v.log.some(x => x.o === order)) return { ok: false, msg: 'Giao dịch đã xử lý' };
      const mk = St.monthKey(); v.log.unshift({ o: order, id, vnd, at: G.now() }); v.log = v.log.slice(0, 200); v.spent[mk] = (v.spent[mk] || 0) + vnd; v.total = (v.total || 0) + vnd;
      let got; const gem = D.topup.find(x => x.id === id);
      if (gem) { const r = G.topup(id); got = { gems: r.gems, vip: r.vip, first: r.first }; }
      else if (id === 'chain') { const c = S.chain[v.chain.i]; got = G.give(c.reward); v.chain.i++; got.vip = G.addVip(Math.round(c.vnd * 60 / 22000), false); }
      else {
        const p = St.pack(id); got = G.give(Object.assign({}, p.reward, p.frame ? { frame: p.frame } : null));
        if (p.limit === 'once') v.once[p.id] = 1; if (p.limit === 'day') v.dayN[p.id] = 1; if (p.limit === 'holiday') v.hol[G.holInfo().v.key + p.id] = 1;
        if (p.limit === 'timed') { const d = new Date(G.now()); d.setHours(0, 0, 0, 0); v.card[p.id] = { end: LiveCal.addDays(d.getTime(), p.days), got: null }; }
        if (p.perk === 'pass') s.live.pass.prem = 1; else if (p.perk) s.perk[p.perk] = 1; got.vip = G.addVip(p.vip, false); got.perk = p.perk;
      }
      s.stats.purchases = (s.stats.purchases || 0) + 1; G.save(); G.emit('res'); G.emit('bought', id, got); return { ok: true, got };
    },
    // ----- phần miễn phí -----
    claimFree() { const v = St.st(); if (v.freeGot) return { ok: false }; v.freeGot = true; const got = G.give(S.freeDaily); G.save(); return { ok: true, got }; },
    claimChain() { const v = St.st(), c = S.chain[v.chain.i]; if (!c || !c.free) return { ok: false }; v.chain.i++; const got = G.give(c.reward); G.save(); return { ok: true, got }; },
    claimCard(id) { const v = St.st(), c = v.card[id], p = St.pack(id), dk = G.dayKey(); if (!c || c.end <= G.now() || c.got === dk || (c.got && c.got > dk)) return { ok: false }; c.got = dk; const got = G.give(p.daily); G.save(); return { ok: true, got }; },
    claimFund(i) { const v = St.st(), f = S.fund[i]; if (!f || !(G.s.perk || {}).fund || (G.s.b.castle || 1) < f[0] || v.fund.includes(i)) return { ok: false }; v.fund.push(i); G.s.gems += f[1]; G.save(); G.emit('res'); return { ok: true, got: { gems: f[1] } }; },
    ready() {
      if (!G.s || (G.s.quest || 0) < 3) return 0; const v = St.st(); let n = v.freeGot ? 0 : 1; const c = S.chain[v.chain.i]; if (c && c.free) n++;
      for (const id in v.card) if (v.card[id].end > G.now() && v.card[id].got !== G.dayKey()) n++;
      if ((G.s.perk || {}).fund) n += S.fund.filter((f, i) => (G.s.b.castle || 1) >= f[0] && !v.fund.includes(i)).length; return n;
    },
    // gói đột phá: mở một lần khi Lâu Đài chạm mốc, đếm ngược thật 24 giờ, hết là hết
    onCastle(L) { const b = S.boost[L], v = St.st(); if (!b || v.boost[L] || !St.canPay()) return null; v.boost[L] = { end: G.now() + b.hours * 36e5 }; G.save(); return b; },
    boostNow() { const v = St.st(), t = G.now(); return Object.values(S.boost).filter(b => v.boost[b.at] && v.boost[b.at].end > t && !v.once[b.id]).sort((a, b) => b.at - a.at)[0] || null; },
  };
  G.on('castleUp', c => { const b = St.onCastle(c.to); if (b) G.emit('offer', b); });
})();
