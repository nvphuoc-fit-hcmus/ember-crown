"""QA · thời gian tải trên mạng giả lập (4G trung bình 9 Mbps, trễ 80 ms): tới màn đầu, vào thành, mở bản đồ lần đầu."""
import common, sys
from common import *
import time
if len(sys.argv) > 1 and os.path.isdir(sys.argv[1]): common.ROOT = sys.argv[1]
async def main():
    with Srv() as srv:
        async with async_playwright() as p:
            for name, mbps in (('4G 9Mbps', 9), ('3G nhanh 1.6Mbps', 1.6)):
                b = await launch(p); c = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True); g = await c.new_page(); s = await c.new_cdp_session(g); await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 80, 'downloadThroughput': mbps * 125000, 'uploadThroughput': 250000}); tot = [0]; s.on('Network.loadingFinished', lambda e: tot.__setitem__(0, tot[0] + e['encodedDataLength']))
                async def cdn(r): await (r.fulfill(path=common.ROOT + '/mobile/node_modules/phaser/dist/phaser.min.js') if 'phaser' in r.request.url else r.fulfill(body='', content_type='text/css'))
                await g.route('**/cdn.jsdelivr.net/**', cdn); t = time.time(); await g.goto(f'http://127.0.0.1:{srv.p}/index.html', wait_until='commit'); await g.wait_for_selector('#title:not(.hidden)', timeout=180000); a = time.time() - t; k = tot[0]; await g.evaluate("document.querySelector('#btn-start').click()"); await g.wait_for_timeout(700); t = time.time(); await g.evaluate("(Scenes.go('World'),1)"); await g.wait_for_function("Scenes.cur=='World'", timeout=180000); print(f'{name}: màn đầu {a:.1f}s ({k/1e6:.1f}MB) · bản đồ lần đầu chờ thêm {time.time()-t:.1f}s', flush=True); await b.close()
asyncio.run(main())
