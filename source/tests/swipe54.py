from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile
os.chdir(Path(__file__).resolve().parents[1]);d=Path('out/gestures54')
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,d)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True);ev=p.evaluate;errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(3000)
 p.goto((d/'assets/local/index.html').resolve().as_uri());c=p.context.new_cdp_session(p);c.send('Page.resetNavigationHistory')
 ev('''db=fresh();for(let j=0;j<27;j++)db.notes.push({id:uid(),name:'体重',type:metricType,who:person,date:shift(today(),j-26),value:(58+j%5)+' kg'});navigate(2);render()''')
 def swipe(x,y,dx,expected):
  for i in range(10):
   c.send('Input.dispatchTouchEvent',{'type':'touchStart' if not i else 'touchMove','touchPoints':[{'x':x+dx*i/9,'y':y}]});p.wait_for_timeout(17)
  c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.wait_for_timeout(310);assert ev('tab')==expected,(ev('tab'),expected,errors)
 r=p.locator('.series').first.bounding_box();assert ev('$(".series").scrollWidth>$(".series").clientWidth');y=r['y']+r['height']/2
 swipe(305,y,-202,4);swipe(66,30,220,2);swipe(84,y,190,1);swipe(308,810,-220,2)
 p.tap('.trendHead button');p.wait_for_timeout(220);assert ev('tab===8 && main.querySelectorAll("article").length>=27');ev('goBack()');p.wait_for_timeout(210)
 ev('window.clips=[];const originalAnimate=Element.prototype.animate;Element.prototype.animate=function(k,o){const a=originalAnimate.call(this,k,o);clips.push(a);return a};editMembers()');assert ev('$(".memberList").getAnimations()[0].effect.getTiming().duration===265');p.wait_for_timeout(430);p.touchscreen.tap(160,55);assert ev('sheet.hidden && clips.length===4 && clips.slice(2).every(a=>a.effect.getTiming().duration===205 && a.playState==="running")');p.wait_for_timeout(420);assert not errors,errors;print('PASS 27-point graph both directions, header, nav, detail history, sheet rise and fall');b.close()
