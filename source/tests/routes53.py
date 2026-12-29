from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile
os.chdir(Path(__file__).resolve().parents[1]);folder=Path('out/routes53')
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,folder)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True);ev=p.evaluate;errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(3000)
 p.goto((folder/'assets/local/index.html').resolve().as_uri());c=p.context.new_cdp_session(p);c.send('Page.resetNavigationHistory')
 def swipe(x,y,dx,dy,delay=18,shot='',check=False):
  ev('Promise.allSettled(document.getAnimations().filter(a=>a.effect.target.matches(".halfForm,.planPopup,#medDrawer section")).map(a=>a.finished))')
  for i in range(9):
   c.send('Input.dispatchTouchEvent',{'type':'touchStart' if i==0 else 'touchMove','touchPoints':[{'x':x+dx*i/8,'y':y+dy*i/8}]});p.wait_for_timeout(delay)
  if shot:p.screenshot(path=folder/(shot+'.png'))
  if check:assert ev('parseFloat(getComputedStyle(sheet).backgroundColor.split(",")[3])<.25')
  c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  if check:assert ev('!sheet.hidden&&sheet.getAnimations().length>0')
  p.wait_for_timeout(410)
 for i in [1,2,4,2,1,0]:
  left=i>ev('tab');swipe(291 if left else 100,380,-191 if left else 191,3,shot='slide'+str(i));assert ev('tab')==i,(i,ev('tab'),errors)
 swipe(310,380,-42,0);assert ev('tab===0');p.tap('nav [data-id="4"]');assert ev('tab===4&&!main.getAnimations().length')
 ev('navigate(9);render()');assert ev('main.getAnimations().length');p.wait_for_timeout(300);swipe(80,400,211,0);print(p.url,errors);assert ev('tab===9');ev('goBack()');assert ev('document.getAnimations().length');p.wait_for_timeout(260)
 ev('editMembers()');swipe(154,193,0,160,37);assert ev('!sheet.hidden');swipe(154,193,0,370,40,'half',True);assert ev('sheet.hidden')
 ev('editMembers()');swipe(154,193,0,225,1);assert ev('sheet.hidden'),errors
 ev('form("meds")');assert ev('sheet.getAnimations().length');p.wait_for_timeout(300);swipe(278,333,-180,0);assert ev('tab===4&&!sheet.hidden');ev('goBack()');assert ev('sheet.hidden&&document.getAnimations().length');assert not errors,errors;print('PASS swipes, tap, subpage isolation, fade, slow half, flick, return');b.close()
