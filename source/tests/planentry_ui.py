from pathlib import Path
import os,zipfile
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/planentry-test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':873},has_touch=True,offline=True);p.set_default_timeout(2600);ev=p.evaluate
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.Phone={load:()=>localStorage.medbook||'',save:s=>{localStorage.medbook=s;return ''},alerts:()=>true,exact:()=>true,visionStatus:()=>JSON.stringify({service:'ds',ds:true}),drugAI:(token,s,page,prompt)=>window.req={token,prompt},stopAI:()=>{}}''');p.goto(Path('out/planentry-test/assets/local/index.html').resolve().as_uri())
 ev('''db=fresh();db.meds=[{id:'m',name:'示例药品',count:'8',unit:'片',box:'家庭药箱',low:'0'}];commit()''')
 def menu():
  button=p.locator('[data-a=add][data-id=plans]')
  button.evaluate('''el=>{window.planFrames=[];let start=performance.now();function sample(){const s=getComputedStyle(el);planFrames.push([s.backgroundColor,s.opacity,s.webkitTapHighlightColor]);if(performance.now()-start<500)requestAnimationFrame(sample)}sample()}''')
  button.tap();p.wait_for_timeout(520)
  frames=ev('planFrames');assert len(frames)>1 and all(f==frames[0] for f in frames) and frames[0][2]=='rgba(0, 0, 0, 0)',set(map(tuple,frames))
 def tap(k):p.tap('[data-plan='+k+']')
 def reply():ev('''receive('drugAI',JSON.stringify({token:req.token,ok:true,report:{name:'维生素 C',dose:'1 片',times:['08:00'],days:7,gap:1}}))''')
 menu();assert p.locator('.planOption').count()==3 and '复诊' not in p.inner_text('#sheet');p.screenshot(path='out/menu43.png');tap('quick');p.screenshot(path='out/quick43.png');assert p.is_disabled('[data-plan=parse]');p.fill('.sentence textarea','维生素 C，每天上午 8 点 1 片，连服 7 天');tap('parse');reply();assert ev('db.plans.length===0') and p.input_value('[name=times]')=='0800' and p.input_value('[name=end]')==ev('shift(today(),6)') and not p.is_visible('[name=type]'),errors
 p.tap('[data-a=close]');menu();tap('quick');p.fill('.sentence textarea','测试取消');tap('parse');ev('goBack()');reply();assert p.is_visible('.planPopup') and not p.is_visible('[name=times]');tap('course');p.fill('[name=courseName]','示例疗程');tap('append');assert p.locator('.phaseRow').count()==3;p.locator('[data-plan=drop]').last.tap()
 for i in range(2):
  row=p.locator('.phaseRow').nth(i);row.locator('.length').fill(str(2+i));row.locator('.medOpen').tap();p.tap('.medChoices button');p.tap('.medOK');row.locator('.stageDose').fill(str(i+1));row.locator('.stageTimes').fill('0830' if i==0 else '2500')
 ev('sheet.scrollTop=0');p.screenshot(path='out/course43.png');p.tap('#courseForm [type=submit]');assert ev('!db.plans.length');p.locator('.stageTimes').last.fill('1300,2030');p.tap('#courseForm [type=submit]');assert ev('validate(db).plans.length===2&&db.plans[0].courseId===db.plans[1].courseId&&med("m").count==="8"'),errors
 p.reload();assert ev('slots(today()).length===1&&slots(shift(today(),1))[0].p.dose==="1 片"&&slots(shift(today(),2)).length===2&&slots(shift(today(),4))[0].p.dose==="2 片"&&!slots(shift(today(),5)).length');p.tap('[data-a=check]');assert ev('med("m").count==="7"');p.locator('[data-a=edit]').first.tap();p.fill('[name=end]',ev('shift(today(),2)'));p.tap('#sheet [type=submit]');assert ev('!sheet.hidden&&db.plans[0].end===shift(today(),1)');p.tap('[data-a=close]');p.set_viewport_size({'width':320,'height':700});ev('db.large=true;render()');menu();assert ev('$(".planPopup").scrollWidth===$(".planPopup").clientWidth');tap('dismiss');assert not errors,errors;print('PASS sheet, AI draft and cancel, stage bounds, rollback, stock, reload, edit guard, narrow screen');b.close()
