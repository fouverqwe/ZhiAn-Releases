"""Compare bridge frames against measured WebView geometry, including interrupted navigation."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import os,sys
os.chdir(Path(__file__).resolve().parents[1]);root=Path('out/tone64')
if '--src' in sys.argv:root=Path('.')
else:
 with ZipFile('MedBook-local.apk') as apk:
  for n in apk.namelist():
   if n.startswith('assets/local/'):apk.extract(n,root)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},is_mobile=True,has_touch=True,offline=True);ev=p.evaluate
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.trace=[];window.Phone={load:()=>'',save:()=>'',exact:()=>true,alerts:()=>true,pageTone:m=>trace.push([m]),barFrame:(...args)=>trace.push(args)};
 window.clips=[];const orig=Element.prototype.animate;Element.prototype.animate=function(k,o){const a=orig.call(this,k,o);if(window.freeze){clips.push(a);a.pause();a.currentTime=0}return a};''')
 p.goto((root/'assets/local/index.html').resolve().as_uri());ev('''db=fresh();person=db.people[0];tab=2;db.notes=[1,2,3].map(i=>({id:'n'+i,name:'钾',type:metricType,who:person,date:shift(today(),-i),value:'4 mmol/L'}));commit()''');p.wait_for_timeout(250)
 def start(js):
  ev('window.freeze=true;clips.length=trace.length=0;'+js);p.wait_for_timeout(45)
  assert ev('clips.length&&trace[0].length===4'),(ev('trace'),errors)
 def sample(t):return ev('''async t=>{clips.forEach(a=>a.currentTime=t);await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);const el=clips[0].effect.target;return [trace.at(-1),el.getBoundingClientRect().left,+getComputedStyle(el).opacity]}''',t)
 def end(m):
  ev('window.freeze=false;clips.forEach(a=>a.finish())');p.wait_for_timeout(90);assert ev('trace.at(-1)')==[m],ev('trace.slice(-3)')
 def slide(js,exit):
  start(js);xs=[]
  for t in [0,20,45,90,130,155]:
   frame,left,_=sample(t);assert frame[:2]==[0,1] and frame[3]==1 and abs(frame[2]*393-left)<.1,(t,frame,left);xs.append(round(left,2))
  assert all((x<y if exit else x>y) for x,y in zip(xs,xs[1:])),xs
  print(js,xs);end(0 if exit else 1)
 start("$('.trend').click()")
 for t in [0,50,110,160,205]:
  f,_,opacity=sample(t);assert f[:3]==[0,1,0] and abs(f[3]-opacity)<1e-5,(t,f,opacity)
 end(1);slide('goBack()',True);slide('navigate(7);render()',False);slide('goBack()',True)
 slide("$('.archiveTools .primary').click()",False);slide('goBack()',True)
 start('navigate(7);render()');sample(45);ev('routes.clear()');p.wait_for_timeout(40);assert ev('trace.at(-1).length===1&&trace.at(-1)[0]===1')
 p.emulate_media(reduced_motion='reduce');ev('trace.length=0;goBack()');assert ev('JSON.stringify(trace)==="[[0]]"')
 ev('''window.freeze=false;tab=0;db.plans=[{id:'p1',who:person,type:'服药',name:'测试药',times:'08:00',start:shift(today(),-10),gap:1,take:0}];render();$('[data-a=pause]').click()''');assert ev('db.plans[0].pauseRanges[0].from===today()&&db.plans[0].paused')
 ev("$('[data-a=pause]').click()");assert ev('validate(db).plans[0].pauseRanges[0].until===today()&&!db.plans[0].paused')
 assert not errors,errors;b.close();print('PASS fade, push/pop, sheet, interrupt, reduced motion, pause persistence')
