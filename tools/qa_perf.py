"""QA: đo FPS từng cảnh và thời gian tải (Chrome headless, GPU phần mềm — con số thấp hơn máy thật)."""
import asyncio, os, sys, time
sys.argv = ['x', 'desktop']
__file__ = '/home/claude/ember/tools/qa_play.py'
exec(open(__file__).read().split("async def main():")[0])
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = await b.new_page(viewport={'width': 1280, 'height': 760})
        async def cdn(route):
            u = route.request.url
            if 'phaser' in u: await route.fulfill(path=PHASER, content_type='application/javascript')
            else: await route.fulfill(body='', content_type='text/css')
        await page.route('https://cdn.jsdelivr.net/**', cdn)
        t0 = time.time()
        await page.goto(f'http://127.0.0.1:{PORT}/index.html'); await page.evaluate('localStorage.clear()'); await page.reload()
        t1 = time.time(); await page.wait_for_selector('#title:not(.hidden)', timeout=60000)
        print(f'Tải tới màn tiêu đề: {time.time() - t1:.2f}s')
        await page.click('#btn-start'); await page.wait_for_timeout(1000)
        await page.evaluate("__game.give({food:5e5,wood:5e5,gold:2e5}); Object.assign(G.s.b,{castle:10,farm:10,sawmill:10,mine:10,barracks:10,tavern:10,warehouse:10}); G.s.troops={infantry:300,archer:250,cavalry:250,mage:200}; G.s.heroes.morwen={lv:10,xp:0}; G.s.cleared={thorn:1,ashfort:1,keep:1}; Scenes.go('City')")
        async def fps(name, ms=4000):
            await page.wait_for_timeout(800)
            v = await page.evaluate(f"new Promise(r=>{{let n=0,t0=performance.now();function f(){{n++; if(performance.now()-t0<{ms}) requestAnimationFrame(f); else r(n*1000/(performance.now()-t0));}} requestAnimationFrame(f);}})")
            objs = await page.evaluate("Scenes.game.scene.getScenes(true)[0].children.list.length")
            print(f'{name:8s} FPS {v:5.1f}  · {objs} đối tượng gốc')
            return v
        await page.evaluate("Scenes.game.loop.sleep()"); await fps('Nền (Phaser ngủ)', 2500); await page.evaluate("Scenes.game.loop.wake()")
        await fps('City')
        await page.evaluate("Scenes.city.children.list.forEach((o,i)=>{ if(i>0) o.setVisible(false) })"); await fps('City chỉ ảnh nền')
        await page.evaluate("Scenes.city.children.list.forEach(o=>o.setVisible(true)); Scenes.city.children.list.filter(o=>o.type==='ParticleEmitter').forEach(o=>o.setVisible(false))"); await fps('City không hạt')
        await page.evaluate("Scenes.city.children.list.forEach(o=>o.setVisible(true)); Scenes.city.children.list.filter(o=>o.type==='Text').forEach(o=>o.setVisible(false)); Scenes.city.children.list.filter(o=>o.type==='Container').forEach(c=>c.list.forEach(x=>{ if(x.type==='Text') x.setVisible(false) }))"); await fps('City không chữ')
        await page.evaluate("Scenes.city.children.list.forEach(o=>o.setVisible(true)); Scenes.city.children.list.filter(o=>o.type==='Container').forEach(c=>c.list.forEach(x=>{ if(x.type==='Graphics') x.setVisible(false); x.type==='Text' && x.setVisible(true) }))"); await fps('City không Graphics')
        await page.evaluate("Scenes.city.children.list.forEach(o=>o.setVisible(o.type!=='Container'))"); await fps('City không công trình')
        await page.evaluate("Scenes.city.children.list.forEach(o=>o.setVisible(!(o.type==='Rectangle')))"); await fps('City bỏ lớp nắng ADD')
        await page.evaluate("Scenes.city.children.list.forEach(o=>o.setVisible(!(o.type==='Rectangle'||o.type==='Ellipse')))"); await fps('+ bỏ bóng mây')
        await page.evaluate("Scenes.go('City')"); await page.wait_for_timeout(500)
        await page.evaluate("Scenes.game.renderer.resize ? 0 : 0; Scenes.city.cameras.main.setZoom(1.5)"); await fps('City zoom 1.5')
        await page.evaluate("Scenes.go('World')"); await fps('World')
        await page.evaluate("UI.openMarch('hold','citadel')"); await page.wait_for_timeout(300); await page.click('#btn-go')
        await page.evaluate('__game.warp(40)'); await page.wait_for_timeout(2200); await fps('Battle', 6000)
        heap = await page.evaluate('performance.memory ? Math.round(performance.memory.usedJSHeapSize/1e6) : -1')
        print(f'JS heap: {heap} MB')
        await b.close()
asyncio.run(run())
