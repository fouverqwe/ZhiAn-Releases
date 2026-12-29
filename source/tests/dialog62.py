from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import os,sys
os.chdir(Path(__file__).resolve().parents[1]);root=Path('out/dialog62')
with ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,root)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True);ev=p.evaluate;p.set_default_timeout(3200);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'assets/local/index.html').resolve().as_uri())
 ev('''db=fresh();storageUI.initialize();db.meds.push({id:'m',box:'家庭药箱',count:'8',unit:'片',low:'2',name:'示例药品',expiry:'2020-01-01'});db.plans.push({id:'p',name:'示例药品',dose:'2 片',take:2,who:person,type:'服药',med:'m',start:today(),gap:1,times:'08:00'});commit();navigate(0);render()''')
 def check(sel):
  button=p.locator(sel).first;button.scroll_into_view_if_needed();pos=button.bounding_box();button.tap()
  ev('''window.anims=$('#deleteLayer').getAnimations({subtree:true});anims.forEach(a=>a.pause())''')
  assert ev('anims.length===2&&anims.every(a=>a.effect.getTiming().duration===300)')
  def frame(ms):
   ev('ms=>anims.forEach(a=>a.currentTime=ms)',ms);return ev('''()=>{const r=$('#deleteLayer section').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width]}''')
  start,mid,end=map(frame,[0,150,300]);print(sel,start,mid,end)
  assert abs(start[0]-pos['x']-pos['width']/2)<1 and abs(start[1]-pos['y']-pos['height']/2)<1
  assert abs(end[0]-196.5)<1 and abs(end[1]-421.5)<1 and start[2]<mid[2]<end[2] and mid[2]-start[2]>end[2]-mid[2]
  if '--demo' in sys.argv and 'undo' in sel:
   for ms in range(0,301,20):frame(ms);p.screenshot(path=root/f'frame{ms:03}.png')
  ev('anims.forEach(a=>a.finish())')
 check('[data-a=check]');p.keyboard.press('Escape');assert ev('!$("#deleteLayer")&&med("m").count==="8"')
 p.tap('[data-a=check]');p.tap('#deleteLayer .erase');p.wait_for_timeout(850);assert ev('med("m").count==="6"');p.tap('[data-a=history]');p.wait_for_timeout(480)
 check('[data-a=undo]');ev('goBack()');assert ev('med("m").count==="6"')
 p.emulate_media(reduced_motion='reduce');p.tap('[data-a=undo]');assert ev('!$("#deleteLayer").getAnimations({subtree:true}).length');p.tap('.restoreCheck');assert ev('med("m").count==="8"&&!Object.keys(db.done).length');assert not errors,errors
 print('PASS button origin, duration, ease-out, center, Escape, back, reduced motion and stock');b.close()
