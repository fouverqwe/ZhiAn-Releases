from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import os
os.chdir(Path(__file__).resolve().parents[1]);root=Path('out/experience65')
with ZipFile('MedBook-local.apk') as z:
 for name in z.namelist():
  if name.startswith('assets/local/'):z.extract(name,root)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True);ev=p.evaluate;errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(3000)
 p.goto((root/'assets/local/index.html').resolve().as_uri())
 ev('''db=fresh();person=db.people[0];day=today();tab=0;
 db.plans=[{id:'p1',name:'维生素 C 片',dose:'1 片',type:'服药',who:person,start:day,gap:1,times:'08:00,12:30,18:30'},{id:'p2',name:'记录血压',dose:'',type:'复诊',who:person,start:day,gap:1,times:'07:30,20:00'}];
 for(const {key,p,t} of slots(day))if(t<'18:00')db.done[key]={who:person,name:p.name,state:p.id==='p1'?'已服':'已完成',at:Date.now()};commit();''')
 for width in (320,360,393,430,720):
  p.set_viewport_size({'width':width,'height':843});ev('db.large=innerWidth<=360;render();main.scrollTop=0');p.wait_for_timeout(100)
  assert ev('main.scrollWidth===main.clientWidth&&$(".nextPending").offsetHeight>=48&&$(".nextPending").innerText.includes("18:30")'),width
  if width==393:p.screenshot(path=root/'home.png')
  if width==320:p.screenshot(path=root/'small.png')
  p.tap('.nextPending');p.wait_for_timeout(560)
  assert ev('document.activeElement.dataset.slot?.endsWith("18:30")&&Object.keys(db.done).length===3&&document.activeElement.getBoundingClientRect().bottom<=$("nav").getBoundingClientRect().top'),width
 p.set_viewport_size({'width':393,'height':843});ev('form("plans","p1")');p.fill('[name=times]','2561');p.tap('#sheet button[type=submit]');p.wait_for_timeout(280)
 assert ev('document.activeElement.name==="times"&&document.activeElement.ariaInvalid==="true"&&$(".fieldIssue").innerText.includes("0830")&&db.plans[0].times.startsWith("08:00")'),errors
 p.screenshot(path=root/'issue.png');p.fill('[name=times]','0830');assert ev('!$(".fieldIssue")&&!$("[aria-invalid=true]")');p.tap('#sheet button[type=submit]');assert ev('sheet.hidden&&db.plans[0].times==="08:30"&&$("#toast").innerText.includes("已保存")')
 p.wait_for_timeout(250);ev('main.scrollTop=0')
 # Synthetic timestamps keep the fling tests independent of CI frame rate.
 ev('''window.dragTest=(points,cancel=false)=>{let t;for(const [x,time] of points){t=new Touch({target:main,identifier:7,clientX:x,clientY:340});const e=new TouchEvent(time===0?'touchstart':'touchmove',{touches:[t],cancelable:true,bubbles:true});Object.defineProperty(e,'timeStamp',{value:time});main.dispatchEvent(e)}const e=new TouchEvent(cancel?'touchcancel':'touchend',{changedTouches:[t],bubbles:true,cancelable:true});Object.defineProperty(e,'timeStamp',{value:points.at(-1)[1]+5});main.dispatchEvent(e)};void 0''')
 for points,cancel,expected in [([[290,0],[270,60],[220,210]],False,0),([[290,0],[100,140],[110,165],[175,200]],False,0),([[290,0],[100,90]],True,0),([[290,0],[270,22],[225,55]],False,1)]:
  ev('([points,cancel])=>dragTest(points,cancel)',[points,cancel]);p.wait_for_timeout(270);assert ev('tab')==expected,(points,errors)
  assert ev('!main.classList.contains("translating")&&!main.style.transform')
 ev('switchSection(4);editMembers()');p.wait_for_timeout(330)
 # Pause a rebound at a known point and take over without a jump.
 ev('''window.panel65=$('.memberList');window.pull65=(type,y,time)=>{
 const t=new Touch({target:panel65,identifier:3,clientX:173,clientY:y});
 const e=new TouchEvent('touch'+type,{touches:type==='end'?[]:[t],changedTouches:[t],bubbles:true,cancelable:true});
 Object.defineProperty(e,'timeStamp',{value:time});panel65.dispatchEvent(e)};
 pull65('start',200,0);pull65('move',350,350);pull65('end',350,600);
 for(const a of [...panel65.getAnimations(),...sheet.getAnimations()]){a.pause();a.currentTime=25}
 window.origin65=panel65.getBoundingClientRect().top;pull65('start',330,700);pull65('move',350,730)''')
 assert ev('Math.abs(panel65.getBoundingClientRect().top-origin65-20)<1'),errors
 ev("pull65('end',350,900)");p.wait_for_timeout(280);assert ev('!sheet.hidden&&!panel65.style.transform')
 ev("pull65('start',200,1000);pull65('move',700,1300);pull65('move',605,1360);pull65('end',605,1364)");p.wait_for_timeout(290)
 assert ev('!sheet.hidden&&!panel65.style.transform&&!sheet.style.backgroundColor');ev('goBack()');p.wait_for_timeout(230)
 ev('''db.notes=Array.from({length:30},(_,i)=>({id:'note'+i,who:person,name:'体重',type:metricType,date:shift(today(),-i),value:(60+i%3)+' kg'}));switchSection(2);$('.series').scrollLeft=-110;window.offset65=$('.series').scrollLeft;switchSection(4);switchSection(2)''')
 assert ev('offset65!==0&&$(".series").scrollLeft===offset65')
 print('PASS re-grab while rebounding, reverse beyond halfway, chart position restored')
 p.emulate_media(reduced_motion='reduce');ev('switchSection(0);$(".nextPending").click()');assert ev('!document.activeElement.getAnimations().length&&document.activeElement.matches(".doseCard")');assert not errors,errors
 print('PASS 5 widths, next pending without logging, field recovery, saved feedback, pause/reverse/cancel/flick, reduced motion');b.close()
