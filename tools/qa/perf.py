"""QA · hiệu năng: thời gian JS mỗi khung (không phụ thuộc card đồ họa), rò bộ nhớ khi đổi cảnh/mở bảng nhiều lần. python3 tools/qa/perf.py [thư mục game khác để so]"""
import common, sys
from common import *
if len(sys.argv) > 1 and os.path.isdir(sys.argv[1]): common.ROOT = ROOT_ = sys.argv[1]
MEAS = "ms=>new Promise(r=>{const g=Scenes.game,a=[];let t=0;const p=()=>{t=performance.now()},q=()=>{a.push(performance.now()-t)};g.events.on('prestep',p);g.events.on('postrender',q);setTimeout(()=>{g.events.off('prestep',p);g.events.off('postrender',q);a.sort((x,y)=>x-y);r({n:a.length,med:+a[a.length>>1].toFixed(2),p95:+a[a.length*.95|0].toFixed(2)})},ms)})"
async def main():
    errs = []
    with Srv() as srv:
        async with async_playwright() as p:
            b = await launch(p)
            for v in ('dt', 'pc'):
                g = await page(b, srv, v, 'giua', errs, init='window.EC_QA=1'); await g.wait_for_timeout(1500); print(v, 'Thành', await g.evaluate(MEAS, 3000)); await g.evaluate("(Scenes.go('World'),1)"); await g.wait_for_timeout(1800); print(v, 'Bản đồ', await g.evaluate(MEAS, 3000))
                await g.evaluate("(()=>{const c=G.s.world.camps.filter(c=>c.level<=6)[0];const r=G.march(G.target('camp',c.id),{infantry2:150,archer2:150,cavalry2:120,mage2:120},'aldric');r.m.arrive=G.now()-10;r.m.start=G.now()-4000;G.tick();return 1})()"); await g.wait_for_timeout(2500); print(v, 'Trận', await g.evaluate(MEAS, 3000)); await g.context.close()
            g = await page(b, srv, 'dt', 'giua', errs, init='window.EC_QA=1'); c = await g.context.new_cdp_session(g)
            async def heap():
                await c.send('HeapProfiler.collectGarbage'); return await g.evaluate("[Math.round(performance.memory.usedJSHeapSize/1e5)/10,document.querySelectorAll('*').length,Object.keys(Scenes.game.textures.list).length,Object.values(G.listeners).reduce((a,x)=>a+x.length,0)]")
            await g.wait_for_timeout(1500); h0 = None
            for i in range(24):
                await g.evaluate("i=>{Scenes.go(i%2?'City':'World');return 1}", i); await g.wait_for_timeout(500)
                for q in ("UI.openEvents&&UI.openEvents()", "window.StoreUI&&StoreUI.open()", "UI.openBuilding('tavern')", "UI.openProfile('me')"): await g.evaluate(f"({q},1)"); await g.wait_for_timeout(90)
                await g.evaluate("(UI.close(),1)")
                if i == 5: h0 = await heap()
            h1 = await heap(); print('Bộ nhớ sau 6 vòng [MB, thẻ DOM, texture, listener]:', h0, '→ sau 24 vòng:', h1); leak = h1[0] - h0[0]; good = leak < 12 and h1[2] - h0[2] <= 2 and h1[3] == h0[3] and h1[1] - h0[1] < 60; print('KẾT:', 'ĐẠT' if leak < 12 and h1[2] - h0[2] <= 2 and h1[3] == h0[3] and h1[1] - h0[1] < 60 else 'CÓ RÒ RỈ', f'(+{leak:.1f}MB)'); await b.close()
    print('lỗi', errs[:3]) if errs else None
    return 0 if good and not errs else 1
rc = asyncio.run(main()); sys.exit(rc or 0)
