// Chạy thử APK trên máy Android ảo (CI): cài, tắt mạng, mở game, chơi một trận săn, bấm Back, tắt/mở lại xem còn bản lưu.
import { execSync } from 'node:child_process';
const ID = 'com.nvphuoc.embercrown', sh = c => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).trim(), wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ck = (n, ok, i = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (i !== '' ? ' — ' + i : '')); if (!ok) bad++; };
let ws, id = 0, wait4 = {};
async function attach() {
  for (let k = 0; k < 60; k++) {
    try {
      const pid = sh(`adb shell pidof ${ID}`); sh(`adb forward tcp:9333 localabstract:webview_devtools_remote_${pid}`);
      const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page');
      if (t) { ws = new WebSocket(`ws://127.0.0.1:9333/devtools/page/${t.id}`); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); ws.onmessage = m => { const d = JSON.parse(m.data); if (wait4[d.id]) { wait4[d.id](d); delete wait4[d.id]; } }; return; }
    } catch (e) { }
    await wait(2000);
  }
  throw new Error('Không nối được WebView');
}
const ev = x => new Promise((r, j) => { const n = ++id; wait4[n] = d => d.result?.exceptionDetails ? j(new Error(d.result.exceptionDetails.exception?.description || 'lỗi JS')) : r(d.result?.result?.value); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression: x, returnByValue: true, awaitPromise: true } })); });
const until = async (x, s = 90) => { for (let k = 0; k < s; k++) { try { if (await ev(x)) return true; } catch (e) { } await wait(1000); } return false; };
const start = () => sh(`adb shell am start -W -n ${ID}/.MainActivity`);
sh(`adb install -r ${process.argv[2]}`); try { sh('adb shell svc wifi disable'); sh('adb shell svc data disable'); } catch (e) { }
sh('adb logcat -c'); start(); await attach();
ck('A-01 mở tới màn tiêu đề khi không có mạng', await until("!!document.querySelector('#title:not(.hidden)')", 150));
console.log('WebView', await ev('navigator.userAgent'), '| canvas', await ev("[Scenes.game.canvas.width,Scenes.game.canvas.height,GFX.R,Scenes.game.renderer.type].join()"));
ck('A-02 cầu nối native hoạt động, ẩn phần nạp', await ev('EC_NATIVE.on===true && EC_STORE===true'));
ck('A-03 phông tiếng Việt đóng gói sẵn', await ev("document.fonts.load('700 20px \"Be Vietnam Pro\"','Ệ').then(f=>f.length>0)"));
await ev("document.querySelector('#btn-start').click()"); ck('A-04 vào thành', await until("Scenes.cur==='City'", 30));
await ev("(()=>{const s=G.s;s.quest=8;s.b.castle=10;s.b.barracks=10;s.heroes={aldric:{lv:8,xp:0,eq:{}}};Object.assign(s.troops,{infantry2:900,archer2:900,cavalry2:900,mage2:900});s.huntTut=1;G.tick();Scenes.go('World')})()");
ck('A-05 bản đồ + 9 quái thú', await until("Scenes.cur==='World' && G.hs().beasts.length===9", 30));
await wait(3000); const inset = await ev("(()=>{const v=getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top').trim();return [v,Math.round(document.querySelector('#hud').firstElementChild.getBoundingClientRect().top),parseFloat(v)||0]})()"); const fps = await ev("new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t>4000?r(Math.round(n/4)):requestAnimationFrame(f)};f()})"); console.log('FPS bản đồ (GPU phần mềm của máy ảo):', fps);
await ev("(()=>{const b=G.spawnBeast('frost',1),r=G.march(G.target('beast',b.id),{infantry2:200,archer2:200,cavalry2:200,mage2:200},'aldric');G.warp+=r.m.arrive-G.now()+50;G.tick();UI.startFight(r.m)})()");
ck('A-06 vào trận săn', await until("Scenes.cur==='Hunt' && !!document.querySelector('.hs')", 30)); await wait(4000);
await ev("document.querySelector('#hx-k').click()"); ck('A-07 kết quả trận', await until("!!document.querySelector('.grade')", 15), await ev("(document.querySelector('.grade')||{}).textContent"));
await ev("document.querySelector('#hr-ok').click()"); await until("Scenes.cur==='World'", 15);
sh('adb shell input keyevent 4'); ck('A-08 nút Back: bản đồ → thành', await until("Scenes.cur==='City'", 10));
const beasts = await ev('G.s.stats.beasts'); sh('adb shell input keyevent 3'); await wait(4000); sh(`adb shell am force-stop ${ID}`); start(); await attach();
ck('A-09 tắt app mở lại còn bản lưu', await until("!!document.querySelector('#title:not(.hidden)')", 120) && await ev('G.s.stats.beasts') === beasts, beasts);
const log = sh('adb logcat -d'); ck('A-10 không sập', !/FATAL EXCEPTION[\s\S]{0,400}embercrown|Fatal signal[\s\S]{0,200}embercrown/.test(log)); const js = log.split('\n').filter(l => /Capacitor\/Console.*(Uncaught|TypeError)/.test(l) && !/injecting safe area CSS/.test(l))   // Capacitor tự chèn lại khi trang sẵn sàng, kiểm ở A-12
; ck('A-11 không lỗi JS', !js.length, js.slice(0, 3).join(' | '));
ck('A-12 tai thỏ: thanh trên nằm dưới vùng an toàn', inset[0] !== '' && inset[1] >= inset[2], inset.join(' / ')); console.log('RAM:', sh(`adb shell dumpsys meminfo ${ID} | grep -m1 "TOTAL PSS" || true`)); console.log(bad ? `KẾT: ${bad} LỖI` : 'KẾT: ĐẠT'); process.exit(bad ? 1 : 0);
