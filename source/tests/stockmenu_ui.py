from pathlib import Path
import os,zipfile
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/menu-test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812},has_touch=True);p.set_default_timeout(2300);p.context.set_offline(True);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('out/menu-test/assets/local/index.html').resolve().as_uri());ev=p.evaluate
 ev('''db=fresh();db.meds=Array.from({length:45},(_,i)=>({id:'m'+i,name:'测试药品 '+(i+1),count:'48',unit:'片',box:'家庭药箱',category:'备用',expiry:'2029-03-01',low:'2'}));localStorage.medbook=JSON.stringify(db)''');p.reload();p.tap('nav [data-id="1"]');p.locator('.stockDots').first.tap();p.wait_for_selector('.showMenu');assert ev('$(".showMenu").querySelectorAll("circle").length===3&&getComputedStyle($(".showMenu .stockMenu")).transitionProperty==="opacity, visibility"');p.tap('header b')
 for width in [320,350,361,373,375,393,412,720]:
  p.set_viewport_size({'width':width,'height':812});ev('db.large=innerWidth===320;render();scrollTo(0,0)');p.locator('.stockDots').nth(1).tap();p.wait_for_timeout(220)
  ev("closeStockMenu();document.querySelectorAll('.stockDots')[12].click()")
  for delta in [-65,-44,24,65,0]:
   ev("""delta=>{const r=$('.showMenu .danger').getBoundingClientRect(),f=$('.addStock');$('#results').scrollBy(0,r.top+r.height/2-f.getBoundingClientRect().top-Number(f.dataset.lift||0)-f.offsetHeight/2-delta)}""",delta);p.wait_for_timeout(100)
   gap=ev("""()=>{const card=$('.showMenu').getBoundingClientRect(),f=$('.addStock'),b=f.getBoundingClientRect(),buttons=[...document.querySelectorAll('.showMenu .stockMenu button')],rs=buttons.map(x=>x.getBoundingClientRect()),a=rs[2];return [Math.max(b.left-a.right,a.top-b.bottom,b.top-a.bottom),Math.abs(a.top+a.height/2-b.top-Number(f.dataset.lift||0)-b.height/2),Math.abs((rs[0].left-card.left)-(card.right-a.right)),rs.map(x=>x.width),buttons.every((x,i)=>x.scrollWidth<=x.clientWidth&&(rs[i].top+rs[i].height/2>=$("#results").getBoundingClientRect().bottom||document.elementFromPoint(rs[i].left+rs[i].width/2,rs[i].top+rs[i].height/2)===x)),getComputedStyle(f).visibility]}""")
   assert gap[0]>=9 and abs(gap[1]-abs(delta))<2 and gap[2]<1 and min(gap[3])>=54 and max(gap[3])-min(gap[3])<1 and gap[4] and gap[5]=='visible',(width,delta,gap)
  print(width,gap)
  if width==375:p.screenshot(path='out/menu30.png')
  p.tap('.showMenu .danger');p.tap('.dismiss');assert ev('db.meds.length===45');p.locator('.stockDots').last.tap();p.tap('.addStock');assert p.is_visible('[name=name]');ev('goBack()')
 assert not errors,errors;b.close();print('PASS cold open, three circles, 45 cards, FAB and delete hit targets')
