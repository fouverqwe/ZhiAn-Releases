from pathlib import Path
import os,zipfile
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/drag-test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812},has_touch=True);p.set_default_timeout(2500);ev=p.evaluate;errors=[];p.on('pageerror',lambda e:errors.append(str(e)));cdp=p.context.new_cdp_session(p)
 p.goto(Path('out/drag-test/assets/local/index.html').resolve().as_uri());p.tap('nav [data-id="1"]');p.tap('.manageLink');ev('Promise.allSettled(sheet.getAnimations().map(a=>a.finished))');wait=p.wait_for_timeout
 def touch(k,y=0,x=34):
  cdp.send('Input.dispatchTouchEvent',{'type':'touch'+k,'touchPoints':[] if k in ['End','Cancel'] else [{'x':x,'y':y}]});wait(420 if k=='Start' else 240)
 def center(i):
  r=p.locator('.dragCat').nth(i).bounding_box();return r['y']+22
 orig=ev('db.boxes[0].categories');offsets=[]
 def begin(i,dy):
  global anchor
  r=p.locator('#sortCats .catRow').nth(i).bounding_box();y=center(i)+dy;anchor=(34-r['x'],y-r['y']);touch('Start',y);check(34,y)
 def check(x,y):
  r=p.locator('.catLift').bounding_box();offsets.append(max(abs(x-r['x']-anchor[0]),abs(y-r['y']-anchor[1])));assert offsets[-1]<1,offsets
  assert ev('!$(".catSlot").dataset.slot&&!$(".catLift").innerText.includes("第")&&!$(".catLift").innerText.includes("取消")')
 def move(x,y):
  touch('Move',y,x);check(x,y)
 begin(3,-12)
 for x,y in [(48,410),(40,220),(34,130),(34,119),(36,95)]:move(x,y)
 touch('End');assert ev('db.boxes[0].categories[0]')==orig[3];wait(900)
 ev('sheet.scrollTop=sheet.scrollHeight');begin(-3,12);move(34,790);assert ev('$("#sortCats").getBoundingClientRect().bottom<790');touch('End');assert ev('db.boxes[0].categories.at(-1)')==orig[-3];wait(900)
 ev('sheet.scrollTop=0');begin(1,0);move(34,560);p.screenshot(path='out/drag31.png');touch('Cancel');assert ev('db.boxes[0].categories[1]')==orig[0];wait(900)
 begin(1,6);move(34,800);wait(800);check(34,800);assert ev('sheet.scrollTop>100');touch('End');assert ev('db.boxes[0].categories.at(-1)')==orig[0];assert not errors,errors
 p.reload();assert ev('db.boxes[0].categories.at(-1)')==orig[0];print('PASS first/last, auto scroll, interrupt, reload. Max anchor error:',max(offsets));b.close()
