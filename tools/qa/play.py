"""Chạy lệnh nhanh trong game: python3 tools/qa/play.py <view> <state|-> [JS | WAIT:ms | SHOT:file | CLICK:css] ..."""
from common import *
async def main():
    errs = []
    with Srv() as srv:
        async with async_playwright() as p:
            b = await launch(p); g = await page(b, srv, sys.argv[1], None if sys.argv[2] == '-' else sys.argv[2], errs)
            for js in sys.argv[3:]:
                if js.startswith('SHOT:'): await g.screenshot(path=js[5:], type='jpeg', quality=88)
                elif js.startswith('WAIT:'): await g.wait_for_timeout(int(js[5:]))
                elif js.startswith('CLICK:'): await g.click(js[6:], timeout=4000)
                else: print(await g.evaluate(js))
            await b.close()
    print('ERR', errs[:6]) if errs else None
asyncio.run(main())
