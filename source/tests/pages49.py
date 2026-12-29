from pathlib import Path
import os,zipfile
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1]);d=Path('out/pages49')
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,d)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,offline=True);ev=p.evaluate;p.set_default_timeout(3000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.Phone={load:()=>'',save:()=>'',alerts:()=>true,exact:()=>true}''');p.goto((d/'assets/local/index.html').resolve().as_uri())
 for w,h in [(393,843),(320,700),(412,915)]:
  p.set_viewport_size({'width':w,'height':h});ev('db.large=innerWidth===320;render()')
  for name,action in [('daily','planEntry.open();$("[data-plan=daily]").click()'),('once','planEntry.open();$("[data-plan=once]").click()'),('course','planEntry.open();$("[data-plan=course]").click()'),('stock','form("meds")'),('case','form("notes","",{type:"病历"})'),('box','storageUI.manage()'),('members','navigate(4);render();editMembers()')]:
   ev(action);ev('Promise.allSettled(sheet.getAnimations({subtree:true}).map(a=>a.finished))');f=p.locator('#sheet>form');r=f.bounding_box();t=f.locator('h2').first.bounding_box();print(w,name,round(r['y']),round(t['y']))
   if w==393:p.screenshot(path=d/(name+'.png'))
   if name in ['once','members']:
    ratio=.85 if name=='members' else .65;assert abs(r['height']-ratio*h)<1 and abs(r['y']-(1-ratio)*h)<1 and ev('main.inert');ev('goBack()')
   else:
    assert r['y']==0 and t['y']<24 and abs(t['x']+t['width']/2-w/2)<1 and ev('sheet.scrollWidth<=innerWidth')
    ev('sheet.scrollTop=sheet.scrollHeight');p.tap('.pageBar button');assert ev('sheet.hidden')
  ev('navigate(0);render()')
 assert not errors,errors;b.close()
