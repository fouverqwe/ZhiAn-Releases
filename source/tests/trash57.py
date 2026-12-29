from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile,sys
os.chdir(Path(__file__).resolve().parents[1]);root=Path('out/trash57');root.mkdir(exist_ok=True)
if '--src' in sys.argv:root=Path('.')
else:
 with zipfile.ZipFile('MedBook-local.apk') as z:
  for n in z.namelist():
   if n.startswith('assets/local/'):z.extract(n,root)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True);ev=p.evaluate;p.set_default_timeout(2300);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'assets/local/index.html').resolve().as_uri())
 ev('''db=fresh();storageUI.initialize();db.people.push('同住人');db.notes.push({type:'过往病史',id:'n1',name:'过往病史',date:today(),memo:'示例',who:'同住人'});db.meds.push({id:'m1',box:'家庭药箱',count:'8',unit:'片',low:'2',name:'示例药'});db.plans.push({id:'p1',name:'示例药',dose:'2片',take:2,who:'同住人',type:'服药',med:'m1',start:today(),gap:1,times:'08:00'});commit();navigate(9);render()''')
 def confirm():p.locator('#deleteLayer .erase,#deleteLayer .restoreCheck').click()
 def show():ev('goBack()' if not ev('sheet.hidden') else 'true');ev('navigate(9);render()');p.click('#trashOpen') if p.locator('#trashOpen').count() else ev('recycle.show()');p.wait_for_timeout(200)
 def restore():show();p.click('[data-restore="0"]');confirm();p.wait_for_timeout(210)
 ev("askDelete('notes','n1')");confirm();assert ev('db.trash.length===1&&!db.notes.length');ev("saveMember(1,'同住人','新名字')");restore();assert ev('db.notes[0].who==="新名字"&&!db.trash.length'),ev('db')
 ev("goBack();saveMember(1,'新名字',null)");assert ev('db.people.length===1&&!db.plans.length&&!db.notes.length');show();p.screenshot(path='out/trash57/screen.png');restore();assert ev('db.people.length===2&&db.plans.length===1&&db.notes.length===1')
 ev("goBack();askDelete('plans','p1')");confirm();ev("askDelete('meds','m1')");confirm();assert ev('db.trash.length===2');restore();restore();assert ev('db.meds.length===1&&db.plans[0].med===db.meds[0].id')
 ev("goBack();person='新名字';day=today();mark(slots(day)[0].key,false);undo(Object.keys(db.done)[0])");confirm();assert ev('db.meds[0].count==="8"');restore();assert ev('db.meds[0].count==="6"&&Object.keys(db.done).length===1')
 ev("goBack();askDelete('notes','n1')");confirm();ev('db.trash[0].at-=31*86400000');show();assert not p.locator('[data-restore]').count();assert ev('!validate(db).trash.length');assert not errors,errors
 print('PASS rename, member cascade, plan dependency, drug, undo inventory, expired trash');b.close()
