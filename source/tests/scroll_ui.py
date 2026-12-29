import os,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/scroll-test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812},has_touch=True);p.context.set_offline(True);ev=p.evaluate
 p.goto(Path('out/scroll-test/assets/local/index.html').resolve().as_uri());cdp=p.context.new_cdp_session(p)
 def fixed():return ev('''[scrollY,...['header','#search','#categories>button:first-child','.manageLink','.addStock','nav'].map(s=>$(s).getBoundingClientRect().top)]''')
 def swipe(sel):
  r=p.locator(sel).bounding_box();x=r['x']+r['width']*.43
  for i in range(14):
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart' if not i else 'touchMove','touchPoints':[{'x':x,'y':r['y']+r['height']*(.75-i*.04)}]});p.wait_for_timeout(18)
  p.wait_for_timeout(130);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.wait_for_timeout(300)
 for w,h in [(375,812),(320,640)]:
  p.set_viewport_size({'width':w,'height':h});ev('''db=fresh();db.large=innerWidth===320;db.meds=Array.from({length:50},(_,i)=>({id:'m'+i,name:'药品 '+(i+1),box:'家中',category:'分类 '+(i%25+1),unit:'片',count:'12',expiry:'2029-02-01'}));storageUI.initialize();tab=1;render()''');base=fixed();swipe('#catScroll');assert fixed()==base and ev('$("#catScroll").scrollTop>0&&$("#results").scrollTop===0');left=ev('$("#catScroll").scrollTop');swipe('#results');assert fixed()==base and ev('$("#results").scrollTop>0') and ev('$("#catScroll").scrollTop')==left
  if w==375:p.screenshot(path='out/scroll26.png')
  ev('$("#results").scrollTop=99999;$("#catScroll").scrollTop=99999');swipe('#results');swipe('#catScroll');assert fixed()==base and ev('$("#results article:last-child").getBoundingClientRect().bottom<=$(".addStock").getBoundingClientRect().top+2');p.tap('#categories>button:first-child');assert ev('$("#results").scrollTop===0');p.tap('.manageLink');assert p.is_visible('#boxManager');ev('goBack()');p.tap('nav [data-id="4"]');assert ev('!document.body.classList.contains("cabinetPage")')
 print('PASS two touch scroll panes, pinned controls, boundary and tab exit');b.close()
