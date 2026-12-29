from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile
os.chdir(Path(__file__).resolve().parents[1]);folder=Path('out/pull52')
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,folder)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True);ev=p.evaluate;errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(2500)
 p.goto((folder/'assets/local/index.html').resolve().as_uri());c=p.context.new_cdp_session(p)
 def swipe(y,end,x=174,dx=0,cancel=False,follow=True):
  ev('Promise.allSettled(document.getAnimations().filter(a=>a.effect.target.matches(".halfForm,.planPopup,#medDrawer section")).map(a=>a.finished))')
  for i in range(9):
   c.send('Input.dispatchTouchEvent',{'type':'touchStart' if i==0 else 'touchMove','touchPoints':[{'x':x+dx*i/8,'y':y+(end-y)*i/8}]});p.wait_for_timeout(11)
  if follow:assert ev('!!document.querySelector(".pulling")'),(x,y,end,ev('document.elementFromPoint(174,'+str(y)+').outerHTML.slice(0,120)'))
  c.send('Input.dispatchTouchEvent',{'type':'touchCancel' if cancel else 'touchEnd','touchPoints':[]});p.wait_for_timeout(410);assert ev('!document.querySelector(".pulling")')
 ev('navigate(4);render();editMembers()');f=p.locator('.memberList');assert abs(f.bounding_box()['height']-843*.85)<1;p.screenshot(path=folder/'members.png')
 swipe(250,341);assert f.is_visible() and abs(f.bounding_box()['y']-843*.15)<1
 swipe(753,815);assert f.is_visible()
 swipe(265,810,cancel=True);assert f.is_visible()
 swipe(250,265,dx=105,follow=False);assert f.is_visible()
 swipe(280,815);assert ev('sheet.hidden && tab===4')
 ev('db.people.push(...Array.from({length:16},(_,i)=>"家人"+i));editMembers()');swipe(670,270,follow=False);assert ev('$(".memberList").scrollTop>0');swipe(295,809,follow=False);assert f.is_visible();ev('goBack();navigate(0);render();planEntry.open()');swipe(510,640);assert p.is_visible('.planPopup');swipe(528,820);assert ev('sheet.hidden')
 ev('planEntry.open();$("[data-plan=once]").click()');p.fill('[name=name]','示例药物');swipe(490,582);assert p.input_value('[name=name]')=='示例药物';ev('$(".medOpen").click()');swipe(440,805);assert ev('!$("#medDrawer") && !sheet.hidden');swipe(405,805);assert ev('sheet.hidden && !Object.keys(db.done).length');assert not errors,errors;print('PASS button, blank, input, native scroll, cancel, horizontal, near bottom, short flick, nested drawer');b.close()
