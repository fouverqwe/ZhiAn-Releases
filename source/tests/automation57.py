from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile,sys
os.chdir(Path(__file__).resolve().parents[1]);root=Path('out/automation57');root.mkdir(exist_ok=True)
if '--src' in sys.argv:root=Path('.')
else:
 with zipfile.ZipFile('MedBook-local.apk') as z:
  for n in z.namelist():
   if n.startswith('assets/local/'):z.extract(n,root)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True)
 ev=p.evaluate;errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(4000)
 def settle():
  for _ in range(60):
   if ev("getComputedStyle(main).transform")=='none':return
   p.wait_for_timeout(50)
  raise AssertionError('page transition did not settle')
 p.add_init_script('''window.calls=[];window.started=0;window.Phone={load:()=>localStorage.medbook||'',save:s=>{localStorage.medbook=s;return ''},alerts:()=>true,exact:()=>true,visionStatus:()=>JSON.stringify({service:'ds',ds:true}),openStartup:()=>started++,stopAI:()=>{},clearPages:()=>{},drugAI:(token,s,page,prompt)=>calls.push({token,prompt})}''')
 p.goto((root/'assets/local/index.html').resolve().as_uri())
 ev("db=fresh();commit(true);navigate(9);render()");settle()
 assert p.locator('.amsSwitch').count()==4 and ev('Object.values(automation.config()).every(Boolean)')
 def style():
  return ev("""()=>{const s=$('.amsSwitch'),t=s.nextElementSibling;return [getComputedStyle(t).backgroundColor,getComputedStyle(t.querySelector('.amsKnob')).transform]}""")
 p.wait_for_timeout(50);assert 'rgb(17, 101, 95)' in style()[0] and style()[1]!='none',style()
 p.locator('.amsSwitch').first.click(force=True);p.wait_for_timeout(380)
 assert ev("db.automation.meds===false&&JSON.parse(localStorage.medbook).automation.meds===false"),ev('db.automation')
 assert 'rgb(185, 195, 192)' in style()[0] and style()[1]=='none',style()
 box=p.locator('.amsSwitch').first.bounding_box();x=box['x']+10;y=box['y']+box['height']/2
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+28,y,steps=5);p.mouse.up();p.wait_for_timeout(200)
 assert ev("db.automation.meds===true&&$('.amsSwitch').checked"),(ev('db.automation'),ev("$('.amsSwitch').checked"))
 p.wait_for_timeout(350);assert 'rgb(17, 101, 95)' in style()[0] and style()[1]!='none',style()
 p.tap('#startupOpen');assert ev('started')==1
 p.tap('#trashOpen');assert p.is_visible('#sheet') and '垃圾箱' in p.inner_text('#sheet');ev('goBack()')
 # Manual/auto history tags and start dates.
 ev("navigate(2);render();kind='过往病史';render()")
 p.select_option('#kind','过往病史');p.tap('[data-a=add][data-id=notes]');p.fill('[name=memo]','手动病史内容XYZ');p.tap('#sheet [type=submit]')
 assert ev("db.notes.length===1&&!db.notes[0].period&&db.notes[0].memo.includes('手动病史内容XYZ')"),ev('db.notes')
 ev('''db.notes.push({id:'auto1',who:person,type:'过往病史',name:'过往病史汇总',date:'2025-12-31',start:'2025-07-01',period:'过往病史2025-07-01',memo:'自动病史AUTO',auto:true,pendingAI:false});
 db.notes.push({id:'mrg1',who:person,type:'过往病史',name:'两年过往病史汇总',date:'2025-12-31',start:'2024-01-01',period:'两年整合2024-01-01',memo:'整合病史MERGE',auto:true,merged:true,pendingAI:false});
 commit(true);navigate(2);render()''')
 text=p.inner_text('main');assert text.count('[手动]')==1 and text.count('[自动]')==2,text
 assert '起始日期：' not in text and '两年整合' in text,text
 # Editing an automatic entry keeps its automation metadata and tag.
 ev("form('notes','auto1');$('#sheet [name=memo]').value='自动病史已编辑';$('#sheet [type=submit]').click()")
 assert ev("(()=>{const n=db.notes.find(x=>x.id==='auto1');return n.period==='过往病史2025-07-01'&&n.start==='2025-07-01'&&n.auto===true&&n.memo==='自动病史已编辑'})()"),ev('db.notes')
 assert '起始日期：' not in p.inner_text('main')
 # AI consultation sends only the current member's past history when enabled.
 ev('''db.people.push('家人');db.notes.push({id:'h1',who:person,type:'过往病史',name:'过往病史',date:today(),memo:'本人独特病史标记XYZ'});
 db.notes.push({id:'h2',who:'家人',type:'过往病史',name:'过往病史',date:today(),memo:'家人隐私标记ABC'});
 db.meds=[{id:'m1',name:'示例药片',box:'家庭药箱',category:'备用',spec:'10mg',memo:'',count:'10',unit:'片',low:'1',expiry:'2030-01-01'}];
 db.automation={...automation.config(),consult:true};commit(true);navigate(1);render()''')
 p.tap('.aiRound');p.fill('#search','鼻塞');p.press('#search','Enter');p.wait_for_timeout(80)
 assert ev('calls.length===1') and '本人独特病史标记XYZ' in ev('calls[0].prompt') and '家人隐私标记ABC' not in ev('calls[0].prompt'),ev('calls')
 def reply(i):
  ev('r=>receive("drugAI",JSON.stringify({token:calls.at(-1).token,ok:true,report:r}))',{'urgent':False,'question':'追问问题'+str(i),'options':['是','否']})
  p.wait_for_timeout(50);p.locator('.consult label').nth(0).tap();p.tap('#consultNext');p.wait_for_timeout(50)
 for i in range(3):reply(i+1)
 assert ev('calls.length===4'),ev('calls.length')
 match=ev('calls[3].prompt');assert '本人独特病史标记XYZ' in match and '家人隐私标记ABC' not in match and '示例药片' in match,match
 ev("drugAI.exit();db.automation={...automation.config(),consult:false};commit(true);render()")
 p.tap('.aiRound');p.fill('#search','鼻塞');p.press('#search','Enter');p.wait_for_timeout(80)
 off=ev('calls[4].prompt');assert '本人独特病史标记XYZ' not in off and '家人隐私标记ABC' not in off and 'pastHistory' not in off,off
 # Restoring a two-year merge batch brings originals back, removes merged note and never re-merges them.
 ev('''drugAI.exit();db=fresh();db.people=['本人'];db.notes=[{id:'merged1',who:'本人',type:'过往病史',name:'两年过往病史汇总',date:'2025-12-31',start:'2024-01-01',period:'两年整合2024-01-01',memo:'合并',auto:true,merged:true,pendingAI:false}];
 db.trash=[{id:'bin1',at:Date.now(),label:'本人 · 两年过往病史整合',mergedId:'merged1',notes:[{id:'src1',who:'本人',type:'过往病史',name:'过往病史汇总',date:'2024-12-31',start:'2024-07-01',period:'过往病史2024-07-01',memo:'源1',auto:true,pendingAI:true},{id:'src2',who:'本人',type:'过往病史',name:'过往病史汇总',date:'2025-12-31',start:'2025-07-01',period:'过往病史2025-07-01',memo:'源2',auto:true,pendingAI:true}]}];
 commit(true);navigate(9);render()''')
 p.tap('#trashOpen');p.tap('[data-restore="0"]');p.locator('#deleteLayer .restoreCheck').click();p.wait_for_timeout(200)
 assert ev("!db.trash.length&&!db.notes.some(n=>n.merged)&&db.notes.length===2&&db.notes.every(n=>n.keep===true&&n.pendingAI===false)"),ev('db')
 assert not errors,errors
 print('PASS four iOS switches click/drag, startup, trash entry, manual/auto tags, start date, consult isolation/off, merged restore');b.close()
