// Cầu nối tính năng máy cho bản app Android/iOS (gói bằng esbuild → www/native.js).
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';

window.EC_STORE = true;                       // bản phát hành cửa hàng: ẩn phần nạp mô phỏng
const on = Capacitor.isNativePlatform(), P = 'ec:', safe = f => { try { const r = f(); if (r && r.catch) r.catch(() => {}); } catch (e) {} };
const ours = k => k.startsWith('ember') || k.startsWith('ec_');

// localStorage trong WebView có thể bị hệ điều hành dọn: giữ một bản sao ở bộ nhớ của app
async function restore() {
  if (!on) return;
  const { keys } = await Preferences.keys();
  for (const k of keys) if (k.startsWith(P)) { const n = k.slice(P.length); if (localStorage.getItem(n) == null) { const { value } = await Preferences.get({ key: k }); if (value != null) localStorage.setItem(n, value); } }
}
const seen = {};
async function mirror() {
  if (!on) return; const live = new Set();
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!ours(k)) continue; live.add(P + k); const v = localStorage.getItem(k); if (seen[k] !== v) { seen[k] = v; await Preferences.set({ key: P + k, value: v }); } }
  const { keys } = await Preferences.keys(); for (const k of keys) if (k.startsWith(P) && !live.has(k)) await Preferences.remove({ key: k });
}

// nhắc khi việc xong (chỉ hẹn lúc rời app, chỉ sau khi người chơi đồng ý trong Tùy chọn)
async function schedule() {
  if (!on || !window.G || !G.s) return;
  const pend = await LocalNotifications.getPending(); if (pend.notifications.length) await LocalNotifications.cancel(pend);
  if (!G.s.notify) return; const s = G.s, t = Date.now(), out = [], add = (at, title, body) => { if (at > t + 60000) out.push({ id: out.length + 1, title, body, schedule: { at: new Date(at), allowWhileIdle: true } }); };
  s.marches.filter(m => m.kind === 'mine' && m.plan).forEach(m => add(m.gatherEnd, 'Đại mỏ đào xong!', `${m.name}: đoàn xe đang chở hàng về thành.`));
  const D = G.D; s.queue.forEach(q => add(q.end, 'Xây xong!', `${D.buildings[q.id].name} đã lên cấp ${q.to}.`));
  if (s.train) add(s.train.end, 'Quân đã sẵn sàng', `${s.train.n} ${D.troops[s.train.id].name} chờ lệnh xuất chinh.`);
  if (s.rq) add(s.rq.end, 'Nghiên cứu xong', D.research[s.rq.id].name);
  if (G.huntOpen()) { const mx = G.stamMax(), v = G.stam(); if (v < mx) add(t + (mx - v) * D.hunt.stam.regenSec * 1000, 'Thể lực đã đầy', 'Quái thú đang lảng vảng quanh Emberhold.'); }
  if (G.expOpen && G.expOpen() && G.expHours() < G.expCap()) add(t + (G.expCap() - G.expHours()) * 36e5, 'Rương viễn chinh đã đầy', 'Vào nhận chiến lợi phẩm để đội tiếp tục lên đường.');
  const h = G.liveOn && G.liveOn() && G.holInfo(); if (h) add(h.end - 5 * 36e5, `${h.h.name} sắp khép lại`, `Còn ${h.v.cur} ${h.h.tokName} chưa đổi quà.`);
  // giờ yên tĩnh 22:00–07:30: dời sang sáng hôm sau
  out.forEach(n => { const d = n.schedule.at, m = d.getHours() * 60 + d.getMinutes(); if (m >= 1320 || m < 450) { if (m >= 1320) d.setDate(d.getDate() + 1); d.setHours(7, 30 + n.id, 0, 0); } });
  if (out.length) await LocalNotifications.schedule({ notifications: out.sort((a, b) => a.schedule.at - b.schedule.at).slice(0, 5) });
}

window.EC_NATIVE = {
  on, ready: restore().catch(() => {}), mirror,
  async askNotify() { const r = await LocalNotifications.requestPermissions(); return r.display === 'granted'; },
  buzz(k) { if (!on) return; safe(() => k === 'heavy' ? Haptics.impact({ style: ImpactStyle.Heavy }) : k === 'win' ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: ImpactStyle.Light })); },
  booted() { if (!on) return; safe(() => SplashScreen.hide({ fadeOutDuration: 300 })); safe(() => StatusBar.hide()); },
};
if (on) {
  document.documentElement.classList.add('native');
  // nút Back của Android: đóng bảng → về thành → hỏi lại rồi mới thoát
  let last = 0;
  App.addListener('backButton', () => {
    const rv = document.querySelector('#reveal'); if (rv) return rv.click();
    if (window.UI && UI.isOpen && UI.isOpen()) return UI.close();
    if (window.UI && UI.mode === 'battle') return;
    if (window.UI && UI.mode === 'world') return Scenes.go('City');
    if (Date.now() - last < 2000) { window.G && G.save(); return App.exitApp(); }
    last = Date.now(); window.UI && UI.toast && UI.toast('Nhấn Back lần nữa để thoát');
  });
  App.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) { if (window.G && G.s) G.save(); safe(mirror); safe(schedule); if (window.Snd && Snd.game) Snd.game.sound.pauseAll(); }
    else if (window.Snd && Snd.game) { Snd.game.sound.resumeAll(); window.G && G.tick(); }
  });
  setInterval(() => safe(mirror), 30000);
}
