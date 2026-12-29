from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile,sys
os.chdir(Path(__file__).resolve().parents[1]);root=Path('out/refill66')
if '--src' in sys.argv:root=Path('.')
else:
 with zipfile.ZipFile('MedBook-local.apk') as z:
  for n in z.namelist():
   if n.startswith('assets/local/'):z.extract(n,root)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True,reduced_motion='reduce');ev=p.evaluate;p.set_default_timeout(3500);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.Phone={load:()=>localStorage.medbook||'',save:s=>{localStorage.medbook=s;return ''},openStartup:()=>{},exact:()=>true,alerts:()=>true,pageTone:()=>{}}''')
 p.goto((root/'assets/local/index.html').resolve().as_uri())
 ev('''db=fresh();storageUI.initialize();const start=shift(today(),-70);db.plans=[{id:'m1',type:'服药',name:'示例药',who:person,times:'08:00',gap:1,take:0,start,dose:'1片'}];db.cycles=[{who:person,anchor:start,created:['用药记录'+start,'用药记录'+shift(start,30)]}];for(let i=0;i<28;i++)db.done['m1|'+shift(start,i)+'|08:00']={who:person,name:'示例药',planType:'服药',state:i===27?'跳过':'已服',take:0};commit()''');p.reload();p.wait_for_timeout(1550);assert ev('db.notes.length===2'),errors
 ev('''tab=2;kind='用药记录';render();window.old=db.notes.find(n=>n.start===db.cycles[0].anchor);window.second=db.notes.find(n=>n!==old);window.snapshot=JSON.stringify(db.done);archive.run()''')
 assert ev("old.memo.split('\\n')[1]==='示例药：已服 27 次，漏服 3 次'&&db.notes.length===2&&db.cycles[0].created.length===2")
 p.screenshot(path='out/refill66-preview.png')
 def confirm():p.locator('#deleteLayer .erase,#deleteLayer .restoreCheck').click()
 def restore():
  ev('recycle.show()');p.click('[data-restore="0"]');confirm();p.wait_for_timeout(100)
 ev("old.memo='旧版原文';commit();askDelete('notes',old.id)");confirm()
 assert ev("db.notes.length===2&&db.notes.includes(second)&&db.notes[0].refilled&&db.notes[0].memo.includes('已服 27 次，漏服 3 次')&&JSON.stringify(db.done)===snapshot")
 restore();assert ev("db.notes.length===2&&!db.trash.length&&db.notes.some(n=>n.memo==='旧版原文')"),(ev('db'),errors)
 ev("goBack();askDelete('notes',old.id)");confirm();ev("db.notes[0].editedMed=true;db.notes[0].memo='修改后';commit()");restore()
 assert ev("db.notes.length===2&&db.trash.length===1&&db.notes[0].memo==='修改后'")
 ev("goBack();db.automation={meds:false};askDelete('notes',db.notes[0].id)");confirm();ev('archive.run()');assert ev('db.notes.length===1')
 ev('db.automation.meds=true;archive.run();archive.run()');assert ev('db.notes.length===2&&db.cycles[0].created.length===2&&JSON.stringify(db.done)===snapshot')
 assert not errors,errors;b.close();print('PASS native startup gaps, immediate refill, restore, edit conflicts, switches and idempotence')
