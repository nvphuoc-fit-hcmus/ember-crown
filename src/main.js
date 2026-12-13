// Ember Crown — khởi động: tải font, state, Phaser, màn tiêu đề.
(function () {
  const $ = s => document.querySelector(s);
  G.load();
  Snd.muted = !!G.s.muted;
  UI.init();
  setInterval(() => { G.tick(); }, 250);
  setInterval(() => G.save(), 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); else G.tick(); });
  window.addEventListener('pagehide', () => G.save());

  G.on('battle', (rep, m, offline) => Scenes.onBattleEvent(rep, offline || document.hidden));

  const start = () => {
    Scenes.create(() => {
      $('#loading').classList.add('hidden');
      const t = $('#title');
      t.style.backgroundImage = 'url(assets/img/bg_title.webp)';
      t.classList.remove('hidden');
      if (G.hasSave() && G.s.quest > 0) { $('#btn-new').classList.remove('hidden'); $('#btn-start').textContent = 'Tiếp tục'; }
      try { Snd.game.sound.unlock(); } catch (e) { }
      Snd.music('music_title');
      $('#btn-start').onclick = () => {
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
    ? Promise.race([Promise.all(['700 16px "Be Vietnam Pro"', '500 16px "Be Vietnam Pro"', '700 16px Cinzel'].map(f => document.fonts.load(f, 'Ệ Vương'))), new Promise(r => setTimeout(r, 2500))])
    : Promise.resolve();
  fontsReady.then(start, start);
})();
