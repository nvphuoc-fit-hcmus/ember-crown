"""QA: chơi thử tự động qua giao diện thật (Playwright + Chrome), chụp màn hình, thu lỗi console."""
import asyncio, json, os, sys, threading, http.server, socketserver, functools, time
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SHOT = os.path.join(ROOT, 'qa'); os.makedirs(SHOT, exist_ok=True)
PHASER = os.path.join(ROOT, 'tools', 'node', 'node_modules', 'phaser', 'dist', 'phaser.min.js')
PORT = 8765
VIEW = sys.argv[1] if len(sys.argv) > 1 else 'desktop'

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve():
    h = functools.partial(Q, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(('127.0.0.1', PORT), h) as s: s.serve_forever()
threading.Thread(target=serve, daemon=True).start()

errors, logs = [], []
results = []
def check(name, ok, info=''):
    results.append((name, bool(ok), info)); print(('PASS ' if ok else 'FAIL ') + name + (f' — {info}' if info else ''))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True,
                                    args=['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        vp = {'width': 1280, 'height': 760} if VIEW == 'desktop' else {'width': 390, 'height': 844}
        ctx = await b.new_context(viewport=vp, device_scale_factor=1, is_mobile=VIEW != 'desktop', has_touch=VIEW != 'desktop')
        page = await ctx.new_page()
        page.on('console', lambda m: (errors if m.type == 'error' else logs).append(m.text))
        page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
        async def cdn(route):
            u = route.request.url
            if 'phaser' in u: await route.fulfill(path=PHASER, content_type='application/javascript')
            else: await route.fulfill(body='', content_type='text/css')
        await page.route('https://cdn.jsdelivr.net/**', cdn)
        pre = VIEW[0]
        shot = lambda n: page.screenshot(path=os.path.join(SHOT, f'{pre}_{n}.png'))
        ev = page.evaluate
        async def warp(sec): await ev(f'__game.warp({sec})'); await page.wait_for_timeout(350)
        async def click_sel(sel):
            await page.wait_for_selector(sel, state='visible', timeout=5000); await page.click(sel); await page.wait_for_timeout(250)
        async def click_plot(bid):
            r = await ev(f"Scenes.city.screenRectOf('{bid}')")
            # căn camera về công trình trước
            await ev(f"(()=>{{const s=Scenes.city, sl=s.slots['{bid}']; s.cameras.main.centerOn(sl.c.x, sl.c.y-40);}})()")
            await page.wait_for_timeout(200)
            r = await ev(f"Scenes.city.screenRectOf('{bid}')")
            await page.mouse.click(r['x'] + r['w'] / 2, r['y'] + r['h'] * 0.6); await page.wait_for_timeout(300)
        async def claim():
            await click_sel('#btn-claim')

        t0 = time.time()
        await page.goto(f'http://127.0.0.1:{PORT}/index.html')
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_selector('#title:not(.hidden)', timeout=30000)
        check('DoD-01 màn tiêu đề hiện', True, f'{time.time() - t0:.1f}s')
        await page.wait_for_timeout(400); await shot('01_title')
        await click_sel('#btn-start'); await page.wait_for_timeout(1200)
        await shot('02_city')
        check('Tutorial hiện ở bước đầu', await ev("!document.querySelector('#tut').classList.contains('hidden')"))

        # Q1 nâng Nông Trại
        await click_plot('farm'); await shot('03_farm_panel')
        await click_sel('#btn-upgrade'); await page.wait_for_timeout(300)
        await ev("UI.close()"); await shot('04_upgrading')
        await warp(15); await page.wait_for_timeout(500)
        check('Q1 Nông Trại cấp 2', await ev('G.s.b.farm') == 2)
        await claim()
        # Q2 xây Doanh Trại
        await click_plot('barracks'); await click_sel('#btn-upgrade'); await ev('UI.close()')
        await warp(10); check('Q2 Doanh Trại cấp 1', await ev('G.s.b.barracks') == 1); await claim()
        # Q3 luyện 40 Kiếm Sĩ
        await click_plot('barracks'); await shot('05_barracks')
        await click_sel('#btn-train'); await warp(60)
        n1 = await ev('G.s.stats.trained.infantry||0')
        if n1 < 40:
            await click_plot('barracks'); await click_sel('#btn-train'); await warp(60)
        await ev('UI.close()')
        check('Q3 luyện ≥40 Kiếm Sĩ', (await ev('G.s.stats.trained.infantry||0')) >= 40, str(await ev('G.s.troops')))
        await claim()
        # Q4 Sảnh + Aldric
        await click_plot('tavern'); await click_sel('#btn-upgrade'); await ev('UI.close()'); await warp(12)
        await click_plot('tavern'); await shot('06_tavern'); await click_sel('#btn-recruit'); await page.wait_for_timeout(300); await shot('07_hero_recruited'); await ev('UI.close()')
        check('Q4 có Aldric', await ev('!!G.s.heroes.aldric')); await claim()
        # Q5 bản đồ, đánh trại cấp 1
        await click_sel('#btn-world'); await page.wait_for_timeout(1500); await shot('08_world')
        r = await ev('Scenes.world.screenRectOfCamp1()')
        check('Có trại cấp 1 trên màn hình', r is not None)
        await page.mouse.click(r['x'] + r['w'] / 2, r['y'] + r['h'] * 0.6); await page.wait_for_timeout(400); await shot('09_camp_panel')
        await click_sel('#btn-act'); await page.wait_for_timeout(300); await shot('10_march_panel')
        await click_sel('#btn-go'); await page.wait_for_timeout(600); await shot('11_marching')
        await warp(30); await page.wait_for_timeout(2600)
        check('Trận đánh tự mở khi quân tới', await ev("Scenes.cur") == 'Battle')
        await shot('12_battle_start'); await page.wait_for_timeout(2500); await shot('13_battle_mid')
        await page.wait_for_timeout(6000); await shot('14_battle_late')
        await page.wait_for_selector('.result', timeout=30000); await shot('15_battle_result')
        await click_sel('#btn-ok'); await page.wait_for_timeout(800)
        await warp(40); await page.wait_for_timeout(500)
        check('Q5 thắng trại cấp 1', await ev('G.s.stats.campMax') >= 1)
        check('Quân trở về thành', await ev('G.s.marches.length') == 0)
        await claim(); await page.wait_for_timeout(300)
        # Sprint 1: thu hoạch bằng chạm
        await click_sel('#btn-world'); await page.wait_for_timeout(1200)
        await warp(240); await page.wait_for_timeout(900)
        await ev("(()=>{const s=Scenes.city, sl=s.slots['farm']; s.cameras.main.centerOn(sl.c.x, sl.c.y-120);})()"); await page.wait_for_timeout(500)
        br = await ev("Scenes.city.bubbleRect('farm')")
        check('S1-1 bong bóng thu hoạch hiện', br is not None)
        await shot('16a_harvest_bubble')
        food0 = await ev('G.s.res.food')
        if br: await page.mouse.click(br['x'] + br['w'] / 2, br['y'] + br['h'] / 2); await page.wait_for_timeout(300); await shot('16b_harvest_fly'); await page.wait_for_timeout(900)
        check('S1-1 chạm thu hoạch cộng tài nguyên', (await ev('G.s.res.food')) > food0, f"{food0} -> {await ev('G.s.res.food')}")
        # Sprint 6: nút Đi
        await ev('UI.close()'); await click_sel('#btn-qgo'); await page.wait_for_timeout(1300)
        check('S6-1 nút Đi mở đúng công trình nhiệm vụ', 'Lâu Đài' in (await ev("document.querySelector('.panel h3') ? document.querySelector('.panel h3').textContent : ''")))
        await ev('UI.close()')
        # Sprint 2: Học Viện
        await ev("__game.give({food:3000,wood:3000,gold:800})")
        await click_plot('castle'); await click_sel('[data-tab="research"]'); await shot('16c_research')
        await page.click('[data-rs="agri"]'); await page.wait_for_timeout(300)
        check('S2-2 bắt đầu nghiên cứu Nông Học', await ev("G.s.rq && G.s.rq.id") == 'agri')
        await ev('UI.close()'); await warp(30)
        check('S2-2 nghiên cứu hoàn thành + tăng sản lượng', await ev("G.s.research.agri") == 1, str(await ev("G.F.rate('food')")))
        # Sprint 4: thành tựu + truy nã
        await ev("UI.close(); Scenes.go('World')"); await warp(5); await page.wait_for_timeout(1200)
        has_b = await ev("G.s.world.camps.some(c=>c.bounty)")
        check('S4-2 Truy nã xuất hiện sau nhiệm vụ 5', has_b)
        if has_b:
            await ev("(()=>{const c=G.s.world.camps.find(c=>c.bounty); Scenes.world.cameras.main.centerOn(c.x,c.y)})()"); await page.wait_for_timeout(400); await shot('16d_bounty')
            await ev("UI.openTarget('camp', G.s.world.camps.find(c=>c.bounty).id)"); await page.wait_for_timeout(300); await shot('16e_bounty_panel'); await ev('UI.close()')
        await click_sel('#btn-ach'); await page.wait_for_timeout(300); await shot('16f_achievements')
        check('S4-1 có ≥ 12 thành tựu, đã mở ít nhất 1', (await ev("G.D.achievements.length")) >= 12 and (await ev("Object.keys(G.s.ach||{}).length")) >= 1, str(await ev("Object.keys(G.s.ach||{})")))
        await ev('UI.close()'); await ev("Scenes.go('City')"); await page.wait_for_timeout(800)
        # lưu & tải lại
        before = await ev('JSON.stringify({q:G.s.quest,b:G.s.b,t:G.s.troops,h:G.s.heroes})')
        await ev('G.save(); const o=JSON.parse(localStorage.getItem("ember-crown-save-v1")); o.t-=900e3; localStorage.setItem("ember-crown-save-v1", JSON.stringify(o)); window.onbeforeunload=null; G.save=()=>{}')
        await page.reload()
        await page.wait_for_selector('#title:not(.hidden)', timeout=30000)
        after = await ev('JSON.stringify({q:G.s.quest,b:G.s.b,t:G.s.troops,h:G.s.heroes})')
        check('DoD-10 tải lại giữ tiến trình', before == after, after)
        await click_sel('#btn-start'); await page.wait_for_timeout(1500)
        check('S8-1 tóm tắt khi vắng mặt hiện', 'Chào mừng' in (await ev("document.querySelector('.panel h3') ? document.querySelector('.panel h3').textContent : ''")))
        await shot('16g_away'); await ev('UI.close()')
        # S8-2 sao lưu / khôi phục
        await click_sel('#btn-menu'); await page.click('#m-show'); code = await ev("document.querySelector('#m-code').value")
        await page.fill('#m-code', 'abc!!'); await page.click('#m-import'); await page.wait_for_timeout(200)
        check('S8-2 từ chối mã hỏng', 'hợp lệ' in await ev("document.querySelector('#m-msg').textContent"))
        await page.fill('#m-code', code); await page.click('#m-import'); await page.wait_for_selector('#title:not(.hidden)', timeout=30000)
        check('S8-2 khôi phục từ mã giữ tiến trình', (await ev('G.s.quest')) == 5 and len(code) > 500, f'code {len(code)} ký tự')
        await click_sel('#btn-start'); await page.wait_for_timeout(1200); await ev('UI.close()')
        # S8-3 phím tắt
        await page.keyboard.press('m'); await page.wait_for_timeout(900)
        check('S8-3 phím M mở bản đồ', await ev('Scenes.cur') == 'World')
        await page.keyboard.press('m'); await page.wait_for_timeout(900)
        # mở bảng báo cáo + replay
        await click_sel('#btn-reports'); await shot('16_reports'); await ev('UI.close()')
        # cheat để chụp các binh chủng & trùm
        await ev("__game.give({food:5e5,wood:5e5,gold:2e5}); Object.assign(G.s.b,{castle:10,barracks:10,tavern:10,warehouse:10,mine:5}); G.s.troops={infantry:300,archer:250,cavalry:250,mage:200}; G.s.heroes.morwen={lv:10,xp:0}; G.s.cleared={thorn:1,ashfort:1,keep:1}; UI.soft()")
        await ev("Object.assign(G.s.b,{farm:4,sawmill:7,mine:10}); Scenes.go('City')"); await page.wait_for_timeout(900); await shot('17_city_maxed')
        check('S13-5 ô ngoại thành khóa theo cấp Lâu Đài', await ev("(()=>{G.s.b.castle=2; G.s.b.farm3=0; return G.upgradeInfo('farm3').reason})()") == 'Ô đất mở khi Lâu Đài cấp 5')
        await ev("G.s.b.castle=10")
        # Sprint 7: đột kích
        await ev("G.s.cleared.thorn=1; G.s.raid={next:G.now()-1,at:null}; G.tick()"); await page.wait_for_timeout(600); await shot('17a_raid_warn')
        check('S7-1 cảnh báo đột kích hiện', await ev("!!document.getElementById('raidbar')"))
        await warp(30); await page.wait_for_timeout(2500)
        check('S7-2 trận phòng thủ tự mở', await ev("Scenes.cur") == 'Battle')
        await shot('17b_raid_battle'); await page.click('#b-skip'); await page.wait_for_selector('.result', timeout=15000); await shot('17c_raid_result')
        check('S7-2 phòng thủ thắng với quân đầy', 'CHIẾN THẮNG' in await ev("document.querySelector('.result h3').textContent"))
        await click_sel('#btn-ok'); await page.wait_for_timeout(1000)
        await ev("G.s.cleared={thorn:1,ashfort:1,keep:1}; G.s.raid={next:G.now()+9e9,at:null}; Scenes.go('City')"); await page.wait_for_timeout(800)
        check('S1-2 bậc công trình hiển thị', await ev("Scenes.city.slots.mine.halo.emitting && Scenes.city.slots.farm.front.visible && Scenes.city.slots.farm.tierKey==='tx_front_farm_1'"))
        await click_plot('barracks'); await page.wait_for_timeout(300); await shot('18_train_panel'); await ev('UI.close()')
        await ev("Scenes.go('World')"); await page.wait_for_timeout(900)
        # v2 S3: bậc quân
        await ev("UI.close(); G.s.b.barracks=31; G.s.train=null; Scenes.go('City')"); await page.wait_for_timeout(900)
        await ev("UI.openBuilding('barracks','train',{troop:'cavalry'})"); await page.wait_for_timeout(300)
        await page.click('[data-troop="cavalry4"].tchip'); await page.wait_for_timeout(300); await shot('17g_tiers')
        r = await ev("[...document.querySelectorAll('#modal .tchip img')].map(i=>i.getAttribute('src').split('/').pop())")
        check('V2-8 mỗi bậc quân có art riêng (4 ảnh khác nhau)', len(set(r)) == 4, str(r))
        check('V2-9 hiện nội tại bậc T4', 'Long Xung' in (await ev("document.querySelector('#modal').innerText")), '')
        await page.click('#btn-train'); await warp(400); await page.wait_for_timeout(500)
        check('V2-4 luyện được Long Kỵ Sĩ T4', (await ev("G.s.troops.cavalry4||0")) > 0, str(await ev("G.s.troops.cavalry4")))
        await ev("UI.close(); G.s.troops.infantry3=120; G.s.troops.archer2=120; G.s.troops.mage4=60")
        # BUG-v2-01: bảng công trình nhấp nháy (vẽ lại cả khung mỗi giây)
        await ev("UI.close(); UI.openBuilding('gate','up')"); await page.wait_for_timeout(300)
        await ev("window._pp = document.querySelector('#modal .panel'); window._pi = document.querySelector('#modal .panel img')")
        await page.wait_for_timeout(3200)
        r = await ev("[document.querySelector('#modal .panel') === window._pp, document.querySelector('#modal .panel img') === window._pi]")
        check('BUG-v2-01 bảng không nhấp nháy: giữ nguyên khung & ảnh sau 3s', r[0] and r[1], str(r))
        await ev("G.s.queue=[]; G.upgrade('gate')"); await page.wait_for_timeout(1500)
        r = await ev("[document.querySelector('#modal .panel') === window._pp, !!document.querySelector('#modal .job, #modal .jb')]")
        check('BUG-v2-01b đang nâng cấp: đồng hồ chạy, khung vẫn giữ', r[0], str(r))
        await ev("UI.close()")
        await ev("UI.close(); G.emit('built', {id:'barracks', to:21}, false)"); await page.wait_for_timeout(1300); await shot('17k_tierup')
        check('V2-10 màn mở khóa bậc T3 hiện khi Doanh Trại 21', 'MỞ KHÓA QUÂN BẬC T3' in (await ev("document.querySelector('#modal').innerText")), '')
        await ev("UI.close()")
        # v2.1 S1: vật phẩm buff
        await ev("UI.close(); G.s.bag={atk:2,sp60:1,chest:1}; G.s.buffs={}; G.s.res.gold=Math.max(G.s.res.gold,100000)")
        await ev("UI.openBag()"); await page.wait_for_timeout(300); await shot('17l_bag')
        await page.click('[data-use="atk"]'); await page.wait_for_timeout(300)
        r = await ev("[F.buff('atk'), G.battleBuffs('aldric').some(b=>b.src==='item'&&b.stat==='atk'), G.s.bag.atk]")
        check('S21-1 dùng Lệnh Công Kích: +20% công vào trận, trừ 1 vật phẩm', r[0] == 0.2 and r[1] and r[2] == 1, str(r))
        g0 = await ev("G.s.res.food"); await page.click('[data-use="chest"]'); await page.wait_for_timeout(300)
        check('S21-2 mở rương nhận tài nguyên', (await ev("G.s.res.food")) > g0 or (await ev("G.s.res.food")) >= (await ev("F.cap()")), '')
        await ev("G.s.queue=[]; G.upgrade('farm')"); e0 = await ev("G.s.queue[0] && G.s.queue[0].end")
        await page.click('[data-use="sp60"]'); await page.wait_for_timeout(300)
        r = await ev("G.s.queue.length ? G.s.queue[0].end : 0")
        check('S21-3 đồng hồ cát rút ngắn việc xây', (not e0) or r < e0, f'{e0} → {r}')
        await page.click('[data-btab="shop"]'); await page.wait_for_timeout(200); gold0 = await ev("G.s.res.gold")
        await page.click('[data-buy="def"]'); await page.wait_for_timeout(200); await shot('17m_shop')
        check('S21-4 mua Khiên Thép bằng Vàng', (await ev("G.s.bag.def")) == 1 and (await ev("G.s.res.gold")) < gold0, '')
        await ev("UI.close()"); await page.wait_for_timeout(1200)
        check('S21-5 thanh buff hiện trên HUD', await ev("!!document.querySelector('#buffbar .bf')"), '')
        await shot('17n_buffbar')
        # v2 S4: nội dung cuối game
        r = await ev("(()=>{const b=G.s.b.hospital; G.s.b.hospital=40; const w=G.wounded(); G.s.b.forge=40; const f=G.fuseCost('epic'); G.s.b.hospital=b; return [w,f,GAME_DATA.forgeCost.epic]})()")
        check('V2-5 trần Bệnh Viện ≤ 90% & phí rèn > 0 ở cấp 40', r[0] <= 0.9 and r[1] > 0, str(r))
        r = await ev("(()=>{G.s.b.warehouse=20; return [F.vault(), F.cap(), GAME_DATA.camps.length, Object.keys(GAME_DATA.research).length]})()")
        check('V2-6 Kho Ngầm bảo vệ tài nguyên, 30 cấp trại, 8 nghiên cứu', r[0] > 0 and r[0] < r[1] and r[2] == 30 and r[3] == 8, str(r))
        await ev("UI.close(); G.s.stats.campMax=24; G.s.world.camps.push({id:'cqa',x:1300,y:1500,level:25}); Scenes.go('World')"); await page.wait_for_timeout(1200)
        await ev("Scenes.world && Scenes.world.cameras.main.centerOn(1300,1500)"); await page.wait_for_timeout(500); await shot('17h_camp25')
        await ev("UI.openTarget('camp','cqa')"); await page.wait_for_timeout(400); await shot('17i_camp25_panel')
        check('V2-7 bảng trại cấp 25 mở được', 'cấp 25' in (await ev("document.body.innerText")), '')
        await ev("UI.close(); UI.openBuilding('castle','research')"); await page.wait_for_timeout(300); await shot('17j_research15')
        await ev("UI.close(); G.s.world.camps=G.s.world.camps.filter(c=>c.id!=='cqa'); Scenes.go('City')"); await page.wait_for_timeout(600)
        # v2 S2: thành trì đổi diện mạo
        await ev("UI.close(); Scenes.go('City')"); await page.wait_for_timeout(900)
        check('V2-1 Lâu Đài dùng đúng diện mạo theo cấp', await ev("Scenes.city.slots.castle.img.texture.key === G.F.look(G.s.b.castle).img"))
        keep_castle = await ev("G.s.b.castle")
        # V2-2: điều kiện Lâu Đài cấp 11
        check('V2-2 điều kiện nâng Lâu Đài cấp 11', 'Cần' in str(await ev("(()=>{const b=Object.assign({},G.s.b); G.s.b.castle=10; G.s.b.barracks=3; const r=G.upgradeInfo('castle').reason; Object.assign(G.s.b,b); return r})()")))
        # V2-3: lên cấp đổi diện mạo + màn thăng bậc
        await ev("UI.close(); __game.give({food:3e5,wood:3e5,gold:1e5}); G.s.b.castle=4; Scenes.go('City')"); await page.wait_for_timeout(900)
        await ev("G.s.queue=[{id:'castle',to:5,start:G.now()-1000,end:G.now()-1}]; G.tick()"); await page.wait_for_timeout(1600); await shot('15a_lookup')
        check('V2-3 thăng bậc thành trì hiện + đổi texture', 'THĂNG BẬC' in (await ev("document.querySelector('.result h3') ? document.querySelector('.result h3').textContent : ''")) and (await ev("Scenes.city.slots.castle.img.texture.key")) == 'b_castle2')
        await ev(f"UI.close(); G.s.b.castle={keep_castle}; Scenes.go('City')"); await page.wait_for_timeout(800)
        # Sprint 15: việc vặt
        check('S15-1 có 3 việc vặt', (await ev("(G.s.chores||[]).length")) == 3)
        await ev("(()=>{const c=G.s.chores[0]; c.start=G.achStat(c.stat)-c.need})()"); await page.wait_for_timeout(400)
        await click_sel('#btn-chores'); await page.wait_for_timeout(300); await shot('16h_chores')
        n0 = await ev("G.s.stats.chores||0"); await page.click('[data-chore="0"]'); await page.wait_for_timeout(300)
        check('S15-2 nhận thưởng việc vặt + việc mới thay vào', (await ev("G.s.stats.chores||0")) == n0 + 1 and (await ev("G.s.chores.length")) == 3)
        await ev('UI.close()')
        # Sprint 13: mở rộng thành
        await ev("UI.close(); Scenes.go('City')"); await page.wait_for_timeout(900)
        miss_tex = await ev("Object.values(G.D.buildings).map(b=>b.img).filter((k,i,a)=>a.indexOf(k)===i).filter(k=>!Scenes.game.textures.exists(k))")
        check('S13-0 đủ texture cho 20 công trình', not miss_tex, str(miss_tex))
        check('S13-1 có 20 ô xây dựng', await ev("Object.keys(Scenes.city.slots).length") == 20)
        await ev("Object.assign(G.s.b,{market:5,forge:5,hospital:3,watch:2,gate:4,farm2:3,sawmill2:3,mine2:2}); Scenes.go('City')"); await page.wait_for_timeout(900)
        await ev("Scenes.city.cameras.main.setZoom(Scenes.city._minZoom); Scenes.city.cameras.main.centerOn(Scenes.city.W/2, Scenes.city.H/2)"); await page.wait_for_timeout(500); await shot('17d_city_overview')
        await ev("UI.openBuilding('market')"); await page.wait_for_timeout(300); await shot('17e_market')
        w0 = await ev('G.s.res.wood'); await page.click('#btn-trade'); await page.wait_for_timeout(300)
        check('S13-2 Chợ đổi được tài nguyên', (await ev('G.s.res.wood')) < w0)
        await ev("UI.close(); for (let i=0;i<3;i++){ const it=G.forceRar(G.rollItem(5),'rare'); G.s.items.push(it); } UI.openBuilding('forge')"); await page.wait_for_timeout(300); await shot('17f_forge')
        n_epic = await ev("G.s.items.filter(i=>i.rar==='epic').length"); await page.click('[data-fuse="rare"]'); await page.wait_for_timeout(300)
        check('S13-3 Lò Rèn ghép 3 Hiếm → 1 Sử thi', (await ev("G.s.items.filter(i=>i.rar==='epic').length")) == n_epic + 1)
        check('S13-4 Bệnh Viện tăng thương binh cứu về', abs((await ev('G.wounded()')) - 0.54) < 0.001)
        await ev('UI.close()')
        # Sprint 11: trang bị
        await ev("UI.close(); for (let i=0;i<6;i++){ const it=G.rollItem(9); G.s.items.push(it); } G.s.heroes.morwen.eq={}; Scenes.go('City')"); await page.wait_for_timeout(800)
        await ev("UI.openBuilding('tavern','heroes',{hero:'morwen'})"); await page.wait_for_timeout(400)
        first = await ev("G.s.items[0].id"); await page.click(f'[data-equip="{first}"]'); await page.wait_for_timeout(300); await shot('18a_gear')
        check('S11-1 trang bị được mặc lên anh hùng', await ev(f"Object.values(G.s.heroes.morwen.eq).includes('{first}')"))
        check('S11-2 trang bị tác động sức mạnh trận', await ev("G.gearBuffs('morwen').length") >= 1)
        await ev("UI.close(); Scenes.go('World')"); await page.wait_for_timeout(900)
        await ev("UI.openMarch('hold','citadel')"); await page.wait_for_timeout(400)
        await click_sel('#btn-suggest'); await page.wait_for_timeout(500); await shot('19_march_boss')
        check('S6-2 đề xuất đội hình cho kết quả thắng', 'Thắng' in (await ev("document.querySelector('.verdict') ? document.querySelector('.verdict').textContent : ''")) or 'Cân sức' in (await ev("document.querySelector('.verdict') ? document.querySelector('.verdict').textContent : ''")), await ev("document.querySelector('.verdict') && document.querySelector('.verdict').textContent"))
        await click_sel('#btn-go'); await warp(40); await page.wait_for_timeout(2500); await shot('20_dragon_battle')
        await page.wait_for_timeout(3500); await shot('21_dragon_battle2')
        seen = await ev("Scenes.game.scene.getScene('Battle').res.rounds.flat().filter(e=>e.skill).map(e=>e.skill).filter((v,i,a)=>a.indexOf(v)===i).join(',')")
        nr = await ev("Scenes.game.scene.getScene('Battle').res.rounds.length")
        check('S2-1 kỹ năng chủ động có trong trận', 'meteor' in seen and ('breath' in seen or nr <= 4), f'{seen} · {nr} hiệp')
        for k in range(4):
            await page.wait_for_timeout(1000); await shot(f'21{"abcd"[k]}_skill')
        try:
            if await ev("!!document.querySelector('#b-skip') && document.querySelector('#modal').classList.contains('hidden')"): await page.click('#b-skip', timeout=3000)
        except Exception: pass   # trận vừa kết thúc, bảng kết quả đã lên
        await page.wait_for_selector('.result', timeout=15000); await shot('22_dragon_result')
        await click_sel('#btn-ok'); await page.wait_for_timeout(1200); await shot('23_ending')
        check('Kết thúc game hiện khi hạ Hắc Long', await ev("!!document.querySelector('.result h3') && document.querySelector('.result h3').textContent.includes('VALERIA')") or not await ev('G.s.won'), f"won={await ev('G.s.won')}")
        # Sprint 14: thế giới mở rộng + di tích
        await ev("UI.close(); Scenes.go('World')"); await page.wait_for_timeout(900)
        check('S14-1 thế giới mở rộng ≥ 20 trại, ≥ 14 mỏ', (await ev("G.s.world.camps.filter(c=>!c.bounty).length")) >= 20 and (await ev("G.s.world.nodes.length")) >= 14, await ev("G.s.world.camps.length + ' trại, ' + G.s.world.nodes.length + ' mỏ'"))
        await ev("Scenes.world.cameras.main.setZoom(Scenes.world._minZoom); Scenes.world.cameras.main.centerOn(G.D.world.w/2, G.D.world.h/2)"); await page.wait_for_timeout(500); await shot('22a_world_overview')
        for lv in [15, 30, 40]:
            await ev(f"G.s.b.castle={lv}; Scenes.go('World')"); await page.wait_for_timeout(900)
            await ev("Scenes.world.cameras.main.setZoom(0.9); Scenes.world.cameras.main.centerOn(G.D.world.home[0]+150, G.D.world.home[1]-40)"); await page.wait_for_timeout(500); await shot(f'22c_world_castle{lv}')
        await ev("G.s.b.castle=10; Scenes.go('World')"); await page.wait_for_timeout(800)
        await ev("UI.openTarget('ruin','r1')"); await page.wait_for_timeout(300); await shot('22b_ruin_panel')
        await click_sel('#btn-act'); await click_sel('#btn-go'); await warp(30); await page.wait_for_timeout(500); await warp(30); await page.wait_for_timeout(800)
        check('S14-2 thám hiểm Di tích hoàn thành', await ev("!!G.s.ruins.r1"))
        # Sprint 12: hậu kết
        await ev("UI.close(); G.s.quest=G.D.quests.length; G.s.questClaim=false; G.s.troops={infantry:400,archer:330,cavalry:330,mage:260}; G.s.research={blade:5,yew:5,saddle:5,arcana:5,agri:5,march:5}; Scenes.go('World')"); await page.wait_for_timeout(1000)
        check('S12-1 Cổng Tro Vô Tận mở sau khi hạ rồng', await ev("!!G.target('trial','trial')") and 'Đợt' in await ev("document.querySelector('#quest').textContent"))
        await click_sel('#btn-qgo'); await page.wait_for_timeout(1500); await shot('23a_trial_panel')
        await click_sel('#btn-act'); await click_sel('#btn-suggest'); await click_sel('#btn-go'); await warp(40); await page.wait_for_timeout(2500)
        await page.click('#b-skip'); await page.wait_for_selector('.result', timeout=15000); await shot('23b_trial_result')
        check('S12-2 thắng đợt 1 ghi kỷ lục', (await ev('G.s.stats.bestWave||0')) >= 1, str(await ev('G.s.stats.bestWave')))
        await click_sel('#btn-ok'); await page.wait_for_timeout(800)
        # Sprint 3: âm thanh
        miss = await ev("['click','build','complete','coin','train','sword','arrow','magic','hit','error','levelup','victory','defeat','march','roar','quest','shield','meteor','cutin','harvest','breath','music_city','music_battle','music_title','amb_city','amb_world'].filter(k=>!Snd.game.cache.audio.exists(k))")
        check('S3 nạp đủ 26 âm thanh', not miss, str(miss))
        await ev('UI.close()'); await click_sel('#btn-menu'); await shot('24_menu_volume')
        await page.fill('#v-music', '30'); await page.dispatch_event('#v-music', 'change'); await page.fill('#v-sfx', '50'); await page.dispatch_event('#v-sfx', 'change')
        vol = await ev('JSON.stringify(G.s.vol)')
        check('S3-1 hai thanh âm lượng lưu giá trị', vol == '{"music":0.3,"sfx":0.5}', vol)
        check('S3-1 âm lượng nhạc áp ngay', abs((await ev('Snd.cur ? Snd.cur.volume : -1')) - 0.36 * 0.3) < 0.02, str(await ev('Snd.cur && Snd.cur.volume')))
        check('DoD-01 0 lỗi console', not errors, '\n'.join(errors[:8]))
        await b.close()
    fails = [r for r in results if not r[1]]
    print(f'\n{len(results) - len(fails)}/{len(results)} PASS')
    json.dump({'results': results, 'errors': errors}, open(os.path.join(SHOT, f'result_{VIEW}.json'), 'w'), ensure_ascii=False, indent=1)

asyncio.run(main())
