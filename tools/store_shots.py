"""PM/ART · ảnh cửa hàng: chụp game thật rồi ghép khung + tiêu đề. Android 1080×2400, iOS 1290×2796, ảnh bìa 1024×500 → docs/store/shots/"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qa'))
from common import *
import base64
D = ROOT + '/docs/store/shots'; os.makedirs(D, exist_ok=True)
FIGHT = "(()=>{const b=G.hs().beasts.filter(b=>b.lv<=6).sort((a,b)=>b.lv-a.lv)[0];const r=G.march(G.target('beast',b.id),{infantry2:150,archer2:150,cavalry2:120,mage2:120},'aldric');r.m.arrive=G.now()-10;r.m.start=G.now()-4000;G.tick();return 1})()"
S = [('1_thanh', 'Dựng vương quốc', 'Thành trì đổi hình qua 9 diện mạo', '#0e3a52', ["(document.querySelector('#toasts').innerHTML='',1)", 1500]),
     ('2_san_quai', 'Săn quái thú khổng lồ', 'Đỡ đòn, phá chiêu, đánh vào điểm yếu', '#5a1a0a', ["(Scenes.go('World'),1)", 1500, FIGHT, 900, "document.querySelector('#engage button').click()", 3200]),
     ('3_su_kien', 'Sự kiện mới mỗi 4 giờ', 'Đua Lửa, Đấu Gia Tộc, lễ hội quanh năm', '#4a1440', ["UI.openEvents('hub')", 1800]),
     ('4_vien_chinh', 'Treo máy vẫn có quà', '100 ải viễn chinh, rương đầy dần cả khi nghỉ', '#1a4a2a', ["(G.s.exp={st:28,at:G.now()-9*36e5},UI.openExp())", 2100]),
     ('5_anh_hung', 'Thăng sao anh hùng', 'Mỗi ngôi sao, một tầm sức mạnh', '#5a3a0a', ["(G.s.heroes.aldric.star=4,UI.openBuilding('tavern'))", 1800]),
     ('6_dau_truong', 'Leo hạng đấu trường', 'Từ Đồng tới Huyền Thoại', '#2a1a5a', ["(G.arenaState().p=1560,UI.openArena())", 1500])]
FONT = 'file://' + ROOT + '/mobile/node_modules/@fontsource/'
def css(): return ''.join(f"@font-face{{font-family:{n};font-weight:{w};src:url(data:font/woff2;base64,{base64.b64encode(open(f'{ROOT}/mobile/node_modules/@fontsource/{p}/files/{p}-{s}-{w}-normal.woff2','rb').read()).decode()});unicode-range:{r}}}" for n, p, w in (('T', 'playfair-display-sc', 700), ('B', 'be-vietnam-pro', 700)) for s, r in (('latin', 'U+0-FF,U+2000-206F'), ('vietnamese', 'U+102-103,U+110-111,U+128-129,U+168-169,U+1A0-1A1,U+1AF-1B0,U+300-329,U+1EA0-1EF9')))
b64 = lambda f: 'data:image/' + f.rsplit('.', 1)[1].replace('jpg', 'jpeg') + ';base64,' + base64.b64encode(open(f, 'rb').read()).decode()
async def main():
    from common import VIEWS; VIEWS['shot'] = (400, 836, 3, True)
    with Srv() as srv:
        async with async_playwright() as p:
            b = await launch(p); C = css()
            for name, ti, sub, col, steps in S:
                g = await page(b, srv, 'shot', 'giua', init='window.EC_QA=1;window.EC_STORE=true'); await g.evaluate("(()=>{G.s.quest=17;G.s.troops.infantry2=900;G.s.troops.archer2=800;G.s.b.castle=26;G.vipState().pts=5200;G.s.gems=2680;G.s.huntTut=1;G.emit('world');Scenes.go('City');return 1})()"); await g.wait_for_timeout(2600)
                for q in steps:
                    if isinstance(q, int): await g.wait_for_timeout(q)
                    else: await g.evaluate(q)
                await g.evaluate("(document.querySelector('#toasts').innerHTML='',1)"); await g.screenshot(path=f'/tmp/raw_{name}.jpg', type='jpeg', quality=93); await g.context.close()
                for tag, W, H in (('android', 1080, 2400), ('ios', 1290, 2796)):
                    k = W / 1080; pg = await b.new_page(viewport={'width': W, 'height': H}); await pg.set_content(f"""<style>{C}*{{margin:0;box-sizing:border-box}}body{{width:{W}px;height:{H}px;overflow:hidden;background:radial-gradient(circle at 50% 12%,{col},#0a0604 78%);display:flex;flex-direction:column;align-items:center;color:#fff}}h1{{font:700 {int(92*k)}px/1.05 T;color:#ffd98a;text-shadow:0 {5*k}px 0 #5a2a08,0 0 {40*k}px #ff8a2a99;margin-top:{int(78*k)}px;text-align:center;text-wrap:balance;padding:0 {40*k}px}}p{{font:700 {int(38*k)}px B;color:#ffeccb;margin:{int(20*k)}px 0 {int(48*k)}px;text-align:center;text-shadow:0 2px 8px #000}}.f{{width:{int(944*k)}px;border-radius:{int(64*k)}px;overflow:hidden;border:{int(10*k)}px solid #c9a03a;box-shadow:0 0 0 {int(4*k)}px #2a1408,0 {int(30*k)}px {int(90*k)}px #000}}.f img{{width:100%;display:block}}</style><h1>{ti}</h1><p>{sub}</p><div class=f><img src="{b64(f'/tmp/raw_{name}.jpg')}"></div>""")
                    await pg.wait_for_timeout(500); await pg.screenshot(path=f'{D}/{tag}_{name}.jpg', type='jpeg', quality=86); await pg.close()
                print(name, flush=True)
            pg = await b.new_page(viewport={'width': 1024, 'height': 500}); I = ROOT + '/assets/img/'
            await pg.set_content(f"""<style>{C}*{{margin:0}}body{{width:1024px;height:500px;overflow:hidden;position:relative;background:#000 url({b64(I+'bg_title.webp')}) center/cover}}.v{{position:absolute;inset:0;background:radial-gradient(circle at 50% 40%,#0000 30%,#000b)}}img{{position:absolute;filter:drop-shadow(0 8px 14px #000)}}h1{{position:absolute;left:0;right:0;top:64px;text-align:center;font:700 92px T;color:#ffd98a;letter-spacing:4px;text-shadow:0 4px 0 #6b3a0b,0 0 34px #ff7a1a}}h2{{position:absolute;left:0;right:0;top:178px;text-align:center;font:700 25px B;letter-spacing:9px;color:#fff0d0;text-shadow:0 2px 8px #000}}</style><div class=v></div><img src="{b64(I+'x_griffin.webp')}" style="right:-34px;bottom:-24px;height:350px"><img src="{b64(I+'h_aldric.webp')}" style="left:318px;bottom:-30px;height:290px"><img src="{b64(I+'h_morwen.webp')}" style="left:476px;bottom:-26px;height:280px"><img src="{b64(I+'h_sylra.webp')}" style="left:128px;bottom:-22px;height:264px"><h1>EMBER CROWN</h1><h2>VƯƠNG MIỆN TRO TÀN</h2>""")
            await pg.wait_for_timeout(500); await pg.screenshot(path=f'{D}/bia_1024x500.png'); await b.close()
asyncio.run(main())
