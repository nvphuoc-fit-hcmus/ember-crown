"""QA · Vùng Đất Mới, mỏ có cấp, đại mỏ, sinh vật đặc hữu (v5.0). python3 tools/qa_land.py [desktop|mobile]"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qa'))
from common import *
R = []
def ck(n, c, x=''): R.append(bool(c)); print(('PASS ' if c else 'FAIL ') + n + (f' — {x}' if x != '' else ''), flush=True)
async def main():
    v = 'dt' if 'mobile' in sys.argv else 'pc'; errs = []
    with Srv() as srv:
        async with async_playwright() as p:
            b = await launch(p); g = await page(b, srv, v, 'giua', errs, init='window.EC_QA=1'); ev, W = g.evaluate, g.wait_for_timeout
            async def until(js, ms=15000):
                for _ in range(ms // 250):
                    if await ev(js): return True
                    await W(250)
                return False
            async def cl(s): await g.click(s, timeout=12000); await W(300)
            warp = lambda s: ev(f"(()=>{{G.warp=(G.warp||0)+{s}*1000;G.tick();return 1}})()")
            await ev("(()=>{G.s.b.castle=24;G.s.b.tavern=20;G.s.raid=null;G.D.raid.after='x';G.s.won=true;for(const k in G.s.troops)G.s.troops[k]+=6000;G.s.tips={nk:1,ev:1,exp:1,hol:1};G.s.tipHarvest=1;UI.tutHidden=new Proxy({},{get:()=>true});for(const k in G.s.b)if(!['castle','tavern'].includes(k)&&G.s.b[k]===0)0;return 1})()")
            ck('D-01 8 vùng, 15+ đại mỏ, 14 loài', await ev("G.D.lands.length==8&&G.D.mines.length>=15&&Object.keys(G.D.hunt.species).length==14"), await ev("G.D.mines.length"))
            ck('D-02 mọi điểm đặt nằm trong đúng vùng, cách nhau ≥170', await ev("G.D.lands.every(l=>{const P=l.spots.concat([l.pass.pos],G.D.mines.filter(m=>m.land==l.id).map(m=>m.pos)),x=l.cell[0]*3300,y=l.cell[1]*1950;return P.every(p=>p[0]>x+150&&p[0]<x+3150&&p[1]>y+150&&p[1]<y+1850)&&P.every((a,i)=>P.every((b,j)=>j<=i||Math.hypot(a[0]-b[0],a[1]-b[1])>170))&&l.spots.length>=18})"), await ev("G.D.lands.map(l=>l.spots.length).join()"))
            await ev("(Scenes.go('World'),1)"); ck('D-03 vào bản đồ', await until("Scenes.cur=='World'&&Scenes.world&&Scenes.world.tiles.m.size>0")); ck('D-04 nền tải theo khung nhìn', await until("[...Scenes.world.tiles.m.values()].filter(o=>o.im).length>=1"))
            ck('D-05 vùng khóa: không vào được đại mỏ, không gọi được quái đặc hữu', await ev("!!G.landCheck(G.target('mine','jungle_food'))&&G.spawnBeast('panther')===null&&G.landReq(G.D.lands.find(l=>l.id=='coast')).includes('Rừng Ngọc Xanh')"))
            await cl('#lbar [data-l="map"]'); ck('D-06 bảng Đại Lục: 8 vùng', await ev("document.querySelectorAll('.lz[data-ld]').length") == 8); await cl('[data-ld="jungle"]'); await cl('#ld-go'); ck('D-07 tới cửa ải', await until("!!document.querySelector('.mhero.ps')"))
            await cl('#btn-act'); await cl('#btn-suggest'); await W(400); await cl('#btn-go'); await W(300); ck('D-08 xuất quân phá ải', await ev("G.s.marches.some(m=>m.kind=='pass')")); await ev("(()=>{const m=G.s.marches.find(m=>m.kind=='pass');G.warp+=m.arrive-G.now()+50;G.tick();return 1})()")
            ck('D-09 thắng → mở vùng, sinh trại + mỏ + quái', await until("G.landOn('jungle')&&G.s.world.camps.filter(c=>c.land=='jungle').length==5&&G.s.world.nodes.filter(c=>c.land=='jungle').length==6")); await W(4000)
            await ev("(()=>{const x=document.querySelector('#b-skip');if(x)x.click();return 1})()"); await W(2600); await ev("(()=>{UI.isOpen()&&UI.close();if(Scenes.cur!='World')Scenes.go('World');return 1})()"); await until("Scenes.cur=='World'"); await W(800); await ev("(UI.isOpen()&&UI.close(),1)"); await warp(60); await warp(60); ck('D-10 có Hắc Báo trong vùng của nó', await ev("G.hs().beasts.filter(b=>b.sp=='panther').every(b=>b.y>3900&&b.x<3300)&&G.hs().beasts.some(b=>b.sp=='panther')"))
            ck('D-11 đặc quyền vùng cộng sản lượng 5%', await ev("(()=>{const a=F.rate('food'),l=G.s.lands;G.s.lands={};const b=F.rate('food');G.s.lands=l;return a>b})()"))
            # đại mỏ
            await ev("(()=>{for(const m of G.s.marches.slice()){for(const k in m.army)G.s.troops[k]+=m.army[k]}G.s.marches=[];return 1})()"); await ev("UI.openTarget('mine','jungle_food')"); await W(400); await cl('#btn-act'); ck('D-12 bảng chọn thời gian đào', await ev("document.querySelectorAll('[data-lim]').length") == 5); t1 = await ev("G.gatherPlan(G.target('mine','jungle_food'),G.s.troops,null,15).sec"); ck('D-13 giới hạn 15 phút đúng', abs(t1 - 900) < 2, round(t1)); await cl('#btn-go')
            u = await ev("[G.marchUsed(),G.mineUsed()]"); ck('D-14 đội khai mỏ không chiếm lượt hành quân', u == [0, 1], str(u)); await ev("(()=>{const m=G.s.marches[0];G.warp+=m.arrive-G.now()+50;G.tick();return 1})()"); d = await ev("(()=>{const m=G.s.marches[0];return [m.phase,m.plan.sec,m.plan.got,G.D.mines.find(q=>q.id=='jungle_food').rate]})()"); ck('D-15 chuyến đầy xe từ 20 phút tới 4 giờ', d[0] == 'gather' and 1200 <= d[1] <= 14400, f'{d[1]/60:.0f} phút, {d[2]}')
            f0 = await ev("G.s.res.food"); L0 = await ev("G.mineState(G.D.mines.find(q=>q.id=='jungle_food')).left"); await warp(d[1] * .5); half = await ev("G.gatherSoFar(G.s.marches[0])"); ck('D-16 nửa thời gian = nửa sản lượng', abs(half / d[2] - .5) < .02); await ev("G.recall(G.s.marches[0].id)"); ck('D-17 rút sớm: giữ phần đã đào, trả phần còn lại cho mỏ', await ev("G.s.marches[0].phase=='back'") and abs(await ev("G.s.marches[0].loot.food") / d[2] - .5) < .02 and await ev("G.mineState(G.D.mines.find(q=>q.id=='jungle_food')).left") > L0 + d[2] * .45)
            await warp(300); ck('D-18 về thành nhận đủ', await ev("G.s.marches.length") == 0 and await ev("G.s.res.food") >= f0 + d[2] * .48)
            # tắt game khi đang đào
            await ev("(()=>{G.march(G.target('mine','jungle_wood'),{infantry:1500},null,{mins:60});G.save();return 1})()"); w0 = await ev("G.s.res.wood"); await ev("(()=>{G.warp+=2*36e5;G.offlineCatch();for(let i=0;i<4;i++)G.tick(true);return 1})()"); ck('D-19 đào xong khi tắt game', await ev("G.s.marches.length") == 0 and await ev("G.s.res.wood") > w0 + 1000)
            # cạn và hồi
            ck('D-20 mỏ cạn dần rồi hồi theo giờ', await ev("(()=>{const m=G.D.mines.find(q=>q.id=='jungle_wood'),s=G.mineState(m),c=G.mineCap(m);s.left=0;const e=!!G.landCheck(G.target('mine',m.id));G.warp+=6*36e5;const h=G.mineState(m).left/c;return e&&h>.49&&h<.51})()"))
            await ev("(G.s.res.food=G.s.res.wood=G.s.res.gold=9e6,UI.openTarget('mine','jungle_wood'))"); await W(400); r0 = await ev("G.mineRate(G.D.mines.find(q=>q.id=='jungle_wood'))"); await cl('#mn-up'); ck('D-21 nâng cấp mỏ: nhanh hơn 15%', await ev("G.mineRate(G.D.mines.find(q=>q.id=='jungle_wood'))") / r0 > 1.149)
            # kim cương có trần ngày
            await ev("(()=>{G.landOpen('desert');return 1})()"); ck('D-22 mỏ kim cương có trần 60 mỗi ngày', await ev("(()=>{let t=0;for(let i=0;i<4;i++){const m=G.D.mines.find(q=>q.id=='desert_gem');G.mineState(m).left=999;const p=G.gatherPlan(G.target('mine','desert_gem'),{infantry:9000},null,0,true);t+=p.got}return t==60&&!!G.landCheck(G.target('mine','desert_gem'))})()"))
            # sao khám phá
            await ev("(()=>{G.hs().kills.panther=(G.hs().kills.panther||0)+9;G.s.landMine={jungle:1e9};return 1})()"); await ev("UI.openLands('jungle')"); await W(500); ck('D-23 đủ 3 sao', await ev("G.landReady('jungle')")); g0 = await ev("G.s.gems"); await cl('#ld-got'); await W(400); ck('D-24 nhận quà khám phá một lần', await ev("G.s.gems") > g0 and await ev("!G.landClaim('jungle').ok")); await ev("(()=>{const r=document.querySelector('#reveal');r&&r.remove();UI.close();return 1})()")
            # mỏ thường
            ck('D-25 mỏ cấp cao đào nhanh hơn, trữ lượng nhiều hơn', await ev("(()=>{const a=G.gatherPlan({kind:'node',type:'food',lv:2,amount:1e9},{infantry:1000},null),b=G.gatherPlan({kind:'node',type:'food',lv:9,amount:1e9},{infantry:1000},null);return b.rate>a.rate*2&&a.got==b.got})()")); ck('D-26 mỏ sát thành là cấp 1, đào ≤ 30 giây với 150 quân', await ev("(()=>{const n=G.s.world.nodes.find(n=>Math.hypot(n.x-645,n.y-905)<5);return !n||(n.lv==1&&G.gatherPlan({kind:'node',type:n.type,lv:1,amount:n.amount},{infantry:150},null).sec<=30)})()"))
            await ev("(()=>{for(const m of G.s.marches.slice()){for(const k in m.army)G.s.troops[k]+=m.army[k]}G.s.marches=[];for(const k in G.s.mines)G.s.mines[k].left=9e9;UI.openLands(null,'mine');return 1})()"); await W(400); n0 = await ev("Object.values(G.s.troops).reduce((a,b)=>a+b,0)"); await cl('[data-mq="jungle_food"]'); ck('D-33 gửi nhanh từ bảng Đại mỏ, còn ≥40% quân giữ thành', await ev("G.mineUsed()") == 1 and await ev("Object.values(G.s.troops).reduce((a,b)=>a+b,0)") >= n0 * .4); await ev("UI.close()")
            ck('D-34 mỗi thú đồng hành có tài riêng', await ev("(()=>{const o=G.hs().pet,a=F.gspd();G.hs().pet='worm';const b=F.gspd();G.hs().pet=o;return b>a+.14&&Object.keys(G.D.hunt.species).every(k=>G.D.hunt.pet.perk[k])})()"))
            # mở hết, lướt khắp bản đồ
            await ev("(()=>{G.s.b.castle=40;G.D.lands.forEach(l=>G.landOpen(l.id));for(let i=0;i<30;i++){G.warp+=3e4;G.tick()}return 1})()"); mx = 0
            for x, y in ((8200, 900), (8200, 2900), (8200, 4900), (8200, 6900), (5000, 6900), (1700, 6900), (1700, 4900), (5000, 4900), (700, 1300)):
                await ev(f"(Scenes.world.cameras.main.setZoom({.5 if v == 'dt' else .6}),Scenes.world.cameras.main.centerOn({x},{y}),1)"); await until("[...Scenes.world.tiles.m.values()].every(o=>o.im)", 8000); await W(250); mx = max(mx, await ev("Scenes.world.tiles.m.size"))
                if os.environ.get('SHOT'): await g.screenshot(path=f'/tmp/land_{v}_{x}_{y}.jpg', type='jpeg', quality=85)
            ck('D-27 lướt 9 vùng: bộ nhớ nền có trần', mx <= 24, f'{mx} ô'); ck('D-28 chỉ dựng vật quanh khung nhìn, dựng lại không rò tween', await ev("Scenes.world.layer.list.length<420&&(()=>{const n=Scenes.world.tweens.getTweens().length;for(let i=0;i<5;i++)Scenes.world.build();return Scenes.world.tweens.getTweens().length<=n+10})()"), await ev("Scenes.world.layer.list.length"))
            await ev("(Scenes.go('City'),1)"); await W(1500); ck('D-29 rời bản đồ trả bộ nhớ', await ev("Object.keys(Scenes.game.textures.list).filter(k=>/^w_\\d\\d$/.test(k)).length") <= 4); await g.reload(); await g.wait_for_selector('#title:not(.hidden)', timeout=60000); ck('D-30 tải lại giữ vùng đã mở', await ev("G.landCount()") == 8)
            # bản lưu cũ
            await ev("(()=>{G.frozen=true;const k=G.saveKey(),s=JSON.parse(localStorage.getItem(k));s.worldV=3;delete s.lands;delete s.mines;s.world.nodes.forEach(n=>{delete n.lv});s.marches=[{id:'m1',kind:'node',tid:'n999',pos:[1000,1000],name:'x',army:{infantry:50},hero:null,start:Date.now()-9e4,arrive:Date.now()-8e4,phase:'gather',gatherEnd:Date.now()-7e4}];localStorage.setItem(k,JSON.stringify(s));return 1})()"); await g.reload(); await g.wait_for_selector('#title:not(.hidden)', timeout=60000); ck('D-31 bản lưu v4 lên v5: không mất gì, đoàn quân cũ về được', await ev("(()=>{G.warp=6e5;G.tick();return G.s.marches.length==0&&G.s.world.nodes.every(n=>n.lv>=1)&&G.s.b.castle==40})()"))
            ck('D-35 mỗi vùng có trại và nhiệm vụ riêng', await ev("G.D.lands.every(l=>l.camp&&G.D.sidequests.some(q=>q.goal.type=='land'&&q.goal.id==l.id))&&(()=>{const q={goal:{type:'land',id:'jungle'}},a=G.questProgress(q)[0];G.landOpen('jungle');return a==0&&G.questProgress(q)[0]==1})()"))
            ck('D-32 không lỗi console', not errs, str(errs[:3])); await b.close()
    print(f'KẾT {sum(R)}/{len(R)}'); return 0 if all(R) else 1
sys.exit(asyncio.run(main()))
