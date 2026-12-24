"""QA Săn Quái Thú: đi hết vòng chơi qua giao diện thật. python3 tools/qa_hunt.py [desktop|mobile]"""
import asyncio, os, sys, subprocess, json
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); V = sys.argv[1] if len(sys.argv) > 1 else 'desktop'; mob = V != 'desktop'
os.makedirs(ROOT + '/qa', exist_ok=True); PORT = 8781 if mob else 8780
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
R, E = [], []
def ck(n, ok, i=''): R.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + n + (f' — {i}' if i != '' else ''), flush=True)
SET = """(()=>{const s=G.s;s.quest=8;s.b.castle=%d;for(const b in s.b)if(b!='castle')s.b[b]=Math.max(s.b[b],6);s.b.barracks=10;s.heroes={aldric:{lv:8,xp:0,eq:{}},sylra:{lv:6,xp:0,eq:{}}};Object.assign(s.troops,{infantry2:900,archer2:900,cavalry2:900,mage2:900});s.stats.campMax=6;s.huntTut=1;s.gems=500;s.raid=null;G.tick();G.emit('world');return G.huntOpen()})()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        c = await b.new_context(viewport={'width': 390, 'height': 844} if mob else {'width': 1280, 'height': 760}, device_scale_factor=2 if mob else 1, is_mobile=mob, has_touch=mob); g = await c.new_page(); await g.add_init_script('window.EC_QA=1')
        g.on('console', lambda m: E.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None); g.on('pageerror', lambda e: E.append('PAGE ' + str(e)))
        await g.route('**/cdn.jsdelivr.net/**', lambda r: r.fulfill(path=ROOT + '/tools/node/node_modules/phaser/dist/phaser.min.js') if 'phaser' in r.request.url else r.fulfill(body='', content_type='text/css'))
        ev, W = g.evaluate, g.wait_for_timeout; shot = lambda n: g.screenshot(path=f'{ROOT}/qa/h{V[0]}_{n}.png'); sc = "Scenes.game.scene.getScene('Hunt')"
        async def cl(s): await g.wait_for_selector(s, state='visible', timeout=8000); await g.evaluate("s=>document.querySelector(s).click()", s); await W(350)
        await g.goto(f'http://127.0.0.1:{PORT}/index.html'); await g.wait_for_selector('#title:not(.hidden)', timeout=60000); await ev("document.querySelector('#btn-start').click()"); await W(1200)
        ck('H-01 khoá trước Lâu Đài cấp 3', not await ev(SET % 2) and not await ev("G.hs().beasts.length"))
        ck('H-02 mở ở cấp 10, bản đồ có 9 quái thú', await ev(SET % 10) and await ev("G.hs().beasts.length") == 9)
        await ev("Scenes.go('World')"); await W(2500); await shot('1_world'); ck('H-03 nút Săn quái hiện trên bản đồ', await ev("!!document.querySelector('#huntbtn')"))
        await ev("G.hs().lv=2;G.hs().beasts=[];G.tick()"); ck('H-04 không săn được quá cấp cho phép', 'cấp 4 trước' in (await ev("(()=>{const b=G.spawnBeast('golem',5);return G.huntCheck(G.target('beast',b.id))})()") or ''))
        ck('H-28 lần đầu mở khóa: nút săn nhấp nháy, xem rồi thì thôi', await ev("document.querySelector('#huntbtn').classList.contains('new')")); await cl('#huntbtn'); await W(300); ck('H-28b hết nhấp nháy sau khi mở', await ev("(UI.refresh(),!document.querySelector('#huntbtn').classList.contains('new'))")); await shot('2_panel'); await cl('[data-sp="frost"]'); await cl('#h-find'); await W(1900); await shot('3_target')
        ck('H-05 kính lúp tìm đúng loài + cấp', await ev("(()=>{const t=document.querySelector('.hbt h3');return t&&t.textContent})()") == 'Băng Khổng Lồ' and await ev("document.querySelector('.hbt-lv').textContent") == '3')
        s0 = await ev('G.stam()'); await cl('#btn-act'); await cl('#btn-suggest'); await W(500); await shot('4_march'); v = await ev("(document.querySelector('#pv')||{}).textContent"); await cl('#btn-go')
        ck('H-06 xuất quân trừ 10 thể lực, có dự báo', s0 - await ev('G.stam()') == 10 and len(v or '') > 2, v)
        await ev("(()=>{const m=G.s.marches[0];G.warp+=m.arrive-G.now()+50;G.tick()})()"); await W(500); await shot('5_engage')
        ck('H-07 tới nơi: hiện băng Chạm trán', await ev("G.s.marches[0].phase==='engage' && !!document.querySelector('#engage')"))
        await cl('#eg-go'); await W(1600); ck('H-08 vào cảnh trận', await ev("Scenes.cur") == 'Hunt'); await ev(f"(()=>{{const s={sc}.sim;s.bMax=s.b=1e9;s.hpMax=s.hp=1e9}})()")
        r = await ev(f"(()=>{{const c={sc},s=c.sim;s.cast={{kind:'smash',t:1.2,dur:1.5,name:'x'}};s.cd.infantry=0;c.use('infantry');for(let i=0;i<10;i++)s.step(0.05);return s.stat.perfect}})()"); ck('H-09 bấm khiên đúng lúc → đỡ chuẩn', r == 1); await W(250); await shot('6_perfect')
        r = await ev(f"(()=>{{const c={sc},s=c.sim;s.broken=0;s.cast={{kind:'cast',t:.5,dur:2.3,name:'x'}};s.cd.cavalry=0;c.use('cavalry');return [s.stat.interrupts,s.cast]}})()"); ck('H-10 Kỵ Binh phá chiêu niệm', r == [1, None], r); await W(400)
        await ev(f"{sc}.sim.broken=0;{sc}.sim.poise=1;{sc}.sim.hurtPoise(9)"); await W(500); await shot('7_break'); p0 = await ev(f"(()=>{{const c={sc},k=Object.keys(c.weakObj)[0],o=c.weakObj[k];return o?[o.x,o.y]:null}})()")
        if p0: await (g.touchscreen.tap(*p0) if mob else g.mouse.click(*p0)); await W(300)
        ck('H-11 vỡ thế, chạm điểm yếu ăn sát thương (trận còn đang diễn ra)', p0 and await ev(f"!{sc}.sim.over && {sc}.sim.stat.taps") == 1, p0)
        await ev(f"{sc}.sim.b=1"); await W(2800); await shot('8_result'); ck('H-12 hạ gục, bảng kết quả + hạng', await ev("(document.querySelector('.grade')||{}).textContent") in ('S', 'A', 'B'))
        ck('H-13 thưởng hạ lần đầu + Dấu Ấn vào chỉ số', await ev("G.hs().lv===3 && G.sealRank('frost')>=1 && G.battleBuffs(null).some(b=>b.src==='seal')"))
        await cl('#hr-n'); await W(1200); ck('H-14 Săn tiếp không về thành, tốn 8 thể lực', await ev("G.s.marches[0].phase==='go' && !!G.s.marches[0].from") and s0 - await ev('G.stam()') == 18, s0 - await ev('G.stam()'))
        await ev("(()=>{const m=G.s.marches[0];G.warp+=m.arrive-G.now()+50;G.tick()})()"); await W(400); await cl('#eg-auto'); await W(500); ck('H-15 Tự đánh cho kết quả ngay', await ev("!!document.querySelector('.grade')")); f0 = await ev('G.s.res.food'); await cl('#hr-ok')
        await ev("G.warp+=600000;G.tick()"); await W(400); ck('H-16 quân về thành mang theo thưởng', await ev('G.s.marches.length') == 0 and await ev('G.s.res.food') > f0)
        await ev("G.addStam(60);UI.openTarget('lair','0')"); await W(400); await shot('9_lair'); await cl('#btn-act'); await cl('#btn-suggest'); await cl('#btn-go'); await W(500); ck('H-17 hang ổ: hội quân 3 đồng minh (máy)', await ev("G.s.marches[0].phase==='rally' && G.s.marches[0].allies.length===3"))
        await ev("UI.openMarchMenu(G.s.marches[0].id)"); await W(400); await shot('10_rally'); await ev("UI.close();G.warp+=41000;G.tick();G.warp+=G.s.marches[0].arrive-G.now()+50;G.tick()"); await W(400); await cl('#eg-go'); await W(1500); await shot('11_lairfight'); await cl('#hx-k'); await W(900); await shot('12_lairresult')
        ck('H-18 nút Bỏ qua chốt trận, không kẹt', await ev("!G._fight && !!document.querySelector('.grade')")); await cl('#hr-ok'); await W(900); ck('H-19 về lại bản đồ', await ev("Scenes.cur") == 'World'); await ev("G.warp+=900000;G.tick()"); await W(300)
        r = await ev("(()=>{G.s.world.camps.push({id:'q1',x:1000,y:1500,level:1},{id:'q2',x:1200,y:1600,level:1},{id:'q3',x:1300,y:1400,level:1});const a={infantry2:200,archer2:200};const r=G.march(G.target('camp','q1'),a,'aldric',{chain:3});for(let i=0;i<12;i++){const m=G.s.marches[0];if(!m)break;if(m.phase!=='go')break;G.warp+=m.arrive-G.now()+20;G.tick(true)}return [G.s.marches[0]&&G.s.marches[0].chainN,G.s.reports.slice(0,3).map(x=>x.kind+x.win).join()]})()"); ck('H-20 liên hoàn 3 trại', r[0] == 3 and r[1] == 'camptrue,camptrue,camptrue', r)
        r = await ev("(()=>{G.warp+=900000;G.tick(true);const h=G.hs(),b=G.spawnBeast('hydra',2);G.addStam(50);G.march(G.target('beast',b.id),{infantry2:150,archer2:150,mage2:150},'sylra');const n=G.s.stats.beasts;G.warp+=7200000;G.tick(true);G.tick(true);return [G.s.stats.beasts-n,G.s.marches.length,G.s.reports[0].hunt]})()"); ck('H-21 đi vắng: phó tướng tự đánh, quân về đủ', r[0] == 1 and r[1] <= 1 and r[2], r)
        await ev("UI.close&&UI.close();UI.openReports('rep')"); await W(400); ck('H-22 báo cáo có trận săn', await ev("document.querySelectorAll('.rep').length>=4")); await ev("UI.close();UI.openHunt('book')"); await W(400); await shot('13_book')
        r = await ev("(()=>{G.hs().seals.golem=0;G.hs().pet=null;const a=G.setPet('golem');G.hs().seals.golem=4;const b=G.setPet('golem');return [a,b,G.hs().pet,G.battleBuffs(null).some(x=>x.src==='pet')]})()"); ck('H-25 thuần hóa cần đủ bậc Dấu Ấn, cho +công', r == [False, True, 'golem', True], r)
        await ev("UI.close();G.warp+=900000;G.tick(true);G.addStam(60);const q_=G.spawnBeast('griffin',3);UI.openMarch('beast',q_.id);void 0"); await cl('#btn-suggest'); n0 = await ev("document.querySelector('#tot').textContent"); await cl('[data-fm="0"]'); await cl('#btn-clear'); await cl('[data-fm="0"]'); await W(300); await shot('14_forms'); ck('H-26 lưu và dùng lại đội hình', await ev("document.querySelector('#tot').textContent") == n0 and not n0.startswith('0/'), n0)
        await cl('#btn-go'); await W(300); await ev("(()=>{const m=G.s.marches[0];G.warp+=(m.arrive-G.now())/2;G.tick();Scenes.world&&Scenes.world.cameras.main.centerOn(...G.marchPos(m))})()"); await W(700); await shot('15_petmarch'); await ev("(()=>{const m=G.s.marches[0];G.warp+=m.arrive-G.now()+50;G.tick();UI.startFight(m)})()"); await W(1400); await ev(f"(()=>{{const s={sc}.sim;s.bMax=s.b=1e9;s.hpMax=s.hp=1e9;s.petCd=.1}})()"); await W(420); await shot('16_petfight'); ck('H-27 thú đồng hành ra đòn trong trận', await ev(f"!!{sc}.pet && {sc}.sim.petCd>10")); await cl('#hx-f'); await W(900); await ev("UI.close()")
        tot = await ev("Object.values(G.s.troops).every(v=>v>=0&&Number.isFinite(v)) && Object.values(G.s.res).every(Number.isFinite)"); ck('H-23 không có số âm/NaN', tot); ck('H-24 không lỗi console', not E, E[:4])
        await b.close()
try: asyncio.run(main())
finally: srv.kill()
print(f'KẾT {sum(R)}/{len(R)}')
