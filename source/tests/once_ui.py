from pathlib import Path
import os,zipfile
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/once-test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':873},has_touch=True,offline=True,timezone_id='Asia/Shanghai');p.set_default_timeout(3000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.dismiss());ev=p.evaluate
 p.add_init_script('''window.Phone={load:()=>localStorage.medbook||'',save:s=>{localStorage.medbook=s;return ''},alerts:()=>true,exact:()=>true}''');p.goto(Path('out/once-test/assets/local/index.html').resolve().as_uri())
 ev('''db=fresh();db.meds=[{id:'m1',box:'家庭药箱',name:'示例药品',unit:'片',count:'5',low:'1',expiry:''}];commit();day=shift(today(),-3);render()''')
 def start():
  p.tap('[data-id=plans]');p.tap('[data-plan=once]');assert not p.is_visible('#repeatFields') and p.is_visible('[name=takenAt]')
 def link():
  p.tap('.medOpen');p.tap('.medChoices button');p.tap('.medOK');p.fill('[name=dose]','0.5')
 def save():p.tap('#sheet [type=submit]')
 start();assert ev('''()=>{const n=new Date();return $('[name=takenAt]').value===today()+'T'+pad(n.getHours())+':'+pad(n.getMinutes())}''');link();ev("document.activeElement.blur();sheet.scrollTop=0");p.screenshot(path='out/once42.png')
 past=ev('shift(today(),-1)')+'T13:30';p.fill('[name=takenAt]',ev('shift(today(),1)')+'T13:30');save();assert ev('!sheet.hidden&&!Object.keys(db.done).length');p.fill('[name=takenAt]',past);p.fill('[name=dose]','8');save();assert ev('!sheet.hidden&&med("m1").count==="5"');p.fill('[name=dose]','0.5');save();p.reload()
 assert ev('''!db.plans.length&&Object.keys(validate(db).done).length===1&&med('m1').count==='4.5'&&Object.keys(db.done)[0].endsWith(shift(today(),-1)+'|13:30')'''),errors
 start();link();p.fill('[name=takenAt]',past);save();p.tap('#deleteLayer .dismiss');assert ev('!sheet.hidden&&med("m1").count==="4.5"');p.tap('[data-a=close]');p.tap('[data-id="6"]');assert ev("$('.dayPlans').getBoundingClientRect().bottom<=$('.summaryPair').getBoundingClientRect().top") and '只统计已有' not in p.inner_text('main') and '1 次完成' in p.inner_text('.weekSummary');p.screenshot(path='out/calendar42.png');p.tap('.dayPlans');p.tap('[data-a=history]');assert '临时用药' in p.inner_text('main');p.tap('[data-a=undo]');p.tap('.restoreCheck');assert ev('!Object.keys(db.done).length&&med("m1").count==="5"');p.tap('nav [data-id="0"]');p.tap('[data-id=plans]');p.tap('[data-plan=daily]');assert p.is_visible('#repeatFields') and not p.is_visible('[name=takenAt]');p.tap('[data-a=close]');start();p.fill('[name=name]','外出用药');p.fill('[name=dose]','1 袋');save();assert ev('Object.values(validate(db).done)[0].dose==="1 袋"&&!db.plans.length');assert not errors,errors
 print('PASS open-time default, backdate, future guard, stock, duplicate cancel, reload, history, undo, manual dose, report order');b.close()
