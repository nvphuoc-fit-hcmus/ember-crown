// Ember Crown — khởi động: tải font, state, Phaser, màn tiêu đề.
(function () {
  const $ = s => document.querySelector(s);
  G.load();
  Snd.muted = !!G.s.muted;
  UI.init(); UI.huntInit();
  setInterval(() => { G.tick(); if (!document.hidden && G.s && UI.mode) G.s.stats.play = (G.s.stats.play || 0) + 0.25; }, 250);
  setInterval(() => G.save(), 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); else G.tick(); });
  window.addEventListener('pagehide', () => G.save());

  // hai thẻ cùng mở một bản lưu sẽ ghi đè lẫn nhau: thẻ cũ tự khóa lại
  const TAB = Math.random().toString(36).slice(2), claim = () => { try { localStorage.setItem('ec_tab', TAB); } catch (e) { } };
  window.addEventListener('storage', e => { if (e.key !== 'ec_tab' || !e.newValue || e.newValue === TAB || G.frozen) return; G.save(); G.frozen = true; const d = document.createElement('div'); d.id = 'tablock'; d.innerHTML = '<div><h3>Game đang mở ở thẻ khác</h3><p>Thẻ này đã tạm dừng để không ghi đè tiến trình.</p><button class="btn big">Chơi ở đây</button></div>'; d.querySelector('button').onclick = () => location.reload(); document.body.appendChild(d); if (window.Snd) Snd.mute(true); });
  if (G.restored) setTimeout(() => UI.toast('🛟 Bản lưu bị lỗi, đã khôi phục từ bản dự phòng gần nhất'), 2500);

  G.on('battle', (rep, m, offline) => Scenes.onBattleEvent(rep, offline || document.hidden));

  const start = () => {
    Scenes.create(() => {
      $('#loading').classList.add('hidden'); window.EC_NATIVE && EC_NATIVE.booted();
      const t = $('#title');
      t.style.backgroundImage = 'url(assets/img/bg_title.webp)';
      t.classList.remove('hidden');
      { const h = LiveCal.holiday(G.now()), c = document.createElement('canvas'); c.id = 'tfx'; c.dataset.fx = h ? h.h.fx : 'firefly'; t.prepend(c); if (h) { const b = document.createElement('p'); b.className = 'tseason'; b.innerHTML = `<img src="assets/img/${h.h.tok}.webp">${h.h.name}`; $('#title h2').after(b); } }
      if (G.hasSave() && G.s.quest > 0) { $('#btn-new').classList.remove('hidden'); $('#btn-start').textContent = 'Tiếp tục'; }
      // khung tài khoản
      const acct = $('#acct'), st = { tab: 'login' };
      const draw = () => {
        const me = Acct.current();
        if (me) {
          acct.innerHTML = `<div class="me">👤 <span>Xin chào, <b>${Acct.display()}</b></span></div><div style="text-align:center"><button class="lnk" id="btn-logout">Đăng xuất</button></div>`;
          $('#btn-logout').onclick = () => { Acct.logout(); location.reload(); };
          $('#btn-start').classList.remove('hidden'); return;
        }
        acct.innerHTML = `<div class="tabs"><button class="tab ${st.tab === 'login' ? 'on' : ''}" data-at="login">Đăng nhập</button><button class="tab ${st.tab === 'reg' ? 'on' : ''}" data-at="reg">Đăng ký</button></div>
          <input id="a-user" placeholder="Tên đăng nhập" autocomplete="username"><input id="a-pw" type="password" placeholder="Mật khẩu" autocomplete="${st.tab === 'reg' ? 'new-password' : 'current-password'}">
          ${st.tab === 'reg' ? '<input id="a-pw2" type="password" placeholder="Nhập lại mật khẩu" autocomplete="new-password">' : ''}
          <div class="err" id="a-err"></div><button class="btn" id="a-go" style="width:100%">${st.tab === 'reg' ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
          <div style="text-align:center;font-size:11px;color:#9a8a70;margin-top:6px">Tài khoản lưu trên trình duyệt này.</div>`;
        acct.querySelectorAll('[data-at]').forEach(b => b.onclick = () => { st.tab = b.dataset.at; draw(); });
        const go = async () => {
          const u = $('#a-user').value, p = $('#a-pw').value;
          const err = st.tab === 'reg' ? await Acct.register(u, p, $('#a-pw2').value) : await Acct.login(u, p);
          if (err) { $('#a-err').textContent = err; Snd.play('error'); return; }
          location.reload();
        };
        $('#a-go').onclick = go; acct.querySelectorAll('input').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') go(); });
        $('#btn-start').textContent = G.hasSave() && G.s.quest > 0 ? 'Tiếp tục (khách)' : 'Chơi thử (khách)';
      };
      draw();
      try { Snd.game.sound.unlock(); } catch (e) { }
      Snd.music('music_title');
      $('#btn-start').onclick = () => { claim();
        Snd.mute(G.s.muted);
        Snd.play('click');
        t.classList.add('hidden');
        G.tick();
        Scenes.go('City');
        // báo cáo các trận diễn ra khi vắng mặt
        if (G.away) setTimeout(() => UI.showAway(), 700);
        else { const unseen = G.s.reports.filter(r => !r.seen); if (unseen.length) setTimeout(() => UI.toast(`📜 Có ${unseen.length} trận chưa xem. Mở Báo cáo để xem lại.`), 900); }
      };
      $('#btn-new').onclick = () => { if ($('#btn-new').dataset.c) { G.reset(); location.reload(); } else { $('#btn-new').dataset.c = 1; $('#btn-new').textContent = 'Chạm lần nữa để xác nhận xóa tiến trình'; } };
    });
  };
  const fontsReady = document.fonts && document.fonts.load
    ? Promise.race([Promise.all(['700 16px "Be Vietnam Pro"', '500 16px "Be Vietnam Pro"', '700 16px Playfair Display SC'].map(f => document.fonts.load(f, 'Ệ Vương'))), new Promise(r => setTimeout(r, 2500))])
    : Promise.resolve();
  fontsReady.then(start, start);
})();
