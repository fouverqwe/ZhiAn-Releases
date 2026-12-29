import os,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/alerts-test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812},has_touch=True,offline=True);p.set_default_timeout(3000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));ev=p.evaluate
 p.goto(Path('out/alerts-test/assets/local/index.html').resolve().as_uri())
 ev('''db=fresh();db.plans=Array.from({length:12},(_,i)=>({id:'p'+i,type:i===1?'复诊':'服药',who:person,name:i===1?'门诊复查':'早间服药',dose:i===1?'':'1 片',times:'08:00,20:00',start:shift(today(),1),end:i===1?'':shift(today(),61),gap:1}));db.meds=['维生素 C 片','退热贴','碘伏'].map((name,i)=>({name,id:'m'+i,count:i===2?'1':'10',low:'2',unit:'片',box:i===2?'外出':'家庭药箱',expiry:i===2?'':shift(today(),i===1?-1:15)}));commit()''')
 assert '库存不足' not in p.inner_text('main');p.screenshot(path='out/plans38.png')
 for w in (375,320):
  p.set_viewport_size({'width':w,'height':812});ev('db.large=innerWidth===320;render()')
  for i in [0,1,2,4,5,6,7,8,9]:
   ev('i=>{navigate(i);render();if(i!==1)main.insertAdjacentHTML("beforeend",`<div style="height:1900px"></div>`);main.scrollTop=400}',i)
   assert ev('scrollY===0&&(tab===1||main.scrollTop===400)'),(i,w,ev('[scrollY,main.scrollTop]'))
   if i in (7,8,9):
    assert ev('!$("nav").offsetHeight&&!$("header").offsetHeight&&main.clientHeight===innerHeight&&$("main>.pageBar").getBoundingClientRect().top===0&&$(".pageBar [aria-label=返回]").offsetHeight>=44'),(i,w)
   else:
    assert ev('Math.abs($("nav").getBoundingClientRect().bottom-innerHeight)<1&&$("header").offsetHeight>0&&$("header").getBoundingClientRect().top===0'),(i,w)
 p.set_viewport_size({'width':375,'height':812});ev('db.large=false;navigate(1);render()');p.select_option('#boxFilter','家庭药箱');p.screenshot(path='out/alert38.png');p.tap('[data-a=seeAlert]');assert '维生素 C 片' in p.inner_text('.alertRows') and '碘伏' not in p.inner_text('.alertRows');p.tap('[data-a=muteAlert]');p.wait_for_timeout(400);assert not p.locator('.stockAlert').count();p.reload();ev('navigate(1);render()');p.select_option('#boxFilter','家庭药箱');assert not p.locator('.stockAlert').count()
 ev('db.meds=db.meds.slice(0,1);delete db.meds[0].alertMute')
 for d in range(-1,18):
  ev('d=>{db.meds[0].expiry=shift(today(),d);render()}',d);assert bool(p.locator('.stockAlert').count())==(d in [-1,0,3,6,9,12,15]),d
 assert not errors,errors;print('PASS pinned bars, compact plans, alert calendar, scope and persistent mute');b.close()
