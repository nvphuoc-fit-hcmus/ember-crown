"""QA · Quét UI: mở mọi bảng × cỡ màn hình × giai đoạn chơi, tự tìm lỗi bố cục. python3 tools/qa/ui_audit.py [view,view] [state,state] [bảng]"""
from common import *
PANELS = {
 'dai_luc': "UI.openLands()", 'dai_mo': "(G.landOpen('jungle'),UI.openLands(null,'mine'))", 'mo_lon': "(G.landOpen('jungle'),UI.openTarget('mine','jungle_food'))", 'cua_ai': "UI.openTarget('pass','jungle')", 'gui_mo': "(G.landOpen('jungle'),UI.openMarch('mine','jungle_food'))", 'tan_vuong': "UI.openEvents('nk')", 'giua_tuan': "(()=>{G.warp=(G.warp||0)+(LiveCal.addDays(LiveCal.weekStart(G.now()),8)+36e5*10-G.now());G.tick();UI.openEvents('mid')})()", 'ev_trum': "UI.openEvents('boss')", 'dau_truong': "UI.openArena()", 'vien_chinh': "UI.openExp()",
 'ev_hub': "UI.openEvents('hub')", 'ev_le': "UI.openEvents('holiday')", 'ev_dua': "UI.openEvents('race')", 'ev_giatoc': "UI.openEvents('duel')", 'ev_somua': "UI.openEvents('pass')", 'ev_lich': "UI.openEvents('cal')", 'ev_diemdanh': "UI.openEvents('login')", 'hom_thu': "UI.openReports('mail')",
 'ch_noibat': "StoreUI.open('hot')", 'ch_ngay': "StoreUI.open('day')", 'ch_chuoi': "StoreUI.open('chain')", 'ch_the': "StoreUI.open('card')", 'ch_gem': "StoreUI.open('gem')", 'ch_ls': "StoreUI.open('log')", 'pop_dau': "StoreUI.offer('first')", 'pop_dp': "(Store.onCastle(15),StoreUI.offer('boost15'))", 'xacnhan': "StoreUI.confirm('builder')",

 'thanh': '0', 'bando': "Scenes.go('World')", 'su_kien_ngay': "UI.openEvents('daily')", 'su_kien_tuan': "UI.openEvents('week')", 'vongquay': "UI.openEvents('wheel')", 'tui': 'UI.openBag()', 'tui_shop': "UI.openBag('shop')",
 'ho_so': "UI.openProfile('me')", 'chien_luc': "UI.openProfile('power')", 'vip': "UI.openProfile('vip')", 'nap': "UI.openProfile('topup')", 'nv_phu': 'UI.openChores()', 'nv_phu2': "UI.openChores('side')", 'thanh_tuu': 'UI.openAch()', 'bao_cao': 'UI.openReports()', 'tuy_chon': 'UI.openMenu()',
 'lau_dai': "UI.openBuilding('castle')", 'hoc_vien': "UI.openBuilding('castle','research')", 'doanh_trai': "UI.openBuilding('barracks')", 'anh_hung': "UI.openBuilding('tavern')", 'nong_trai': "UI.openBuilding('farm')", 'nha_kho': "UI.openBuilding('warehouse')", 'cho': "UI.openBuilding('market')", 'ren': "UI.openBuilding('forge')", 'cong': "UI.openBuilding('gate')", 'khu': "UI.openZone('military')",
 'san': "UI.openHunt('hunt')", 'hang': "UI.openHunt('lair')", 'trai': "UI.openHunt('camp')", 'so_tay': "UI.openHunt('book')", 'quai': "UI.openTarget('beast',(G.hs().beasts[0]||{}).id)", 'trai_quai': "UI.openTarget('camp',G.s.world.camps[0].id)", 'xuat_quan': "UI.openMarch('camp',G.s.world.camps[0].id)", 'mo': "UI.openTarget('node',G.s.world.nodes[0].id)", 'thanh_tri': "UI.openTarget('hold','thorn')",
}
LINT = r"""(mob)=>{const vw=innerWidth,vh=innerHeight,out=[],seen=new Set();
const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!='hidden'&&c.display!='none'&&+c.opacity>.05&&r.bottom>0&&r.right>0&&r.top<vh&&r.left<vw};
const name=e=>{let s=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className=='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'');const t=(e.innerText||'').trim().replace(/\s+/g,' ').slice(0,34);return s+(t?' “'+t+'”':'')};
const add=(k,e,i)=>{const n=k+'|'+name(e);if(seen.has(n))return;seen.add(n);out.push([k,name(e),i])};
const modal=document.querySelector('#modal:not(.hidden) .panel'),root=modal||document.querySelector('#ui')||document.body;
const clipAnc=e=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const o=getComputedStyle(p);if(/(auto|scroll|hidden)/.test(o.overflowX+o.overflowY)){const a=e.getBoundingClientRect(),b=p.getBoundingClientRect();if(a.bottom<=b.top+2||a.top>=b.bottom-2||a.right<=b.left+2||a.left>=b.right-2)return true}}return false};
for(const e of root.querySelectorAll('*')){if(!vis(e)||clipAnc(e))continue;const r=e.getBoundingClientRect(),c=getComputedStyle(e),own=[...e.childNodes].some(n=>n.nodeType==3&&n.nodeValue.trim());
 if(e.tagName=='IMG'&&e.complete&&!e.naturalWidth)add('ẢNH HỎNG',e,e.src.split('/').pop());
 if(own){const t=e.innerText||'';if(/undefined|NaN|\[object|null/.test(t))add('CHỮ LỖI',e,t.slice(0,60));
  if(parseFloat(c.fontSize)<(mob?10:9.5))add('CHỮ QUÁ NHỎ',e,c.fontSize);
  if(c.textOverflow!='ellipsis'&&/hidden|clip/.test(c.overflowX)&&e.scrollWidth>e.clientWidth+2)add('CHỮ BỊ CẮT',e,e.scrollWidth+'>'+e.clientWidth);
  if(c.textOverflow=='ellipsis'&&e.scrollWidth>e.clientWidth+2)add('CHỮ BỊ RÚT GỌN',e,e.scrollWidth+'>'+e.clientWidth)}
 if((r.right>vw+3||r.left<-3)&&!e.closest('svg')&&c.position!='fixed'){let sc=false;for(let p=e.parentElement;p;p=p.parentElement)if(/(auto|scroll|hidden)/.test(getComputedStyle(p).overflowX)&&p.scrollWidth>p.clientWidth){sc=p!==document.body&&p.id!=='ui';break}if(!sc)add('TRÀN MÀN HÌNH',e,Math.round(r.left)+'..'+Math.round(r.right)+'/'+vw)}
 const act=e.tagName=='BUTTON'||e.onclick||e.tagName=='SELECT'||(e.tagName=='INPUT'&&e.type!='range');
 if(act&&!e.disabled){if(mob&&Math.min(r.width,r.height)<30)add('NÚT KHÓ BẤM',e,Math.round(r.width)+'×'+Math.round(r.height));
  const x=Math.min(vw-2,Math.max(2,r.left+r.width/2)),y=Math.min(vh-2,Math.max(2,r.top+r.height/2)),h=document.elementFromPoint(x,y);if(h&&r.top>=0&&r.bottom<=vh&&!e.contains(h)&&!h.contains(e)&&c.pointerEvents!='none'){let hid=false;for(let p=e.parentElement;p&&p!==root;p=p.parentElement){const b=p.getBoundingClientRect(),o=getComputedStyle(p);if(/(auto|scroll|hidden)/.test(o.overflowY)&&(y>b.bottom||y<b.top))hid=true}if(!hid)add('NÚT BỊ CHE',e,'bởi '+name(h))}}}
for(const e of root.querySelectorAll('div,span,b,small,i')){const c=getComputedStyle(e),q=e.parentElement;if(!q||c.position=='absolute'||c.position=='fixed'||c.display=='inline'||c.transform!='none'||!vis(e))continue;const o=getComputedStyle(q);if(o.overflowX!='visible'||o.display=='contents')continue;const x=e.getBoundingClientRect(),y=q.getBoundingClientRect();if(x.width>y.width+4&&y.width>20)add('RỘNG HƠN KHUNG CHA',e,Math.round(x.width)+'>'+Math.round(y.width))}
if(modal){const r=modal.getBoundingClientRect();if(r.height>vh+2||r.top<-2)add('BẢNG QUÁ CAO',modal,Math.round(r.height)+'/'+vh);if(modal.scrollWidth>modal.clientWidth+3&&getComputedStyle(modal).overflowX!='hidden')add('BẢNG CUỘN NGANG',modal,modal.scrollWidth+'>'+modal.clientWidth)}
else{const L=[...root.querySelectorAll('button,.job,#quest,#hud>*')].filter(vis),R=L.map(e=>[e,e.getBoundingClientRect()]);for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const[a,x]=R[i],[b,y]=R[j];if(a.contains(b)||b.contains(a))continue;const w=Math.min(x.right,y.right)-Math.max(x.left,y.left),h=Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top);if(w>4&&h>4&&w*h>.12*Math.min(x.width*x.height,y.width*y.height))add('ĐÈ NHAU',a,'với '+name(b))}}
return out}"""
async def main():
    vs = sys.argv[1].split(',') if len(sys.argv) > 1 else list(VIEWS); st = sys.argv[2].split(',') if len(sys.argv) > 2 else list(STATES); only = sys.argv[3].split(',') if len(sys.argv) > 3 else None; agg = {}; errs = []
    with Srv() as srv:
        async with async_playwright() as p:
            for v in vs:
                for s in st:
                    b = await launch(p); g = await page(b, srv, v, s, errs); mob = VIEWS[v][3]; await g.wait_for_timeout(300); await g.evaluate("document.querySelector('#toasts').innerHTML=''")
                    for n, js in PANELS.items():
                        if only and n not in only: continue
                        try:
                            await g.evaluate(f"(()=>{{UI.isOpen()&&UI.close();{'' if n in ('thanh','bando') else ''}{js};document.querySelector('#toasts').innerHTML=''}})()"); await g.wait_for_timeout(1300 if n == 'bando' else 260)
                            for k, e, i in await g.evaluate(LINT, mob): agg.setdefault((k, n, e), {}).setdefault(str(i), []).append(v + '/' + s)
                            if os.environ.get('SHOT'): await g.screenshot(path=f'{OUT}/ui_{v}_{s}_{n}.png')
                        except Exception as x: agg.setdefault(('KHÔNG MỞ ĐƯỢC', n, str(x)[:150]), {}).setdefault('', []).append(v + '/' + s)
                    await b.close()
    rows = [(k, n, e, i, w) for (k, n, e), d in agg.items() for i, w in d.items()]; cnt = {}
    for r in rows: cnt[r[0]] = cnt.get(r[0], 0) + 1
    json.dump(rows, open(OUT + '/ui_audit.json', 'w'), ensure_ascii=False, indent=0); print('TỔNG', len(rows), cnt, 'lỗi JS', len(set(errs)), list(set(errs))[:4]); [print(' ', r[0], '|', r[1], '|', r[2][:90], '|', r[3], '|', ','.join(r[4])) for r in rows[:40]]; return 1 if rows or errs else 0
rc = asyncio.run(main()); sys.exit(rc or 0)
