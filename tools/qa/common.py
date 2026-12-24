"""Khung dùng chung cho đội QA: mở game trong Chrome, đặt trạng thái, ghi lỗi."""
import asyncio, os, subprocess, sys, json, socket
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); OUT = ROOT + '/qa'; os.makedirs(OUT, exist_ok=True)
VIEWS = {'nho': (360, 640, 2, True), 'dt': (390, 844, 2, True), 'ngang': (844, 390, 2, True), 'bang': (820, 1180, 1, True), 'pc': (1280, 760, 1, False), 'rong': (1920, 1080, 1, False)}
LIVE = "(()=>{const s=G.s;s.medals=95;s.tips={ev:1,exp:1,hol:1};if(s.heroes.aldric)s.heroes.aldric.star=2;G.tick();const S=s.stats;S.beastPts=(S.beastPts||0)+60;S.beasts=(S.beasts||0)+9;S.buildPts=(S.buildPts||0)+90;S.campPts=(S.campPts||0)+70;S.campWins=(S.campWins||0)+7;S.trainPts=(S.trainPts||0)+2600;S.harvests=(S.harvests||0)+90;S.harvMin=(S.harvMin||0)+400;S.gathers+=9;S.researchPts=(S.researchPts||0)+9;S.upgrades=(S.upgrades||0)+9;G.tick();if(s.live&&s.live.pass){G.passXp(740);G.mail({ic:'🏆',title:'Thắng Gia Tộc Sói Bạc!',text:'Tỉ số 11 – 5',items:[G.D.live.duel.win]});G.mail({ic:'📖',title:'Chào mừng tới v4.0',text:'Quà cập nhật',items:[{res:1,gems:50,bag:['sp60','sp60']}]})}return 1})()"
STATES = {   # người mới, giữa game, cuối game
 'moi': "(()=>{const s=G.s;s.quest=5;s.b.castle=3;s.huntTut=1;s.gems=60;G.tick();return 1})()",
 'giua': "(()=>{const s=G.s;s.quest=14;s.b.castle=12;for(const b in s.b)if(b!='castle')s.b[b]=Math.max(s.b[b],9);s.heroes={aldric:{lv:9,xp:20,eq:{}},sylra:{lv:7,xp:0,eq:{}}};Object.assign(s.troops,{infantry:200,archer:150,infantry2:300,archer2:300,cavalry2:200,mage2:150});s.stats.campMax=9;s.stats.beasts=6;G.hs().lv=6;G.hs().seals={frost:5,golem:2};s.gems=820;s.huntTut=1;for(const r in s.res)s.res[r]=54321;for(let i=0;i<7;i++)s.items.push(G.rollItem(8));G.tick();return 1})()",
 'cuoi': "(()=>{const s=G.s;s.quest=20;s.won=1;s.b.castle=40;for(const b in G.D.buildings)s.b[b]=40;s.heroes={aldric:{lv:40,xp:0,eq:{}},sylra:{lv:40,xp:0,eq:{}},morwen:{lv:39,xp:99999,eq:{}}};for(const t in G.D.troops)s.troops[t]=12345;s.stats.campMax=30;G.hs().lv=30;for(const k in G.D.hunt.species)G.hs().seals[k]=60;s.gems=1234567;for(const r in s.res)s.res[r]=987654321;for(let i=0;i<20;i++)s.items.push(G.rollItem(30));for(const c in G.D.consumables)s.bag[c]=99;for(const id in G.D.research)s.research[id]=15;G.vipState().pts=2253200;G.vipState().paid=2253200;G.tick();return 1})()"}
def port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
class Srv:
    def __enter__(self): self.p = port(); self.h = subprocess.Popen([sys.executable, '-m', 'http.server', str(self.p)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); return self
    def __exit__(self, *a): self.h.kill()
async def launch(p): return await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
async def page(b, srv, view='pc', state=None, errs=None, init=None, query=''):
    w, h, d, m = VIEWS[view]; c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=d, is_mobile=m, has_touch=m, timezone_id='Asia/Ho_Chi_Minh', locale='vi-VN'); g = await c.new_page()
    if errs is not None:
        g.on('console', lambda x: errs.append(x.text[:300]) if x.type == 'error' and 'ERR_' not in x.text else None); g.on('pageerror', lambda e: errs.append('PAGE ' + str(e)[:200] + ' @ ' + ' < '.join(x.strip().split('/')[-1] for x in (e.stack or '').splitlines()[1:4])))
    F = {'phaser': ROOT + '/mobile/node_modules/phaser/dist/phaser.min.js'}
    async def cdn(r):
        u = r.request.url
        if 'phaser' in u: return await r.fulfill(path=F['phaser'])
        if u.endswith('.css'):   # phông thật từ gói cài sẵn → đo chữ đúng như người chơi thấy
            pkg, name = u.split('@fontsource/')[1].split('@')[0], u.rsplit('/', 1)[1][:-4]; sub, wt = name.rsplit('-', 1); f = f'{ROOT}/mobile/node_modules/@fontsource/{pkg}/files/{pkg}-{sub}-{wt}-normal.woff2'
            if os.path.exists(f):
                import base64; fam = {'be-vietnam-pro': 'Be Vietnam Pro', 'playfair-display-sc': 'Playfair Display SC'}[pkg]; rng = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB' if sub == 'vietnamese' else 'U+0000-00FF,U+2000-206F,U+2190-2193,U+20AC'
                return await r.fulfill(body=f'@font-face{{font-family:"{fam}";font-weight:{wt};src:url(data:font/woff2;base64,{base64.b64encode(open(f,"rb").read()).decode()});unicode-range:{rng}}}', content_type='text/css')
        await r.fulfill(body='', content_type='text/css')
    await g.route('**/cdn.jsdelivr.net/**', cdn)
    if init: await g.add_init_script(init)
    await g.goto(f'http://127.0.0.1:{srv.p}/index.html{query}'); await g.wait_for_selector('#title:not(.hidden)', timeout=60000); await g.evaluate("document.querySelector('#btn-start').click()"); await g.wait_for_timeout(1100)
    if state: await g.evaluate(STATES[state]); await g.evaluate(LIVE) if state != 'moi' else None; await g.evaluate("(()=>{window.UI&&UI.isOpen()&&UI.close();G.emit('world');Scenes.go('City')})()"); await g.wait_for_timeout(900)
    return g
