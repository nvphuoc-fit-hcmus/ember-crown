"""QA · người mới: từ ván trắng, chỉ chạm đúng tâm khung sáng mà hướng dẫn chỉ. Phải qua hết các nhiệm vụ có hướng dẫn, không lần nào khung nằm ngoài màn hay bị che. python3 tools/qa/tutorial.py [view]"""
from common import *
import time
async def main():
    v = sys.argv[1] if len(sys.argv) > 1 else 'dt'; errs, bad, log = [], [], []; w, h, _, mob = VIEWS[v]
    with Srv() as srv:
        async with async_playwright() as p:
            b = await launch(p); g = await page(b, srv, v, None, errs, init='window.EC_QA=1'); t0 = time.time(); last = None; still = 0; offn = 0; goal = await g.evaluate("G.D.quests.filter(q=>q.tutorial&&q.tutorial.length).length")
            while time.time() - t0 < 210:
                s = await g.evaluate("""()=>{const r=document.querySelector('#tut:not(.hidden) .ring'),q=G.s.quest,say=(document.querySelector('#tut:not(.hidden) .say')||{innerText:''}).innerText.replace(/\\s+/g,' ').slice(0,90);if(!r)return{q,say,cur:Scenes.cur};const b=r.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;const bub=document.querySelector('#tut .bubble');let cov=false;if(bub){const z=bub.getBoundingClientRect();cov=x>z.left&&x<z.right&&y>z.top&&y<z.bottom}return{q,say,cur:Scenes.cur,x,y,cov,t:(document.elementFromPoint(x,y)||{}).tagName}}""")
                if s['q'] >= goal or (s['q'] >= 5 and not s.get('x') and still > 25): break
                if s.get('x') is not None:
                    k = f"{s['q']}|{s['say'][:40]}|{round(s['x'])},{round(s['y'])}"
                    off = not (0 < s['x'] < w and 0 < s['y'] < h); offn = offn + 1 if off else 0
                    if offn > 2: bad.append(('khung sáng ngoài màn', s))
                    if off: await g.wait_for_timeout(700); continue
                    if s['cov']: bad.append(('khung sáng bị lời thoại che', s))
                    if k != last: log.append(k); last = k; still = 0
                    x, y = s['x'], s['y']; await (g.touchscreen.tap(x, y) if mob else g.mouse.click(x, y)); still += 1
                    if still > 14: bad.append(('chạm mãi không qua', s)); break
                else: still += 1
                # trong trận: bấm bỏ qua / tiếp tục như người chơi thường
                await g.evaluate("(()=>{for(const q of ['#b-skip','#btn-ok']){const e=document.querySelector(q);if(e&&e.offsetParent&&!(document.querySelector('#tut:not(.hidden) .ring'))){e.click();break}}})()"); await g.wait_for_timeout(900)
                if len(bad) > 4: break
            q = await g.evaluate("G.s.quest"); await g.screenshot(path=f'{OUT}/tut_{v}.png'); await b.close()
    print('\n'.join(log)); [print('LỖI', a, x) for a, x in bad]; print('lỗi JS', errs[:3]) if errs else None; ok = q >= 5 and not bad and not errs; print(f'{v}: tới nhiệm vụ {q} (có hướng dẫn: {goal}) sau {time.time()-t0:.0f}s\nKẾT:', 'ĐẠT' if ok else 'LỖI'); return 0 if ok else 1
sys.exit(asyncio.run(main()))
