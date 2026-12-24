// Ember Crown — tài khoản cục bộ (v2.3): đăng ký / đăng nhập / đăng xuất.
// Game là trang tĩnh: tài khoản và bản lưu nằm trong trình duyệt này; mật khẩu chỉ lưu dạng băm SHA-256 + muối.
(function () {
  const KEY = 'ember-accounts', SES = 'ember-session', LEGACY = 'ember-crown-save-v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const store = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { } };
  const hex = b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  async function hash(pw, salt) {
    if (window.crypto && crypto.subtle) return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw)));
    let h = 0; for (const c of salt + pw) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h;   // dự phòng khi không có WebCrypto
  }
  const norm = u => (u || '').trim().toLowerCase();
  window.Acct = {
    current() { try { return localStorage.getItem(SES) || null; } catch (e) { return null; } },
    display() { const u = this.current(), a = load()[u]; return a ? a.name : null; },
    list() { return Object.values(load()).map(a => a.name); },
    async register(user, pw, pw2) {
      const u = norm(user); if (!/^[a-z0-9_.]{3,20}$/.test(u)) return 'Tên đăng nhập 3–20 ký tự: chữ, số, _ hoặc .';
      if ((pw || '').length < 6) return 'Mật khẩu tối thiểu 6 ký tự'; if (pw !== pw2) return 'Mật khẩu nhập lại không khớp';
      const a = load(); if (a[u]) return 'Tên đăng nhập đã tồn tại';
      const salt = hex(crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(12)) : [Date.now()]);
      const first = !Object.keys(a).length;
      a[u] = { name: user.trim(), salt, hash: await hash(pw, salt), created: Date.now() }; store(a);
      // tài khoản đầu tiên nhận lại tiến trình đang chơi (bản lưu khách cũ)
      try { const old = localStorage.getItem(LEGACY); if (first && old && !localStorage.getItem(LEGACY + ':' + u)) localStorage.setItem(LEGACY + ':' + u, old); } catch (e) { }
      localStorage.setItem(SES, u); return null;
    },
    async login(user, pw) {
      const u = norm(user), a = load()[u]; if (!a) return 'Không tìm thấy tài khoản';
      if (await hash(pw, a.salt) !== a.hash) return 'Sai mật khẩu';
      localStorage.setItem(SES, u); return null;
    },
    // xóa hẳn tài khoản + bản lưu của nó (yêu cầu của App Store và Google Play)
    remove() { const u = this.current(); if (!u) return; const a = load(); delete a[u]; store(a); try { localStorage.removeItem(SES); localStorage.removeItem(LEGACY + ':' + u); localStorage.removeItem(LEGACY + ':' + u + ':bak'); } catch (e) { } window.G && (G.save = () => { }); },
    logout() { try { window.G && G.save(); localStorage.removeItem(SES); } catch (e) { } },
  };
})();
