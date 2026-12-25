// Ember Crown — các cảnh Phaser: Boot, City, World, Battle + âm thanh.
(function () {
  const { D, F, fmt } = G;
  // mật độ điểm ảnh: canvas vẽ ở độ phân giải thật của màn hình (tối đa 2×) để không bị vỡ hình
  const qd = +(new URLSearchParams(location.search).get('dpr') || 0);
  const GFX = window.GFX = { get R() { if (this._r) return this._r; let q = 'high'; try { q = localStorage.getItem('ec_gfx') || 'high'; } catch (e) { } return (this._r = qd || (q === 'low' ? 1 : Math.min(q === 'high' ? 2 : 1.5, Math.max(1, window.devicePixelRatio || 1)))); } };
  const FONT = '"Be Vietnam Pro", system-ui, sans-serif';
  const IMGS = ['h_aldric', 'h_sylra', 'h_morwen', 'h_maren', 'u_infantry', 'u_archer', 'u_cavalry', 'u_mage', 'u_infantry2', 'u_archer2', 'u_cavalry2', 'u_mage2', 'u_infantry3', 'u_archer3', 'u_cavalry3', 'u_mage3', 'u_infantry4', 'u_archer4', 'u_cavalry4', 'u_mage4',
    'e_orc', 'e_skeleton', 'e_wolf', 'e_shaman', 'e_gorthak', 'e_dragon',
    'b_castle', 'b_castle1', 'b_castle2', 'b_castle3', 'b_castle4', 'b_castle5', 'b_castle6', 'b_castle7', 'b_castle8', 'b_castle9', 'b_farm', 'b_sawmill', 'b_mine', 'b_barracks', 'b_tavern', 'b_warehouse', 'b_market', 'b_watch', 'b_forge', 'b_gate', 'b_hospital',
    'm_camp', 'm_ruin', 'm_stronghold', 'm_citadel', 'm_node_food', 'm_node_wood', 'm_node_gold',
    'x_treant', 'x_frost', 'x_golem', 'x_griffin', 'x_hydra', 'x_scorpion', 'm_lair', 'i_stam',
    'm_camp_jungle', 'm_camp_coast', 'm_camp_desert', 'm_camp_autumn', 'm_camp_tundra', 'm_camp_crystal', 'm_camp_swamp', 'm_camp_sky', 'w_all', 'm_pass', 'm_big_food', 'm_big_wood', 'm_big_gold', 'm_big_gem', 'x_panther', 'x_crab', 'x_worm', 'x_fox', 'x_mammoth', 'x_stag', 'x_toad', 'x_phoenix',
    'bg_city', 'bg_battle', 'bg_title'];
  const SFX = ['chest', 'star', 'token', 'popup', 'click', 'build', 'complete', 'coin', 'train', 'sword', 'arrow', 'magic', 'hit', 'error', 'levelup', 'victory', 'defeat', 'march', 'roar', 'quest',
    'shield', 'meteor', 'cutin', 'harvest', 'breath'];
  const MUSIC = ['music_city', 'music_battle', 'music_title', 'amb_city', 'amb_world'];

  // ---------- tải hai chặng: đủ để vào thành trước, phần còn lại tải ngầm ----------
  const SNOW = () => (LiveCal.holiday(G.now()) || { h: {} }).h.fx === 'snow';
  const Late = window.Late = {
    first() {
      const cl = (G.s && G.s.b.castle) || 1, li = D.castleLooks.indexOf(F.look(cl)), ok = new Set(['bg_title', SNOW() ? 'bg_city_snow' : 'bg_city', 'i_stam', 'h_aldric', 'h_maren', 'u_infantry', 'u_archer', 'u_cavalry', 'u_mage']);
      [li, li + 1].forEach(i => D.castleLooks[i] && ok.add(D.castleLooks[i].img)); for (const id in D.buildings) if (id !== 'castle') ok.add(D.buildings[id].img);
      for (const k in (G.s && G.s.troops) || {}) if (G.s.troops[k] > 0 && D.troops[k]) ok.add(D.troops[k].img); return [...ok];
    },
    need: { get World() { return G.huntOpen && G.huntOpen() ? /^(w_all|m_(?!camp_)|e_|x_(treant|frost|golem|griffin|hydra|scorpion)|h_)/ : /^(w_all|m_(?!camp_)|e_|h_)/; }, Battle: /^(bg_battle|e_|u_|h_)/, Hunt: /^(bg_battle|x_|u_|h_)/ },
    q: [], total: 0, done: 0, wait: [], cbs: {}, when(k, f) { (this.cbs[k] = this.cbs[k] || []).push(f); },
    start(game) {
      this.game = game; const T = game.textures, rank = k => k === 'w_all' ? 0 : /^(m_|e_|h_|w_)/.test(k) ? 1 : k === 'bg_battle' ? 2 : /^(x_|u_)/.test(k) ? 3 : 4;
      this.q = IMGS.filter(k => !T.exists(k) && k !== 'bg_title').sort((a, b) => rank(a) - rank(b)).map(k => ({ k, n: 0 })); this.total = this.q.length; for (let i = 0; i < 4; i++) this.next(); this.audio();
    },
    left(name) { const r = this.need[name]; return !r ? 0 : IMGS.filter(k => r.test(k) && !this.game.textures.exists(k) && !(this.bad || {})[k]).length; },
    next() {
      const j = this.q.shift(); if (!j) return; const im = new Image(), fin = () => { this.done++; this.next(); this.check(); };
      im.onload = () => { try { if (!this.game.textures.exists(j.k)) addPot(this.game.textures, j.k, im); (this.cbs[j.k] || []).forEach(f => f()); delete this.cbs[j.k]; } catch (e) { console.warn(j.k, e); } fin(); };
      im.onerror = () => { if (++j.n < 4) { this.q.push(j); setTimeout(() => this.next(), 800 * j.n); } else { (this.bad = this.bad || {})[j.k] = 1; fin(); } }; im.src = `assets/img/${j.k}.webp`;
    },
    // người chơi bấm sang cảnh chưa tải xong: ưu tiên đúng phần cảnh đó cần
    want(name, cb) { const r = this.need[name], n0 = this.left(name); if (!n0) return cb(); this.q.sort((a, b) => (r.test(b.k) ? 1 : 0) - (r.test(a.k) ? 1 : 0)); this.wait = [{ name, cb, n0 }]; this.check(); },
    check() {
      const w = this.wait[0]; let e = document.getElementById('lateload'); if (!w) { if (e) e.remove(); return; } const l = this.left(w.name); if (!l) { this.wait = []; if (e) e.remove(); return w.cb(); }
      if (!e) { e = document.createElement('div'); e.id = 'lateload'; e.innerHTML = '<div class="bar"><i></i></div><small>Đang trải bản đồ…</small>'; document.body.appendChild(e); } e.querySelector('i').style.width = (1 - l / w.n0) * 100 + '%';
    },
    async audio() {
      const S_ = this.game.sound, C = this.game.cache.audio, ogg = document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"'); if (!S_.decodeAudio) return; S_.on('decoded', k => Snd.arrived(k));
      for (const k of ['music_city', 'amb_city', 'music_battle', 'amb_world']) { if (C.exists(k)) continue; try { const r = await fetch(`assets/audio/${k}.${ogg ? 'ogg' : 'mp3'}`); if (!r.ok) continue; const d = await r.arrayBuffer(); S_.decodeAudio(k, d); } catch (e) { } }
    },
  };
  // đưa ảnh vào khung lũy thừa 2 để có mipmap (thu nhỏ không răng cưa)
  // diện mạo thành: nếu ảnh chưa tải kịp thì dùng bậc gần nhất đã có
  function castleTex(sc, k) { k = k || F.look(G.s.b.castle || 1).img; if (sc.textures.exists(k)) return k; const f = D.castleLooks.map(x => x.img).filter(x => sc.textures.exists(x)); return f[f.length - 1] || 'b_castle1'; }
  function addPot(T, k, im) {
    if (/^(bg_|w_|i_)/.test(k)) return T.addImage(k, im);
    const cl = (G.s && G.s.b.castle) || 1, li = D.castleLooks.indexOf(F.look(cl)), near = [li, li + 1].map(i => D.castleLooks[i] && D.castleLooks[i].img), touch = navigator.maxTouchPoints > 0;
    const big = /^(x_|h_|e_dragon|e_gorthak)/.test(k) || (/^b_castle/.test(k) && (!touch || near.includes(k)));
    const mx = big ? 1020 : 508, q = Math.min(1, mx / Math.max(im.width, im.height)), w = Math.round(im.width * q), h = Math.round(im.height * q), p2 = v => Math.pow(2, Math.ceil(Math.log2(v + 4)));
    const c = document.createElement('canvas'); c.width = p2(w); c.height = p2(h); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 2, 2, w, h); const t = T.addCanvas(k, c); t.get().setSize(w, h, 2, 2); return t;
  }

  // ---------- âm thanh ----------
  const Snd = window.Snd = {
    game: null, cur: null, curKey: null, muted: false, last: {}, amb: null, ambKey: null,
    vol() { const v = (G.s && G.s.vol) || {}; return { music: v.music ?? 0.8, sfx: v.sfx ?? 0.9 }; },
    play(k, vol = 0.8) {
      if (this.muted || !this.game) return;
      const t = performance.now(); if (this.last[k] && t - this.last[k] < 60) return; this.last[k] = t;
      try { this.game.sound.play(k, { volume: vol * this.vol().sfx }); } catch (e) { }
    },
    ambience(k) {
      if (!this.game || this.ambKey === k) return;
      const old = this.amb; this.ambKey = k; this.amb = null;
      const sc = this.game.scene.getScenes(true)[0];
      if (old) { if (sc) sc.tweens.add({ targets: old, volume: 0, duration: 600, onComplete: () => old.destroy() }); else old.destroy(); }
      if (!k) return;
      try {
        const a = this.game.sound.add(k, { loop: true, volume: 0 }); this.amb = a; a.play();
        const target = 0.55 * this.vol().sfx;
        if (sc) sc.tweens.add({ targets: a, volume: target, duration: 1500 }); else a.setVolume(target);
      } catch (e) { }
    },
    // nhạc tải ngầm vừa xong mà cảnh đang chờ nó → phát luôn
    arrived(k) { if (this.curKey === k && !(this.cur && this.cur.key === k)) { this.curKey = null; this.cur = null; this.music(k); } if (this.ambKey === k && !this.amb) { this.ambKey = null; this.ambience(k); } },
    applyVol() {
      const v = this.vol();
      if (this.cur) this.cur.setVolume((this.curKey === 'music_battle' ? 0.42 : 0.36) * v.music);
      if (this.amb) this.amb.setVolume(0.55 * v.sfx);
    },
    // nhạc lễ: chỉ tải khi đang có lễ, thay nhạc thành
    season() { const h = window.LiveCal && LiveCal.holiday(G.now()); return !h ? null : ({ snow: 'music_winter', lantern: 'music_festival', petal: 'music_festival', firework: 'music_festival' })[h.h.fx] || null; },
    loadSeason(z) {   // tải sau khi vào thành để không làm chậm lúc mở game
      if (this._ld || this.game.cache.audio.exists(z)) return; const sc = this.game.scene.getScenes(true)[0]; if (!sc) return; this._ld = 1; setTimeout(() => { this._ld = 0; }, 20000);
      sc.load.audio(z, [`assets/audio/${z}.ogg`, `assets/audio/${z}.mp3`]); sc.load.once('complete', () => { this._ld = 0; if (this.curKey === 'music_city') this.music('music_city'); }); sc.load.start();
    },
    music(k) {
      if (k === 'music_city' && this.game) { const z = this.season(); if (z) { if (this.game.cache.audio.exists(z)) k = z; else setTimeout(() => this.loadSeason(z), 2500); } }
      if (!this.game || this.curKey === k) return;
      const old = this.cur; this.curKey = k;
      if (old) { this.game.scene.getScenes(true)[0]?.tweens.add({ targets: old, volume: 0, duration: 700, onComplete: () => old.destroy() }) || old.destroy(); }
      try {
        const m = this.game.sound.add(k, { loop: true, volume: 0 });
        this.cur = m; m.play();
        const sc = this.game.scene.getScenes(true)[0];
        const target = (k === 'music_battle' ? 0.42 : 0.36) * this.vol().music;
        if (sc) sc.tweens.add({ targets: m, volume: target, duration: 1200 }); else m.setVolume(target);
      } catch (e) { }
      this.game.sound.mute = this.muted;
    },
    mute(b) { this.muted = b; if (this.game) this.game.sound.mute = b; },
  };

  // ---------- điều khiển camera: kéo, cuộn, pinch ----------
  function camControls(scene, W, H, minZoomCover = true, padTop = 0) {
    const cam = scene.cameras.main;
    cam.setBounds(0, -padTop, W, H + padTop);
    const fitZoom = () => Math.max(scene.scale.width / W, scene.scale.height / H);
    scene._minZoom = fitZoom();
    scene._dragged = false;
    let down = null, pinch = null;
    scene.input.on('pointerdown', p => { down = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY }; scene._dragged = false; });
    scene.input.on('pointermove', p => {
      const ps = [scene.input.pointer1, scene.input.pointer2];
      if (ps[0].isDown && ps[1].isDown) {
        const d = Phaser.Math.Distance.Between(ps[0].x, ps[0].y, ps[1].x, ps[1].y);
        if (!pinch) pinch = { d, z: cam.zoom };
        cam.setZoom(Phaser.Math.Clamp(pinch.z * d / pinch.d, scene._minZoom, 1.6 * GFX.R));
        scene._dragged = true; return;
      }
      pinch = null;
      if (!down || !p.isDown) return;
      const dx = p.x - down.x, dy = p.y - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 8 * GFX.R) scene._dragged = true;
      if (scene._dragged) cam.setScroll(down.sx - dx / cam.zoom, down.sy - dy / cam.zoom);
    });
    scene.input.on('pointerup', () => { down = null; if (!scene.input.pointer1.isDown) pinch = null; });
    scene.input.on('wheel', (p, objs, dx, dy) => {
      const z = Phaser.Math.Clamp(cam.zoom * (dy > 0 ? 0.9 : 1.1), scene._minZoom, 1.6 * GFX.R);
      const wp = cam.getWorldPoint(p.x, p.y); cam.setZoom(z);
      const wp2 = cam.getWorldPoint(p.x, p.y); cam.scrollX += wp.x - wp2.x; cam.scrollY += wp.y - wp2.y;
    });
    const onResize = () => { scene._minZoom = fitZoom(); if (cam.zoom < scene._minZoom) cam.setZoom(scene._minZoom); };
    scene.scale.on('resize', onResize);
    scene.events.once('shutdown', () => scene.scale.off('resize', onResize));
  }
  function clickable(scene, obj, fn) {
    obj.setInteractive({ useHandCursor: true });
    // chỉ nhận khi cú nhấn bắt đầu trên chính đối tượng (tránh nút DOM đè lên canvas "xuyên" xuống)
    const onCanvas = p => !p || !p.event || p.event.target === scene.game.canvas;
    obj.on('pointerdown', p => { obj._downAt = onCanvas(p) ? Date.now() : 0; });
    obj.on('pointerup', p => { const ok = onCanvas(p) && obj._downAt && Date.now() - obj._downAt < 1500; obj._downAt = 0; if (ok && !scene._dragged && !UI.isOpen()) fn(); });
    if (obj.setTint) { obj.on('pointerover', () => obj.setTint(0xfff0d0)); obj.on('pointerout', () => obj.clearTint()); }
  }
  // cảnh trận: dùng toạ độ CSS, camera phóng theo mật độ điểm ảnh
  function logicCam(sc) { const R = GFX.R, w = sc.scale.width, h = sc.scale.height; sc.cameras.main.setZoom(R).setScroll(w / R / 2 - w / 2, h / R / 2 - h / 2); }
  function label(scene, x, y, txt, opt = {}) {
    const t = scene.add.text(x, y, txt, {
      fontFamily: FONT, fontSize: (opt.size || 20) + 'px', fontStyle: opt.bold === false ? 'normal' : 'bold',
      color: opt.color || '#fff3d6', stroke: '#1a0f05', strokeThickness: opt.stroke ?? 5,
      backgroundColor: opt.bg || null, padding: opt.bg ? { x: 8, y: 3 } : undefined,
    }).setOrigin(0.5).setResolution(2 * GFX.R > 3 ? 3 : 2 * GFX.R);
    return t;
  }

  // nướng Graphics tĩnh thành texture (Graphics bị tính lại hình mỗi khung hình)
  function bake(scene, key, draw, ox, oy, w, h) {
    if (!scene.textures.exists(key)) {
      const g = scene.make.graphics({ x: 0, y: 0, add: false });
      g.translateCanvas(ox, oy); draw(g); g.generateTexture(key, w, h); g.destroy();
    }
    return key;
  }

  // đưa sprite vào khung luỹ thừa 2 để GPU tạo mipmap: thu nhỏ mịn, không răng cưa
  // chớp sáng dịu: tối đa 45% để không gây khó chịu cho người nhạy ánh sáng (tắt rung = 15%)
  (() => { const C = Phaser.Cameras.Scene2D.Camera.prototype, f0 = C.flash; C.flash = function (...a) { this.flashEffect.alpha = G.s && G.s.lessShake ? 0.15 : 0.45; return f0.apply(this, a); }; })();
  function potTextures(sc) {
    for (const k of IMGS) { if (/^(bg_|w_|i_)/.test(k) || !sc.textures.exists(k)) continue; const im = sc.textures.get(k).getSourceImage(); sc.textures.remove(k); addPot(sc.textures, k, im); }
  }

  // ======================= BOOT =======================
  class Boot extends Phaser.Scene {
    constructor() { super('Boot'); }
    preload() {
      const bar = document.getElementById('loadbar'), txt = document.getElementById('loadtxt');
      this.load.on('progress', v => { bar.style.width = Math.round(v * 100) + '%'; txt.textContent = `Đang tải tài nguyên… ${Math.round(v * 100)}%`; });
      Late.first().forEach(k => this.load.image(k, `assets/img/${k}.webp`));
      SFX.forEach(k => this.load.audio(k, `assets/audio/${k}.mp3`));
      this.load.audio('music_title', ['assets/audio/music_title.ogg', 'assets/audio/music_title.mp3']);
    }
    create() {
      try { potTextures(this); } catch (e) { console.warn('mipmap', e); }
      // texture sinh bằng code
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      for (let r = 16; r > 0; r--) { g.fillStyle(0xffffff, (1 - r / 16) ** 1.6 * 0.9); g.fillCircle(16, 16, r); }
      g.generateTexture('spark', 32, 32); g.clear();
      for (let r = 32; r > 0; r--) { g.fillStyle(0xffffff, (1 - r / 32) * 0.18); g.fillCircle(32, 32, r); }
      g.generateTexture('smoke', 64, 64); g.clear();
      g.fillStyle(0x6b4a2a); g.fillRect(0, 3, 44, 3); g.fillStyle(0xdedede); g.fillTriangle(44, 0, 54, 4.5, 44, 9);
      g.fillStyle(0xc0392b); g.fillTriangle(0, 0, 8, 4, 0, 9);
      g.generateTexture('arrowP', 54, 9); g.clear();
      g.fillStyle(0xffffff); g.fillRect(0, 0, 4, 4); g.generateTexture('px', 4, 4); g.clear();
      g.fillStyle(0x3a2410, 0.55); g.fillCircle(10, 10, 9); g.generateTexture('rd0', 20, 20); g.clear(); g.fillStyle(0xd9b27a, 0.6); g.fillCircle(6, 6, 5); g.generateTexture('rd1', 12, 12); g.destroy();
      Snd.game = this.game;
      Scenes.booted(); Late.start(this.game);
    }
  }

  // ======================= CITY =======================
  class City extends Phaser.Scene {
    constructor() { super('City'); }
    create() {
      Scenes.city = this; Scenes.cur = 'City'; UI.show('city'); Snd.music('music_city'); Snd.ambience('amb_city');
      const snow = SNOW() || !this.textures.exists('bg_city'), bgk = snow && this.textures.exists('bg_city_snow') ? 'bg_city_snow' : 'bg_city', bg = this.add.image(0, 0, bgk).setOrigin(0);
      // mùa tuyết: chỉ tải nền tuyết khi cần, xong thì thay tại chỗ
      if (snow && bgk === 'bg_city') { this.load.image('bg_city_snow', 'assets/img/bg_city_snow.webp'); this.load.once('complete', () => { if (this.textures.exists('bg_city_snow') && bg.active) [bg, bg2].forEach(i => i.setTexture('bg_city_snow')); }); this.load.start(); }
      const W = 3400, k = W / bg.width, H = Math.round(bg.height * k);
      bg.setScale(k); this.W = W; this.H = H;
      // dải đất phản chiếu phía trên để camera kéo được Đồng Lúa/Rừng Gỗ xuống dưới thẻ nhiệm vụ (màn dọc)
      const bg2 = this.add.image(0, 1, bgk).setOrigin(0, 1).setScale(k).setFlipY(true).setTint(snow ? 0xffffff : 0xfff4e2);
      camControls(this, W, H, true, 420);
      const cam = this.cameras.main;
      cam.setZoom(Math.max(this._minZoom, Math.min(0.9 * GFX.R, this.scale.width / 1500)));
      cam.centerOn(this.pos ? 1700 * W / 3400 : W / 2, 980 * H / 2271);
      // ánh nắng + bóng mây trôi
      bg.setTint(snow ? 0xffffff : 0xfff4e2);   // nắng ấm: tint trực tiếp, không phủ thêm lớp
      this.clouds = [];
      for (let i = 0; i < 2; i++) {
        const c = this.add.ellipse(Math.random() * W, Math.random() * H, 420, 170, 0x000000, 0.09).setDepth(4999);
        c.speed = 8 + Math.random() * 10; this.clouds.push(c);
      }
      // đom đóm / tàn lửa
      this.add.particles(0, 0, 'spark', { x: { min: 0, max: W }, y: { min: 0, max: H }, lifespan: 4000, speedY: { min: -12, max: -4 }, speedX: { min: -6, max: 6 },
        scale: { start: 0.35, end: 0 }, alpha: { start: 0.7, end: 0 }, tint: [0xffd27a, 0xfff2b0], frequency: 260, blendMode: 'ADD' }).setDepth(5001);
      this.drawZones();
      this.slots = {};
      for (const id in D.buildings) this.makeSlot(id);
      this.walkers = [];
      this.spawnPatrols();
      this.bubTimer = this.time.addEvent({ delay: 400, loop: true, callback: () => this.updBubbles() });
      this.hammer = this.time.addEvent({ delay: 1400, loop: true, callback: () => { if (G.s.queue.length && !UI.isOpen()) Snd.play('build', 0.12); } });
      const offB = (q, off) => { const s = this.slots[q.id]; if (s) { if (q.id === 'castle') for (const k in this.slots) this.refreshSlot(k); else this.refreshSlot(q.id); if (!off) this.celebrate(q.id, `Cấp ${q.to}!`); } };
      this._h = [['built', offB], ['queue', () => { for (const id in this.slots) this.refreshSlot(id); }], ['hero', () => this.celebrate('tavern', 'Anh hùng mới!')], ['trained', (t, off) => { if (!off) this.march(t.id, t.n); }]];
      this._h.forEach(([e, f]) => G.on(e, f));
      this.events.once('shutdown', () => { this._h.forEach(([e, f]) => { G.listeners[e] = (G.listeners[e] || []).filter(x => x !== f); }); Scenes.city = null; });
    }
    pos(id) {
      const b = D.buildings[id]; if (b.pos) return [b.pos[0] * this.W / 3400, b.pos[1] * this.H / 2271];
      const p = b.plot; return [this.W / 2 + p[0] * 170, this.H * 0.42 + p[1] * 111];
    }
    // khu chức năng: nền màu nhẹ + viền nét đứt + biển tên
    drawZones() {
      for (const z of D.cityZones || []) {
        const col = parseInt(z.color), key = 'tx_zone_' + z.id;
        bake(this, key, g => {
          g.fillStyle(col, 0.07); g.fillRoundedRect(0, 0, z.w, z.h, 60);
          g.lineStyle(5, col, 0.45);
          // viền nét đứt
          const seg = 34, gap = 22, r = 60, pts = [];
          const path = [[r, 0, z.w - r, 0], [z.w, r, z.w, z.h - r], [z.w - r, z.h, r, z.h], [0, z.h - r, 0, r]];
          for (const [x0, y0, x1, y1] of path) { const L = Math.hypot(x1 - x0, y1 - y0); for (let t = 0; t < L; t += seg + gap) { const t2 = Math.min(L, t + seg); g.lineBetween(x0 + (x1 - x0) * t / L, y0 + (y1 - y0) * t / L, x0 + (x1 - x0) * t2 / L, y0 + (y1 - y0) * t2 / L); } }
          for (const [cx, cy, a0] of [[r, r, 180], [z.w - r, r, 270], [z.w - r, z.h - r, 0], [r, z.h - r, 90]]) { g.beginPath(); g.arc(cx, cy, r, Phaser.Math.DegToRad(a0), Phaser.Math.DegToRad(a0 + 90)); g.strokePath(); }
        }, 0, 0, z.w + 4, z.h + 4);
        this.add.image(z.x, z.y, key).setOrigin(0).setDepth(1);
        const ban = label(this, z.x + z.w / 2, z.id === 'royal' ? z.y + z.h - 2 : z.y + 4, `${z.icon} ${z.name}`, { size: 34, bg: '#1b130be6', stroke: 3, color: '#ffe3a3' }).setDepth(8800);
        clickable(this, ban, () => UI.openZone(z.id));
      }
    }
    makeSlot(id) {
      const [x, y] = this.pos(id), b = D.buildings[id];
      const c = this.add.container(x, y).setDepth(y);
      const w = id === 'castle' ? 520 : 240;
      const img = this.add.image(0, 0, id === 'castle' ? castleTex(this) : b.img).setOrigin(0.5, 0.72);
      img.setScale(w / img.width);
      // ô đất trống
      const plot = this.add.image(-100, -80, bake(this, 'tx_plot', g => {
        g.fillStyle(0x6b4a2a, 0.85); g.fillEllipse(0, 10, 190, 92);
        g.lineStyle(4, 0xe3b04b, 0.9); g.strokeEllipse(0, 10, 190, 92);
        g.fillStyle(0x4a321c, 1); g.fillRect(-4, -46, 8, 50); g.fillStyle(0x8a6236, 1); g.fillRoundedRect(-44, -76, 88, 36, 6);
      }, 100, 80, 200, 140)).setOrigin(0);
      const plus = label(this, 0, -58, '＋', { size: 26, color: '#ffe08a', stroke: 3 });
      const scaff = this.add.image(-100, -125, bake(this, 'tx_scaff', g => {
        g.lineStyle(6, 0x7a5430, 1);
        for (let i = -2; i <= 2; i++) g.lineBetween(i * 44, 20, i * 44, -120);
        for (let j = 0; j < 3; j++) g.lineBetween(-96, -10 - j * 48, 96, -10 - j * 48);
        g.lineStyle(4, 0x5a3a20, 1); g.lineBetween(-96, 20, 96, -120); g.lineBetween(96, 20, -96, -120);
      }, 100, 125, 200, 150)).setOrigin(0);
      const name = label(this, 0, 62, b.name, { size: 21, bg: '#000000aa', stroke: 3 });
      const lv = label(this, name.width / 2 + 16, 62, '', { size: 17, color: '#2a1704', stroke: 0, bg: '#e3b04b' });
      const barBg = this.add.rectangle(0, -150, 160, 14, 0x000000, 0.7).setStrokeStyle(2, 0xe3b04b);
      const bar = this.add.rectangle(-78, -150, 156, 10, 0xffc95a).setOrigin(0, 0.5);
      const barT = label(this, 0, -175, '', { size: 18 });
      const dust = this.add.particles(0, -20, 'smoke', { lifespan: 1400, speed: { min: 10, max: 40 }, angle: { min: 200, max: 340 }, scale: { start: 0.8, end: 2.2 }, alpha: { start: 0.5, end: 0 }, tint: 0xc9b08a, frequency: 180, emitting: false });
      const deco = this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false);   // trang trí theo bậc (sau lưng)
      const front = this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false);  // cờ, vương miện
      const halo = this.add.particles(0, -img.displayHeight * 0.45, 'spark', { lifespan: 1600, speedY: { min: -40, max: -15 }, x: { min: -w * 0.4, max: w * 0.4 }, y: { min: -60, max: 60 },
        scale: { start: 0.55, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xffe08a, 0xfff6c8], blendMode: 'ADD', frequency: 220, emitting: false });
      c.add([deco, plot, plus, img, front, halo, scaff, dust, name, lv, barBg, bar, barT]);
      if (id === 'castle') {
        const fire = this.add.particles(0, -img.displayHeight * 0.7 + 8, 'spark', { lifespan: 900, speedY: { min: -70, max: -30 }, speedX: { min: -12, max: 12 }, scale: { start: 0.9, end: 0 }, tint: [0xffb030, 0xff6a10, 0xffe080], blendMode: 'ADD', frequency: 40 });
        c.add(fire);
      }
      const hit = this.add.zone(0, -40, w * 0.8, 230).setOrigin(0.5);
      c.add(hit);
      clickable(this, hit, () => UI.openBuilding(id));
      hit.on('pointerover', () => img.setTint(0xfff0d0)); hit.on('pointerout', () => img.clearTint());
      // bong bóng thu hoạch
      let bub = null;
      if (b.effect.type === 'prod') {
        const by = -img.displayHeight * 0.72 - 6;
        const ring = this.add.circle(0, 0, 34, 0xfff4d8, 0.96).setStrokeStyle(4, 0xe3b04b);
        const ic = this.add.text(0, -3, { food: '🌾', wood: '🪵', gold: '🪙' }[b.effect.res], { fontSize: '34px' }).setOrigin(0.5).setResolution(2);
        const tail = this.add.triangle(0, 38, -9, 0, 9, 0, 0, 14, 0xfff4d8, 0.96);
        const amt = label(this, 0, 52, '', { size: 18, bg: '#2a1a0bdd', stroke: 0 });
        bub = this.add.container(0, by, [tail, ring, ic, amt]).setVisible(false);
        bub.amt = amt; bub.by = by;
        ring.setInteractive({ useHandCursor: true });
        ring.on('pointerdown', p => { ring._downAt = !p.event || p.event.target === this.game.canvas ? Date.now() : 0; });
        ring.on('pointerup', p => { const ok = ring._downAt && (!p.event || p.event.target === this.game.canvas); ring._downAt = 0; if (ok && !this._dragged) this.collect(id); });
        c.add(bub);
        this.tweens.add({ targets: bub, y: by - 10, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
      }
      this.slots[id] = { c, img, plot, plus, scaff, dust, name, lv, barBg, bar, barT, hit, deco, front, halo, bub, w, baseScale: img.scale };
      img.phase = Math.random() * 6;
      this.refreshSlot(id);
    }
    refreshSlot(id) {
      const s = this.slots[id]; if (!s) return;
      const L = G.s.b[id] || 0, q = G.s.queue.find(x => x.id === id);
      s.img.setVisible(L > 0 || !!q).setAlpha(L > 0 ? 1 : 0.55);
      const locked = !L && !q && D.buildings[id].unlock && (G.s.b.castle || 1) < D.buildings[id].unlock;
      s.plot.setVisible(!L && !q).setAlpha(locked ? 0.45 : 1); s.plus.setVisible(!L && !q).setText(locked ? '🔒' : '＋');
      s.name.setText(locked ? `${D.buildings[id].name} · Lâu Đài ${D.buildings[id].unlock}` : D.buildings[id].name).setAlpha(locked ? 0.7 : 1);
      s.scaff.setVisible(!!q); s.dust.emitting = !!q;
      s.barBg.setVisible(!!q); s.bar.setVisible(!!q); s.barT.setVisible(!!q);
      const maxT = L >= D.tiers[D.tiers.length - 1].min;
      s.lv.setText(L ? (maxT ? '♛ ' + L : String(L)) : '').setVisible(!!L);
      s.lv.setBackgroundColor(maxT ? '#ffd34a' : '#e3b04b');
      s.name.setVisible(this.namesOn !== false); s.lv.x = this.namesOn === false ? 0 : s.name.width / 2 + s.lv.width / 2 + 2;
      // diện mạo theo bậc
      const tier = L ? D.tiers.findIndex(t => t === G.tier(L)) : 0;   // 0..3
      if (id === 'castle') {
        const lk = F.look(Math.max(1, L)), li = D.castleLooks.indexOf(lk);
        const ck = castleTex(this, lk.img); if (s.img.texture.key !== ck) s.img.setTexture(ck); if (ck !== lk.img) this.time.delayedCall(1200, () => this.slots && this.refreshSlot('castle'));
        s.baseScale = (470 + 32 * li) / s.img.width; s._L = -1;
      }
      const sc = s.baseScale * (1 + (id === 'castle' ? 0.004 : 0.012) * Math.max(0, L - 1));
      if (s._L !== L) { s._L = L; s.img.setScale(sc); s.baseScale2 = sc; }
      const hw = s.w / 2, ih = s.img.displayHeight;
      const dW = Math.ceil(s.w * 1.13 + 12), dH = Math.ceil(s.w * 0.47 + 12);           // khung elip
      const fX0 = Math.floor(-hw * 0.92 - 8), fX1 = Math.ceil(hw * 0.82 + 52), fY0 = -110, fY1 = 40;
      if (L && tier >= 1) {
        const kd = `tx_deco_${id}_${tier}`, kf = `tx_front_${id}_${tier}`;
        bake(this, kd, g => {
          const col = tier >= 3 ? 0xffd34a : tier >= 2 ? 0xffc04a : 0xe3b04b;
          g.fillStyle(col, tier >= 2 ? 0.22 : 0.14); g.fillEllipse(0, 6, s.w * 1.05, s.w * 0.42);
          g.lineStyle(tier >= 2 ? 5 : 3, col, tier >= 2 ? 0.85 : 0.6); g.strokeEllipse(0, 6, s.w * 1.05, s.w * 0.42);
          if (tier >= 2) { g.lineStyle(2, 0xfff2c0, 0.6); g.strokeEllipse(0, 6, s.w * 1.13, s.w * 0.47); }
        }, dW / 2, dH / 2 - 6, dW, dH);
        bake(this, kf, f => {
          const flag = (x, y0, big) => {
            const hh = big ? 92 : 72;
            f.fillStyle(0x4a2f17, 1); f.fillRect(x - 3, y0 - hh, 6, hh);
            f.fillStyle(0xffd76a, 1); f.fillCircle(x, y0 - hh - 4, 6);
            f.fillStyle(0xb3261e, 1); f.fillTriangle(x + 3, y0 - hh + 2, x + (big ? 48 : 38), y0 - hh + 16, x + 3, y0 - hh + 30);
            f.fillStyle(0xffd76a, 1); f.fillCircle(x + 16, y0 - hh + 16, 4);
          };
          flag(-hw * 0.92, 30, tier >= 2); flag(hw * 0.82, 34, tier >= 2);
        }, -fX0, -fY0, fX1 - fX0, fY1 - fY0);
        s.deco.setTexture(kd).setPosition(-dW / 2, 6 - dH / 2).setVisible(true);
        s.front.setTexture(kf).setPosition(fX0, fY0).setVisible(true);
        s.tierKey = kf;
      } else { s.deco.setVisible(false); s.front.setVisible(false); s.tierKey = null; }
      s.halo.emitting = L > 0 && tier >= 2;
      if (s.bub) s.bub.y = s.bub.by = -s.img.displayHeight * 0.72 - 6;
    }
    collect(id) {
      const s = this.slots[id], r = G.harvest(id);
      if (!r) return;
      if (!r.got) { UI.toast('📦 Kho đã đầy! Nâng cấp Nhà Kho để chứa thêm.', true); return; }
      Snd.play('harvest', 0.8);
      const cam = this.cameras.main, z = cam.zoom / GFX.R;
      const sx = (s.c.x - cam.worldView.x) * z, sy = (s.c.y + s.bub.y - cam.worldView.y) * z;
      UI.flyRes(r.res, r.got, sx, sy);
      this.tweens.add({ targets: s.bub, scale: 1.3, alpha: 0, duration: 180, onComplete: () => { s.bub.setScale(1).setAlpha(1); this.updBubbles(); } });
      if (r.full) UI.toast('📦 Kho gần đầy — nâng cấp Nhà Kho.', true);
    }
    updBubbles() {
      for (const id in this.slots) {
        const s = this.slots[id]; if (!s.bub) continue;
        const show = G.canHarvest(id) && !G.s.queue.find(q => q.id === id);
        if (show && !s.bub.visible) { s.bub.setVisible(true).setScale(0.2); this.tweens.add({ targets: s.bub, scale: 1, duration: 300, ease: 'Back.out' }); }
        if (!show) s.bub.setVisible(false);
        if (show) s.bub.amt.setText('+' + fmt(G.pendingOf(id)));
      }
    }
    onUpgradeStart(id) { this.refreshSlot(id); const s = this.slots[id]; if (s) this.tweens.add({ targets: s.c, y: s.c.y - 10, yoyo: true, duration: 120 }); }
    celebrate(id, txt) {
      const s = this.slots[id]; if (!s) return;
      const e = this.add.particles(s.c.x, s.c.y - 80, 'spark', { lifespan: 1100, speed: { min: 120, max: 320 }, scale: { start: 1.2, end: 0 }, tint: [0xffe08a, 0xffa030, 0xffffff], blendMode: 'ADD', emitting: false }).setDepth(6000);
      e.explode(60); this.time.delayedCall(1400, () => e.destroy());
      const b2 = s.baseScale2 || s.baseScale; this.tweens.add({ targets: s.img, scaleX: b2 * 1.08, scaleY: b2 * 1.08, duration: 160, yoyo: true, ease: 'Back.out' });
      const t = label(this, s.c.x, s.c.y - 170, txt, { size: 30, color: '#ffe08a' }).setDepth(6001);
      this.tweens.add({ targets: t, y: t.y - 70, alpha: 0, duration: 1800, ease: 'Cubic.out', onComplete: () => t.destroy() });
    }
    spawnPatrols() {
      const tr = G.s.troops, total = Object.values(tr).reduce((a, b) => a + b, 0);
      const n = Math.max(2, Math.min(8, Math.round(total / 60)));
      const kinds = Object.keys(tr).filter(k => tr[k] > 0); if (!kinds.length) kinds.push('infantry');
      const ids = Object.keys(this.slots);
      for (let i = 0; i < n; i++) {
        const kind = kinds.sort((a, b) => (D.troops[b].tier || 1) - (D.troops[a].tier || 1))[i % kinds.length];
        const route = Phaser.Utils.Array.Shuffle(ids.slice()).slice(0, 3).map(id => { const [x, y] = this.pos(id); return [x + (Math.random() - 0.5) * 120, y + 70 + Math.random() * 30]; });
        this.walk(kind, route, i * 900);
      }
    }
    walk(kind, route, delay, once) {
      if (!this.textures.exists(D.troops[kind].img)) kind = 'infantry';
      const sp = this.add.image(route[0][0], route[0][1], D.troops[kind].img).setOrigin(0.5, 1);
      if (D.troops[kind].tint) sp.setTint(parseInt(D.troops[kind].tint));
      sp.setScale((D.troops[kind].cls === 'cavalry' ? 78 : 58) / sp.height * (1 + 0.08 * ((D.troops[kind].tier || 1) - 1))); Rig.attach(sp, D.troops[kind].img, { q: 8, sp: 1.6 });
      const sh = this.add.ellipse(route[0][0], route[0][1], 34, 9, 0x000000, 0.3);
      this.walkers.push(sp);
      const step = (i) => {
        if (!sp.active) return;
        const a = route[i % route.length], b = route[(i + 1) % route.length];
        if (once && i >= route.length - 1) { this.tweens.add({ targets: [sp, sh], alpha: 0, duration: 400, onComplete: () => { sp.destroy(); sh.destroy(); } }); return; }
        sp.setFlipX(b[0] < a[0]);
        const d = Phaser.Math.Distance.Between(a[0], a[1], b[0], b[1]);
        this.tweens.add({ targets: sp, x: b[0], y: b[1], duration: d / (kind === 'cavalry' ? 0.11 : 0.05), delay: i === 0 ? delay : 600 + Math.random() * 1500,
          onUpdate: () => { sp.setDepth(sp.y - 1); sh.setPosition(sp.x, sp.y).setDepth(sp.y - 2); sp.angle = Math.sin(sp.x / 9) * 2.5; },
          onComplete: () => step(i + 1) });
      };
      step(0);
    }
    march(kind, n) {
      const [bx, by] = this.pos('barracks'), [cx, cy] = this.pos('castle');
      for (let i = 0; i < Math.min(5, Math.ceil(n / 20)); i++) this.walk(kind, [[bx + 40, by + 80], [cx - 60, cy + 120], [cx + 40, cy + 150]], i * 350, true);
    }
    bubbleRect(id) {
      const s = this.slots && this.slots[id]; if (!s || !s.bub || !s.bub.visible) return null;
      const cam = this.cameras.main, z = cam.zoom / GFX.R;
      const x = (s.c.x - cam.worldView.x) * z, y = (s.c.y + s.bub.y - cam.worldView.y) * z;
      return { x: x - 36 * z, y: y - 36 * z, w: 72 * z, h: 72 * z };
    }
    focus(id) {
      const s = this.slots && this.slots[id]; if (!s) return;
      this.cameras.main.pan(s.c.x, s.c.y - 40, 600, 'Sine.easeInOut');
    }
    screenRectOf(id) {
      const s = this.slots && this.slots[id]; if (!s) return null;
      const cam = this.cameras.main, Z = cam.zoom, z = Z / GFX.R;
      // tính từ scroll (worldView chỉ cập nhật ở khung hình sau)
      const vx = cam.scrollX + cam.width * (1 - 1 / Z) / 2, vy = cam.scrollY + cam.height * (1 - 1 / Z) / 2;
      const x = (s.c.x - vx) * z, y = (s.c.y - 120 - vy) * z;
      return { x: x - 90 * z, y, w: 180 * z, h: 170 * z };
    }
    update(t, dt) {
      // ít chữ: nhìn xa chỉ hiện huy hiệu cấp, phóng gần mới hiện tên công trình
      const on = this.cameras.main.zoom >= 0.72 * GFX.R;
      if (on !== this.namesOn) { this.namesOn = on; for (const id in this.slots) { const s = this.slots[id]; s.name.setVisible(on); s.lv.x = on ? s.name.width / 2 + s.lv.width / 2 + 2 : 0; } }
      for (const id in this.slots) { const im = this.slots[id].img; im.scaleY = im.scaleX * (1 + 0.006 * (1 + Math.sin(t / 900 + im.phase))); }
      for (const c of this.clouds) { c.x += c.speed * dt / 1000; if (c.x > this.W + 400) { c.x = -400; c.y = Math.random() * this.H; } }
      const now = G.now();
      for (const q of G.s.queue) {
        const s = this.slots[q.id]; if (!s) continue;
        const p = Phaser.Math.Clamp((now - q.start) / (q.end - q.start), 0, 1), rem = (q.end - now) / 1000;
        s.bar.width = 156 * p; s.barT.setText(F.speedCost(rem) ? G.fmtT(rem) : 'Miễn phí ✓');
      }
    }
  }

  // ======================= WORLD =======================
  // bản đồ 9900×7800 chia 6×6 ô vẽ đúng 1:1. Luôn có ảnh toàn cảnh nhẹ ở dưới; ô nét chỉ tải khi lọt vào khung nhìn và trả bộ nhớ khi đi xa
  class Tiles {
    constructor(sc, pipe) {
      this.sc = sc; this.pipe = pipe; this.m = new Map(); this.busy = 0; this.t = 0; const W = D.world, T = sc.textures, base = () => {
        if (!T.exists('w_all') || Scenes.world !== sc) return; const tx = T.get('w_all'), src = tx.getSourceImage(), bw = Math.round(src.width * W.baseW / W.w), bh = Math.round(src.height * W.baseH / W.h);
        if (!tx.has('old')) { const b2 = Math.round(bh * 2 / 3); tx.add('old', 0, 0, 0, bw, b2); tx.add('oldS', 0, 0, b2, bw, bh - b2); tx.add('east', 0, bw, 0, src.width - bw, bh); tx.add('south', 0, 0, bh, src.width, src.height - bh); }
        const a = sc.add.image(0, 0, 'w_all', 'old').setOrigin(0).setDisplaySize(W.baseW + 1, 2601).setDepth(-3), a2 = sc.add.image(0, 2600, 'w_all', 'oldS').setOrigin(0).setDisplaySize(W.baseW + 1, 1301).setDepth(-3); if (pipe) { a.setPipeline(pipe); a2.setPipeline(pipe).setTint(0xffffff, 0xffffff, 0, 0); } sc.add.image(W.baseW, 0, 'w_all', 'east').setOrigin(0).setDisplaySize(W.w - W.baseW, W.baseH + 1).setDepth(-3); sc.add.image(0, W.baseH, 'w_all', 'south').setOrigin(0).setDisplaySize(W.w, W.h - W.baseH).setDepth(-3);
      };
      if (T.exists('w_all')) base(); else Late.when('w_all', base);
      sc.events.once('shutdown', () => { this.dead = true; for (const [k, o] of this.m) if (o.im) { o.im.destroy(); if (!/^w_[01][01]$/.test(k) && T.exists(k)) T.remove(k); } this.m.clear(); });
    }
    update(now) {
      if (now - this.t < 140) return; this.t = now; const cam = this.sc.cameras.main, v = cam.worldView, px = cam.zoom, T = this.sc.textures; if (!v.width) return; const want = [], cx = v.centerX, cy = v.centerY, pad = 260;
      // thu quá nhỏ thì ảnh toàn cảnh đã đủ nét, khỏi tải ô
      if (px > .19) for (let r = Math.max(0, Math.floor((v.y - pad) / 1300)); r <= Math.min(5, Math.floor((v.bottom + pad) / 1300)); r++) for (let c = Math.max(0, Math.floor((v.x - pad) / 1650)); c <= Math.min(5, Math.floor((v.right + pad) / 1650)); c++) want.push([`w_${r}${c}`, r, c, Math.hypot(c * 1650 + 825 - cx, r * 1300 + 650 - cy)]);
      want.sort((a, b) => a[3] - b[3]); const W = new Set(want.map(w => w[0])); for (const w of want) { const o = this.m.get(w[0]); if (o) { o.used = now; continue; } if (this.busy >= 3) break; this.load(w[0], w[1], w[2], now); }
      const cap = Math.max(want.length + 3, 13); if (this.m.size > cap) { const old = [...this.m].filter(([k, o]) => o.im && !W.has(k)).sort((a, b) => a[1].used - b[1].used).slice(0, this.m.size - cap); for (const [k, o] of old) { o.im.destroy(); T.remove(k); this.m.delete(k); } }
    }
    load(k, r, c, now) {
      const o = { used: now, im: null }, T = this.sc.textures; this.m.set(k, o); const put = () => { if (this.dead || !this.m.has(k)) return; o.im = this.sc.add.image(c * 1650, r * 1300, k).setOrigin(0).setDisplaySize(1651, 1301).setDepth(-1); if (this.pipe && r < 3 && c < 4) { o.im.setPipeline(this.pipe); if (r === 2) o.im.setTint(0xffffff, 0xffffff, 0, 0); } o.im.setAlpha(0); this.sc.tweens.add({ targets: o.im, alpha: 1, duration: 220 }); };
      if (T.exists(k)) return put(); this.busy++; const im = new Image(); im.onload = () => { this.busy--; if (this.dead) return; if (!T.exists(k)) T.addImage(k, im); put(); }; im.onerror = () => { this.busy--; this.m.delete(k); }; im.src = `assets/img/${k}.webp`;
    }
  }
  // mùa đông: shader phủ tuyết lên cỏ và tán cây, giữ nét tranh gốc, không tốn thêm ảnh tải
  const SNOW_FS = `precision mediump float; uniform sampler2D uMainSampler; varying vec2 outTexCoord; varying float outTintEffect; varying vec4 outTint;
    void main(){ vec4 c = texture2D(uMainSampler, outTexCoord); float l = dot(c.rgb, vec3(.3,.59,.11)); float g = smoothstep(-.02,.10, c.g - max(c.r*.92, c.b)); float w = smoothstep(.10,.34,l);
      vec3 sn = mix(vec3(.34,.43,.58), vec3(.90,.935,.985), smoothstep(.08,.60,l)); vec3 r = mix(c.rgb, sn, g * (.35+.60*w)); r = mix(r, vec3(dot(r,vec3(.33)))*vec3(.95,.99,1.07), .22); r = mix(c.rgb, r, smoothstep(.24, .42, outTint.g)); gl_FragColor = vec4(r*c.a, c.a) * outTint.a; }`;
  const snowPipe = sc => { const pm = sc.renderer.pipelines; if (!pm) return null; try { if (!pm.has('Snow')) pm.add('Snow', new (class extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline { })({ game: sc.game, fragShader: SNOW_FS })); return 'Snow'; } catch (e) { console.warn('snow', e); return null; } };
  class World extends Phaser.Scene {
    constructor() { super('World'); }
    create() {
      Scenes.world = this; Scenes.cur = 'World'; UI.show('world'); Snd.music('music_city'); Snd.ambience('amb_world');
      const W = D.world.w, H = D.world.h;
      const BW = D.world.baseW, BH = D.world.baseH; this.tiles = new Tiles(this, SNOW() && this.renderer.pipelines ? snowPipe(this) : null);
      // vignette + lớp màu gợi hướng đông tro tàn

      camControls(this, W, H);
      const cam = this.cameras.main;
      cam.setZoom(Math.max(this._minZoom, Phaser.Math.Clamp(this.scale.width / 1400, 0.52 * GFX.R, 0.85 * GFX.R)));
      cam.centerOn(D.world.home[0] + 250, D.world.home[1]);
      // đường mòn nối Emberhold → các thành trì
      const road0 = this.add.blitter(0, 0, 'rd0'), road1 = this.add.blitter(0, 0, 'rd1');   // chấm dựng sẵn: trước đây vẽ lại hàng nghìn hình tròn mỗi khung (22ms → <1ms)
      const pts = [D.world.home].concat(D.strongholds.map(h => h.pos));
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        const cx = (x0 + x1) / 2 + (i % 2 ? 120 : -120), cy = (y0 + y1) / 2 + (i % 2 ? -90 : 90);
        const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(x0, y0 + 30), new Phaser.Math.Vector2(cx, cy), new Phaser.Math.Vector2(x1, y1 + 30));
        const ps = curve.getSpacedPoints(Math.floor(curve.getLength() / 22));
        ps.forEach((p, k) => { road0.create(p.x - 10, p.y - 10); if (k % 2 === 0) road1.create(p.x - 6, p.y - 6); });
      }
      // sương mù vùng chưa khám phá
      const fx = D.fog.keep <= 3300 && G.s.cleared.keep ? D.fog.keep : G.s.cleared.ashfort ? D.fog.ashfort : G.s.cleared.thorn ? D.fog.thorn : D.fog.base;
      this.fogX = G.s.cleared.citadel ? BW + 200 : G.s.cleared.keep ? D.world.oldW + 150 : fx;
      if (this.fogX < BW) {
        const fog = this.add.graphics();
        fog.fillGradientStyle(0x0d0a12, 0x0d0a12, 0x0d0a12, 0x0d0a12, 0, 0.72, 0, 0.72); fog.fillRect(this.fogX - 380, 0, 380, BH - 260);
        fog.fillStyle(0x0d0a12, 0.72); const fx1 = BW - 260, fy1 = BH - 260; fog.fillRect(this.fogX, 0, fx1 - this.fogX, fy1); fog.fillGradientStyle(0x0d0a12, 0x0d0a12, 0x0d0a12, 0x0d0a12, 0.72, 0, 0.72, 0); fog.fillRect(fx1, 0, 240, fy1); fog.fillGradientStyle(0x0d0a12, 0x0d0a12, 0x0d0a12, 0x0d0a12, 0.72, 0.72, 0, 0); fog.fillRect(this.fogX, fy1, fx1 - this.fogX, 240);
        this.add.particles(0, 0, 'smoke', { x: { min: this.fogX - 200, max: BW }, y: { min: 0, max: BH }, lifespan: 9000, speedX: { min: -8, max: 8 }, speedY: { min: -5, max: 5 },
          scale: { start: 2.5, end: 4.5 }, alpha: { start: 0, end: 0.5, ease: 'Sine.inOut' }, tint: 0x9a8aa8, frequency: 420 });
        label(this, this.fogX + 160, BH * 0.5, '— Vùng chưa khám phá —', { size: 30, color: '#c8b8d8', stroke: 6 }).setAlpha(0.75);
      }
      this.lockLands();
      // tên vùng đất
      for (const r of D.regions) {
        const t = this.add.text(r.x, r.y, r.name.toUpperCase(), { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#fff4dc', stroke: '#2a1a0a', strokeThickness: 6, letterSpacing: 6 })
          .setOrigin(0.5).setResolution(2).setAlpha(r.x > this.fogX ? 0.25 : 0.45);
      }
      // bóng mây trôi + đàn chim: bản đồ sống động, không che mục tiêu
      for (let i = 0; i < 7; i++) { const c = this.add.ellipse(Math.random() * W, Math.random() * H, 620 + i * 60, 260 + i * 22, 0x0a1a10, 0.10).setDepth(8990); this.tweens.add({ targets: c, x: `+=${W}`, duration: 260000 + i * 21000, repeat: -1, onRepeat: () => { c.x = -700; } }); }
      for (let i = 0; i < 3; i++) { const fl = this.add.container(-200, 300 + i * 620).setDepth(9400); for (let k = 0; k < 5; k++) { const b = this.add.triangle(-k * 26, (k % 2 ? 1 : -1) * k * 9, 0, 0, 12, 5, 0, 10, 0x1a1408, 0.8); fl.add(b); this.tweens.add({ targets: b, scaleY: 0.25, yoyo: true, repeat: -1, duration: 190 + k * 17 }); } this.tweens.add({ targets: fl, x: D.world.oldW, y: `-=${220 + i * 80}`, duration: 62000 + i * 9000, delay: i * 14000, repeat: -1, repeatDelay: 9000 }); }
      this.layer = this.add.container(0, 0);
      this.lines = this.add.graphics().setDepth(9000);
      this.tokens = {};
      this.add.particles(0, 0, 'spark', { x: { min: BW * 0.6, max: BW }, y: { min: 0, max: BH }, lifespan: 3500, speedY: { min: -30, max: -10 }, scale: { start: 0.5, end: 0 }, tint: [0xff7a20, 0xffb040], blendMode: 'ADD', frequency: 90 }).setDepth(9500);
      this.build();
      this._h = [['world', () => this.build()], ['march', () => { }], ['worldSoft', () => { this.dirty = true; }], ['land', () => this.lockLands()]];
      this._h.forEach(([e, f]) => G.on(e, f));
      this.events.once('shutdown', () => { this._h.forEach(([e, f]) => { G.listeners[e] = (G.listeners[e] || []).filter(x => x !== f); }); Scenes.world = null; });
    }
    // mây che vùng chưa khai phá: thấy lờ mờ đất bên dưới để muốn tới
    lockLands() {
      (this.veil || []).forEach(o => o.destroy()); this.veil = []; const add = o => { this.veil.push(o); return o; };
      for (const l of D.lands) {
        const [c, r] = l.cell, x = c * 3300, y = r * 1950, on = G.landOn(l.id);
        const t = add(this.add.text(x + 1650, y + (on ? 150 : 900), l.name.toUpperCase(), { fontFamily: FONT, fontSize: on ? '44px' : '84px', fontStyle: 'bold', color: '#fff4dc', stroke: '#1a0f08', strokeThickness: 8, letterSpacing: 6 }).setOrigin(.5).setAlpha(on ? .5 : .92).setDepth(on ? 1 : 9450));
        if (on) continue; t.setInteractive({ useHandCursor: true }); clickable(this, t, () => UI.openLands(l.id)); t.removeAllListeners('pointerover'); t.removeAllListeners('pointerout');
        const e = G.landReq(l); { // màn che mép mờ: hai vùng khóa kề nhau chồng mép vừa khít, không lộ đường kẻ
          const q = add(this.add.graphics().setDepth(20)), A = e ? .5 : .28, K = 0x0c1018, w = 130, ox = x - 140, oy = y - 140, L0 = c ? ox : -400, T0 = r ? oy : -400, R0 = c < 2 ? ox + 3300 : D.world.w + 400, B0 = r < 3 ? oy + 1950 : D.world.h + 400, g = (a, b, d, f, X, Y, W_, H_) => { q.fillGradientStyle(K, K, K, K, a, b, d, f); q.fillRect(X, Y, W_, H_); };
          q.fillStyle(K, A); q.fillRect(L0 + w, T0 + w, R0 - L0 - 2 * w, B0 - T0 - 2 * w); g(0, A, 0, A, L0 - w, T0 + w, 2 * w, B0 - T0 - 2 * w); g(A, 0, A, 0, R0 - w, T0 + w, 2 * w, B0 - T0 - 2 * w); g(0, 0, A, A, L0 + w, T0 - w, R0 - L0 - 2 * w, 2 * w); g(A, A, 0, 0, L0 + w, B0 - w, R0 - L0 - 2 * w, 2 * w); g(0, 0, 0, A, L0 - w, T0 - w, 2 * w, 2 * w); g(0, 0, A, 0, R0 - w, T0 - w, 2 * w, 2 * w); g(0, A, 0, 0, L0 - w, B0 - w, 2 * w, 2 * w); g(A, 0, 0, 0, R0 - w, B0 - w, 2 * w, 2 * w); } add(this.add.text(x + 1650, y + 1010, e ? `🔒  ${e}` : '⚔️  Cửa ải đang mở', { fontFamily: FONT, fontSize: '46px', fontStyle: 'bold', color: e ? '#ffd9a0' : '#a8ff9a', stroke: '#1a0f08', strokeThickness: 7 }).setOrigin(.5).setDepth(9450));
        for (let i = 0; i < 9; i++) { const q = add(this.add.image(x + 250 + (i % 3) * 1400 + Math.random() * 260, y + 250 + Math.floor(i / 3) * 720, 'smoke').setScale(16 + Math.random() * 7, 8 + Math.random() * 3).setTint(e ? 0x8a93a8 : 0xc8c0b0).setAlpha(.34).setDepth(21)); this.tweens.add({ targets: q, x: `+=${160 + Math.random() * 160}`, yoyo: true, repeat: -1, duration: 9000 + i * 900, ease: 'Sine.inOut' }); }
      }
    }
    // vật ngoài khung nhìn không gửi cho GPU
    cull(now) {
      if (now - (this._ct || 0) < 180) return; this._ct = now; const v = this.cameras.main.worldView, p = 420; if (!v.width) return; const x0 = v.x - p, x1 = v.right + p, y0 = v.y - p, y1 = v.bottom + p;
      const b = this._b; if (b && (v.x - 260 < b.x0 && b.x0 > 0 || v.right + 260 > b.x1 && b.x1 < D.world.w || v.y - 260 < b.y0 && b.y0 > 0 || v.bottom + 260 > b.y1 && b.y1 < D.world.h)) return this.build();   // sắp ra khỏi phần đã dựng
      if (this.dirty && now - this._bt > 1500 && !this._dragged) { this.dirty = false; if (G.s.world.camps.concat(G.s.world.nodes, G.hs().beasts).some(c => c.fresh && this.near(c.x, c.y))) return this.build(); }
      for (const o of this.layer.list) { if (o.type === 'ParticleEmitter') continue; const s = o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1; if (o.visible !== s) o.visible = s; }
    }
    near(x, y) { const b = this._b; return x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1; }
    build() {
      // chỉ dựng vật trong khung nhìn + lề rộng; trước đây dựng cả thế giới mỗi lần có thay đổi (185ms) và để lại tween của vật đã xoá
      const cam = this.cameras.main, w = cam.width / cam.zoom, h = cam.height / cam.zoom, mx = cam.scrollX + cam.width / 2, my = cam.scrollY + cam.height / 2, pw = w / 2 + 1000, ph = h / 2 + 800; this._b = { x0: Math.max(0, mx - pw), x1: Math.min(D.world.w, mx + pw), y0: Math.max(0, my - ph), y1: Math.min(D.world.h, my + ph) }; this._bt = this.time.now;
      const old = new Set(this.layer.list); if (old.size) for (const t of this.tweens.getTweens()) if (t.targets && t.targets.some(o => old.has(o))) t.remove();
      this.layer.removeAll(true); this._ct = 0;
      this.camps = {};
      const add = (o) => { this.layer.add(o); return o; };
      // nhà
      const [hx, hy] = D.world.home;
      const CL = G.s.b.castle || 1, lk = F.look(CL), li = D.castleLooks.indexOf(lk), hw = 170 + 24 * li;
      if (li >= 4) {   // hào quang uy quyền cho các bậc cao
        const aura = add(this.add.ellipse(hx, hy + 10, hw * 1.5, hw * 0.6, li >= 7 ? 0xffd34a : 0xffa53a, (0.18 + 0.03 * li) * (SNOW() ? 0.35 : 1)).setBlendMode('ADD'));
        this.tweens.add({ targets: aura, alpha: SNOW() ? 0.2 : 0.45, scaleX: 1.08, scaleY: 1.08, yoyo: true, repeat: -1, duration: 1300 });
      }
      if (li >= 6) add(this.add.particles(hx, hy - hw * 0.3, 'spark', { lifespan: 1800, speedY: { min: -50, max: -15 }, x: { min: -hw * 0.5, max: hw * 0.5 }, scale: { start: 0.7, end: 0 }, tint: [0xffe08a, 0xfff6c8], blendMode: 'ADD', frequency: 120 }));
      const home = add(this.add.image(hx, hy, castleTex(this, lk.img)).setOrigin(0.5, 0.7)); home.setScale(hw / home.width);
      add(label(this, hx, hy + 30 + hw * 0.22, `Emberhold · Cấp ${CL}`, { size: 22, bg: li >= 6 ? '#7a5a10e6' : '#1b3a6bcc', stroke: 3 }));
      add(label(this, hx, hy + 58 + hw * 0.22, lk.name, { size: 16, color: '#ffe0a0', bg: '#000000aa', stroke: 2 }));
      clickable(this, home, () => UI.openTarget('home'));
      // thành trì
      for (const h of D.strongholds) {
        if (h.final && G.s.won) {   // hậu kết: Cổng Tro Vô Tận
          const tg = G.target('trial', 'trial');
          const glow = add(this.add.ellipse(h.pos[0], h.pos[1] + 10, 330, 130, 0xff5a10, 0.25).setBlendMode('ADD'));
          this.tweens.add({ targets: glow, alpha: 0.45, scaleX: 1.08, scaleY: 1.08, yoyo: true, repeat: -1, duration: 900 });
          const im = add(this.add.image(h.pos[0], h.pos[1], h.img).setOrigin(0.5, 0.7)); im.setScale(290 / im.width).setTint(0xffb08a);
          add(label(this, h.pos[0], h.pos[1] + 80, `🔥 ${tg.name}`, { size: 22, bg: '#7a1e06e6', stroke: 3 }));
          clickable(this, im, () => UI.openTarget('trial', 'trial'));
          continue;
        }
        const locked = G.holdLocked(h), cl = G.s.cleared[h.id];
        const im = add(this.add.image(h.pos[0], h.pos[1], h.img).setOrigin(0.5, 0.7));
        im.setScale((h.final ? 280 : 220) / im.width);
        if (locked) im.setTint(0x666666); if (cl) im.setAlpha(0.6);
        add(label(this, h.pos[0], h.pos[1] + 75, `${cl ? '✅ ' : locked ? '🔒 ' : '⚔️ '}${h.name}`, { size: 22, bg: cl ? '#2d5a1fcc' : '#6d1f14dd', stroke: 3 }));
        clickable(this, im, () => UI.openTarget('hold', h.id));
        if (!locked && !cl) this.tweens.add({ targets: im, scale: im.scale * 1.03, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
      }
      this.bounty = null;
      for (const c of G.s.world.camps) {
        if (!this.near(c.x, c.y)) continue; let glow = null;
        if (c.bounty) {
          glow = add(this.add.ellipse(c.x, c.y + 6, 220, 90, 0xff2a10, 0.28).setStrokeStyle(4, 0xff5a3a, 0.9).setBlendMode('ADD'));
          this.tweens.add({ targets: glow, alpha: 0.4, scaleX: 1.12, scaleY: 1.12, yoyo: true, repeat: -1, duration: 650 });
        }
        const tierC = c.level > 20 ? 2 : c.level > 10 ? 1 : 0;
        if (!c.bounty && tierC && !c.land) {
          const g2 = add(this.add.ellipse(c.x, c.y + 6, 180 + 30 * tierC, 70 + 10 * tierC, tierC === 2 ? 0x8a2cff : 0xff5a10, 0.25).setBlendMode('ADD'));
          this.tweens.add({ targets: g2, alpha: 0.08, yoyo: true, repeat: -1, duration: 900 + 200 * tierC });
        }
        const lk = c.land && 'm_camp_' + c.land, own = lk && this.textures.exists(lk); if (lk && !own && !this['_w' + lk]) { this['_w' + lk] = 1; Late.when(lk, () => { if (Scenes.world === this) this._b = Object.assign({}, this._b, { x0: 1e9 }); }); }
        const im = add(this.add.image(c.x, c.y, own ? lk : 'm_camp').setOrigin(0.5, own ? 0.62 : 0.7)); im.setScale((c.bounty ? 165 : own ? 196 : 130 + 18 * tierC) / im.width);
        const cd0 = D.camps[c.level - 1].army, lead0 = c.bounty ? (c.level > 6 ? 'e_gorthak' : 'e_wolf') : D.enemies[Object.keys(cd0)[(c.id.charCodeAt(c.id.length - 1) + c.level) % Object.keys(cd0).length]].img;
        const gu = add(this.add.image(c.x + (c.bounty ? 78 : 66), c.y + 26, lead0).setOrigin(0.5, 0.95)); gu.setScale((c.bounty ? 118 : 84 + 10 * tierC) / gu.height); Rig.attach(gu, lead0, { q: 9 });
        this.tweens.add({ targets: gu, scaleY: gu.scaleY * 1.035, yoyo: true, repeat: -1, duration: 900 + (c.x % 7) * 60, ease: 'Sine.inOut' });
        clickable(this, gu, () => UI.openTarget('camp', c.id));
        if (c.bounty) im.setTint(0xff9a8a); else if (own) { } else if (tierC === 1) im.setTint(0xffb080); else if (tierC === 2) im.setTint(0xc8a0ff);
        const badge = add(label(this, c.x, c.y + (own ? 66 : 44 + 6 * tierC), c.bounty ? `☠ Truy nã · Cấp ${c.level}` : `${tierC === 2 ? '💀 ' : tierC ? '🔥 ' : ''}Cấp ${c.level}`, { size: 19, bg: c.bounty ? '#000000e6' : tierC === 2 ? '#4a1a7ae6' : '#8e2414e6', stroke: 2, color: c.bounty ? '#ffb09a' : undefined }));
        if (c.bounty) { this.bounty = { c, t: add(label(this, c.x, c.y + 72, '', { size: 16, bg: '#5a0e06dd', stroke: 2 })) }; }
        clickable(this, im, () => UI.openTarget('camp', c.id));
        this.camps[c.id] = im;
        if (c.fresh) { im.setAlpha(0); badge.setAlpha(0); this.tweens.add({ targets: [im, badge], alpha: 1, duration: 800 }); c.fresh = false; if (c.bounty) Snd.play('roar', 0.4); }
      }
      for (const r of D.ruins) {
        if (!this.near(r.pos[0], r.pos[1])) continue;
        const done = (G.s.ruins || {})[r.id];
        const im = add(this.add.image(r.pos[0], r.pos[1], 'm_ruin').setOrigin(0.5, 0.7)); im.setScale(140 / im.width);
        if (done) im.setTint(0x888888).setAlpha(0.75);
        else { const gl = add(this.add.ellipse(r.pos[0], r.pos[1] + 8, 170, 60, 0x6ad0ff, 0.22).setBlendMode('ADD')); this.tweens.add({ targets: gl, alpha: 0.45, yoyo: true, repeat: -1, duration: 1100 }); }
        add(label(this, r.pos[0], r.pos[1] + 50, `${done ? '✓' : '🏛️'} ${r.name}`, { size: 17, bg: done ? '#00000099' : '#103a5ad9', stroke: 2 }));
        clickable(this, im, () => UI.openTarget('ruin', r.id));
      }
      for (const n of G.s.world.nodes) {
        if (!this.near(n.x, n.y)) continue;
        const lv = n.lv || 1, im = add(this.add.image(n.x, n.y, D.nodes[n.type].img).setOrigin(0.5, 0.7)); im.setScale((100 + lv * 6) / im.width);
        add(label(this, n.x, n.y + 42 + lv, `${{ food: '🌾', wood: '🪵', gold: '🪙' }[n.type]} ${lv} · ${fmt(n.amount)}`, { size: 17, bg: ['#00000099', '#1d4a1ccc', '#1d3a6acc', '#5a1d7acc'][Math.min(3, Math.floor((lv - 1) / 3))], stroke: 2 }));
        clickable(this, im, () => UI.openTarget('node', n.id));
        if (n.fresh) { im.setAlpha(0); this.tweens.add({ targets: im, alpha: 1, duration: 800 }); n.fresh = false; }
      }
      if (G.huntDraw) G.huntDraw(this, add, { label, clickable });
      this.layer.list.sort((a, b) => a.y - b.y);
    }
    screenRectOfCamp1() {
      const [hx, hy] = D.world.home;
      let best = null, bd = 1e9;
      for (const c of G.s.world.camps) { if (c.level !== 1) continue; const d = Math.hypot(c.x - hx, c.y - hy); if (d < bd) { bd = d; best = c; } }
      if (!best || !this.camps) return null;
      this._best = best;
      const cam = this.cameras.main, z = cam.zoom / GFX.R;
      return { x: (best.x - 65 - cam.worldView.x) * z, y: (best.y - 90 - cam.worldView.y) * z, w: 130 * z, h: 120 * z };
    }
    update(tm) {
      this.tiles.update(tm); this.cull(tm);
      if (this.bounty) this.bounty.t.setText('⏳ ' + G.fmtT((this.bounty.c.expires - G.now()) / 1000));
      const g = this.lines; g.clear();
      const alive = new Set();
      for (const m of G.s.marches) {
        alive.add(m.id);
        const [x, y] = G.marchPos(m), [hx, hy] = D.world.home;
        const col = m.phase === 'back' ? 0x8fd0ff : m.kind === 'node' || m.kind === 'mine' ? 0x9be07a : 0xff6a4a;
        // đường nét đứt
        const tx = m.phase === 'back' ? hx : m.pos[0], ty = m.phase === 'back' ? hy : m.pos[1];
        const len = Math.hypot(tx - x, ty - y), n = Math.floor(len / 26);
        const ux = (tx - x) / (len || 1) * 5, uy = (ty - y) / (len || 1) * 5; g.lineStyle(7, col, 0.9);
        for (let i = 1; i < n; i++) { const px = x + (tx - x) * i / n, py = y + (ty - y) * i / n; g.lineBetween(px - ux, py - uy, px + ux, py + uy); }
        let tk = this.tokens[m.id];
        if (!tk) {
          const ids = Object.keys(m.army).filter(k => m.army[k] > 0), topT = Math.max(1, ...ids.map(k => (D.troops[k] && D.troops[k].tier) || 1));
          const lead = ids.sort((a, b) => ((D.troops[b] && D.troops[b].tier) || 1) - ((D.troops[a] && D.troops[a].tier) || 1) || m.army[b] - m.army[a])[0];
          const img = m.hero ? D.heroes[m.hero].img : (lead && D.troops[lead] ? D.troops[lead].img : 'u_infantry');
          const tc = [0, 0xb8a080, 0x9cc4ff, 0xffd34a, 0xff7a20][topT];
          const nTot = Object.values(m.army).reduce((a, b) => a + b, 0), R = [];
          const shadow = this.add.ellipse(0, 26, 150, 50, 0x000000, 0.35).setStrokeStyle(3, col, 0.9);
          const aura = this.add.ellipse(0, 24, 170, 62, tc, topT >= 3 ? 0.25 : 0).setBlendMode('ADD'); if (topT >= 3) this.tweens.add({ targets: aura, alpha: 0.05, yoyo: true, repeat: -1, duration: 700 });
          // đội hình: anh hùng dẫn đầu, tối đa 3 loại quân, mỗi loại một hàng
          const show = ids.slice().sort((a, b) => m.army[b] - m.army[a]).slice(0, 3).map(k => D.troops[k] ? D.troops[k].img : 'u_infantry'), units = [];
          show.forEach((im, ri) => { for (let k = 0; k < 3; k++) units.push([im, -8 - ri * 34 - k * 9, 4 + k * 15, 48]); });
          if (m.hero) units.push([D.heroes[m.hero].img, 40, 26, 66]);
          units.sort((a, b) => a[2] - b[2]).forEach(([im, ux, uy, h], i) => { const q = this.add.image(ux, uy + 8, im).setOrigin(0.5, 1); q.setScale(h / q.height); Rig.attach(q, im, { q: 8, sp: 1.6 }); R.push(q); this.tweens.add({ targets: q, y: uy + 3, yoyo: true, repeat: -1, duration: 190 + (i % 4) * 25, delay: i * 37, ease: 'Sine.inOut' }); });
          if (G.hs && G.s.hunt && G.s.hunt.pet && ['camp', 'hold', 'beast', 'lair', 'trial'].includes(m.kind)) { const q = this.add.image(-86, 34, D.hunt.species[G.s.hunt.pet].img).setOrigin(0.5, 1).setFlipX(true); q.setScale(84 / q.height); R.push(q); this.tweens.add({ targets: q, y: 28, angle: 2, yoyo: true, repeat: -1, duration: 260, ease: 'Sine.inOut' }); }
          const body = this.add.container(0, 0, R);
          const flag = label(this, 0, -62, `${topT > 1 ? 'T' + topT + ' · ' : ''}⚔ ${fmt(nTot)}`, { size: 14, bg: topT >= 4 ? '#8a2a0ae6' : topT >= 3 ? '#7a5a0ae6' : topT >= 2 ? '#2a4a7ae6' : '#3a2a18e6', stroke: 2 });
          const t = label(this, 0, 62, '', { size: 16, bg: '#000000aa', stroke: 2 });
          tk = this.tokens[m.id] = this.add.container(x, y, [aura, shadow, body, flag, t]).setDepth(9100);
          tk.t = t; tk.ring = shadow; tk.body = body;
          shadow.setInteractive({ useHandCursor: true }); clickable(this, shadow, () => UI.openMarchMenu && UI.openMarchMenu(m.id));
        }
        if (Math.abs(tx - x) > 2) tk.body.scaleX = tx < x ? -1 : 1;
        const by = m.phase === 'engage' || m.phase === 'camp' ? 1 : 0; tk.setPosition(x - 125 * by, y + 60 * by); tk.ring.setStrokeStyle(3, col, 0.9);
        const now = G.now();
        tk.t.setText(m.phase === 'go' ? G.fmtT((m.arrive - now) / 1000) : m.phase === 'gather' ? '⛏ ' + G.fmtT((m.gatherEnd - now) / 1000) : m.phase === 'rally' ? '🚩 ' + G.fmtT((m.rallyEnd - now) / 1000) : m.phase === 'engage' ? '⚔️' : m.phase === 'camp' ? '⛺ ' + G.fmtT((m.holdUntil - now) / 1000) : '↩ ' + G.fmtT((m.home - now) / 1000));
      }
      for (const id in this.tokens) if (!alive.has(id)) { this.tokens[id].destroy(); delete this.tokens[id]; }
    }
  }

  // đoàn quân tới nơi: camera lia tới, hai bên va chạm, băng rôn "GIAO CHIẾN!"
  World.prototype.clashFx = function (rep, done) {
    const m = G.s.marches.find(x => x.report === rep.id), pos = m ? m.pos : D.world.home;
    const [x, y] = pos, cam = this.cameras.main;
    cam.pan(x, y, 380, 'Sine.easeInOut');
    UI.clashBanner(rep);
    const ring = this.add.circle(x, y - 10, 30, 0xffd06a, 0.0).setStrokeStyle(6, 0xffe08a, 1).setDepth(9500).setBlendMode('ADD');
    this.time.delayedCall(380, () => {
      Snd.play('sword', 0.9); this.time.delayedCall(140, () => Snd.play('hit', 0.8));
      cam.shake(260, 0.008); cam.flash(140, 255, 220, 170);
      this.tweens.add({ targets: ring, radius: 170, alpha: 0, duration: 650, ease: 'Cubic.out', onComplete: () => ring.destroy() });
      const ex = this.add.particles(x, y - 20, 'spark', { lifespan: 700, speed: { min: 120, max: 380 }, scale: { start: 1.6, end: 0 }, tint: [0xffe08a, 0xff8a20, 0xffffff], blendMode: 'ADD', emitting: false }).setDepth(9501);
      ex.explode(46); this.time.delayedCall(800, () => ex.destroy());
      const sw = this.add.text(x, y - 70, '⚔️', { fontSize: '64px' }).setOrigin(0.5).setDepth(9502).setScale(0.2);
      this.tweens.add({ targets: sw, scale: 1.2, duration: 260, ease: 'Back.out', yoyo: true, hold: 420, onComplete: () => sw.destroy() });
    });
    setTimeout(done, 1450);   // setTimeout: vẫn chạy nếu cảnh bị tắt giữa chừng
  };
  World.prototype.focusCamp1 = function () { if (this._best) this.cameras.main.pan(this._best.x, this._best.y, 600, 'Sine.easeInOut'); };
  // ======================= BATTLE =======================
  class Battle extends Phaser.Scene {
    constructor() { super('Battle'); }
    update() {
      const now = performance.now();
      if (this._slowUntil && now > this._slowUntil) { this._slowUntil = 0; this.time.timeScale = this.speed; this.tweens.timeScale = this.speed; this.cameras.main.zoomTo(GFX.R, 350); }
      if (this._endAt && now > this._endAt && !this.done) { this._endAt = 0; this.finish(false); }
      if (!this.done && this._t0 && now - this._t0 > 45000) this.finish(true);
      if (this._resultAt && now > this._resultAt) { const f = this._resultAt; this._resultAt = 0; this.showResult(); }
    }
    init(data) {
      this.rep = data.rep; this.back = data.back || 'City'; this._slowUntil = 0; this._endAt = 0; this._resultAt = 0; this._resShown = null; this._resT = null;
      this._t0 = performance.now();
      // cảnh được Phaser dùng lại giữa các trận: trả mọi cờ về ban đầu
      this.done = false; this._final = false; this.speed = 1;
    }
    create() {
      Scenes.cur = 'Battle'; UI.show('battle'); Snd.music('music_battle'); Snd.ambience(null);
      this.VW = this.scale.width / GFX.R; this.VH = this.scale.height / GFX.R;
      const rep = this.rep, Wd = this.VW, Hd = this.VH;
      this.speed = 1; this.time.timeScale = 1; this.tweens.timeScale = 1; logicCam(this);
      const bg = this.add.image(Wd / 2, Hd / 2, 'bg_battle'); bg.setScale(Math.max(Wd / bg.width, Hd / bg.height)).setTint(0xd9d9d9);
      const r = Combat.battle(D, { army: rep.army, heroId: rep.hero, heroLevel: rep.heroLv, enemyArmy: rep.enemy, enemyMult: rep.mult, research: rep.research, extraBuffs: rep.extra, defend: rep.defend });
      this.res = r;
      // trả số lượng về ban đầu để phát lại theo từng hiệp
      r.A.concat(r.B).forEach(s => { s.count = s.start; s.pool = s.start * s.hp; });
      const portrait = Hd > Wd;
      const crowd = this.crowd = Math.max(r.A.length, r.B.length) > 6;
      const unitH = (portrait ? Math.min(Hd * 0.1, Wd * 0.2) : Math.min(Hd * 0.17, Wd * 0.11)) * (crowd ? 0.62 : 1);
      this.unitH = unitH;
      // xếp đội hình: trùm riêng một hàng, cận chiến ở trước, tầm xa ở sau
      const order = { boss: -1, infantry: 0, cavalry: 1, archer: 2, mage: 3 };
      const layout = (stacks, side) => {
        const boss = stacks.filter(s => s.boss), front = stacks.filter(s => !s.boss && order[s.cls] <= 1), backS = stacks.filter(s => order[s.cls] > 1);
        const cols = [boss, front, backS].filter(c => c.length);
        if (portrait) {
          // màn dọc: quân ta ở dưới, địch ở trên, mỗi hàng trải ngang
          cols.forEach((row, ci) => row.forEach((s, k) => {
            const y = side === 'A' ? Hd * (0.70 + ci * 0.15) : Hd * (0.52 - ci * 0.15);
            const x = Wd * (row.length === 1 ? 0.5 : 0.2 + 0.6 * k / (row.length - 1));
            this.makeStack(s, side, x, y);
          }));
          return;
        }
        // đội hình đông (nhiều bậc quân): mỗi binh chủng một cột, các bậc xếp dọc
        if (stacks.length > 6) {
          const cls = ['infantry', 'cavalry', 'archer', 'mage', 'boss'].map(c => stacks.filter(x => x.cls === c)).filter(c => c.length);
          const span = 0.3, stp = cls.length > 1 ? span / (cls.length - 1) : 0;
          cls.forEach((col, ci) => col.forEach((st, ri) => {
            const fx = side === "A" ? Wd * (0.45 - ci * stp) : Wd * (0.55 + ci * stp);
            const gy0 = Hd * 0.42, gy1 = Hd * 0.88, y = col.length === 1 ? (gy0 + gy1) / 2 : gy0 + (gy1 - gy0) * ri / (col.length - 1);
            this.makeStack(st, side, fx + (ri % 2 ? (side === 'A' ? -1 : 1) * Wd * 0.025 : 0), y);
          }));
          return;
        }
        const lc = [front, boss, backS].filter(c => c.length), n = lc.length, step = n >= 3 ? 0.15 : 0.17;
        lc.forEach((col, ci) => col.forEach((s, ri) => {
          const fx = side === 'A' ? Wd * (0.40 - ci * step) : Wd * (0.60 + ci * step);
          const gy0 = Hd * 0.47, gy1 = Hd * 0.86;
          const y = col.length === 1 ? (s.boss ? Hd * 0.6 : (gy0 + gy1) / 2) : gy0 + (gy1 - gy0) * ri / (col.length - 1);
          this.makeStack(s, side, fx, y);
        }));
      };
      layout(r.A, 'A'); layout(r.B, 'B');
      // thanh đối đầu (DOM) thay cho khung anh hùng + tiêu đề cũ
      this.roundT = { setText: () => { } };
      UI.vsBar(rep, r);
      // nút điều khiển
      const bh = document.getElementById('bhud');
      bh.innerHTML = `<button class="btn ghost sm" id="b-speed">Tốc độ x1</button><button class="btn sm" id="b-skip">Bỏ qua ⏭</button>`;
      document.getElementById('b-speed').onclick = () => { this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 4 : 1; this.applySpeed(); document.getElementById('b-speed').textContent = 'Tốc độ x' + this.speed; };
      document.getElementById('b-skip').onclick = () => { if (this.done) { if (!UI.isOpen()) this.showResult(); } else this.finish(true); };
      this.time.delayedCall(200, () => this.intro());
      this.events.once('shutdown', () => { bh.innerHTML = ''; UI.vsClear(); });
    }
    applySpeed() { this.time.timeScale = this.speed; this.tweens.timeScale = this.speed; }
    makeStack(s, side, x, y) {
      const isBoss = s.boss, src = side === 'A' ? D.troops : D.enemies;
      const nStacks = this.res ? this.res.A.length + this.res.B.length : 8, cap = nStacks > 14 ? 2 : nStacks > 9 ? 3 : 5;
      const n = isBoss ? 1 : Math.max(1, Math.min(cap, Math.ceil(s.start / 30)));
      const c = this.add.container(side === 'A' ? -300 : this.VW + 300, y).setDepth(y);
      const h = isBoss ? this.unitH * (this.VH > this.VW ? 2.0 : 2.3) : this.unitH;
      const sprites = [];
      const offs = [[0, 0], [-0.55, -0.32], [-0.5, 0.3], [-1.05, -0.05], [0.45, -0.34]];
      for (let i = 0; i < n; i++) {
        const [ox, oy] = offs[i];
        const sp = this.add.image((side === 'A' ? 1 : -1) * ox * h * 0.6, oy * h * 0.45, src[s.id].img).setOrigin(0.5, 0.92);
        if (src[s.id].rival) sp.setFlipX(true);
        if (src[s.id].tint) { sp.baseTint = parseInt(src[s.id].tint); sp.setTint(sp.baseTint); }
        if ((src[s.id].tier || 1) >= 3) sp.tierGlow = true;
        sp.setScale(h / sp.height * (isBoss ? 1 : 0.95 + Math.random() * 0.1)); Rig.attach(sp, src[s.id].img, { q: isBoss ? 16 : 9 });
        sprites.push(sp);
      }
      sprites.sort((a, b) => a.y - b.y).forEach(sp => c.add(sp));
      const shadow = this.add.ellipse(0, 4, h * (isBoss ? 1.6 : 1.4), h * 0.22, 0x000000, 0.35); c.addAt(shadow, 0);
      const tr = (src[s.id] && src[s.id].tier) || 1;
      if (side === 'A' && tr >= 2) { const gl = this.add.ellipse(0, 4, h * 1.5, h * 0.28, tr >= 4 ? 0xff7a20 : tr >= 3 ? 0xffd34a : 0x9cc4ff, 0.35).setBlendMode('ADD'); c.addAt(gl, 1);
        this.tweens.add({ targets: gl, alpha: 0.12, yoyo: true, repeat: -1, duration: 700 }); }
      const lb = this.add.text(0, 14, '', { fontFamily: FONT, fontSize: Math.max(11, Math.min(17, this.unitH / 6)) + 'px', fontStyle: 'bold', color: side === 'A' ? '#cfe8ff' : '#ffc7b8', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 0).setResolution(2);
      const hpBg = this.add.rectangle(0, 36 + this.unitH / 14, h * 0.9, 7, 0x000000, 0.7).setOrigin(0.5);
      const hp = this.add.rectangle(-h * 0.45, 36 + this.unitH / 14, h * 0.9, 5, side === 'A' ? 0x5fb0ff : 0xff5a3a).setOrigin(0, 0.5);
      c.add([lb, hpBg, hp]);
      s.view = { c, sprites, lb, hp, hw: h * 0.9, hx: x, side, h, alive: n };
      this.updStack(s);
      if (isBoss && !sprites[0]._rig) this.tweens.add({ targets: sprites, scaleY: sprites[0].scaleY * 1.025, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
      else sprites.forEach((sp, i) => sp._rig || this.tweens.add({ targets: sp, y: sp.y - 3, yoyo: true, repeat: -1, duration: 500 + i * 70, ease: 'Sine.inOut' }));
    }
    updStack(s) {
      const v = s.view; if (!v) return;
      const tr = (D.troops[s.id] && v.side === 'A' && D.troops[s.id].tier) || 0;
      v.lb.setText(v.side === 'A' ? `${tr > 1 ? 'T' + tr + ' · ' : ''}${fmt(Math.max(0, s.count))}` : s.boss ? s.name : fmt(Math.max(0, s.count)));
      v.hp.width = v.hw * Math.max(0, s.pool / (s.start * s.hp));
      const want = s.count <= 0 ? 0 : Math.max(1, Math.ceil(v.sprites.length * s.count / s.start));
      while (v.alive > want) {
        const sp = v.sprites[v.alive - 1]; v.alive--;
        this.tweens.add({ targets: sp, alpha: 0, angle: (v.side === 'A' ? -1 : 1) * 70, y: sp.y + 20, duration: 500, onComplete: () => sp.setVisible(false) });
      }
      if (s.count <= 0) this.tweens.add({ targets: [v.lb, v.hp], alpha: 0.3, duration: 400 });
    }
    intro() {
      const all = this.res.A.concat(this.res.B);
      Snd.play('march', 0.7);
      if (all.some(s => s.id === 'dragon')) this.time.delayedCall(600, () => Snd.play('roar', 0.9));
      all.forEach((s, i) => this.tweens.add({ targets: s.view.c, x: s.view.hx, duration: 1100, delay: i * 60, ease: 'Cubic.out' }));
      // màn "VS": hai dải băng lao vào giữa, chớp sáng khi va chạm
      const Wd = this.VW, Hd = this.VH, y = Hd * 0.3;
      const bl = this.add.rectangle(-Wd / 2, y, Wd, 86, 0x1d3a66, 0.88).setDepth(9500), br = this.add.rectangle(Wd * 1.5, y, Wd, 86, 0x6a1a10, 0.88).setDepth(9500);
      const vs = this.add.text(Wd / 2, y, 'VS', { fontFamily: 'Playfair Display SC, serif', fontSize: '78px', fontStyle: 'bold', color: '#ffe08a', stroke: '#2a0a04', strokeThickness: 10 }).setOrigin(0.5).setDepth(9502).setScale(3).setAlpha(0).setResolution(2);
      this.tweens.add({ targets: bl, x: Wd * 0.25 - 4, duration: 380, ease: 'Cubic.out' });
      this.tweens.add({ targets: br, x: Wd * 0.75 + 4, duration: 380, ease: 'Cubic.out' });
      this.tweens.add({ targets: vs, scale: 1, alpha: 1, duration: 320, delay: 300, ease: 'Back.out', onStart: () => { this.cameras.main.flash(160, 255, 230, 180); this.cameras.main.shake(180, 0.006); Snd.play('sword', 0.8); } });
      this.time.delayedCall(1250, () => this.tweens.add({ targets: [bl, br, vs], alpha: 0, duration: 260, onComplete: () => [bl, br, vs].forEach(o => o.destroy()) }));
      this.time.delayedCall(1650, () => this.playRound(0));
    }
    playRound(i) {
      if (this.done) return;
      const rounds = this.res.rounds;
      if (i >= rounds.length) return this.finish(false);
      UI.vsRound(i, rounds.length);
      const ev = rounds[i];
      // kỹ năng chủ động diễn trước
      const skills = new Map();
      for (const e of ev) if (e.skill) { const k = e.side + e.skill; if (!skills.has(k)) skills.set(k, []); skills.get(k).push(e); }
      let delay = 0;
      for (const [, es] of skills) { this.time.delayedCall(delay, () => this.skillAnim(es)); delay += 2300; }
      // gom sự kiện theo đội tấn công
      const groups = new Map();
      for (const e of ev) { if (e.skill) continue; const k = e.side + e.from; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
      for (const [, es] of groups) {
        this.time.delayedCall(delay, () => this.attackAnim(es));
        delay += Math.max(140, 520 - groups.size * 40);
      }
      this.time.delayedCall(delay + 900, () => this.playRound(i + 1));
    }
    skillAnim(es) {
      if (this.done) return;
      const e0 = es[0], Wd = this.VW, Hd = this.VH, tSide = e0.side === 'A' ? 'B' : 'A';
      const isHero = e0.side === 'A', img = isHero ? D.heroes[e0.hero].img : D.enemies.dragon.img;
      // cut-in
      const bh = Math.min(170, Hd * 0.2), c1 = isHero ? 0x3a2408 : 0x3a0a06, c2 = isHero ? 0x120a03 : 0x140302;
      const band = this.add.graphics().setDepth(9600).setPosition(Wd / 2, Hd * 0.3).setScale(1, 0);
      band.fillGradientStyle(c2, c1, c2, c1, 0.9, 0.97, 0.9, 0.97); band.fillRect(-Wd * 0.6, -bh / 2, Wd * 0.6, bh);
      band.fillGradientStyle(c1, c2, c1, c2, 0.97, 0.9, 0.97, 0.9); band.fillRect(0, -bh / 2, Wd * 0.6, bh);
      // vệt tốc độ chạy ngang trong dải
      for (let k = 0; k < 9; k++) { const ln = this.add.rectangle(0, -bh / 2 + 8 + Math.random() * (bh - 16), 60 + Math.random() * 160, 2, 0xffffff, 0.18 + Math.random() * 0.2); band.scene.add.existing(ln); ln.setDepth(9600.5).setPosition(isHero ? -Wd * 0.3 : Wd * 1.3, Hd * 0.3 - bh / 2 + 8 + Math.random() * (bh - 16));
        this.tweens.add({ targets: ln, x: isHero ? Wd * 1.3 : -Wd * 0.3, duration: 500 + Math.random() * 400, delay: Math.random() * 300, onComplete: () => ln.destroy() }); }
      const edge = this.add.rectangle(Wd / 2, Hd * 0.3, Wd * 1.2, bh + 8, isHero ? 0xffc24a : 0xff4a2a, 0.9).setDepth(9599).setScale(1, 0);
      const por = Rig.attach(this.add.image(isHero ? -200 : Wd + 200, Hd * 0.3, img).setDepth(9601), img, { q: 16, k: 1.6 });
      por.setScale(Math.min(240 / por.height, Hd * 0.3 / por.height)); if (!isHero) por.setFlipX(false);
      const nm = this.add.text(Wd / 2 + (isHero ? 60 : -60), Hd * 0.3, e0.name, { fontFamily: 'Playfair Display SC, ' + FONT, fontSize: Math.min(44, Wd / 14) + 'px', fontStyle: 'bold', color: isHero ? '#ffe08a' : '#ffb09a', stroke: '#1a0802', strokeThickness: 8 })
        .setOrigin(0.5).setResolution(2).setDepth(9602).setAlpha(0).setScale(1.6);
      Snd.play('cutin', 0.8); if (!isHero) Snd.play('roar', 0.8);
      this.tweens.add({ targets: [band, edge], scaleY: 1, duration: 180, ease: 'Cubic.out' });
      this.tweens.add({ targets: por, x: isHero ? Wd * 0.22 : Wd * 0.78, duration: 380, ease: 'Back.out' });
      this.tweens.add({ targets: nm, alpha: 1, scale: 1, duration: 300, delay: 160, ease: 'Back.out' });
      this.time.delayedCall(950, () => {
        this.tweens.add({ targets: [band, edge, por, nm], alpha: 0, duration: 250, onComplete: () => [band, edge, por, nm].forEach(o => o.destroy()) });
        const apply = () => es.forEach(e => { if (e.to >= 0) this.hit(this.stackOf(tSide, e.to), e); });
        const foes = (tSide === 'A' ? this.res.A : this.res.B).filter(x => x.view && x.count > 0);
        if (e0.skill === 'shield') {
          Snd.play('shield', 0.8);
          for (const st of this.res.A.filter(x => x.view && x.count > 0)) {
            const v = st.view, ring = this.add.ellipse(v.c.x, v.c.y - v.h * 0.4, v.h * 1.6, v.h * 1.25).setStrokeStyle(5, 0xffd76a, 1).setFillStyle(0xffd76a, 0.14).setBlendMode('ADD').setDepth(7995).setScale(0.3);
            this.tweens.add({ targets: ring, scale: 1, duration: 400, ease: 'Back.out' });
            this.tweens.add({ targets: ring, alpha: 0.35, yoyo: true, repeat: 3, duration: 350, delay: 400, onComplete: () => this.tweens.add({ targets: ring, alpha: 0, duration: 400, onComplete: () => ring.destroy() }) });
          }
        } else if (e0.skill === 'volley') {
          Snd.play('arrow', 0.8); this.time.delayedCall(200, () => Snd.play('arrow', 0.7));
          for (const f of foes) for (let k = 0; k < 9; k++) {
            const tx = f.view.c.x + (Math.random() - 0.5) * f.view.h, ty = f.view.c.y - Math.random() * f.view.h * 0.6;
            const a = this.add.image(tx - 160, ty - Hd * 0.6, 'arrowP').setDepth(8000).setTint(0xd8f4ff).setRotation(Math.atan2(Hd * 0.6, 160));
            this.tweens.add({ targets: a, x: tx, y: ty, duration: 420, delay: k * 45 + Math.random() * 80, ease: 'Quad.in', onComplete: () => a.destroy() });
          }
          this.time.delayedCall(700, apply);
        } else {
          // thiên thạch / hơi thở lửa
          const breath = e0.skill === 'breath';
          Snd.play(breath ? 'breath' : 'meteor', 0.9);
          const src = breath ? this.res.B.find(x => x.id === 'dragon')?.view : null;
          foes.forEach((f, k) => {
            const tx = f.view.c.x, ty = f.view.c.y - f.view.h * 0.4;
            const sx = breath && src ? src.c.x - src.h * 0.35 : tx + 220, sy = breath && src ? src.c.y - src.h * 0.75 : -60;
            const ball = this.add.image(sx, sy, 'spark').setScale(breath ? 2.6 : 3.6).setTint(breath ? 0xff5a10 : 0xffa030).setBlendMode('ADD').setDepth(8000);
            const trail = this.add.particles(0, 0, 'spark', { follow: ball, lifespan: 500, scale: { start: 2.2, end: 0 }, tint: [0xffe080, 0xff6010, 0x802000], blendMode: 'ADD', frequency: 12 }).setDepth(7999);
            this.tweens.add({ targets: ball, x: tx, y: ty, duration: 520, delay: k * 110, ease: 'Quad.in', onComplete: () => {
              ball.destroy(); trail.stop(); this.time.delayedCall(500, () => trail.destroy());
              const ex = this.add.particles(tx, ty, 'spark', { lifespan: 800, speed: { min: 80, max: 340 }, scale: { start: 2.2, end: 0 }, tint: [0xffe080, 0xff6010, 0xff2a00], blendMode: 'ADD', emitting: false }).setDepth(8001);
              ex.explode(40); this.time.delayedCall(900, () => ex.destroy());
              this.cameras.main.shake(160, 0.01);
            } });
          });
          this.time.delayedCall(560 + foes.length * 110, apply);
        }
      });
    }
    stackOf(side, idx) { return (side === 'A' ? this.res.A : this.res.B)[idx]; }
    attackAnim(es) {
      if (this.done) return;
      const e0 = es.reduce((a, b) => (b.dmg > a.dmg ? b : a));
      const atk = this.stackOf(e0.side, e0.from), tSide = e0.side === 'A' ? 'B' : 'A';
      const av = atk.view, tg = this.stackOf(tSide, e0.to), tv = tg.view;
      const ax = av.c.x, ay = av.c.y - av.h * 0.45, tx = tv.c.x, ty = tv.c.y - tv.h * 0.45;
      const apply = () => es.forEach(e => this.hit(this.stackOf(tSide, e.to), e));
      av.sprites.forEach((sp, i) => this.time.delayedCall(i * 35, () => Rig.attack(sp, atk.boss ? 900 : 620)));
      if (atk.cls === 'archer') {
        Snd.play('arrow', 0.5);
        for (let k = 0; k < 6; k++) {
          const a = this.add.image(ax, ay, 'arrowP').setDepth(8000);
          const dx = tx + (Math.random() - 0.5) * 60, dy = ty + (Math.random() - 0.5) * 40, peak = Math.min(ay, dy) - 120;
          const st = { t: 0 };
          this.tweens.add({ targets: st, t: 1, duration: 520, delay: k * 40, onUpdate: () => {
            const t = st.t, x = ax + (dx - ax) * t, y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * peak + t * t * dy;
            const t2 = Math.min(1, t + 0.02), x2 = ax + (dx - ax) * t2, y2 = (1 - t2) * (1 - t2) * ay + 2 * (1 - t2) * t2 * peak + t2 * t2 * dy;
            a.setPosition(x, y).setRotation(Math.atan2(y2 - y, x2 - x));
          }, onComplete: () => a.destroy() });
        }
        this.time.delayedCall(560, apply);
      } else if (atk.aoe) {
        Snd.play(atk.id === 'dragon' ? 'roar' : 'magic', 0.6);
        const targets = es.map(e => this.stackOf(tSide, e.to).view);
        targets.forEach((v, k) => {
          const ball = this.add.image(ax, ay, 'spark').setScale(atk.boss ? 3 : 1.8).setTint(0xff8a20).setBlendMode('ADD').setDepth(8000);
          const trail = this.add.particles(0, 0, 'spark', { follow: ball, lifespan: 380, scale: { start: atk.boss ? 1.4 : 0.9, end: 0 }, tint: [0xffd060, 0xff5010], blendMode: 'ADD', frequency: 16 }).setDepth(7999);
          this.tweens.add({ targets: ball, x: v.c.x, y: v.c.y - v.h * 0.45, duration: 560, delay: k * 50, ease: 'Quad.in', onComplete: () => {
            ball.destroy(); trail.stop(); this.time.delayedCall(400, () => trail.destroy());
            const ex = this.add.particles(v.c.x, v.c.y - v.h * 0.4, 'spark', { lifespan: 600, speed: { min: 60, max: 220 }, scale: { start: 1.6, end: 0 }, tint: [0xffe080, 0xff6010, 0xff2a00], blendMode: 'ADD', emitting: false }).setDepth(8001);
            ex.explode(26); this.time.delayedCall(700, () => ex.destroy());
          } });
        });
        this.time.delayedCall(620, apply);
      } else {
        // cận chiến: lao lên rồi lùi về
        const dir = e0.side === 'A' ? 1 : -1, dist = Math.max(30, Math.abs(tx - ax) - av.h * 0.9);
        const dust = this.add.particles(av.c.x, av.c.y + 4, 'spark', { lifespan: 520, speedX: { min: -dir * 140, max: -dir * 40 }, speedY: { min: -60, max: -10 }, scale: { start: 1.1, end: 0 }, alpha: { start: 0.45, end: 0 }, tint: 0xb89a70, frequency: 30, quantity: 2 }).setDepth(av.c.depth - 1);
        this.time.delayedCall(300, () => { dust.stop(); this.time.delayedCall(600, () => dust.destroy()); });
        this.tweens.add({ targets: av.c, x: av.hx + dir * dist, duration: 260, ease: 'Quad.in', yoyo: true, hold: 120, onYoyo: () => {
          Snd.play(atk.boss ? 'hit' : 'sword', 0.55);
          const sp = this.add.particles(tx - dir * tv.h * 0.3, ty, 'spark', { lifespan: 300, speed: { min: 100, max: 300 }, scale: { start: 0.8, end: 0 }, tint: 0xfff2c0, blendMode: 'ADD', emitting: false }).setDepth(8001);
          sp.explode(14); this.time.delayedCall(400, () => sp.destroy());
          apply();
          if (atk.boss) this.cameras.main.shake(220, 0.008);
        } });
      }
    }
    hit(s, e) {
      const v = s.view; if (!v) return;
      const before = s.count;
      s.pool = Math.max(0, s.pool - e.dmg); s.count = Math.ceil(s.pool / s.hp - 1e-9);
      const killed = before - s.count;
      v.sprites.forEach(sp => { if (sp.visible) { Rig.hit(sp); sp.setTint(0xffa090); this.time.delayedCall(140, () => sp.baseTint ? sp.setTint(sp.baseTint) : sp.clearTint()); } });
      const fl = this.add.ellipse(v.c.x, v.c.y - v.h * 0.45, v.h * 0.7, v.h * 0.55, 0xffe0c0, 0.16).setBlendMode('ADD').setDepth(7990);
      this.tweens.add({ targets: fl, alpha: 0, scale: 1.3, duration: 220, onComplete: () => fl.destroy() });
      this.tweens.add({ targets: v.c, x: v.c.x + (v.side === 'A' ? -8 : 8), duration: 60, yoyo: true });
      if (killed > 0 || s.boss) {
        const txt = s.boss ? `−${fmt(e.dmg)}` : `−${fmt(killed)}`;
        const big = !s.boss && killed >= Math.max(8, s.start * 0.12);
        const t = this.add.text(v.c.x + (Math.random() - 0.5) * 50, v.c.y - v.h - 10, txt, { fontFamily: FONT, fontSize: (e.counter ? 30 : big ? 28 : 22) + 'px', fontStyle: 'bold', color: e.counter ? '#ffd24a' : big ? '#ff9a3a' : '#ff6a4a', stroke: '#1a0505', strokeThickness: 6 }).setOrigin(0.5).setResolution(2).setDepth(9000).setScale(e.counter || big ? 1.6 : 1);
        this.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'Back.out' });
        this.tweens.add({ targets: t, y: t.y - 56, alpha: 0, duration: 1150, delay: 200, ease: 'Cubic.out', onComplete: () => t.destroy() });
        if (e.counter) { const tag = this.add.text(t.x, t.y + 24, 'KHẮC CHẾ!', { fontFamily: FONT, fontSize: '13px', fontStyle: 'bold', color: '#fff2c0', backgroundColor: '#8a5a10', padding: { x: 5, y: 1 } }).setOrigin(0.5).setResolution(2).setDepth(9001);
          this.tweens.add({ targets: tag, y: tag.y - 40, alpha: 0, duration: 1000, delay: 250, onComplete: () => tag.destroy() }); }
      }
      if (Math.random() < 0.5) Snd.play('hit', 0.35);
      this.updStack(s); UI.vsUpdate(this.res);
      if (!this._final && (this.res.A.every(x => x.count <= 0) || this.res.B.every(x => x.count <= 0))) {
        this._final = true;
        const cam = this.cameras.main, sp = this.speed;
        this.time.timeScale = 0.3; this.tweens.timeScale = 0.3; this._slowUntil = performance.now() + 900;
        // một bên đã bị diệt: kết thúc sau ~1,8 giây thật, không chờ hết hàng hoạt ảnh còn lại
        this._endAt = performance.now() + 1800;
        cam.zoomTo(1.08 * GFX.R, 250); cam.flash(180, 255, 220, 160);
        Snd.play('hit', 0.9);
        const rep = this.rep;
      }
    }
    finish(skip) {
      if (this.done) return; this.done = true;
      this.time.timeScale = 1; this.tweens.timeScale = 1;
      // đồng bộ trạng thái cuối
      const r = this.res;
      if (skip) {
        const fin = Combat.battle(D, { army: this.rep.army, heroId: this.rep.hero, heroLevel: this.rep.heroLv, enemyArmy: this.rep.enemy, enemyMult: this.rep.mult, research: this.rep.research, extraBuffs: this.rep.extra, defend: this.rep.defend });
        r.A.forEach((s, i) => { s.count = fin.A[i].count; s.pool = fin.A[i].pool; this.updStack(s); });
        r.B.forEach((s, i) => { s.count = fin.B[i].count; s.pool = fin.B[i].pool; this.updStack(s); });
      }
      UI.vsUpdate(r);
      const win = this.rep.win, Wd = this.VW, Hd = this.VH;
      const t = this.add.text(Wd / 2, Hd * 0.36, win ? 'CHIẾN THẮNG' : 'THẤT BẠI', { fontFamily: 'Playfair Display SC, serif', fontSize: Math.min(76, Wd / 9) + 'px', fontStyle: 'bold', color: win ? '#ffd98a' : '#ff8b72', stroke: '#2a0a04', strokeThickness: 10 })
        .setOrigin(0.5).setResolution(2).setDepth(9500).setScale(0.3).setAlpha(0);
      this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 500, ease: 'Back.out' });
      if (win) {
        const rain = this.add.particles(0, -20, 'spark', { x: { min: 0, max: Wd }, lifespan: 2200, speedY: { min: 180, max: 360 }, speedX: { min: -30, max: 30 }, scale: { start: 0.9, end: 0.5 }, tint: [0xffd34a, 0xffe9a0, 0xffb020], frequency: 18, quantity: 2 }).setDepth(9300);
        this.time.delayedCall(1300, () => rain.stop());
      }
      if (win) { const e = this.add.particles(Wd / 2, Hd * 0.36, 'spark', { lifespan: 1600, speed: { min: 150, max: 420 }, scale: { start: 1.3, end: 0 }, tint: [0xffe08a, 0xffa030, 0xffffff], blendMode: 'ADD', emitting: false }).setDepth(9400); e.explode(90); }
      this._resT = t; this._resultAt = performance.now() + (skip ? 700 : 1300);
    }
    showResult() {
      if (this._resShown === this.rep && UI.isOpen()) return; this._resShown = this.rep;
      if (this._resT) this.tweens.add({ targets: this._resT, alpha: 0, duration: 250 });
      try { UI.battleResult(this.rep, () => Scenes.afterBattle(this.rep, this.back)); }
      catch (e) { console.error('battleResult', e); Scenes.afterBattle(this.rep, this.back); }   // không bao giờ kẹt lại trong cảnh trận
    }
  }

  window.SceneKit = { label, clickable, logicCam, FONT };
  // ---------- điều phối cảnh ----------
  const Scenes = window.Scenes = {
    game: null, city: null, world: null, cur: null, pending: [],
    create(onBoot) {
      this._onBoot = onBoot;
      this.game = new Phaser.Game({
        type: Phaser.AUTO, parent: 'game', backgroundColor: '#0b0907',
        scale: { mode: Phaser.Scale.NONE, width: Math.round(window.innerWidth * GFX.R), height: Math.round(window.innerHeight * GFX.R), zoom: 1 / GFX.R },
        render: { antialias: true, roundPixels: false, mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
        input: { activePointers: 3 },
        scene: [Boot, City, World, Battle].concat(window.ExtraScenes || []),
      });
      const fit = () => this.game.scale.resize(Math.round(window.innerWidth * GFX.R), Math.round(window.innerHeight * GFX.R));
      window.addEventListener('resize', fit); window.addEventListener('orientationchange', () => setTimeout(fit, 250));
    },
    booted() { this._onBoot && this._onBoot(); },
    go(name, data) {
      if (Late.left(name)) return Late.want(name, () => this.go(name, data));
      const g = this.game;
      g.scene.getScenes(true).forEach(s => { if (s.scene.key !== name) g.scene.stop(s.scene.key); });
      g.scene.start(name, data);
    },
    playBattle(rep, back) {
      if (UI.isOpen()) UI.close();
      rep.seen = true;
      this.go('Battle', { rep, back: back || this.cur || 'City' });
    },
    afterBattle(rep, back) {
      if (this.pending.length) { const n = this.pending.shift(); return this.playBattle(n, back); }
      this.go(back === 'Battle' ? 'City' : back);
      if (rep.win && rep.kind === 'hold' && D.strongholds.find(h => h.id === rep.tid)?.final && !G.s.endShown) { G.s.endShown = 1; setTimeout(() => UI.victoryEnd(), 400); }
    },
    onBattleEvent(rep, offline) {
      if (offline) return;
      if (this.cur === 'Battle' || this.cur === 'Hunt' || this._clash) { this.pending.push(rep); return; }
      const back = this.cur || 'City';
      this._clash = true;
      const go = () => { this._clash = false; if (this.cur === 'Battle' || this.cur === 'Hunt') { this.pending.push(rep); return; } this.playBattle(rep, back); };
      if (this.cur === 'World' && this.world && rep.kind !== 'raid') this.world.clashFx(rep, go);
      else { UI.clashBanner(rep); setTimeout(go, 1300); }
    },
    onPanelClose() { },
  };
})();
