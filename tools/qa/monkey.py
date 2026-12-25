"""QA · Test khỉ + bất biến: bấm ngẫu nhiên hàng trăm lần trên mọi màn, tua giờ, đổi cảnh; sau mỗi bước kiểm luật bất biến.
python3 tools/qa/monkey.py [view] [state] [giây] [seed]   → KẾT: ĐẠT / danh sách lỗi kèm chuỗi thao tác để dựng lại"""
from common import *
import random, time
INV = r"""()=>{const s=G.s,bad=[],chk=(o,p)=>{for(const k in o){const v=o[k];if(typeof v=='number'){if(!Number.isFinite(v))bad.push(p+k+'='+v)}else if(v&&typeof v=='object'&&p.length<60)chk(v,p+k+'.')}};
chk({res:s.res,troops:s.troops,bag:s.bag,b:s.b,gems:s.gems,stats:s.stats,live:s.live,shop:s.shop,vip:s.vip,hunt:s.hunt},'');
for(const k in s.res)if(s.res[k]<0)bad.push('âm res.'+k+'='+s.res[k]);for(const k in s.troops)if(s.troops[k]<0||s.troops[k]%1)bad.push('quân '+k+'='+s.troops[k]);for(const k in s.bag)if(s.bag[k]<0||s.bag[k]%1)bad.push('túi '+k+'='+s.bag[k]);
if(s.gems<0||s.gems%1)bad.push('gems='+s.gems);if(s.live&&s.live.hol&&(s.live.hol.cur<0||s.live.hol.cur%1))bad.push('hol='+s.live.hol.cur);
if(s.queue.length>F.builders())bad.push('hàng xây vượt thợ '+s.queue.length+'>'+F.builders());if(G.marchUsed()>F.maxMarches()+1||G.mineUsed()>F.mineSlots())bad.push('quá số đoàn '+s.marches.length);
for(const id in s.b)if(s.b[id]>D_(id))bad.push(id+' vượt cấp tối đa');function D_(id){return G.D.buildings[id].max}
for(const m of s.marches)if((m.phase=='go'&&m.arrive<G.now()-15000)||(m.phase=='back'&&m.home<G.now()-15000))bad.push('đoàn kẹt '+m.phase+' '+m.name);
if(s.queue.some(q=>q.end<G.now()-5000))bad.push('xây kẹt');if(s.items.length>G.D.gear.invMax+3)bad.push('kho đồ tràn '+s.items.length);
const txt=document.querySelector('#ui').innerText+(document.querySelector('#modal')||{}).innerText;const m=txt.match(/.{0,20}(undefined|NaN|\[object|Infinity).{0,20}/);if(m)bad.push('chữ lỗi: '+m[0]);
const vis=['Battle','Hunt'].includes(Scenes.cur)||!document.querySelector('#nav').classList.contains('hidden');if(!vis)bad.push('mất thanh điều hướng ở '+Scenes.cur);return bad}"""
async def main():
    view, state, sec, seed = (sys.argv[1:] + ['dt', 'giua', '120', '1'][len(sys.argv) - 1:])[:4]; rnd = random.Random(int(seed)); errs, log, bad, n = [], [], [], 0
    with Srv() as srv:
        async with async_playwright() as p:
            b = await launch(p); g = await page(b, srv, view, state, errs); w, h, _, mob = VIEWS[view]; t0 = time.time()
            await g.evaluate("(()=>{window.confirm=()=>false;window.alert=()=>{};G.s.huntTut=1;return 1})()")
            while time.time() - t0 < float(sec) and len(bad) < 5:
                n += 1; k = rnd.random(); act = ''
                try:
                    if k < .62:   # bấm một nút đang thấy, trừ nút xóa dữ liệu / đăng xuất / nạp lại trang
                        act = await g.evaluate("""r=>{const L=[...document.querySelectorAll('button,.bcard,.card,.job,[data-ht],[data-open],#me-chip,#res-gem')].filter(e=>{const q=e.getBoundingClientRect();if(!q.width||q.top<0||q.bottom>innerHeight||q.left<0||q.right>innerWidth||/m-reset|m-import|pf-logout|btn-logout|btn-new/.test(e.id)||e.dataset.gfx)return false;const h=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return h&&(e.contains(h)||h.contains(e))});if(!L.length)return 'trống';const e=L[Math.floor(r*L.length)];const s=(e.id||e.className)+' “'+(e.innerText||'').trim().slice(0,18)+'”';const o={bubbles:true,cancelable:true,clientX:e.getBoundingClientRect().left+5,clientY:e.getBoundingClientRect().top+5};e.dispatchEvent(new PointerEvent('pointerdown',o));e.dispatchEvent(new PointerEvent('pointerup',o));if(e.isConnected)e.click();return s}""", rnd.random())
                    elif k < .80: x, y = rnd.randint(5, w - 5), rnd.randint(60, h - 5); act = f'chạm {x},{y}'; await (g.touchscreen.tap(x, y) if mob else g.mouse.click(x, y))
                    elif k < .86: x, y = rnd.randint(80, w - 80), rnd.randint(120, h - 120); act = 'kéo'; await g.mouse.move(x, y); await g.mouse.down(); await g.mouse.move(rnd.randint(5, w - 5), rnd.randint(60, h - 5), steps=4); await g.mouse.up()
                    elif k < .93: q = rnd.choice([20, 90, 600, 3600, 6 * 3600, 86400]); act = f'tua {q}s'; await g.evaluate(f"(()=>{{G.warp({q})}})()") if False else await g.evaluate(f"(()=>{{G.warp=(G.warp||0)+{q}*1000;G.tick();return 1}})()")
                    elif k < .97: act = 'Escape'; await g.keyboard.press('Escape')
                    else: act = 'đổi cảnh'; await g.evaluate("(()=>{if(!['Battle','Hunt'].includes(Scenes.cur))Scenes.go(Scenes.cur=='City'?'World':'City');return 1})()")
                except Exception as e: act += ' !' + str(e)[:80]
                log.append(act); await g.wait_for_timeout(rnd.choice([20, 60, 150, 400]))
                if n % 6 == 0:
                    try: r = await g.evaluate(INV)
                    except Exception as e: r = ['trang chết: ' + str(e)[:120]]
                    for x in r:
                        if x not in [q[0] for q in bad]: bad.append((x, log[-8:])); await g.screenshot(path=f'{OUT}/monkey_{view}_{seed}_{len(bad)}.png')
            # thoát trận nếu còn, rồi thử giao diện còn phản hồi
            await g.evaluate("(()=>{const r=document.querySelector('#reveal');r&&r.remove();UI.isOpen()&&UI.close();return 1})()"); await g.wait_for_timeout(300)
            alive = await g.evaluate("(()=>{G.tick();UI.openMenu();const o=UI.isOpen();UI.close();return o})()"); heap = await g.evaluate("performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):0"); await b.close()
    errs = sorted(set(e for e in errs if 'WebGL' not in e))
    print(f'{view}/{state} seed {seed}: {n} thao tác · bộ nhớ {heap}MB · còn phản hồi: {alive}')
    for x, l in bad: print('  BẤT BIẾN', x, '|', ' → '.join(l))
    for e in errs[:8]: print('  LỖI JS', e[:260])
    print('KẾT: ĐẠT' if alive and not bad and not errs else 'KẾT: LỖI'); sys.exit(0 if alive and not bad and not errs else 1)
asyncio.run(main())
